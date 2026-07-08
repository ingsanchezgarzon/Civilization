import { Actions } from '../core/Actions.js';
import { ResourceNode, SettlementNode, StorageNode, ProductionNode } from '../entities/Node.js';
import { RESOURCE_NODES } from '../config/eras.js';

// Mouse interaction: tool placement (left click), pan (right/middle drag), zoom (wheel).
export class InputController {
  constructor(canvas, game, renderer, hud) {
    this.canvas = canvas;
    this.game = game;
    this.renderer = renderer;
    this.hud = hud;
    this.tool = 'select';
    this.dragging = false;
    this.last = null;

    canvas.addEventListener('mousedown', e => this.onDown(e));
    canvas.addEventListener('mousemove', e => this.onMove(e));
    window.addEventListener('mouseup', () => { this.dragging = false; });
    canvas.addEventListener('wheel', e => this.onWheel(e), { passive: false });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
  }

  get inputLocked() { return this.game.state.mode === 'AGENTIC'; }

  gridPos(e) {
    const rect = this.canvas.getBoundingClientRect();
    return this.renderer.screenToGrid(e.clientX - rect.left, e.clientY - rect.top);
  }

  onDown(e) {
    if (e.button === 2 || e.button === 1) {
      this.dragging = true;
      this.last = { x: e.clientX, y: e.clientY };
      return;
    }
    if (e.button !== 0) return;
    const { x, y } = this.gridPos(e);
    if (!this.game.state.grid.inBounds(x, y)) return;

    if (this.tool === 'select') { this.inspect(x, y); return; }
    if (this.inputLocked) { this.hud.status('Input locked: Agentic mode — the AI is in control.'); return; }

    let result;
    if (this.tool === 'worker') result = Actions.placeWorker(this.game, x, y, 'HUMAN');
    else if (this.tool === 'rail') result = Actions.placeRail(this.game, x, y, 'HUMAN');
    else if (this.tool === 'demolish') result = Actions.demolish(this.game, x, y, 'HUMAN');
    else result = Actions.placeBuilding(this.game, this.tool, x, y, 'HUMAN');
    if (result && !result.ok) this.hud.status(result.error);
  }

  inspect(x, y) {
    const { state } = this.game;
    const node = state.nodeAt(x, y);
    if (!node) { this.hud.status(''); return; }
    const name = node instanceof ResourceNode ? RESOURCE_NODES[node.kind].name : node.def.name;
    const inv = Object.entries(node.inventory).map(([r, q]) => `${r}: ${Math.floor(q)}`).join(', ') || 'empty';
    let extra = '';
    if (node instanceof SettlementNode) extra = ` | population ${node.population}`;
    if (node instanceof StorageNode) extra = ` | capacity ${node.invTotal()}/${node.capacity}`;
    if (node instanceof ProductionNode && node.progress > 0) extra = ` | producing (${node.progress} ticks left)`;
    if (node.disabled) extra += ' | ⚠ DISRUPTED';
    this.hud.status(`${name} (#${node.id})${extra}\nInventory: ${inv}`);
  }

  onMove(e) {
    if (this.dragging) {
      this.renderer.camera.x += e.clientX - this.last.x;
      this.renderer.camera.y += e.clientY - this.last.y;
      this.last = { x: e.clientX, y: e.clientY };
      return;
    }
    this.renderer.hover = this.gridPos(e);
  }

  onWheel(e) {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
    const cam = this.renderer.camera;
    const newZoom = Math.max(0.4, Math.min(3.5, cam.zoom * factor));
    const rect = this.canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left, my = e.clientY - rect.top;
    const scale = newZoom / cam.zoom;
    cam.x = mx - (mx - cam.x) * scale;
    cam.y = my - (my - cam.y) * scale;
    cam.zoom = newZoom;
  }
}
