import { buildingsForEra } from '../config/eras.js';

// A genome is a serializable list of decision genes:
//   { op:'build', key, x, y } | { op:'worker', x, y } | { op:'rail', x, y }
// In Hybrid mode `allowBuildings` is false: the AI only optimizes the
// workforce and transport infrastructure, never the player's building layout.
export class Genome {
  constructor(genes = []) { this.genes = genes; }

  static randomGene(state, rng, allowBuildings) {
    const cell = () => ({ x: rng.int(state.grid.w), y: rng.int(state.grid.h) });
    const roll = rng.next();
    if (allowBuildings && roll < 0.5) {
      const options = buildingsForEra(state.eraIndex);
      return { op: 'build', key: rng.pick(options).key, ...cell() };
    }
    if (state.eraConfig.rail && roll < 0.7) return { op: 'rail', ...cell() };
    return { op: 'worker', ...cell() };
  }

  static random(state, rng, allowBuildings) {
    const n = 3 + rng.int(5);
    const genes = [];
    for (let i = 0; i < n; i++) genes.push(Genome.randomGene(state, rng, allowBuildings));
    return new Genome(genes);
  }

  clone() { return new Genome(this.genes.map(g => ({ ...g }))); }

  mutate(state, rng, allowBuildings) {
    const g = this.clone();
    const roll = rng.next();
    if (roll < 0.35 && g.genes.length) {
      // jitter a gene's position
      const gene = rng.pick(g.genes);
      gene.x = Math.max(0, Math.min(state.grid.w - 1, gene.x + rng.int(7) - 3));
      gene.y = Math.max(0, Math.min(state.grid.h - 1, gene.y + rng.int(7) - 3));
    } else if (roll < 0.6) {
      g.genes.push(Genome.randomGene(state, rng, allowBuildings));
    } else if (roll < 0.8 && g.genes.length > 1) {
      g.genes.splice(rng.int(g.genes.length), 1);
    } else if (allowBuildings && g.genes.length) {
      // swap the product/building type of a build gene
      const builds = g.genes.filter(x => x.op === 'build');
      if (builds.length) {
        const gene = rng.pick(builds);
        gene.key = rng.pick(buildingsForEra(state.eraIndex)).key;
      } else {
        g.genes.push(Genome.randomGene(state, rng, allowBuildings));
      }
    }
    return g;
  }

  crossover(other, rng) {
    const cut1 = rng.int(this.genes.length + 1);
    const cut2 = rng.int(other.genes.length + 1);
    return new Genome([
      ...this.genes.slice(0, cut1).map(g => ({ ...g })),
      ...other.genes.slice(cut2).map(g => ({ ...g })),
    ]);
  }
}
