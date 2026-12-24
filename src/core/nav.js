// Grid pathfinding (A*, one-metre cells) built from the same colliders the characters use.
import { BOUNDS } from '../world/terrain.js';
import { O } from '../world/plan.js';
import { AREA } from '../world/areas.js';
const W = BOUNDS.x1 - BOUNDS.x0, H = BOUNDS.z1 - BOUNDS.z0;

export class Nav {
  constructor(physics) { this.ph = physics; this.h = new Float32Array(W * H); this.free = new Uint8Array(W * H); this.build(); }

  build(x0 = 0, z0 = 0, x1 = W, z1 = H) {
    const ph = this.ph; if (!this.busy) { const B = this.busy = new Uint8Array(W * H); for (const b of ph.boxes) for (let j = Math.max(0, Math.floor(b.z - b.hz - 1.2 - BOUNDS.z0)); j <= Math.min(H - 1, b.z + b.hz + 1.2 - BOUNDS.z0); j++) for (let i = Math.max(0, Math.floor(b.x - b.hx - 1.2 - BOUNDS.x0)); i <= Math.min(W - 1, b.x + b.hx + 1.2 - BOUNDS.x0); i++) B[j * W + i] = 1; }
    for (let j = Math.max(0, z0); j < Math.min(H, z1); j++) for (let i = Math.max(0, x0); i < Math.min(W, x1); i++) {
      const x = BOUNDS.x0 + i + .5, z = BOUNDS.z0 + j + .5, k = j * W + i;
      let y = ph.terrain.height(x, z); if (!this.busy[k] && x0 === 0 && z0 === 0 && x1 === W) { this.h[k] = y; this.free[k] = ph.terrain.slope(x, z) < .9 && !ph.deep(x, z) ? 1 : 0; continue; }
      for (let n = 0; n < 6; n++) { const q = ph.support(x, z, y, .5, 0); if (q <= y + .001) break; y = q; }
      const court0 = !AREA, cx = x > 200 ? x - O.x : x, cz = x > 200 ? z - O.z : z, court = court0 && Math.abs(cx) < 17 && Math.abs(cz) < 17; // platform and hall floors are reached by the stairs
      if (court) { y = Math.max(y, ph.support(x, z, 1.2, .3, 0)); if (Math.abs(cx) < 7.4 && Math.abs(cz) < 7.4 || Math.abs(cx) < 4.7 && cz > 7 && cz < 12) y = Math.max(y, ph.support(x, z, 2, .3, 0)); }
      if (AREA) for (const d of ph.decks ?? []) if (Math.abs(x - d.x) < d.hx && Math.abs(z - d.z) < d.hz) y = Math.max(y, ph.support(x, z, d.y, .3, 0));
      this.h[k] = y;
      this.free[k] = ph.terrain.slope(x, z) < .9 && !ph.deep(x, z) && !ph.near(x, z).some(b => b.on && !b.camOnly && b.y1 > y + .45 && b.y0 < y + 1.5 && Math.abs(x - b.x) < b.hx + .38 && Math.abs(z - b.z) < b.hz + .38) ? 1 : 0;
    }
  }
  cell(x, z) { return Math.max(0, Math.min(H - 1, Math.floor(z - BOUNDS.z0))) * W + Math.max(0, Math.min(W - 1, Math.floor(x - BOUNDS.x0))); }
  at(k) { return { x: BOUNDS.x0 + k % W + .5, z: BOUNDS.z0 + ((k / W) | 0) + .5 }; }
  nearestFree(x, z) {
    let best = -1, bd = 1e9; const c = this.cell(x, z), ci = c % W, cj = (c / W) | 0;
    if (this.free[c]) return c;
    for (let r = 1; r < 6 && best < 0; r++) for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) { if (i < 0 || j < 0 || i >= W || j >= H) continue; const k = j * W + i, d = (i - ci) ** 2 + (j - cj) ** 2; if (this.free[k] && d < bd) { bd = d; best = k; } }
    return best;
  }

  path(from, to, limit = 9000) {
    const s = this.nearestFree(from.x, from.z), t = this.nearestFree(to.x, to.z);
    if (s < 0 || t < 0) return null;
    const g = new Map([[s, 0]]), prev = new Map(), open = [[0, s]], tx = t % W, tz = (t / W) | 0, closed = new Set();
    const push = e => { open.push(e); let i = open.length - 1; while (i) { const p = (i - 1) >> 1; if (open[p][0] <= open[i][0]) break; [open[p], open[i]] = [open[i], open[p]]; i = p; } };
    const pop = () => { const r = open[0], l = open.pop(); if (open.length) { open[0] = l; let i = 0; for (;;) { let m = i, a = 2 * i + 1; if (a < open.length && open[a][0] < open[m][0]) m = a; if (a + 1 < open.length && open[a + 1][0] < open[m][0]) m = a + 1; if (m === i) break; [open[m], open[i]] = [open[i], open[m]]; i = m; } } return r; };
    while (open.length && limit--) {
      const [, k] = pop();
      if (k === t) { const out = []; for (let c = t; c !== undefined; c = prev.get(c)) out.push({ x: BOUNDS.x0 + c % W + .5, z: BOUNDS.z0 + ((c / W) | 0) + .5 }); out.reverse(); out.shift(); if (!out.length) return [{ x: to.x, z: to.z }]; out[out.length - 1] = { x: to.x, z: to.z }; return this.smooth(from, out); }
      if (closed.has(k)) continue; closed.add(k);
      const x = k % W, z = (k / W) | 0;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dz) continue; const nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
        const n = nz * W + nx; if (!this.free[n] || Math.abs(this.h[n] - this.h[k]) > (AREA ? .85 : .75)) continue;
        if (dx && dz && (!this.free[z * W + nx] || !this.free[nz * W + x])) continue;
        const c = g.get(k) + (dx && dz ? 1.414 : 1);
        if (c < (g.get(n) ?? 1e9)) { g.set(n, c); prev.set(n, k); push([c + Math.hypot(nx - tx, nz - tz), n]); }
      }
    }
    return null;
  }
  clear(a, b) { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / .4); let y = this.h[this.cell(a.x, a.z)]; for (let i = 1; i <= n; i++) { const c = this.cell(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n); if (!this.free[c] || Math.abs(this.h[c] - y) > (AREA ? .7 : .55)) return false; y = this.h[c]; } return true; }
  smooth(from, p) { const out = []; let a = from, i = 0; while (i < p.length) { let j = Math.min(p.length - 1, i + 14); while (j > i && !this.clear(a, p[j])) j--; out.push(p[j]); a = p[j]; i = j + 1; } return out; }
}
