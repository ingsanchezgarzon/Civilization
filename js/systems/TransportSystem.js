import { ProductionNode, StorageNode, SettlementNode, ResourceNode } from '../entities/Node.js';
import { WORKER_CAPACITY } from '../config/constants.js';

const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

// Assigns hauling jobs to idle workers and steps all workers each tick.
export class TransportSystem {
  update(game) {
    const { state } = game;
    this.assignJobs(game);
    for (const w of state.workers) w.update(game);
    const busy = state.workers.filter(w => w.busy).length;
    state.stats.utilization = state.workers.length
      ? Math.round((busy / state.workers.length) * 100) / 100 : 0;
  }

  collectDemands(state) {
    const demands = []; // { node, res, need, prio }
    for (const node of state.nodes.values()) {
      if (node.disabled) continue;
      if (node instanceof SettlementNode) {
        for (const res of state.eraConfig.demands) {
          const need = 12 - node.invQty(res);
          if (need > 0) demands.push({ node, res, need, prio: 4 });
        }
      } else if (node instanceof ProductionNode) {
        for (const res of Object.keys(node.recipe.inputs)) {
          const need = node.neededInput(res);
          if (need > 0) demands.push({ node, res, need, prio: 3 });
        }
      } else if (node instanceof StorageNode && node.freeSpace() > WORKER_CAPACITY) {
        // low-priority pull of overflowing upstream output
        for (const src of state.nodes.values()) {
          if (src === node || src instanceof SettlementNode || src instanceof StorageNode) continue;
          for (const [res, qty] of Object.entries(src.inventory)) {
            if (qty >= 15 && src.availableFor(res) > 0) {
              demands.push({ node, res, need: WORKER_CAPACITY, prio: 1 });
            }
          }
        }
      }
    }
    return demands;
  }

  collectSources(state, res, excludeId) {
    const sources = [];
    for (const node of state.nodes.values()) {
      if (node.id !== excludeId && node.availableFor(res) > 0) sources.push(node);
    }
    return sources;
  }

  assignJobs(game) {
    const { state } = game;
    const idle = state.workers.filter(w => !w.busy);
    if (!idle.length) return;
    const demands = this.collectDemands(state);
    if (!demands.length) return;

    for (const worker of idle) {
      // A worker stuck with cargo (cancelled job): route it to any demand for that good
      if (worker.carrying) {
        const d = demands.find(d => d.res === worker.carrying.res);
        if (d) {
          worker.job = { pickupId: 0, dropoffId: d.node.id, res: d.res, startTick: state.tick };
          worker.phase = 'toDropoff';
          worker.path = null;
        }
        continue;
      }
      let best = null, bestScore = -Infinity;
      for (const d of demands) {
        if (d.need <= 0) continue;
        for (const src of this.collectSources(state, d.res, d.node.id)) {
          const score = d.prio * 100 - (dist(worker, src) + dist(src, d.node));
          if (score > bestScore) { bestScore = score; best = { d, src }; }
        }
      }
      if (best) {
        const { d, src } = best;
        worker.job = { pickupId: src.id, dropoffId: d.node.id, res: d.res, startTick: state.tick };
        worker.phase = 'toPickup';
        worker.path = null;
        d.need -= WORKER_CAPACITY;
        // bullwhip input: orders placed against raw/upstream sources
        if (src instanceof ResourceNode ||
            (src instanceof ProductionNode && !Object.keys(src.recipe.inputs).length)) {
          state.stats.orderWin += Math.min(WORKER_CAPACITY, src.availableFor(d.res));
        }
      }
    }
  }
}
