// The lie of the land: flat courts and paths, rolling laterite country, boulder hills closing the horizon.
import * as THREE from 'three';
import { AREA } from './areas.js';
import { noise, fbm, ss } from './noise.js';
import { ring, toWest, turn, TANK, LANES, lotAt, O, inCity, LAKE, BHADRA, CAMPS, HILLS, BANKS, SIDDHA, MATTE, VILLAGE } from './plan.js';

export { noise, fbm };
const boxDist = (x, z, x0, x1, z0, z1) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
function segDist(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
}

export const BOUNDS = AREA?.bounds ?? { x0: -520, x1: O.x + 370, z0: -200, z1: O.z + 370 };
export const RAID = [-64, -62];
export const WELL = AREA ? [1e6, 1e6] : [28, 42];
const ARM = [[[-345, 0], [-300, 0], [-240, 0], [-72, 0], [-17, 0]], [[-231, -120], [-231, 0], [-231, 120]], [[-150, 0], [-150, 58]], [[-112, 0], [-112, -56]]];
const CITY = [...[0, 1, 2, 3].flatMap(k => ARM.map(p => p.map(q => turn(q[0], q[1], k)))), ...LANES].map(p => p.map(q => [q[0] + O.x, q[1] + O.z]));
/** the old temple road: Anumakonda, past the lake, by Mattewada to the north gate of the fort, with branches */
export const ROAD = [[0, 82], [28, 92], [72, 130], [104, 196], [122, 284], [214, 372], [336, 486], [MATTE.x - 6, MATTE.z], [560, 650], [720, 676], [O.x, O.z - 352]];
const [H0, H1, H2, H3] = HILLS, WEST = [[336, 486], [388, 640], [430, 820], [468, 980], [O.x - 346, O.z]];
const LOOP = Array.from({ length: 25 }, (_, i) => [LAKE.x + Math.cos(i / 24 * 6.2832) * (LAKE.r + 13), LAKE.z + Math.sin(i / 24 * 6.2832) * (LAKE.r + 13)]);
const HOME = AREA ? [] : [
  [[-66, 38], [-56, 37], [-44, 36], [-34, 36], [-20, 34], [-8, 29], [0, 28]],
  [[0, 20], [0, 33]], [[0, 52], [0, 62], [0, 82], [4, 104]], [[-62, 40], [-60, 48], [-58, 60], [-40, 74], [-10, 82], [0, 82]],
  ROAD, WEST, LOOP, [[104, 196], [140, 214], [BHADRA.x, BHADRA.z + 14]], [[4, 104], [-14, 128], [SIDDHA.x, 156], [SIDDHA.x + 10, SIDDHA.z + 8]], [[-14, 128], [-70, 132], [H0.x + 40, H0.z + 6], [H0.x + 10, H0.z + 2]], [[-70, 132], [H1.x + 8, H1.z + 14]],
  [[-66, 38], [-150, 30], [-280, 40], [H2.x + 46, H2.z + 14], [H2.x + 6, H2.z + 4]], [[430, 820], [300, 850], [H3.x + 46, H3.z + 6], [H3.x + 6, H3.z + 2]], [[214, 372], [CAMPS[1].x, CAMPS[1].z]], [[LAKE.x + 60, LAKE.z + 40], [CAMPS[2].x, CAMPS[2].z]], [[O.x + 14, O.z - 340], [CAMPS[3].x, CAMPS[3].z]],
  [[-44, 36], [-50, 24], [-52, 6], [-48, -14], [-55, -32], [-57, -44], [-60, -56]], [[8, 30], [20, 34]],
];
export const PATHS = AREA?.paths ?? [...HOME, ...CITY];
// each stretch of path is filed under the squares it passes, so that asking for the nearest one stays quick on the big map
const SQ = 24, near = new Map(); for (const p of PATHS) for (let i = 0; i < p.length - 1; i++) { const [a, b] = [p[i], p[i + 1]]; for (let u = Math.floor((Math.min(a[0], b[0]) - 34) / SQ); u <= (Math.max(a[0], b[0]) + 34) / SQ; u++) for (let v = Math.floor((Math.min(a[1], b[1]) - 34) / SQ); v <= (Math.max(a[1], b[1]) + 34) / SQ; v++) { const k = u * 4096 + v; if (!near.has(k)) near.set(k, []); near.get(k).push([a, b]); } }
export function pathDist(x, z) {
  let d = 34; const L = near.get(Math.floor(x / SQ) * 4096 + Math.floor(z / SQ)); if (L) for (const [a, b] of L) d = Math.min(d, segDist(x, z, a, b)); return d;
}
/** ground already taken by buildings, walls, water or court */
export function built(x, z, near = 0) {
  if (AREA) return AREA.wet(x, z) || AREA.built(x, z, near ? 0 : 2);
  if (!inCity(x, z)) return false; x -= O.x; z -= O.z;
const d = ring(x, z), [u, v] = toWest(x, z); if (d > 312) return false; if (d > 233 || Math.hypot(x - TANK.x, z - TANK.z) < TANK.r + 4) return true;
  return Math.abs(v) < 20 && u < -70 || !near && Math.abs(x) < 69 && Math.abs(z) < 78 || near && (Math.abs(x) < 3.4 && Math.abs(z) < 82 || Math.abs(z) < 3.4 && Math.abs(x) < 73) || u > -166 && u < -134 && v > 0 && v < 56 || u > -128 && u < -96 && v > -56 && v < 0 || u > -214 && u < -193 && v > 24 && v < 46 || lotAt(x, z);
}
const flat = (x, z) => Math.min(ss(7, 16, boxDist(x, z, -32, 20, 92, 124)), ss(10, 20, Math.min(...CAMPS.map(c => Math.hypot(x - c.x, z - c.z)))), ss(15, 26, Math.hypot(x - BHADRA.x, z - BHADRA.z)), ss(9, 18, Math.hypot(x - SIDDHA.x, z - SIDDHA.z)), ss(18, 30, Math.hypot(x - MATTE.x, z - MATTE.z)));
/** a granite dome with a level top; the last few metres carry the shrine or the inscribed rock */
const hill = (x, z) => { let y = 0; for (const q of HILLS) { const d = Math.hypot(x - q.x, z - q.z); if (d < q.r) y = Math.max(y, (1 - ss(q.top, q.r, d)) * q.h + (fbm(x * .16, z * .16) - .5) * 1.6 * ss(q.top, q.top + 6, d) * ss(q.r, q.r - 8, d)); } return y; };
const bank = (x, z) => { let d = 9; for (const p of BANKS) for (let i = 0; i < p.length - 1; i++) d = Math.min(d, segDist(x, z, p[i], p[i + 1])); return (1 - ss(1.2, 6, d)) * 3.6 * ss(4, 7, pathDist(x, z)); };
/** open country: gentle ground, the hills, the lake, and higher land only at the very edge of the map */
function country(x, z) {
  const way = ss(2.5, 11, pathDist(x, z)), f = flat(x, z), d = Math.hypot(x - LAKE.x, z - LAKE.z), shore = ss(LAKE.r + 1, LAKE.r + 24, d), B = BOUNDS, e = Math.max((B.x0 + 40 - x) / 34, (x - B.x1 + 22) / 22, (z - B.z1 + 22) / 22, (-72 - z) / 32 * ss(-140, -100, x) * (1 - ss(70, 130, x)), (B.z0 + 40 - z) / 34, 0);
  const roll = (fbm(x * .028 + 3, z * .028) - .42) * 7 + (fbm(x * .11, z * .11 + 7) - .5) * .9;
  return roll * (.18 + .82 * way) * f * shore + Math.min(e, 1.3) ** 1.6 * (3.6 + fbm(x * .05, z * .05) * 5) + hill(x, z) + bank(x, z) - (1 - ss(LAKE.r - 9, LAKE.r, d)) * 3.4 + (noise(x * .7, z * .7) - .5) * .05;
}
function fortHeight(wx, wz) {
  const x = wx - O.x, z = wz - O.z, rim = ss(0, 26, 346 - Math.max(Math.abs(x), Math.abs(z)));
  const D = ring(x, z), [, v] = toWest(x, z), inMoat = (1 - ss(300.5, 303.5, D)) * ss(257.5, 260.5, D) * ss(3.4, 4.0, Math.abs(v)), out = ss(246, 262, D), way = ss(4, 14, pathDist(wx, wz)) * flat(wx, wz);
  const t = Math.hypot(x - TANK.x, z - TANK.z), pond = (1 - ss(TANK.r - 3, TANK.r, t)) * ss(0, 1, Math.max(Math.abs(x - TANK.x) - 2.4, TANK.z + 13 - z)) * 3;
  const y = (noise(x * .7, z * .7) - .5) * .05 + (fbm(x * .05 + 3, z * .05) - .45) * 1.1 * way * out * (inMoat ? 0 : 1) - inMoat * 3.3 - pond; return rim < 1 ? y * rim + country(wx, wz) * (1 - rim) : y;
}
function rawHeight(x, z) {
  if (AREA) return AREA.height(x, z, { fbm, noise, ss, pathDist, segDist });
  if (inCity(x, z)) return fortHeight(x, z); let y = country(x, z); if (x < -130 || x > 110 || z < -130 || z > 124) return y;
  let free = ss(1.5, 16, boxDist(x, z, -41.5, 41.5, -35.5, 63.5));          // temple compound
  free *= ss(12, 26, Math.hypot(x + 64, z - 40)) * ss(15, 27, Math.hypot(x + 59, z - 62)) * ss(19, 32, Math.hypot(x - 4, z - 74)); // camp, huts
  return y * free + (noise(x * .7, z * .7) - .5) * .05 * (1 - free);
}
/** ground that needs every metre measured: the temple with its village, and the city */
const core = (x, z) => AREA ? AREA.fine(x, z) : x > -132 && x < 112 && z > -132 && z < 126 || inCity(x, z);

