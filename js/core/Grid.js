// 2D cell grid: terrain, rail overlay, node occupancy, BFS pathfinding.

export class Grid {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.cells = new Array(w * h);
    for (let i = 0; i < w * h; i++) {
      this.cells[i] = { terrain: 'grass', rail: false, nodeId: 0 };
    }
  }

  static generate(w, h, rng) {
    const grid = new Grid(w, h);
    // Water: a few random-walk blobs
    const blobs = 4 + Math.floor(rng.next() * 3);
    for (let b = 0; b < blobs; b++) {
      let x = Math.floor(rng.next() * w);
      let y = Math.floor(rng.next() * h);
      const len = 15 + Math.floor(rng.next() * 25);
      for (let i = 0; i < len; i++) {
        for (let dx = -1; dx <= 1; dx++) for (let dy = 0; dy <= 1; dy++) {
          if (grid.inBounds(x + dx, y + dy)) grid.cell(x + dx, y + dy).terrain = 'water';
        }
        x += Math.floor(rng.next() * 3) - 1;
        y += Math.floor(rng.next() * 3) - 1;
        if (!grid.inBounds(x, y)) break;
      }
    }
    return grid;
  }

  inBounds(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  cell(x, y) { return this.cells[y * this.w + x]; }
  isWalkable(x, y) { return this.inBounds(x, y) && this.cell(x, y).terrain !== 'water'; }
  isFree(x, y) { return this.isWalkable(x, y) && this.cell(x, y).nodeId === 0; }

  // BFS shortest path over walkable cells. Returns array of {x,y} steps
  // (excluding start, including target) or null if unreachable.
  findPath(sx, sy, tx, ty) {
    if (!this.isWalkable(tx, ty)) return null;
    if (sx === tx && sy === ty) return [];
    const w = this.w, h = this.h;
    const prev = new Int32Array(w * h).fill(-1);
    const visited = new Uint8Array(w * h);
    const queue = [sy * w + sx];
    visited[sy * w + sx] = 1;
    const target = ty * w + tx;
    const dirs = [1, -1, w, -w];
    let head = 0;
    while (head < queue.length) {
      const cur = queue[head++];
      if (cur === target) {
        const path = [];
        let node = target;
        while (node !== sy * w + sx) {
          path.push({ x: node % w, y: Math.floor(node / w) });
          node = prev[node];
        }
        return path.reverse();
      }
      const cx = cur % w, cy = Math.floor(cur / w);
      for (const d of dirs) {
        const nx = cx + (d === 1 ? 1 : d === -1 ? -1 : 0);
        const ny = cy + (d === w ? 1 : d === -w ? -1 : 0);
        const n = ny * w + nx;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || visited[n]) continue;
        if (this.cells[n].terrain === 'water') continue;
        visited[n] = 1;
        prev[n] = cur;
        queue.push(n);
      }
    }
    return null;
  }

  serialize() {
    return {
      w: this.w, h: this.h,
      cells: this.cells.map(c => [c.terrain === 'water' ? 1 : 0, c.rail ? 1 : 0, c.nodeId]),
    };
  }

  static deserialize(data) {
    const grid = new Grid(data.w, data.h);
    data.cells.forEach(([water, rail, nodeId], i) => {
      grid.cells[i].terrain = water ? 'water' : 'grass';
      grid.cells[i].rail = !!rail;
      grid.cells[i].nodeId = nodeId;
    });
    return grid;
  }
}
