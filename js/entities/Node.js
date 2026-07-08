import { BUILDINGS, RESOURCE_NODES } from '../config/eras.js';

export class Node {
  constructor(id, kind, x, y) {
    this.id = id;
    this.kind = kind;        // building key or resource-node key
    this.x = x;
    this.y = y;
    this.inventory = {};
    this.disabledUntil = 0;  // disruption support
  }

  get disabled() { return this.disabledUntil > 0; }
  invQty(res) { return this.inventory[res] || 0; }
  invTotal() { return Object.values(this.inventory).reduce((a, b) => a + b, 0); }

  addRes(res, qty, cap = Infinity) {
    const space = Math.max(0, cap - this.invTotal());
    const accepted = Math.min(qty, space);
    if (accepted > 0) this.inventory[res] = this.invQty(res) + accepted;
    return accepted;
  }

  takeRes(res, qty) {
    const taken = Math.min(qty, this.invQty(res));
    if (taken > 0) {
      this.inventory[res] -= taken;
      if (this.inventory[res] <= 0) delete this.inventory[res];
    }
    return taken;
  }

  availableFor(res) { return this.disabled ? 0 : this.invQty(res); }

  update(game) {
    if (this.disabledUntil > 0 && game.state.tick >= this.disabledUntil) {
      this.disabledUntil = 0;
      game.logger.log({
        tick: game.state.tick, type: 'SUPPLY_CHAIN', event: 'NODE_RECOVERED', actor: 'SYSTEM',
        metrics: { nodeId: this.id, kind: this.kind, position: `${this.x},${this.y}` },
      });
    }
  }

  serialize() {
    return {
      cls: this.constructor.name, id: this.id, kind: this.kind,
      x: this.x, y: this.y, inventory: { ...this.inventory },
      disabledUntil: this.disabledUntil, extra: this.serializeExtra(),
    };
  }
  serializeExtra() { return {}; }
}

export class ResourceNode extends Node {
  constructor(id, kind, x, y) {
    super(id, kind, x, y);
    this.def = RESOURCE_NODES[kind];
    this.inventory[this.def.resource] = 10;
    this.regenAcc = 0;
  }

  update(game) {
    super.update(game);
    if (this.disabled) return;
    this.regenAcc += this.def.regen;
    if (this.regenAcc >= 1) {
      const units = Math.floor(this.regenAcc);
      this.regenAcc -= units;
      const res = this.def.resource;
      this.inventory[res] = Math.min(this.def.cap, this.invQty(res) + units);
    }
  }

  serializeExtra() { return { regenAcc: this.regenAcc }; }
}

export class ProductionNode extends Node {
  constructor(id, kind, x, y) {
    super(id, kind, x, y);
    this.def = BUILDINGS[kind];
    this.progress = -1; // -1 = idle, >0 = producing
  }

  get recipe() { return this.def; }

  // Only its recipe outputs are offered to transport (inputs stay reserved).
  availableFor(res) {
    if (this.disabled || !(res in this.def.outputs)) return 0;
    return this.invQty(res);
  }

  neededInput(res) {
    if (!(res in this.def.inputs)) return 0;
    const want = this.def.inputs[res] * 4; // keep a small input buffer
    return Math.max(0, want - this.invQty(res));
  }

  update(game) {
    super.update(game);
    if (this.disabled) return;
    if (this.progress > 0) {
      this.progress--;
      if (this.progress === 0) {
        for (const [res, qty] of Object.entries(this.def.outputs)) {
          this.inventory[res] = Math.min(20, this.invQty(res) + qty);
        }
        this.progress = -1;
      }
      return;
    }
    // idle: start a batch if all inputs on hand and output buffer not full
    const outFull = Object.keys(this.def.outputs).some(r => this.invQty(r) >= 20);
    if (outFull) return;
    const canStart = Object.entries(this.def.inputs).every(([r, q]) => this.invQty(r) >= q);
    if (canStart) {
      for (const [r, q] of Object.entries(this.def.inputs)) this.takeRes(r, q);
      this.progress = this.def.ticks;
    }
  }

  serializeExtra() { return { progress: this.progress }; }
}

export class StorageNode extends Node {
  constructor(id, kind, x, y) {
    super(id, kind, x, y);
    this.def = BUILDINGS[kind];
  }
  get capacity() { return this.def.capacity; }
  freeSpace() { return Math.max(0, this.capacity - this.invTotal()); }
  addRes(res, qty) { return super.addRes(res, qty, this.capacity); }
}

export class SettlementNode extends Node {
  constructor(id, kind, x, y) {
    super(id, kind, x, y);
    this.def = BUILDINGS[kind];
    this.population = 10;
  }
  availableFor() { return 0; } // pure consumer, never a source
  serializeExtra() { return { population: this.population }; }
}

const CLASSES = { Node, ResourceNode, ProductionNode, StorageNode, SettlementNode };

export function deserializeNode(data) {
  const node = new CLASSES[data.cls](data.id, data.kind, data.x, data.y);
  node.inventory = { ...data.inventory };
  node.disabledUntil = data.disabledUntil || 0;
  Object.assign(node, data.extra || {});
  return node;
}
