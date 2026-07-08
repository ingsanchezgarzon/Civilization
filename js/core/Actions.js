// Shared decision layer: every placement (human or AI) goes through here so
// each decision is logged identically, regardless of actor.

import { BUILDINGS, RESOURCES } from '../config/eras.js';
import { WORKER_COST, RAIL_COST, DEMOLISH_REFUND } from '../config/constants.js';
import { ProductionNode, StorageNode, SettlementNode, ResourceNode } from '../entities/Node.js';
import { Worker } from '../entities/Worker.js';

function recipeMarginPerTick(def) {
  if (def.cls !== 'production') return 0.1;
  const outVal = Object.entries(def.outputs).reduce((a, [r, q]) => a + (RESOURCES[r]?.value || 0) * q, 0);
  const inVal = Object.entries(def.inputs).reduce((a, [r, q]) => a + (RESOURCES[r]?.value || 0) * q, 0);
  return Math.max(0.1, (outVal - inVal) / def.ticks);
}

export const Actions = {
  placeBuilding(game, key, x, y, actor) {
    const { state, logger } = game;
    const def = BUILDINGS[key];
    if (!def) return { ok: false, error: `Unknown building: ${key}` };
    if (def.era > state.eraIndex) return { ok: false, error: `${def.name} unlocks in a later era.` };
    if (!state.grid.isFree(x, y)) return { ok: false, error: 'Cell is blocked or occupied.' };
    if (state.treasury < def.cost) return { ok: false, error: `Not enough treasury (${def.cost} needed).` };

    state.treasury -= def.cost;
    state.stats.cost += def.cost;
    const id = state.nextId++;
    const node =
      def.cls === 'production' ? new ProductionNode(id, key, x, y) :
      def.cls === 'storage' ? new StorageNode(id, key, x, y) :
      new SettlementNode(id, key, x, y);
    state.addNode(node);

    logger.log({
      tick: state.tick, type: 'PM', event: `BUILD_${key.toUpperCase()}`, actor,
      metrics: {
        initialCost: def.cost,
        estPaybackTicks: Math.round(def.cost / recipeMarginPerTick(def)),
        position: `${x},${y}`,
        treasuryAfter: Math.round(state.treasury),
      },
    });
    return { ok: true, node };
  },

  placeWorker(game, x, y, actor) {
    const { state, logger } = game;
    if (!state.grid.isWalkable(x, y)) return { ok: false, error: 'Workers need walkable ground.' };
    if (state.treasury < WORKER_COST) return { ok: false, error: `Not enough treasury (${WORKER_COST} needed).` };
    state.treasury -= WORKER_COST;
    state.stats.cost += WORKER_COST;
    const worker = new Worker(state.nextId++, x, y);
    state.workers.push(worker);
    logger.log({
      tick: state.tick, type: 'PM', event: 'HIRE_WORKER', actor,
      metrics: { initialCost: WORKER_COST, position: `${x},${y}`, workforce: state.workers.length },
    });
    return { ok: true, worker };
  },

  placeRail(game, x, y, actor) {
    const { state, logger } = game;
    if (!state.eraConfig.rail) return { ok: false, error: 'Rail unlocks in the Modern era.' };
    if (!state.grid.isWalkable(x, y)) return { ok: false, error: 'Rail needs walkable ground.' };
    const cell = state.grid.cell(x, y);
    if (cell.rail) return { ok: false, error: 'Rail already here.' };
    if (state.treasury < RAIL_COST) return { ok: false, error: `Not enough treasury (${RAIL_COST} needed).` };
    state.treasury -= RAIL_COST;
    state.stats.cost += RAIL_COST;
    cell.rail = true;
    logger.log({
      tick: state.tick, type: 'PM', event: 'BUILD_RAIL', actor,
      metrics: { initialCost: RAIL_COST, position: `${x},${y}` },
    });
    return { ok: true };
  },

  demolish(game, x, y, actor) {
    const { state, logger } = game;
    const node = state.nodeAt(x, y);
    const cell = state.grid.cell(x, y);
    if (node && !(node instanceof ResourceNode)) {
      const refund = Math.round((node.def?.cost || 0) * DEMOLISH_REFUND);
      state.treasury += refund;
      state.removeNode(node.id);
      logger.log({
        tick: state.tick, type: 'PM', event: 'DEMOLISH', actor,
        metrics: { kind: node.kind, refund, position: `${x},${y}` },
      });
      return { ok: true };
    }
    if (cell.rail) {
      cell.rail = false;
      logger.log({
        tick: state.tick, type: 'PM', event: 'DEMOLISH_RAIL', actor,
        metrics: { position: `${x},${y}` },
      });
      return { ok: true };
    }
    return { ok: false, error: 'Nothing to demolish here.' };
  },
};
