// The lie of the land: flat courts and paths, rolling laterite country, boulder hills closing the horizon.
import * as THREE from 'three';
import { FORT } from '../core/place.js';
import { ring, toWest, turn, TANK, LANES, lotAt } from './plan.js';

const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (h2(i, j) * (1 - a) + h2(i + 1, j) * a) * (1 - b) + (h2(i, j + 1) * (1 - a) + h2(i + 1, j + 1) * a) * b;
}
export const fbm = (x, y) => noise(x, y) * .53 + noise(x * 2.1 + 5, y * 2.1) * .29 + noise(x * 4.3, y * 4.3 + 9) * .18;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const boxDist = (x, z, x0, x1, z0, z1) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
function segDist(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
}

export const BOUNDS = FORT ? { x0: -345, x1: 345, z0: -345, z1: 345 } : { x0: -118, x1: 86, z0: -102, z1: 104 };
export const RAID = [-64, -62];
export const WELL = [28, 42];
const ARM = [[[-345, 0], [-300, 0], [-240, 0], [-72, 0], [-17, 0]], [[-231, -120], [-231, 0], [-231, 120]], [[-150, 0], [-150, 58]], [[-112, 0], [-112, -56]]];
export const PATHS = FORT ? [...[0, 1, 2, 3].flatMap(k => ARM.map(p => p.map(q => turn(q[0], q[1], k)))), ...LANES] : [
  [[-66, 38], [-56, 37], [-44, 36], [-34, 36], [-20, 34], [-8, 29], [0, 28]],
  [[0, 20], [0, 33]], [[0, 52], [0, 62], [0, 82], [4, 104]], [[-62, 40], [-60, 48], [-58, 60], [-40, 74], [-10, 82], [0, 82]],
  [[-44, 36], [-50, 24], [-52, 6], [-48, -14], [-55, -32], [-57, -44], [-60, -56]], [[8, 30], [20, 34]],
];
export function pathDist(x, z) {
  let d = 1e9;
  for (const p of PATHS) for (let i = 0; i < p.length - 1; i++) d = Math.min(d, segDist(x, z, p[i], p[i + 1]));
  return d;
}
/** ground already taken by buildings, walls, water or court */
export function built(x, z, near = 0) {
  if (!FORT) return false;
const d = ring(x, z), [u, v] = toWest(x, z); if (d > 312) return false; if (d > 233 || Math.hypot(x - TANK.x, z - TANK.z) < TANK.r + 4) return true;
  return Math.abs(v) < 20 && u < -70 || !near && Math.abs(x) < 69 && Math.abs(z) < 78 || near && (Math.abs(x) < 3.4 && Math.abs(z) < 82 || Math.abs(z) < 3.4 && Math.abs(x) < 73) || u > -166 && u < -134 && v > 0 && v < 56 || u > -128 && u < -96 && v > -56 && v < 0 || u > -214 && u < -193 && v > 24 && v < 46 || lotAt(x, z);
}
function fortHeight(x, z) {
  const D = ring(x, z), [, v] = toWest(x, z), inMoat = (1 - ss(300.5, 303.5, D)) * ss(257.5, 260.5, D) * ss(3.4, 4.0, Math.abs(v)), out = ss(246, 262, D), way = ss(4, 14, pathDist(x, z)), e = Math.max((D - 318) / 27, 0);
  const t = Math.hypot(x - TANK.x, z - TANK.z), pond = (1 - ss(TANK.r - 3, TANK.r, t)) * ss(0, 1, Math.max(Math.abs(x - TANK.x) - 2.4, TANK.z + 13 - z)) * 3;
  return (noise(x * .7, z * .7) - .5) * .05 + (fbm(x * .05 + 3, z * .05) - .45) * 1.1 * way * out * (inMoat ? 0 : 1) + Math.min(e, 1.2) ** 1.7 * (2.4 + fbm(x * .05, z * .05) * 4) * way - inMoat * 3.3 - pond;
}
function rawHeight(x, z) {
  if (FORT) return fortHeight(x, z);
  let free = ss(1.5, 16, boxDist(x, z, -41.5, 41.5, -35.5, 63.5));          // temple compound
  free *= ss(12, 26, Math.hypot(x + 64, z - 40)) * ss(15, 27, Math.hypot(x + 59, z - 62)) * ss(19, 32, Math.hypot(x - 4, z - 74)); // camp, huts
  free *= ss(16, 30, Math.hypot(x - RAID[0], z - RAID[1]));
  const roll = (fbm(x * .028 + 3, z * .028) - .42) * 7 + (fbm(x * .11, z * .11 + 7) - .5) * .9;
  const path = ss(2.5, 9, pathDist(x, z));
  const edge = Math.max((x - 52) / 34, (-86 - x) / 32, (-72 - z) / 30, (z - 78) / 26, 0);
  const south = 1 - ss(12, 4, Math.abs(x - 3)) * (z > 70 ? .85 : 0);
  const base = roll * (.25 + .75 * path) + Math.min(edge, 1.3) ** 1.6 * (3.6 + fbm(x * .05, z * .05) * 5) * south;
  return base * free + (noise(x * .7, z * .7) - .5) * .05;
}