export class Terrain {
  constructor() {
    const { x0, x1, z0, z1 } = BOUNDS;
    this.w = x1 - x0 + 41; this.h = z1 - z0 + 41; this.x0 = x0 - 20; this.z0 = z0 - 20;
    this.H = new Float32Array(this.w * this.h);
    const H = this.H, w = this.w, h = this.h, S = 3, put = (i, j) => { H[j * w + i] = rawHeight(this.x0 + i, this.z0 + j); };
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (i % S === 0 && j % S === 0 || i >= w - S || j >= h - S || core(this.x0 + i, this.z0 + j)) put(i, j);
    for (let j = 0; j < h - S; j++) for (let i = 0; i < w - S; i++) { if (i % S === 0 && j % S === 0 || core(this.x0 + i, this.z0 + j)) continue; const a = i - i % S, b = j - j % S, u = i % S / S, v = j % S / S, k = b * w + a; H[j * w + i] = (H[k] * (1 - u) + H[k + S] * u) * (1 - v) + (H[k + S * w] * (1 - u) + H[k + S * w + S] * u) * v; }
  }

  /** visible ground, bilinear */
  surface(x, z) {
    const fx = Math.min(this.w - 1.001, Math.max(0, x - this.x0)), fz = Math.min(this.h - 1.001, Math.max(0, z - this.z0)), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * this.w + i, H = this.H;
    return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + this.w] * (1 - u) + H[k + this.w + 1] * u) * v;
  }

  /** walking height: ground, or the steps of the stepwell */
  height(x, z) {
    const d = Math.max(Math.abs(x - WELL[0]), Math.abs(z - WELL[1]));
    if (d < 7.2) return .18 - Math.min(6, Math.floor((7.2 - d) / .62)) * .42;
    return this.surface(x, z);
  }

  slope(x, z) { const e = .7; return Math.hypot(this.surface(x + e, z) - this.surface(x - e, z), this.surface(x, z + e) - this.surface(x, z - e)) / (2 * e); }

  /** r trodden, g grass, b litter */
  cover(x, z) {
    if (AREA) return AREA.cover(x, z, { fbm, noise, ss, pathDist }, this);
    if (inCity(x, z)) { const X = x, Z = z; x -= O.x; z -= O.z; const D = ring(x, z), [u, v] = toWest(x, z), st = 1 - ss(16, 26, Math.abs(v) + (u > -72 || u < -238 ? 40 : 0)), court = 1 - ss(0, 5, boxDist(x, z, -64, 64, -73, 73)), w = Math.max(1 - ss(2.5, 6, pathDist(X, Z) + (noise(x * .5, z * .5) - .5) * 2), st * .85, court * .55, built(X, Z) ? .7 : 0, D < 238 ? .42 : 0), n = fbm(x * .05 + 11, z * .05 + 4); return [w, Math.max(0, ss(.32, .6, n) * (1 - w * 1.15)), ss(.55, .75, fbm(x * .07, z * .07 + 30)) * (1 - w)]; }
    const inCourt = 1 - ss(0, 4, boxDist(x, z, -39, 39, -33, 61)), p = 1 - ss(1.2, 4.2, pathDist(x, z) + (noise(x * .5, z * .5) - .5) * 2);
    const camp = Math.max(1 - ss(9, 17, Math.hypot(x + 64, z - 40)), 1 - ss(8, 15, Math.hypot(x + 60, z - 50)), 1 - ss(9, 16, Math.hypot(x - RAID[0], z - RAID[1])), 1 - ss(4, 9, Math.hypot(x + 58, z - 69)), 1 - ss(4, 9, Math.hypot(x - 16, z - 73)), ...CAMPS.map(c => 1 - ss(8, 15, Math.hypot(x - c.x, z - c.z))), 1 - ss(9, 17, Math.hypot(x - BHADRA.x, z - BHADRA.z)));
    const wild = ss(0, 30, boxDist(x, z, -92, 62, -90, 100)), rock = Math.max(...HILLS.map(q => 1 - ss(q.r * .55, q.r, Math.hypot(x - q.x, z - q.z)))), worn = Math.max(p, camp * .85, inCourt * .62, wild * .48), n = fbm(x * .05 + 11, z * .05 + 4) + wild * .13;
    return [worn, Math.max(0, Math.max(ss(.34, .62, n), .62 * (1 - inCourt)) * (1 - worn * (1.25 - wild * .7)) * (1 - rock * .45)), ss(.52, .72, fbm(x * .07, z * .07 + 30)) * (1 - worn)];
  }

  /** the ground in squares of 56 m: fine near buildings and roads, coarse in open country. Each square hangs a short skirt so that no gap shows between the two */
  mesh(material) {
    // what covers the ground goes into a picture two metres to a point: blended between points it has no corners, as colours on triangles do
    const Q = 56, out = new THREE.Group(), cw = Math.ceil(this.w / 2) + 30, ch = Math.ceil(this.h / 2) + 30, D = new Uint8Array(cw * ch * 4); out.name = 'ground';
    for (let z0 = this.z0; z0 < this.z0 + this.h - 1; z0 += Q) for (let x0 = this.x0; x0 < this.x0 + this.w - 1; x0 += Q) {
      const cx = x0 + Q / 2, cz = z0 + Q / 2, fine = [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]].some(([a, b]) => core(cx + a * Q / 2, cz + b * Q / 2)) || pathDist(cx, cz) < 33 || HILLS.some(q => Math.hypot(q.x - cx, q.z - cz) < q.r + 30) || Math.hypot(cx - LAKE.x, cz - LAKE.z) < LAKE.r + 40 || !!AREA?.near(cx, cz), st = fine ? 2 : 4, n = Q / st, P = [], N = [], C = [], I = [], E = [];
      const put = (x, z, drop) => { const v = V3.set(this.surface(x - 1, z) - this.surface(x + 1, z), 2, this.surface(x, z - 1) - this.surface(x, z + 1)).normalize(); P.push(x, this.surface(x, z) - drop, z); N.push(v.x, v.y, v.z); const c = this.cover(x, z); C.push(...c); if (!drop) { const o = (Math.round((z - this.z0) / 2) * cw + Math.round((x - this.x0) / 2)) * 4; for (let i = 0; i < 3; i++) D[o + i] = Math.max(0, Math.min(255, c[i] * 255)); D[o + 3] = 255; } };
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = x0 + i * st, z = z0 + j * st; put(x, z, 0); if (i < n && j < n) { if (Math.max(Math.abs(x + 1 - WELL[0]), Math.abs(z + 1 - WELL[1])) < 7) continue; const a = j * (n + 1) + i, b = a + n + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } }
      for (let i = 0; i < n; i++) E.push([i, 0]); for (let j = 0; j < n; j++) E.push([n, j]); for (let i = n; i > 0; i--) E.push([i, n]); for (let j = n; j > 0; j--) E.push([0, j]);
      const s0 = P.length / 3; for (const [i, j] of E) put(x0 + i * st, z0 + j * st, 1.4); E.forEach(([i, j], k) => { const m = (k + 1) % E.length, a = j * (n + 1) + i, b = E[m][1] * (n + 1) + E[m][0]; I.push(a, b, s0 + k, b, s0 + m, s0 + k); });
      if (st === 4) { const X = (x0 - this.x0) / 2, Z0 = (z0 - this.z0) / 2, at = (i, j) => ((Z0 + j) * cw + X + i) * 4; for (let j = 0; j <= 28; j++) for (let i = 0; i <= 28; i++) { if (!(i & 1 || j & 1)) continue; const o = at(i, j); if (D[o + 3] === 255) continue; const a = at(i & ~1, j & ~1), b = at(i + (i & 1), j & ~1), c = at(i & ~1, j + (j & 1)), d = at(i + (i & 1), j + (j & 1)); for (let q = 0; q < 3; q++) D[o + q] = (D[a + q] + D[b + q] + D[c + q] + D[d + q]) / 4; D[o + 3] = 254; } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
      const m = new THREE.Mesh(g, material); m.receiveShadow = true; m.name = 'ground'; m.userData.at = [cx, cz]; out.add(m);
    }
    { const u = material.userData.cover, t = new THREE.DataTexture(D, cw, ch); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; u.map.value = t; u.box.value.set(this.x0 - 1, this.z0 - 1, 1 / (cw * 2), 1 / (ch * 2)); }
    return out;
  }
}
const V3 = new THREE.Vector3();
