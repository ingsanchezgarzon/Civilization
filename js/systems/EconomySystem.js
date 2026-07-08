import { CONSUME_INTERVAL, ECON_WINDOW, WORKER_UPKEEP } from '../config/constants.js';
import { SettlementNode } from '../entities/Node.js';

function variance(arr) {
  if (arr.length < 2) return 0;
  const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
  return arr.reduce((a, b) => a + (b - mean) ** 2, 0) / arr.length;
}

// Consumption, population growth/decline, wages, bullwhip measurement.
export class EconomySystem {
  update(game) {
    const { state, logger } = game;

    // worker wages
    const wages = state.workers.length * WORKER_UPKEEP;
    state.treasury -= wages;
    state.stats.cost += wages;

    if (state.tick % CONSUME_INTERVAL === 0) {
      for (const node of state.nodes.values()) {
        if (!(node instanceof SettlementNode)) continue;
        const needUnits = Math.max(1, Math.round(node.population / 10));
        state.stats.demandWin += needUnits;
        let consumed = 0;
        for (const res of state.eraConfig.demands) {
          if (consumed >= needUnits) break;
          consumed += node.takeRes(res, needUnits - consumed);
        }
        const satisfaction = consumed / needUnits;
        if (satisfaction >= 0.8 && state.rng.chance(0.5)) {
          node.population++;
        } else if (satisfaction === 0 && state.rng.chance(0.3) && node.population > 2) {
          node.population--;
          logger.log({
            tick: state.tick, type: 'SUPPLY_CHAIN', event: 'STOCKOUT', actor: 'SYSTEM',
            metrics: { settlementId: node.id, population: node.population, demanded: state.eraConfig.demands.join('|') },
          });
        }
      }
    }

    // bullwhip windows: variance of upstream orders vs consumer demand
    if (state.tick > 0 && state.tick % ECON_WINDOW === 0) {
      const s = state.stats;
      s.demandHist.push(s.demandWin);
      s.orderHist.push(s.orderWin);
      if (s.demandHist.length > 12) { s.demandHist.shift(); s.orderHist.shift(); }
      s.demandWin = 0;
      s.orderWin = 0;
      const vd = variance(s.demandHist), vo = variance(s.orderHist);
      s.bullwhip = vd > 0 ? Math.round((vo / vd) * 100) / 100 : 0;
      logger.log({
        tick: state.tick, type: 'SUPPLY_CHAIN', event: 'ECON_SNAPSHOT', actor: 'SYSTEM',
        metrics: {
          population: state.population,
          treasury: Math.round(state.treasury),
          avgLeadTime: Math.round(state.avgLeadTime() * 10) / 10,
          capacityUtilization: s.utilization,
          bullwhipVariance: s.bullwhip,
          deliveredValue: Math.round(s.deliveredValue),
        },
      });
    }
  }
}