export class Terrain {
  constructor() {
    const { x0, x1, z0, z1 } = BOUNDS;
    this.w = x1 - x0 + 41; this.h = z1 - z0 + 41; this.x0 = x0 - 20; this.z0 = z0 - 20;
    this.H = new Float32Array(this.w * this.h);
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) this.H[j * this.w + i] = rawHeight(this.x0 + i, this.z0 + j);
  }

  /** visible ground, bilinear */
  surface(x, z) {
    const fx = Math.min(this.w - 1.001, Math.max(0, x - this.x0)), fz = Math.min(this.h - 1.001, Math.max(0, z - this.z0)), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * this.w + i, H = this.H;
    return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + this.w] * (1 - u) + H[k + this.w + 1] * u) * v;
  }

  /** walking height: ground, or the steps of the stepwell */
  height(x, z) {
    if (FORT) return this.surface(x, z);
    const d = Math.max(Math.abs(x - WELL[0]), Math.abs(z - WELL[1]));
    if (d < 7.2) return .18 - Math.min(6, Math.floor((7.2 - d) / .62)) * .42;
    return this.surface(x, z);
  }

  slope(x, z) { const e = .7; return Math.hypot(this.surface(x + e, z) - this.surface(x - e, z), this.surface(x, z + e) - this.surface(x, z - e)) / (2 * e); }

  /** r trodden, g grass, b litter */
  cover(x, z) {
    if (FORT) { const D = ring(x, z), [u, v] = toWest(x, z), st = 1 - ss(16, 26, Math.abs(v) + (u > -72 || u < -238 ? 40 : 0)), court = 1 - ss(0, 5, boxDist(x, z, -64, 64, -73, 73)), w = Math.max(1 - ss(2.5, 6, pathDist(x, z) + (noise(x * .5, z * .5) - .5) * 2), st * .85, court * .55, built(x, z) ? .7 : 0, D < 238 ? .42 : 0), n = fbm(x * .05 + 11, z * .05 + 4); return [w, Math.max(0, ss(.32, .6, n) * (1 - w * 1.15)), ss(.55, .75, fbm(x * .07, z * .07 + 30)) * (1 - w)]; }
    const inCourt = 1 - ss(0, 4, boxDist(x, z, -39, 39, -33, 61)), p = 1 - ss(1.2, 4.2, pathDist(x, z) + (noise(x * .5, z * .5) - .5) * 2);
    const camp = Math.max(1 - ss(9, 17, Math.hypot(x + 64, z - 40)), 1 - ss(8, 15, Math.hypot(x + 60, z - 50)), 1 - ss(9, 16, Math.hypot(x - RAID[0], z - RAID[1])), 1 - ss(4, 9, Math.hypot(x + 58, z - 69)), 1 - ss(4, 9, Math.hypot(x - 16, z - 73)));
    const worn = Math.max(p, camp * .85, inCourt * .62), n = fbm(x * .05 + 11, z * .05 + 4);
    return [worn, Math.max(0, ss(.34, .62, n) * (1 - worn * 1.25)), ss(.52, .72, fbm(x * .07, z * .07 + 30)) * (1 - worn)];
  }

  mesh(material) {
    const step = FORT ? 3 : 2, nx = Math.floor((this.w - 1) / step), nz = Math.floor((this.h - 1) / step), P = [], N = [], C = [], I = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = this.x0 + i * step, z = this.z0 + j * step;
      P.push(x, this.surface(x, z), z);
      const n = new THREE.Vector3(this.surface(x - 1, z) - this.surface(x + 1, z), 2, this.surface(x, z - 1) - this.surface(x, z + 1)).normalize();
      N.push(n.x, n.y, n.z); C.push(...this.cover(x, z));
      if (i < nx && j < nz) {
        const cx = x + 1, cz = z + 1;
        if (!FORT && Math.max(Math.abs(cx - WELL[0]), Math.abs(cz - WELL[1])) < 7) continue;
        const a = j * (nx + 1) + i, b = a + nx + 1; I.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    const m = new THREE.Mesh(g, material); m.receiveShadow = true; m.name = 'ground';
    return m;
  }
}
