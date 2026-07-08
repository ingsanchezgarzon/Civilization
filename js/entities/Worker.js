import { WORKER_CAPACITY } from '../config/constants.js';
import { RESOURCES } from '../config/eras.js';
import { SettlementNode, StorageNode } from './Node.js';

// Mobile agent. Job state machine: idle -> toPickup -> toDropoff -> idle.
export class Worker {
  constructor(id, x, y) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.carrying = null;   // { res, qty }
    this.job = null;        // { pickupId, dropoffId, res, startTick, srcInvAtPickup }
    this.phase = 'idle';
    this.path = null;
  }

  get busy() { return this.phase !== 'idle'; }

  cancelJob() {
    this.job = null;
    this.phase = 'idle';
    this.path = null;
    // keeps `carrying` if any — TransportSystem will reroute it
  }

  update(game) {
    if (!this.job) return;
    const { state } = game;
    const targetId = this.phase === 'toPickup' ? this.job.pickupId : this.job.dropoffId;
    const target = state.nodes.get(targetId);
    if (!target) { this.cancelJob(); return; }

    if (this.x === target.x && this.y === target.y) {
      this.arrive(game, target);
      return;
    }
    if (!this.path || !this.path.length) {
      this.path = state.grid.findPath(this.x, this.y, target.x, target.y);
      if (!this.path) { this.cancelJob(); return; }
    }
    // Rail cells double movement speed (Modern era infrastructure)
    let steps = state.grid.cell(this.x, this.y).rail ? 2 : 1;
    while (steps-- > 0 && this.path.length) {
      const c = this.path.shift();
      this.x = c.x;
      this.y = c.y;
    }
    if (!this.path.length && this.x === target.x && this.y === target.y) {
      this.arrive(game, target);
    }
  }

  arrive(game, target) {
    const { state, logger } = game;
    if (this.phase === 'toPickup') {
      const taken = target.takeRes(this.job.res, WORKER_CAPACITY);
      if (taken <= 0) { this.cancelJob(); return; }
      this.carrying = { res: this.job.res, qty: taken };
      this.job.srcInvAtPickup = target.invQty(this.job.res);
      this.phase = 'toDropoff';
      this.path = null;
      return;
    }
    // toDropoff
    const { res, qty } = this.carrying;
    const leadTime = state.tick - this.job.startTick;
    if (target instanceof SettlementNode) {
      target.addRes(res, qty);
      const revenue = (RESOURCES[res]?.value || 1) * qty;
      state.treasury += revenue;
      state.stats.revenue += revenue;
      state.stats.deliveredValue += revenue;
      state.stats.deliveries++;
      state.stats.leadTimes.push(leadTime);
      if (state.stats.leadTimes.length > 30) state.stats.leadTimes.shift();
      logger.log({
        tick: state.tick, type: 'SUPPLY_CHAIN', event: 'TRANSPORT_COMPLETED', actor: 'SYSTEM',
        metrics: {
          resource: res, qty, leadTime, revenue,
          inventorySource: this.job.srcInvAtPickup ?? 0,
          inventoryDest: target.invQty(res),
          capacityUtilization: state.stats.utilization,
          bullwhipVariance: state.stats.bullwhip,
        },
      });
    } else {
      const cap = target instanceof StorageNode ? target.capacity : Infinity;
      target.addRes(res, qty, cap);
      logger.log({
        tick: state.tick, type: 'SUPPLY_CHAIN', event: 'GOODS_RECEIVED', actor: 'SYSTEM',
        metrics: {
          resource: res, qty, leadTime,
          destNode: target.kind, inventoryDest: target.invQty(res),
        },
      });
    }
    this.carrying = null;
    this.cancelJob();
  }

  serialize() {
    return {
      id: this.id, x: this.x, y: this.y,
      carrying: this.carrying ? { ...this.carrying } : null,
      job: this.job ? { ...this.job } : null,
      phase: this.phase,
    };
  }

  static deserialize(data) {
    const w = new Worker(data.id, data.x, data.y);
    w.carrying = data.carrying;
    w.job = data.job;
    w.phase = data.phase;
    return w; // path recomputed lazily on next update
  }
}
