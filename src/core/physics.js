// Collision for walking characters: upright cylinders against boxes, posts, ramps and terrain.
// (Rapier was evaluated; see docs/ARCHITECTURE_REFERENCE.md for why this lighter solver was chosen.)
import { O } from '../world/plan.js';
import { AREA } from '../world/areas.js';
export const STEP = AREA ? .53 : .42, CELL = 4, key = (i, j) => i * 4096 + j;

export class Physics {
  constructor(terrain) { this.terrain = terrain; this.grid = new Map(); this.boxes = []; this.ramps = []; }

  box(x, z, hx, hz, y0, y1, opts = {}) {
    const b = { x, z, hx, hz, y0, y1, on: true, ...opts };
    this.boxes.push(b);
    for (let i = Math.floor((x - hx - 1) / CELL); i <= Math.floor((x + hx + 1) / CELL); i++) for (let j = Math.floor((z - hz - 1) / CELL); j <= Math.floor((z + hz + 1) / CELL); j++) { const k = key(i, j); if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(b); }
    return b;
  }
  post(x, z, r, y0, y1, opts) { return this.box(x, z, r, r, y0, y1, { round: true, ...opts }); }
  ramp(x, z0, hw, len, y0, y1) { this.ramps.push({ x, z0, hw, len, y0, y1 }); }

  /** water too deep to wade, on the maps that have any */
  deep(x, z) { return !!AREA && AREA.depth(x, z, this.terrain) > .95; }

  near(x, z) { return this.grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || []; }

  /** highest thing to stand on that is not above y + step */
  support(x, z, y, step = STEP, r = .16) {
    let h = this.terrain.height(x, z);
    for (const p of this.ramps) if (Math.abs(x - p.x) <= p.hw && z >= p.z0 - .3 && z <= p.z0 + p.len) { const t = Math.max(0, Math.min(1, (z - p.z0) / p.len)); h = Math.max(h, p.y1 + (p.y0 - p.y1) * t); }
    for (const b of this.near(x, z)) if (b.on && !b.camOnly && b.y1 <= y + step && b.y1 > h && Math.abs(x - b.x) < b.hx + r && Math.abs(z - b.z) < b.hz + r) h = b.y1;
    return h;
  }

  /** where someone set down at x, z would stand: the temple floors, a plinth, or the ground */
  floor(x, z) { if (AREA) { let y = this.terrain.height(x, z); for (const d of this.decks ?? []) if (Math.abs(x - d.x) < d.hx && Math.abs(z - d.z) < d.hz) y = Math.max(y, d.y); return this.support(x, z, Math.max(y, .3), .36, 0); } const temple = Math.abs(x) < 17.4 && Math.abs(z) < 17.4 || Math.abs(x - O.x) < 17.4 && Math.abs(z - O.z) < 17.4; return this.support(x, z, temple ? 2.05 : Math.max(.3, this.terrain.height(x, z)), .36, 0); }

  #onRamp(x, z) { return this.ramps.some(p => Math.abs(x - p.x) <= p.hw && z >= p.z0 - .5 && z <= p.z0 + p.len + .2); }

  /** move a body {pos, radius, height}; slides along whatever it meets */
  move(body, dx, dz, step = STEP) {
    const p = body.pos, n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .2)), r = body.radius;
    for (let s = 0; s < n; s++) {
      const ox = p.x, oz = p.z;
      p.x += dx / n; p.z += dz / n;
      const st = this.#onRamp(p.x, p.z) ? .62 : step;
      for (let it = 0; it < 3; it++) {
        let hit = false;
        for (const b of this.near(p.x, p.z)) {
          if (!b.on || b.camOnly || b.y1 <= p.y + st || b.y0 >= p.y + body.height) continue;
          let nx, nz, d;
          if (b.round) { nx = p.x - b.x; nz = p.z - b.z; d = Math.hypot(nx, nz) || 1e-5; const pen = b.hx + r - d; if (pen <= 0) continue; p.x += nx / d * pen; p.z += nz / d * pen; hit = true; continue; }
          const cx = Math.max(b.x - b.hx, Math.min(p.x, b.x + b.hx)), cz = Math.max(b.z - b.hz, Math.min(p.z, b.z + b.hz));
          nx = p.x - cx; nz = p.z - cz; d = Math.hypot(nx, nz);
          if (d >= r) continue;
          if (d > 1e-5) { p.x += nx / d * (r - d); p.z += nz / d * (r - d); }
          else { const px = b.hx + r - Math.abs(p.x - b.x), pz = b.hz + r - Math.abs(p.z - b.z); if (px < pz) p.x += Math.sign(p.x - b.x || 1) * px; else p.z += Math.sign(p.z - b.z || 1) * pz; }
          hit = true;
        }
        if (!hit) break;
      }
      // ground too steep to climb
      const t = this.terrain, h0 = t.height(ox, oz), h1 = t.height(p.x, p.z), run = Math.hypot(p.x - ox, p.z - oz);
      if (AREA && this.deep(p.x, p.z) && p.y < AREA.level(p.x, p.z) + .1 && AREA.depth(p.x, p.z, t) > AREA.depth(ox, oz, t)) { p.x = ox; p.z = oz; continue; }
      if (h1 > p.y - .05 && h1 - h0 > run * 1.05 + .02 && t.slope(p.x, p.z) > .95) { p.x = ox; p.z = oz; }
    }
  }

  /** distance along a ray before it meets a wall or the ground (used by the camera and by sight checks) */
  ray(o, d, max, pad = .18, thin = .5) {
    let best = max;
    const seen = new Set();
    for (let t = 0; t <= max + CELL; t += CELL * .5) for (const b of this.near(o.x + d.x * t, o.z + d.z * t)) {
      if (!b.on || seen.has(b) || Math.min(b.hx, b.hz) < thin && !b.solid) continue;
      seen.add(b);
      let a = 0, c = best;
      for (const [oo, dd, lo, hi] of [[o.x, d.x, b.x - b.hx - pad, b.x + b.hx + pad], [o.y, d.y, b.y0 - pad, b.y1 + pad], [o.z, d.z, b.z - b.hz - pad, b.z + b.hz + pad]]) {
        if (Math.abs(dd) < 1e-6) { if (oo < lo || oo > hi) { a = 1; c = 0; break; } continue; }
        const t1 = (lo - oo) / dd, t2 = (hi - oo) / dd; a = Math.max(a, Math.min(t1, t2)); c = Math.min(c, Math.max(t1, t2));
      }
      if (a <= c && a > 0 && a < best) best = a;
    }
    for (let t = .3; t < best; t += .35) if (o.y + d.y * t < this.terrain.height(o.x + d.x * t, o.z + d.z * t) + pad) { best = Math.max(.2, t - .35); break; }
    return best;
  }
  sees(a, b) { const d = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }, l = Math.hypot(d.x, d.y, d.z); if (l < .5) return true; d.x /= l; d.y /= l; d.z /= l; return this.ray(a, d, l, 0, .3) >= l - .3; }
}
