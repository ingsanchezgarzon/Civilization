import { GRID_W, GRID_H, START_TREASURY } from '../config/constants.js';
import { ERAS } from '../config/eras.js';
import { Grid } from './Grid.js';
import { ResourceNode, ProductionNode, SettlementNode, deserializeNode } from '../entities/Node.js';
import { Worker } from '../entities/Worker.js';

// Deterministic seeded RNG (mulberry32) — serializable state.
export class RNG {
  constructor(s) { this.s = s >>> 0; }
  next() {
    this.s = (this.s + 0x6D2B79F5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(max) { return Math.floor(this.next() * max); }
  chance(p) { return this.next() < p; }
  pick(arr) { return arr[this.int(arr.length)]; }
}

export class GameState {
  constructor(seed) {
    this.seed = seed;
    this.rng = new RNG(seed);
    this.tick = 0;
    this.eraIndex = 0;
    this.treasury = START_TREASURY;
    this.mode = 'MANUAL';
    this.grid = null;
    this.nodes = new Map();
    this.workers = [];
    this.nextId = 1;
    this.stats = {
      deliveredValue: 0, revenue: 0, cost: 0, deliveries: 0,
      leadTimes: [], utilization: 0, bullwhip: 0,
      demandWin: 0, orderWin: 0, demandHist: [], orderHist: [],
      disruptions: 0, downtimeTicks: 0,
    };
  }

  get eraConfig() { return ERAS[this.eraIndex]; }
  get population() {
    let p = 0;
    for (const n of this.nodes.values()) if (n instanceof SettlementNode) p += n.population;
    return p;
  }

  addNode(node) {
    this.nodes.set(node.id, node);
    this.grid.cell(node.x, node.y).nodeId = node.id;
    return node;
  }

  removeNode(id) {
    const node = this.nodes.get(id);
    if (!node) return;
    this.grid.cell(node.x, node.y).nodeId = 0;
    this.nodes.delete(id);
  }

  nodeAt(x, y) {
    const id = this.grid.cell(x, y).nodeId;
    return id ? this.nodes.get(id) : null;
  }

  avgLeadTime() {
    const lt = this.stats.leadTimes;
    return lt.length ? lt.reduce((a, b) => a + b, 0) / lt.length : 0;
  }

  // ---------- world generation ----------
  static newWorld(seed) {
    const s = new GameState(seed);
    s.grid = Grid.generate(GRID_W, GRID_H, s.rng);

    const freeCell = () => {
      for (let tries = 0; tries < 300; tries++) {
        const x = s.rng.int(GRID_W), y = s.rng.int(GRID_H);
        if (s.grid.isFree(x, y)) return { x, y };
      }
      return null;
    };

    for (let i = 0; i < 10; i++) {
      const c = freeCell();
      if (c) s.addNode(new ResourceNode(s.nextId++, 'berry_bush', c.x, c.y));
    }
    for (let i = 0; i < 8; i++) {
      const c = freeCell();
      if (c) s.addNode(new ResourceNode(s.nextId++, 'forest', c.x, c.y));
    }

    // Starting settlement near center + a gathering hut + two workers
    const cx = Math.floor(GRID_W / 2), cy = Math.floor(GRID_H / 2);
    let placed = null;
    outer:
    for (let r = 0; r < 12; r++) {
      for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
        if (s.grid.isFree(cx + dx, cy + dy)) { placed = { x: cx + dx, y: cy + dy }; break outer; }
      }
    }
    if (placed) {
      s.addNode(new SettlementNode(s.nextId++, 'settlement', placed.x, placed.y));
      if (s.grid.isFree(placed.x + 2, placed.y)) {
        s.addNode(new ProductionNode(s.nextId++, 'hut', placed.x + 2, placed.y));
      }
      for (const [dx, dy] of [[-1, 0], [0, -1], [-1, -1], [1, 1]]) {
        if (s.workers.length >= 2) break;
        if (s.grid.isWalkable(placed.x + dx, placed.y + dy)) {
          s.workers.push(new Worker(s.nextId++, placed.x + dx, placed.y + dy));
        }
      }
    }
    return s;
  }

  // ---------- snapshot support (AI headless evaluation) ----------
  serialize() {
    return {
      seed: this.seed, rngS: this.rng.s, tick: this.tick, eraIndex: this.eraIndex,
      treasury: this.treasury, mode: this.mode, nextId: this.nextId,
      grid: this.grid.serialize(),
      nodes: [...this.nodes.values()].map(n => n.serialize()),
      workers: this.workers.map(w => w.serialize()),
      stats: JSON.parse(JSON.stringify(this.stats)),
    };
  }

  static deserialize(data) {
    const s = new GameState(data.seed);
    s.rng.s = data.rngS;
    s.tick = data.tick;
    s.eraIndex = data.eraIndex;
    s.treasury = data.treasury;
    s.mode = data.mode;
    s.nextId = data.nextId;
    s.grid = Grid.deserialize(data.grid);
    for (const nd of data.nodes) s.nodes.set(nd.id, deserializeNode(nd));
    s.workers = data.workers.map(Worker.deserialize);
    s.stats = JSON.parse(JSON.stringify(data.stats));
    return s;
  }
}
