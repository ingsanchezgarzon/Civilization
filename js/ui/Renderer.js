import { RESOURCE_NODES, RESOURCES, ERAS } from '../config/eras.js';
import { ResourceNode, ProductionNode, StorageNode, SettlementNode } from '../entities/Node.js';

// Canvas renderer: Game-of-Life style cells with era-tinted theming.
export class Renderer {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.game = game;
    this.camera = { x: 0, y: 0, zoom: 1 };
    this.hover = null; // {x,y} grid cell under cursor
    this.baseCell = 18;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    this.canvas.width = rect.width * devicePixelRatio;
    this.canvas.height = rect.height * devicePixelRatio;
    this.ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    this.viewW = rect.width;
    this.viewH = rect.height;
  }

  cellSize() { return this.baseCell * this.camera.zoom; }

  screenToGrid(px, py) {
    const cs = this.cellSize();
    return {
      x: Math.floor((px - this.camera.x) / cs),
      y: Math.floor((py - this.camera.y) / cs),
    };
  }

  centerOnGrid() {
    const { grid } = this.game.state;
    const cs = this.cellSize();
    this.camera.x = (this.viewW - grid.w * cs) / 2;
    this.camera.y = (this.viewH - grid.h * cs) / 2;
  }

  draw() {
    const { state } = this.game;
    const era = ERAS[state.eraIndex];
    const ctx = this.ctx;
    const cs = this.cellSize();
    ctx.fillStyle = '#0a0d11';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    const gx = x => this.camera.x + x * cs;
    const gy = y => this.camera.y + y * cs;

    // terrain
    for (let y = 0; y < state.grid.h; y++) {
      for (let x = 0; x < state.grid.w; x++) {
        const cell = state.grid.cell(x, y);
        ctx.fillStyle = cell.terrain === 'water' ? '#173042' : era.theme.ground;
        ctx.fillRect(gx(x), gy(y), cs - 1, cs - 1);
        if (cell.rail) {
          ctx.strokeStyle = '#c0b28a';
          ctx.lineWidth = Math.max(1.5, cs * 0.12);
          ctx.beginPath();
          ctx.moveTo(gx(x) + cs * 0.15, gy(y) + cs * 0.5);
          ctx.lineTo(gx(x) + cs * 0.85, gy(y) + cs * 0.5);
          ctx.stroke();
        }
      }
    }

    // nodes
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const node of state.nodes.values()) {
      const px = gx(node.x), py = gy(node.y);
      const def = node instanceof ResourceNode ? RESOURCE_NODES[node.kind] : node.def;
      ctx.fillStyle = def.color;
      const pad = cs * 0.08;
      ctx.fillRect(px + pad, py + pad, cs - 2 * pad - 1, cs - 2 * pad - 1);
      ctx.fillStyle = '#0b0e12';
      ctx.font = `700 ${Math.max(8, cs * 0.45)}px Segoe UI`;
      ctx.fillText(def.icon, px + cs / 2, py + cs / 2);

      // inventory bar
      const total = node.invTotal();
      if (total > 0) {
        const cap = node instanceof StorageNode ? node.capacity : 25;
        ctx.fillStyle = '#4dd0e1';
        ctx.fillRect(px + pad, py + cs - pad - 2, (cs - 2 * pad) * Math.min(1, total / cap), 2);
      }
      // settlement population badge
      if (node instanceof SettlementNode && cs > 12) {
        ctx.fillStyle = '#fff';
        ctx.font = `700 ${Math.max(7, cs * 0.3)}px Segoe UI`;
        ctx.fillText(node.population, px + cs / 2, py - cs * 0.15);
      }
      // production progress ring
      if (node instanceof ProductionNode && node.progress > 0) {
        ctx.strokeStyle = '#ffd54f';
        ctx.lineWidth = 2;
        ctx.beginPath();
        const frac = 1 - node.progress / node.def.ticks;
        ctx.arc(px + cs / 2, py + cs / 2, cs * 0.42, -Math.PI / 2, -Math.PI / 2 + frac * 2 * Math.PI);
        ctx.stroke();
      }
      // disruption marker
      if (node.disabled) {
        ctx.strokeStyle = '#e05555';
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 1, py + 1, cs - 3, cs - 3);
      }
    }

    // workers
    for (const w of state.workers) {
      const px = gx(w.x) + cs / 2, py = gy(w.y) + cs / 2;
      ctx.fillStyle = '#eceff1';
      ctx.beginPath();
      ctx.arc(px, py, Math.max(2.5, cs * 0.22), 0, 2 * Math.PI);
      ctx.fill();
      if (w.carrying) {
        ctx.fillStyle = RESOURCES[w.carrying.res]?.color || '#fff';
        ctx.beginPath();
        ctx.arc(px, py - cs * 0.18, Math.max(1.5, cs * 0.12), 0, 2 * Math.PI);
        ctx.fill();
      }
    }

    // hover highlight
    if (this.hover && state.grid.inBounds(this.hover.x, this.hover.y)) {
      ctx.strokeStyle = era.theme.accent;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(gx(this.hover.x) + 0.5, gy(this.hover.y) + 0.5, cs - 2, cs - 2);
    }
  }
}
