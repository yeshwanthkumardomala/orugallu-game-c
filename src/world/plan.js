import { PLACES_REAL, metres } from './real.js';
import { AREA } from './areas.js';
// The plan of the city: an eight-sided stone ring with four gates, four royal roads to the temple, and craft quarters between them.
// The real ring is about 1,210 m across; here it is 480 m, so that a walk across takes minutes. Everything is in metres round the central temple.
const S2 = Math.SQRT1_2;
/** on the map of a far place, home is out of reach */
const AWAY = AREA ? 1e6 : 0;
/** true directions, with every distance cut to a fifth */
export const SCALE = 5; const at = id => { const m = metres(PLACES_REAL.find(q => q.id === id)); return { x: Math.round(m.x / SCALE) + AWAY, z: Math.round(m.z / SCALE) + AWAY }; };
/** where the middle of the city lies on the big map, whose zero is the Thousand Pillar Temple */
export const O = at('svayambhu');
export const inCity = (x, z) => !AREA && Math.abs(x - O.x) <= 346 && Math.abs(z - O.z) <= 346;
export const BHADRA = at('bhadrakali'), LAKE = { x: BHADRA.x + 52, z: BHADRA.z + 50, r: 58 };
/** the granite hills of Anumakonda and Orugallu: foot radius, height, flat top. Heights are judged for play, not surveyed */
export const HILLS = [{ ...at('padmakshi'), id: 'padmakshi', r: 46, h: 19, top: 7 }, { ...at('aggalayya'), x: at('aggalayya').x - 14, z: at('aggalayya').z + 12, id: 'aggalayya', r: 24, h: 10, top: 4 }, { ...at('nakkala'), id: 'nakkala', r: 40, h: 14, top: 5 }, { ...at('ursu'), id: 'ursu', r: 42, h: 16, top: 6 }];
export const SIDDHA = at('siddhesvara'), MATTE = at('mattewada');
/** the mud banks that joined the hills into the first fort; the line between them is our guess */
export const BANKS = [[[HILLS[0].x + 30, HILLS[0].z - 24], [HILLS[1].x - 14, HILLS[1].z + 12]], [[HILLS[0].x + 20, HILLS[0].z + 34], [-104, 206], [SIDDHA.x - 18, 208], [SIDDHA.x + 26, 200]]];
/** the village on the road south of the temple: [house, x, z, turn]. Its people and houses are ours */
export const VILLAGE = AREA ? [] : [['h1', -14, 97, Math.PI / 2], ['h2', 19, 106, -Math.PI / 2], ['h1', -16, 112, Math.PI / 2], ['h1', 14, 121, -Math.PI / 2], ['court', -32, 104, Math.PI / 2], ['well', 9.5, 94, 0]];
/** where trouble gathers: the raiders' old camp, robbers on the road, and bands round the lake and the city */
export const CAMPS = AREA ? AREA.camps : [{ id: 'raid', x: -64, z: -62 }, { id: 'road', x: 262, z: 390 }, { id: 'lake', x: LAKE.x + 76, z: LAKE.z + 62 }, { id: 'north', x: O.x + 34, z: O.z - 324 }, { id: 'east', x: O.x + 324, z: O.z + 30 }, { id: 'grain', x: O.x - 156, z: O.z + 168 }];
/** how far out a place is, measured in rings: 240 is the inner face of the stone wall, 259 to 302 the moat */
export const ring = (x, z) => { const a = Math.abs(x), b = Math.abs(z); return Math.max(a, b, 240 + (a + b - 375) * S2); };
/** the west road was built first; the other three are the same, turned. Returns the matching spot beside the west road */
export const toWest = (x, z) => Math.abs(x) >= Math.abs(z) ? x < 0 ? [x, z] : [-x, -z] : z < 0 ? [z, -x] : [-z, x];
export const TURNS = [0, Math.PI, -Math.PI / 2, Math.PI / 2];
export const turn = (x, z, k) => k === 0 ? [x, z] : k === 1 ? [-x, -z] : k === 2 ? [-z, x] : [z, -x];
export const TANK = { x: 126, z: 128, r: 33 };
export const LANES = [], LOTS = [];
const rnd = s => () => ((s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296;
const SIZE = { h1: [9.6, 8.4], h2: [11.8, 9], court: [15.6, 15], weave: [13, 6.4], smith: [8, 6.4], potter: [10.4, 6.4], well: [6, 6], grain: [6.4, 6.4], shrine: [4, 4.4] };
/** ground beside the four roads that already has houses, stores and lanes on it */
const taken = (x, z) => { const [a, b] = toWest(x, z); return Math.abs(b) < 24 && a < -68 || a > -170 && a < -130 && b > 0 && b < 60 || a > -132 && a < -92 && b > -60 && b < 0 || a > -218 && a < -190 && b > 20 && b < 50 || a < -224; };
const QUARTER = [['weave', 'h1', 'h2', 'weave', 'court', 'h1', 'grain'], ['smith', 'h2', 'h1', 'smith', 'court', 'h1', 'h2'], ['potter', 'h1', 'h1', 'potter', 'h2', 'court', 'grain'], ['court', 'h2', 'court', 'h2', 'h1', 'court', 'shrine']];
(() => {
  const r = rnd(1199), hit = (x, z, w, d) => LOTS.some(l => Math.abs(l.x - x) < (l.w + w) / 2 && Math.abs(l.z - z) < (l.d + d) / 2);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const Q = QUARTER[(sx > 0 ? 1 : 0) + (sz > 0 ? 2 : 0)]; let n = 0;
    for (const x of [92, 168]) LANES.push([[sx * x, sz * 26], [sx * x, sz * (x > 100 ? 178 : 212)]]);
    for (const zl of [44, 80, 116, 152, 188]) {
      const far = Math.min(222, 352 - zl); LANES.push([[sx * (zl < 84 ? 82 : 14), sz * zl], [sx * far, sz * zl]]);
      for (const side of [-1, 1]) for (let x = (zl + side * 9 < 88 ? 80 : 18) + r() * 4; x < far;) {
        let k = Q[(n++ + (r() * 3 | 0)) % Q.length]; if (n % 13 === 6) k = 'well'; let [w, d] = SIZE[k]; const cx = x + w / 2, off = 3.4 + d / 2 + r() * .8, X = sx * cx, Z = sz * (zl + side * off), W = 3;
        const bad = [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]].some(([a, b]) => { const u = X + a * w / 2, v = Z + b * d / 2; return taken(u, v) || ring(u, v) > 229 || Math.abs(u) < 78 && Math.abs(v) < 88 || Math.hypot(u - TANK.x, v - TANK.z) < TANK.r + 7 || Math.hypot(u + 156, v - 168) < 13; }) || [92, 168].some(q => Math.abs(cx - q) < w / 2 + 3) || hit(X, Z, w + .6, d + .6);
        if (bad) { x += W; continue; } LOTS.push({ k, x: X, z: Z, w, d, ry: (sz * side > 0) ? Math.PI : 0 }); x += w + 1.6 + r() * 4.5;
      }
    }
  }
})();
const GRID = new Map(); for (const l of LOTS) for (let i = Math.floor((l.x - l.w / 2 - 1) / 8); i <= (l.x + l.w / 2 + 1) / 8; i++) for (let j = Math.floor((l.z - l.d / 2 - 1) / 8); j <= (l.z + l.d / 2 + 1) / 8; j++) { const k = i * 999 + j; if (!GRID.has(k)) GRID.set(k, []); GRID.get(k).push(l); }
export const lotAt = (x, z, m = .6) => GRID.get(Math.floor(x / 8) * 999 + Math.floor(z / 8))?.some(l => Math.abs(x - l.x) < l.w / 2 + m && Math.abs(z - l.z) < l.d / 2 + m) ?? false;
