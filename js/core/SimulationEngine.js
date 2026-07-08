import { TransportSystem } from '../systems/TransportSystem.js';
import { EconomySystem } from '../systems/EconomySystem.js';
import { EraSystem } from '../systems/EraSystem.js';
import { DisruptionSystem } from '../systems/DisruptionSystem.js';

// Per-tick pipeline: disruptions -> node production -> transport -> economy -> era check.
// `game` is a context { state, logger, bus } — bus may be null for headless AI runs.
export class SimulationEngine {
  constructor(game) {
    this.game = game;
    this.disruption = new DisruptionSystem();
    this.transport = new TransportSystem();
    this.economy = new EconomySystem();
    this.era = new EraSystem();
  }

  tick() {
    const { state } = this.game;
    state.tick++;
    this.disruption.update(this.game);
    for (const node of state.nodes.values()) node.update(this.game);
    this.transport.update(this.game);
    this.economy.update(this.game);
    this.era.update(this.game);
  }
}
