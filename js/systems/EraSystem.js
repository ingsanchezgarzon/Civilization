import { ERA_CHECK_INTERVAL } from '../config/constants.js';
import { ERAS } from '../config/eras.js';

// Evaluates advance criteria from the era config and fires transitions.
export class EraSystem {
  update(game) {
    const { state, logger, bus } = game;
    if (state.tick % ERA_CHECK_INTERVAL !== 0) return;
    const criteria = state.eraConfig.advance;
    if (!criteria) return; // final era
    if (state.population >= criteria.population &&
        state.stats.deliveredValue >= criteria.deliveredValue) {
      const from = state.eraConfig.name;
      state.eraIndex++;
      const to = state.eraConfig.name;
      logger.log({
        tick: state.tick, type: 'PM', event: 'ERA_TRANSITION', actor: 'SYSTEM',
        metrics: {
          fromEra: from, toEra: to,
          population: state.population,
          deliveredValue: Math.round(state.stats.deliveredValue),
          treasury: Math.round(state.treasury),
          newDemands: ERAS[state.eraIndex].demands.join('|'),
        },
      });
      bus?.emit('era:changed', state.eraIndex);
    }
  }
}
