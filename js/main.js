import { TICKS_PER_SECOND, DEFAULT_SEED } from './config/constants.js';
import { EventBus } from './core/EventBus.js';
import { GameState } from './core/GameState.js';
import { SimulationEngine } from './core/SimulationEngine.js';
import { EvolutionEngine } from './ai/EvolutionEngine.js';
import { ModeController } from './modes/ModeController.js';
import { Logger } from './data/Logger.js';
import { Exporter } from './data/Exporter.js';
import { LogPanel } from './data/LogPanel.js';
import { Renderer } from './ui/Renderer.js';
import { InputController } from './ui/InputController.js';
import { HUD } from './ui/HUD.js';

const bus = new EventBus();
const logger = new Logger(bus);
const state = GameState.newWorld(DEFAULT_SEED);
const game = { state, logger, bus };

const engine = new SimulationEngine(game);
const evolution = new EvolutionEngine(game);
const modeCtrl = new ModeController(game, evolution);

const canvas = document.getElementById('game');
const renderer = new Renderer(canvas, game);
renderer.centerOnGrid();
const hud = new HUD(game, evolution, modeCtrl);
const input = new InputController(canvas, game, renderer, hud);
hud.input = input;
new LogPanel(bus);

logger.log({
  tick: 0, type: 'PM', event: 'GAME_STARTED', actor: 'SYSTEM',
  metrics: { seed: state.seed, gridSize: `${state.grid.w}x${state.grid.h}`, era: state.eraConfig.name },
});

// ---------- controls ----------
let paused = false;
let speed = 4;
document.getElementById('speed').addEventListener('change', e => { speed = +e.target.value; });
document.getElementById('btn-pause').addEventListener('click', e => {
  paused = !paused;
  e.target.textContent = paused ? 'Resume' : 'Pause';
});
document.getElementById('btn-export-json').addEventListener('click', () => Exporter.toJSON(logger.records));
document.getElementById('btn-export-csv').addEventListener('click', () => Exporter.toCSV(logger.records));

// ---------- fixed-timestep game loop ----------
// Simulation is driven by setInterval (keeps running in background tabs);
// requestAnimationFrame only adds smoother redraws when the tab is visible.
const tickInterval = 1000 / TICKS_PER_SECOND;
let acc = 0;
let lastTime = performance.now();

function step() {
  const now = performance.now();
  const dt = Math.min(250, now - lastTime);
  lastTime = now;

  if (evolution.running) {
    evolution.update(8);
    if (evolution.replaying && !paused) {
      // world unfrozen during replay so the player can watch the winning
      // strategy's builds/workers/rail get placed one at a time
      acc += dt * speed;
      let safety = 200;
      while (acc >= tickInterval && safety-- > 0) {
        engine.tick();
        acc -= tickInterval;
      }
    }
  } else if (!paused) {
    acc += dt * speed;
    let safety = 200;
    while (acc >= tickInterval && safety-- > 0) {
      engine.tick();
      acc -= tickInterval;
    }
  }

  renderer.draw();
  hud.update();
}
setInterval(step, 33);
function raf() { renderer.draw(); requestAnimationFrame(raf); }
requestAnimationFrame(raf);
