// MANUAL: player has full control.
// AGENTIC: input locked; the evolutionary AI runs cycles continuously.
// HYBRID: player builds, then triggers "Run Generations"; AI optimizes
//         logistics only (workers/rail) and returns control.
export class ModeController {
  constructor(game, evolution) {
    this.game = game;
    this.evolution = evolution;
  }

  get mode() { return this.game.state.mode; }

  setMode(mode) {
    const { state, logger, bus } = this.game;
    if (state.mode === mode) return;
    const from = state.mode;
    state.mode = mode;
    logger.log({
      tick: state.tick, type: 'PM', event: 'MODE_CHANGE', actor: 'HUMAN',
      metrics: { fromMode: from, toMode: mode },
    });
    bus?.emit('mode:changed', mode);
    if (mode === 'AGENTIC') {
      this.runGenerations(this.defaultGenerations || 10);
    } else if (this.evolution.running && mode === 'MANUAL') {
      this.evolution.cancel();
      this.game.bus?.emit('evolution:done');
    }
  }

  runGenerations(n) {
    const { state, logger, bus } = this.game;
    if (this.evolution.running) return false;
    if (state.mode === 'MANUAL') return false;
    const hybrid = state.mode === 'HYBRID';
    this.evolution.start(
      { generations: n, allowBuildings: !hybrid },
      () => {
        if (hybrid) {
          logger.log({
            tick: state.tick, type: 'PM', event: 'CONTROL_RETURNED', actor: 'SYSTEM',
            metrics: { toActor: 'HUMAN', afterGenerations: n },
          });
        } else if (state.mode === 'AGENTIC') {
          // continuous agentic cycles: observe-only for the player
          setTimeout(() => { if (state.mode === 'AGENTIC') this.runGenerations(n); }, 3000);
        }
        bus?.emit('evolution:done');
      },
    );
    bus?.emit('evolution:started');
    return true;
  }
}
