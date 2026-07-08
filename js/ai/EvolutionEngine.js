import { GameState, RNG } from '../core/GameState.js';
import { SimulationEngine } from '../core/SimulationEngine.js';
import { Actions } from '../core/Actions.js';
import { Logger } from '../data/Logger.js';
import { Genome } from './Genome.js';
import { EVAL_TICKS } from '../config/constants.js';

// Evolutionary optimizer. Each genome is applied to a clone of the current
// world snapshot and evaluated with fast headless ticks. Runs are chunked by
// a per-frame time budget so the UI stays responsive.
export class EvolutionEngine {
  constructor(game) {
    this.game = game; // live game context {state, logger, bus}
    this.running = false;
    this.replaying = false;
    this.progress = null;
    this.replayStepMs = 400; // real-time pause between each placed gene, so the player can watch
  }

  start({ generations, popSize = 16, allowBuildings = true }, onDone) {
    if (this.running) return;
    const { state, logger } = this.game;
    this.running = true;
    this.onDone = onDone;
    this.generations = generations;
    this.allowBuildings = allowBuildings;
    this.rng = new RNG((state.seed ^ (state.tick * 2654435761)) >>> 0);
    this.baseSnapshot = state.serialize();
    this.generation = 1;
    this.population = [];
    for (let i = 0; i < popSize; i++) {
      this.population.push({ genome: Genome.random(state, this.rng, allowBuildings), fitness: null });
    }
    this.queue = [...this.population];
    this.progress = { generation: 1, generations, evaluated: 0, popSize, bestFitness: null };
    logger.log({
      tick: state.tick, type: 'PM', event: 'EVOLUTION_STARTED', actor: 'AI',
      metrics: { generations, populationSize: popSize, mode: allowBuildings ? 'FULL_CONTROL' : 'LOGISTICS_ONLY' },
    });
  }

  cancel() {
    this.running = false;
    this.replaying = false;
    this.progress = null;
    this.queue = [];
    this.replayQueue = [];
  }

  // Called once per animation frame while running; respects a ms budget.
  update(budgetMs = 8) {
    if (!this.running) return;
    if (this.replaying) { this.updateReplay(); return; }
    const deadline = performance.now() + budgetMs;
    while (this.queue.length && performance.now() < deadline) {
      const individual = this.queue.shift();
      individual.fitness = this.evaluate(individual.genome);
      this.progress.evaluated++;
    }
    if (!this.queue.length) this.endGeneration();
  }

  // Apply the winning genome's genes to the live game one at a time, spaced
  // out in real time, so the player can watch each build/worker/rail placement
  // happen instead of seeing the whole strategy pop in at once.
  beginReplay(best) {
    this.best = best;
    this.replaying = true;
    this.replayQueue = [...best.genome.genes];
    this.replayApplied = 0;
    this.nextReplayAt = 0;
    this.progress.replaying = true;
    this.progress.replayTotal = this.replayQueue.length;
    this.progress.replayApplied = 0;
  }

  updateReplay() {
    const now = performance.now();
    if (now < this.nextReplayAt) return;
    if (!this.replayQueue.length) { this.finish(); return; }
    const gene = this.replayQueue.shift();
    const r = this.applyGene(this.game, gene, 'AI'); // logs each decision as actor:AI
    if (r?.ok) this.replayApplied++;
    this.progress.replayApplied = this.replayApplied;
    this.nextReplayAt = now + this.replayStepMs;
  }

  evaluate(genome) {
    const s = GameState.deserialize(this.baseSnapshot);
    const silent = { state: s, logger: new Logger(null), bus: null };
    const startTreasury = s.treasury;
    const startDelivered = s.stats.deliveredValue;
    for (const gene of genome.genes) this.applyGene(silent, gene, 'AI');
    const engine = new SimulationEngine(silent);
    for (let t = 0; t < EVAL_TICKS; t++) engine.tick();
    // Fitness per GDD §5: delivered value + profitability − cycle time penalty
    return (s.stats.deliveredValue - startDelivered)
      + 0.5 * (s.treasury - startTreasury)
      - 2 * s.avgLeadTime();
  }

  applyGene(ctx, gene, actor) {
    if (gene.op === 'build') return Actions.placeBuilding(ctx, gene.key, gene.x, gene.y, actor);
    if (gene.op === 'worker') return Actions.placeWorker(ctx, gene.x, gene.y, actor);
    if (gene.op === 'rail') return Actions.placeRail(ctx, gene.x, gene.y, actor);
  }

  endGeneration() {
    const { state, logger } = this.game;
    this.population.sort((a, b) => b.fitness - a.fitness);
    const best = this.population[0];
    const avg = this.population.reduce((a, p) => a + p.fitness, 0) / this.population.length;
    this.progress.bestFitness = Math.round(best.fitness);
    logger.log({
      tick: state.tick, type: 'PM', event: 'GENERATION_COMPLETE', actor: 'AI',
      metrics: {
        generation: this.generation,
        bestFitness: Math.round(best.fitness),
        avgFitness: Math.round(avg),
        survivors: Math.ceil(this.population.length / 4),
      },
    });

    if (this.generation >= this.generations) { this.beginReplay(best); return; }

    // selection: top quartile survives; offspring via crossover + mutation
    this.generation++;
    this.progress.generation = this.generation;
    this.progress.evaluated = 0;
    const survivors = this.population.slice(0, Math.max(2, Math.ceil(this.population.length / 4)));
    const next = survivors.map(s => ({ genome: s.genome, fitness: null }));
    const evalState = GameState.deserialize(this.baseSnapshot);
    while (next.length < this.population.length) {
      const a = this.rng.pick(survivors).genome;
      const b = this.rng.pick(survivors).genome;
      const child = a.crossover(b, this.rng).mutate(evalState, this.rng, this.allowBuildings);
      next.push({ genome: child, fitness: null });
    }
    this.population = next;
    this.queue = [...this.population];
  }

  finish() {
    const { state, logger } = this.game;
    const best = this.best;
    logger.log({
      tick: state.tick, type: 'PM', event: 'AI_STRATEGY_APPLIED', actor: 'AI',
      metrics: {
        generationsRun: this.generations,
        bestFitness: Math.round(best.fitness),
        genesApplied: this.replayApplied,
        genesTotal: best.genome.genes.length,
        treasuryAfter: Math.round(state.treasury),
      },
    });
    this.running = false;
    this.replaying = false;
    this.progress = null;
    const done = this.onDone;
    this.onDone = null;
    done?.(best);
  }
}
