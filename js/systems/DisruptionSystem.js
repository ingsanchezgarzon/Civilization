import { SettlementNode } from '../entities/Node.js';

// Contemporary-era random disruptions: node outages and rail cuts.
// Resilience is tracked as cumulative downtime ticks in stats.
export class DisruptionSystem {
  update(game) {
    const { state, logger } = game;
    if (!state.eraConfig.disruptions) return;

    // count ongoing downtime
    for (const n of state.nodes.values()) if (n.disabled) state.stats.downtimeTicks++;

    if (!state.rng.chance(0.002)) return;
    const candidates = [...state.nodes.values()].filter(n => !(n instanceof SettlementNode) && !n.disabled);
    if (!candidates.length) return;
    const victim = state.rng.pick(candidates);
    const duration = 100 + state.rng.int(150);
    victim.disabledUntil = state.tick + duration;
    state.stats.disruptions++;
    logger.log({
      tick: state.tick, type: 'SUPPLY_CHAIN', event: 'DISRUPTION', actor: 'SYSTEM',
      metrics: {
        nodeId: victim.id, kind: victim.kind, position: `${victim.x},${victim.y}`,
        durationTicks: duration,
        totalDisruptions: state.stats.disruptions,
        cumulativeDowntime: state.stats.downtimeTicks,
      },
    });
  }
}
