// The far places of the Kakatiya country, each a map of its own: Ramappa with its lake, Ghanpur, Laknavaram and Pakhal.
// Directions between a temple and its lake are true and distances are cut to a fifth, as at home. The shapes of the shores and hills are our reading, not a survey.
import { AREA_ID } from '../core/place.js';
import { fbm, noise, ss } from './noise.js';

const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const boxD = (x, z, b) => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3]));

class Area {
  constructor(d) { Object.assign(this, { camps: [], hills: [], flats: [], fields: [], sights: [], goto: {}, people: [], animals: [], rocky: [], open: .34, trees: 4.5, palms: .2, lush: 0 }, d); }
  // ---------------------------------------------------------------- water
  /** 0 in the middle of the lake, 1 at the shore */
  q(x, z) { const l = this.lake; if (!l) return 9; const u = Math.abs((x - l.x) / l.rx), v = Math.abs((z - l.z) / l.rz), k = this.dam ? ss(this.dam.z + 14, this.dam.z + 80, z) : 1; return Math.cbrt(u * u * u + v * v * v) + (fbm(x * .016 + l.x, z * .016) - .45) * .62 * k; }
  isle(x, z) { let y = 0; for (const i of this.lake?.isles ?? []) { const d = Math.hypot(x - i[0], z - i[1]) + (noise(x * .13, z * .13) - .5) * i[2] * .5; if (d < i[2] * 1.7) y = Math.max(y, (1 - ss(i[2] * .25, i[2] * 1.7, d)) * i[3]); } return y; }
  level() { return this.lake ? this.lake.level : -99; }
  /** metres of water over the ground, or -9 on dry land */
  depth(x, z, t) { return this.lake && this.q(x, z) < 1.12 ? this.lake.level - t.surface(x, z) : -9; }
  wet(x, z, m = 0) { return !!this.lake && this.q(x, z) < .97 + m / Math.min(this.lake.rx, this.lake.rz) && this.isle(x, z) < this.lake.deep + .5; }
  // ---------------------------------------------------------------- land
  way(x, z) { let d = 40; for (const p of this.paths) for (let i = 0; i < p.length - 1; i++) d = Math.min(d, seg(x, z, p[i], p[i + 1])); return d; }
  flat(x, z) { let f = 1; for (const b of this.flats) f = Math.min(f, ss(0, b[4] ?? 14, boxD(x, z, b))); for (const b of this.fields) f = Math.min(f, ss(0, 9, boxD(x, z, b))); for (const c of this.camps) f = Math.min(f, ss(9, 20, Math.hypot(x - c.x, z - c.z))); return f; }
  height(x, z) {
    const B = this.bounds, l = this.lake, D = this.dam, way = ss(2, 11, this.way(x, z)), f = this.flat(x, z);
    const roll = (fbm(x * .026 + 3, z * .026) - .42) * 6 + (fbm(x * .11, z * .11 + 7) - .5) * .9; let y = roll * (.2 + .8 * way) * f;
    if (l) {
      const crest = l.level + 2.1, up = D ? ss(D.z - (D.slope ?? 19), D.z - 2.6, z) : 1; y = y * (1 - up) + up * (z > (D?.z ?? -1e9) + 3 ? crest + Math.abs(roll) * .55 * way * ss(D ? D.z + 6 : 0, D ? D.z + 40 : 1, z) : crest);
      const q = this.q(x, z), bed = l.level - l.deep + this.isle(x, z); const near = D ? .93 - .10 * ss(D.z + 14, D.z + 80, z) : .84, e = ss(near, 1.0, q); y = y * e + bed * (1 - e); if (q >= 1 && (!D || z > D.z)) y = Math.max(y, l.level + .35 * ss(1, 1.05, q));
    }
    for (const h of this.hills) { const d = Math.hypot((x - h.x) / (h.sx ?? 1), z - h.z); if (d < h.r) y += (1 - ss(h.top ?? 3, h.r, d)) * h.h * (.82 + fbm(x * .05, z * .05) * .4) * (.25 + .75 * ss(1, 9, this.way(x, z))); }
    const e = Math.max((B.x0 + 34 - x) / 30, (x - B.x1 + 34) / 30, (z - B.z1 + 34) / 30, (B.z0 + 34 - z) / 30, 0); y += Math.min(e, 1.3) ** 1.6 * (4 + fbm(x * .05, z * .05) * 6);
    return y + (noise(x * .7, z * .7) - .5) * .05;
  }
  fine() { return true; }
  near() { return true; }
  built(x, z, m = 0) { return this.flats.some(b => !b[5] && boxD(x, z, b) <= m) || this.fields.some(b => boxD(x, z, b) <= m) || (this.solid ?? []).some(b => boxD(x, z, b) <= m); }
  /** r trodden, g grass, b fallen leaves */
  cover(x, z, k, t) {
    const p = 1 - ss(1.2, 4.2, k.pathDist(x, z) + (noise(x * .5, z * .5) - .5) * 2), c = this.flats.reduce((a, b) => Math.max(a, (1 - ss(0, 5, boxD(x, z, b))) * (b[5] ?? .7)), 0), camp = Math.max(0, ...this.camps.map(q => 1 - ss(8, 15, Math.hypot(x - q.x, z - q.z)))), fld = this.fields.some(b => boxD(x, z, b) < 1) ? 1 : 0;
    const shore = this.lake ? (1 - ss(1.0, 1.05, this.q(x, z))) * (t.surface(x, z) < this.lake.level + .5 ? 1 : 0) : 0, worn = Math.max(p, c, camp * .85, shore * .8), n = fbm(x * .05 + 11, z * .05 + 4) + this.lush;
    return [worn * (1 - fld), Math.max(fld, Math.max(ss(.34, .62, n), .5 + this.lush) * (1 - worn * 1.25), 0), ss(.52 - this.lush, .74, fbm(x * .07, z * .07 + 30)) * (1 - worn)];
  }
}

const c = (id, kind, en, te, ben, bte) => ({ id, sure: kind, title: { en, te }, body: { en: ben, te: bte } });
const goal = (k, en, te, ids) => ({ k, label: { en, te }, ids, of: ids.length });

export const AREAS = {
  ramappa: () => new Area({
    id: 'ramappa', name: { en: 'Ramappa Temple and Lake', te: 'రామప్ప గుడి, చెరువు' }, models: ['ramappa'], tint: 'red',
    bounds: { x0: -270, x1: 270, z0: -150, z1: 490 }, start: [62, 4, -Math.PI / 2],
    lake: { x: -20, z: 338, rx: 205, rz: 128, level: 5.4, deep: 3.4, isles: [[60, 350, 12, 5.4], [-110, 390, 9, 5]] }, dam: { z: 206, x0: -122, x1: 92 },
    hills: [{ x: -190, z: 214, r: 78, h: 21 }, { x: 160, z: 214, r: 74, h: 17 }, { x: 236, z: 360, r: 80, h: 22 }, { x: -240, z: 380, r: 70, h: 18 }, { x: 20, z: 480, r: 90, h: 16 }, { x: -200, z: -90, r: 70, h: 12 }],
    flats: [[-44, -42, 44, 42, 16], [92, -34, 122, -8, 12, .75]], fields: [[-58, 120, -18, 172], [18, 118, 58, 168]],
    paths: [[[44, 0], [62, 2], [84, 4], [100, 40], [96, 92], [76, 150], [66, 186], [60, 206]], [[84, 4], [106, -20], [160, -40], [270, -52]], [[-44, 0], [-66, 14], [-84, 70], [-84, 140], [-88, 186], [-84, 206]], [[-122, 206], [92, 206]], [[96, 92], [150, 88]], [[-84, 140], [0, 146], [76, 150]]],
    camps: [{ id: 'ramappa', x: 164, z: 92 }], rocky: [{ x: -190, z: 214, r: 66, n: 60 }, { x: 160, z: 214, r: 62, n: 50 }, { x: 236, z: 350, r: 60, n: 30 }, { x: -200, z: -90, r: 56, n: 30 }], trees: 3.4, lush: .04,
    sluices: [{ x: -38, to: [[-38, 186], [-38, 172]] }, { x: 38, to: [[38, 184], [38, 168]] }], landing: [6, 1], houses: [['h1', 98, -26, 0], ['h2', 114, -22, .1], ['court', 104, -48, 3.14]],
    goto: { gate: { at: [58, 3, -Math.PI / 2], name: { en: 'East gate', te: 'తూర్పు ద్వారం' } }, hall: { at: [17, -3, -Math.PI / 2], name: { en: 'Temple platform', te: 'గుడి అరుగు' } }, dam: { at: [6, 204, 0], name: { en: 'Lake bund', te: 'చెరువు కట్ట' } } },
    altars: [{ n: 'linga', x: -13.0, z: 0, a: Math.PI / 2, s: 1, eye: [-8.2, 0], up: .95 }],
    sights: [
      { id: 'r_temple', x: 34, z: 0, r: 9 }, { id: 'r_madanika', x: 14.6, z: -3.2, r: 2.6, act: 'look', view: [[[15.4, 5.6, -6.4], [11.9, 6.0, -4.4]], [[15.0, 5.9, -3.2], [11.9, 6.1, -1.9]], [[15.2, 5.5, .6], [11.9, 6.0, 1.9]], [[15.6, 5.7, 5.2], [11.9, 6.1, 4.4]]] },
      { id: 'r_brick', x: 27.4, z: 14.2, r: 2, act: 'brick' }, { id: 'r_nandi', x: 26.6, z: 0, r: 2.6, act: 'look', view: [[[24.4, 1.9, 2.6], [29.4, 1.6, 0]], [[25.2, 2.2, -1.8], [29.6, 1.7, 0]], [[28.6, 2.6, -3.9], [29.6, 1.5, 0]]] },
      { id: 'r_stone', x: 23.5, z: -23.6, r: 2.8, act: 'read' }, { id: 'r_tower', x: -32, z: 14, r: 12 }, { id: 'r_lake', x: 0, z: 206, r: 16 }],
    guide: { who: 'ramg', model: 'elder', tint: { dhoti: 0xd8cba4, shawl: 0x7a4a16 }, at: [39, 6.5, 1.2], lines: 'ramappa' },
    people: [['woman', 20.5, 2.6, -1.57, 'pray', { pallu: 0x7a1c22, blouse: 0x2b5a4a }], ['elder', 27.6, 16.4, 3.6, 'carve', { dhoti: 0xb8ad92 }], ['youth', 30.6, 17.4, -2.4, 'carve', { dhoti: 0x9a8a66, sash: 0x5a4a20 }], ['soldier', 43.6, -4.6, 1.57, 'idle', {}], ['soldier', 43.6, 4.6, 1.57, 'idle2', {}], ['woman', 1.6, 0, 1.57, 'dance', { dhoti: 0x9a2a1c, pallu: 0xc08a2a, blouse: 0x1f4a3c }], ['woman2', 101, -18, .4, 'talk2', { pallu: 0x245068 }], ['elder', 103, -16.6, -2.6, 'talk', { dhoti: 0x9a8a66 }]],
    walkers: [[[46, 3], [28, -8], [40, 20], [70, 3]], [[90, 10], [100, 40], [96, 90]], [[-40, 206], [30, 206], [80, 205]], [[108, -20], [86, 4], [50, -2]], [[-60, 12], [-84, 70], [-84, 130]], [[60, 3], [36, 30], [34, -30]]],
    band: [33, 9.5, -1.9], animals: [['horse', 70, 12, 2], ['elephant', 84, 6, { route: [[84, 6], [98, 40], [94, 90], [98, 42]] }], ['dog', 60, 10, { range: 12 }], ['cow', 70, 60, { range: 12 }], ['cow', 62, 66, { range: 10 }], ['cow', -110, 100, { range: 12 }], ['peacock', -60, -20, { range: 10 }], ['peacock', -40, 60, { range: 12 }], ['myna', 36, -14, 7], ['myna', -20, 206, 6], ['myna', 80, 90, 7]],
    loose: [['pot', 36, 12.6], ['pot', 36.5, 13], ['stone', 31.6, 15.4], ['stone', 32, 16], ['coconut', 40, -6], ['coconut', 40.3, -6.3], ['pot', -4, 203], ['crate', 100, -20]], boat: [6, 220],
    goals: [goal('a', 'See the temple’s wonders', 'గుడి వింతలు చూడు', ['r_temple', 'r_madanika', 'r_nandi', 'r_stone', 'r_tower']), goal('b', 'Float a brick', 'ఇటుకను నీళ్లలో తేలించు', ['r_brick']), goal('c', 'Walk to the lake bund', 'చెరువు కట్టకు నడువు', ['r_lake']), goal('d', 'Raise a sluice', 'తూము ఎత్తు', ['sluice'])],
    cards: [
      c('r_temple', 'Record', 'Ramappa Temple', 'రామప్ప గుడి', 'Recherla Rudra, a general of King Ganapatideva, had it built. The inscription gives the year 1213. The temple is dedicated to Shiva as Rudreshvara, and since 2021 it has been a World Heritage Site.', 'గణపతిదేవ మహారాజు సేనాని రేచర్ల రుద్రుడు దీన్ని కట్టించాడు. శాసనం 1213 సంవత్సరాన్ని చెబుతుంది. ఇక్కడ శివుడు రుద్రేశ్వరుడు. 2021లో ఇది ప్రపంచ వారసత్వ కట్టడం అయింది.'),
      c('r_madanika', 'Record', 'The madanikas', 'మదనికలు', 'Women carved in polished black stone lean out from the pillars to hold the eaves. Some dance, some play, and beside them stand horned beasts on elephants.', 'నునుపైన నల్లరాతి మదనికలు స్తంభాల నుంచి ముందుకు వంగి చూరును మోస్తున్నారు. కొందరు నాట్యం చేస్తున్నారు. పక్కన ఏనుగుల మీద నిలిచిన గజవ్యాళాలు ఉన్నాయి.'),
      c('r_brick', 'Record', 'Bricks that float', 'తేలే ఇటుకలు', 'The tower is built of bricks so full of tiny holes that they weigh less than water. Common brick is more than twice as heavy. A light tower asks less of the walls below.', 'శిఖరం కట్టిన ఇటుకల్లో సన్నని రంధ్రాలు ఎన్నో ఉన్నాయి. అందుకే అవి నీటికన్నా తేలిక. మామూలు ఇటుక రెండింతలకు పైగా బరువు ఉంటుంది. శిఖరం తేలికైతే కింది గోడలపై భారం తగ్గుతుంది.'),
      c('r_nandi', 'Record', 'Nandi before the door', 'వాకిట నంది', 'A bull cut from a single black stone faces the shrine, head lifted as if listening. The roof over him fell long ago.', 'ఒకే నల్లరాతిలో చెక్కిన నంది, ఏదో వింటున్నట్టు తల ఎత్తి గర్భగుడి వైపు చూస్తుంది. అతని మీది కప్పు ఏనాడో కూలిపోయింది.'),
      c('r_stone', 'Record', 'The long inscription', 'పెద్ద శాసనం', 'A black pillar in its own small pavilion carries about two hundred lines. They praise the Kakatiya kings and record the works of Recherla Rudra.', 'చిన్న మండపంలోని నల్లరాతి స్తంభం మీద దాదాపు రెండు వందల పంక్తులు ఉన్నాయి. అవి కాకతీయ రాజులను కీర్తిస్తాయి, రేచర్ల రుద్రుడి పనులను నమోదు చేస్తాయి.'),
      c('r_tower', 'Reading', 'Built on sand', 'ఇసుక పునాది', 'Engineers found a bed of sand about three metres deep under the temple. It is thought to soften the shaking of the ground.', 'గుడి కింద దాదాపు మూడు మీటర్ల లోతు ఇసుక పొర ఉన్నట్టు ఇంజనీర్లు గుర్తించారు. భూమి కంపించినప్పుడు అది అదురును తగ్గిస్తుందని భావిస్తున్నారు.'),
      c('r_lake', 'Record', 'Ramappa Lake', 'రామప్ప చెరువు', 'The same Recherla Rudra dug this lake. Its bund closes the gap between two hills, and it still waters the fields below.', 'ఈ చెరువును కూడా రేచర్ల రుద్రుడే తవ్వించాడు. రెండు గుట్టల మధ్య కట్ట వేసి నీటిని నిలిపాడు. నేటికీ కింది పొలాలకు నీళ్లు అందిస్తోంది.')],
  }),

  ghanpur: () => new Area({
    id: 'ghanpur', name: { en: 'Ghanpur, the fort of temples', te: 'ఘనపురం కోట గుళ్లు' }, models: ['ghanpur'], tint: 'grey',
    bounds: { x0: -210, x1: 230, z0: -200, z1: 200 }, start: [62, 1, -Math.PI / 2],
    hills: [{ x: -170, z: -130, r: 80, h: 17 }, { x: 180, z: 140, r: 70, h: 14 }, { x: -150, z: 150, r: 60, h: 11 }], flats: [[-46, -50, 46, 50, 14], [86, 20, 124, 54, 12, .75]], fields: [[96, -80, 140, -40], [96, -36, 140, -14]],
    paths: [[[44, 1], [70, 0], [96, 6], [150, 2], [230, -6]], [[70, 0], [78, 30], [104, 36]], [[70, 0], [60, 60], [10, 78], [-60, 70], [-78, 0], [-60, -72], [20, -80], [66, -50], [70, 0]], [[-78, 0], [-130, 20]]],
    camps: [{ id: 'ghanpur', x: -138, z: 26 }], rocky: [{ x: -170, z: -130, r: 66, n: 60 }, { x: 180, z: 140, r: 56, n: 40 }, { x: -150, z: 150, r: 46, n: 26 }], trees: 2.6, palms: .32,
    houses: [['h1', 94, 28, 0], ['court', 110, 44, 3.14], ['h2', 118, 26, .05]],
    goto: { gate: { at: [58, 1, -Math.PI / 2], name: { en: 'East gate', te: 'తూర్పు ద్వారం' } }, main: { at: [13, 0, -Math.PI / 2], name: { en: 'Ganapeshvara', te: 'గణపేశ్వరాలయం' } }, dance: { at: [1.5, 12, 0], name: { en: 'Hall of sixty pillars', te: 'అరవై స్తంభాల మండపం' } } },
    altars: [], sights: [{ id: 'g_main', x: 12, z: 0, r: 5 }, { id: 'g_beast', x: -1.2, z: -11.2, r: 2.8, act: 'look', view: [[[2.4, 3.6, -12.8], [.0, 3.6, -8.6]], [[-1.2, 3.4, -13], [-1.2, 3.7, -8.6]], [[-4.6, 3.5, -12.4], [-2.4, 3.7, -8.6]]] }, { id: 'g_hall', x: 1.5, z: 22, r: 8 }, { id: 'g_stone', x: 30, z: -5.6, r: 2.6, act: 'read' }, { id: 'g_north', x: 6, z: -21.5, r: 5 }, { id: 'g_ring', x: -27, z: 8, r: 5 }, { id: 'g_ring2', x: 8, z: 31, r: 4, quiet: true }, { id: 'g_ring3', x: 8, z: -31, r: 4, quiet: true }],
    guide: { who: 'ghag', model: 'elder', tint: { dhoti: 0xd8c08a, shawl: 0x8a1c14 }, at: [26, 3.2, 1.4], lines: 'ghanpur' },
    people: [['woman', 11.4, 1.6, -1.57, 'pray', { pallu: 0x2e4a7a, blouse: 0x7a4a16 }], ['woman2', -20, 30.5, 0, 'pray', { pallu: 0x8a5a16 }], ['soldier', 45, -4.4, 1.57, 'idle', {}], ['elder', 24, 24, -1.4, 'carve', { dhoti: 0xb8ad92 }], ['woman', 1.5, 22, 0, 'dance', { dhoti: 0x1f5a4c, pallu: 0xb0761c, blouse: 0x6a1a20 }], ['woman2', 100, 34, 1.2, 'idle2', { pallu: 0x7a1c22 }]],
    walkers: [[[60, 2], [34, 4], [16, -8], [34, -14]], [[72, 10], [60, 56], [12, 76]], [[100, 32], [80, 22], [70, 2]], [[-24, 8], [-24, -14], [-16, 24]], [[120, 4], [96, 4], [76, -4]]],
    band: [1.5, 11.6, 0], animals: [['horse', 74, 12, 1], ['dog', 64, 8, { range: 12 }], ['dog', 98, 40, { range: 10 }], ['cow', 80, -26, { range: 12 }], ['cow', 74, -34, { range: 12 }], ['cow', -60, 40, { range: 10 }], ['peacock', -36, 0, { range: 7 }], ['peacock', 60, -60, { range: 12 }], ['myna', 24, 10, 7], ['myna', -20, -14, 6], ['elephant', 110, 4, { route: [[110, 5], [150, 3], [190, -2], [150, 1]] }]],
    loose: [['pot', 30, 6], ['pot', 30.5, 6.4], ['stone', 25, 26], ['stone', 25.4, 26.4], ['coconut', 14, 3], ['crate', 98, 34]],
    goals: [goal('a', 'See the great shrine', 'పెద్ద గుడిని చూడు', ['g_main', 'g_beast', 'g_stone']), goal('b', 'Stand in the dance hall', 'నాట్య మండపంలో నిలబడు', ['g_hall']), goal('c', 'Walk the ring of small shrines', 'చుట్టూ ఉన్న చిన్న గుళ్లు చూడు', ['g_ring', 'g_ring2', 'g_ring3', 'g_north'])],
    cards: [
      c('g_main', 'Record', 'Ganapeshvara', 'గణపేశ్వరాలయం', 'The largest of the shrines at Ghanpur stands on a raised base with porches to the east, north and south. An inscription of 1234 to 1235 records that Ganapati Reddy set up the god here and gave land.', 'ఘనపురంలోని గుళ్లలో ఇది అన్నిటికన్నా పెద్దది. ఎత్తైన అరుగు మీద తూర్పు, ఉత్తర, దక్షిణ ముఖమండపాలతో నిలిచింది. ఇక్కడ దేవుణ్ని ప్రతిష్ఠించి భూమిని ఇచ్చింది గణపతిరెడ్డి అని 1234-35 నాటి శాసనం చెబుతుంది.'),
      c('g_beast', 'Record', 'Figures on the porch', 'ముఖమండపం శిల్పాలు', 'Two madanikas stand on the north porch. On the others are lions fighting elephants, and one lion with the head of a horse. In this game the porch carries our own simpler figures.', 'ఉత్తర ముఖమండపం మీద ఇద్దరు మదనికలు ఉన్నారు. మిగతా వాటిపై ఏనుగుతో పోరాడే సింహాలు, గుర్రం తల ఉన్న సింహం ఉన్నాయి. ఈ ఆటలో మేము సరళంగా చెక్కిన బొమ్మలు ఉంచాము.'),
      c('g_hall', 'Record', 'Hall of sixty pillars', 'అరవై స్తంభాల మండపం', 'South of the great shrine stood a dance hall with sixty pillars. Its roof is gone and some pillars have fallen.', 'పెద్ద గుడికి దక్షిణాన అరవై స్తంభాల నాట్యమండపం ఉండేది. దాని కప్పు ఇప్పుడు లేదు, కొన్ని స్తంభాలు కూలిపోయాయి.'),
      c('g_stone', 'Record', 'A gift of land', 'భూదానం', 'Temple stones like this one named the giver, the god and the fields given, so that nobody could forget or take them back.', 'ఇలాంటి శాసనాలు దాత పేరు, దేవుడి పేరు, ఇచ్చిన పొలాలు రాసి ఉంచేవి. ఎవరూ మరిచిపోకుండా, వెనక్కి తీసుకోకుండా ఉండడానికి.'),
      c('g_north', 'Record', 'The northern shrine', 'ఉత్తరపు గుడి', 'Beside the great shrine stands a second one, much like it. Elephants, geese and lotuses run round its base.', 'పెద్ద గుడి పక్కనే దాదాపు అలాంటిదే మరో గుడి ఉంది. దాని అరుగు చుట్టూ ఏనుగులు, హంసలు, తామరలు ఉన్నాయి.'),
      c('g_ring', 'Record', 'The fort of temples', 'కోట గుళ్లు', 'About twenty-two shrines stand here inside a double stone wall. That is why people call the place Kota Gullu, the fort of temples.', 'రెండు వరసల రాతి గోడ లోపల దాదాపు ఇరవై రెండు గుళ్లు ఉన్నాయి. అందుకే ఈ చోటును కోట గుళ్లు అంటారు.')],
  }),

  laknavaram: () => new Area({
    id: 'laknavaram', name: { en: 'Laknavaram Lake', te: 'లక్నవరం చెరువు' }, models: [], bounds: { x0: -320, x1: 320, z0: -270, z1: 320 }, start: [10, -170, 0],
    lake: { x: 0, z: 60, rx: 232, rz: 196, level: 5.6, deep: 4.2, isles: [[-60, -36, 15, 8.4], [44, -20, 12, 7.4], [104, 30, 17, 9.6], [-128, 30, 14, 8.2], [-30, 40, 18, 10.4], [48, 76, 14, 8.4], [-92, 98, 16, 9.4], [128, 112, 13, 8], [0, 128, 17, 9.6], [74, 156, 14, 8.6], [-56, 178, 15, 8.4], [-150, 152, 12, 7.6], [22, 206, 11, 7.6]] }, dam: { z: -138, x0: -90, x1: 108, slope: 21 },
    hills: [{ x: -168, z: -132, r: 92, h: 30 }, { x: 186, z: -138, r: 92, h: 27 }, { x: 288, z: 40, r: 84, h: 28 }, { x: -292, z: 40, r: 84, h: 32 }, { x: -230, z: 250, r: 90, h: 30 }, { x: 230, z: 250, r: 90, h: 26 }, { x: 0, z: 312, r: 90, h: 24, sx: 2 }], flats: [[-34, -206, -4, -178, 12, .75]], fields: [[24, -226, 74, -180], [-88, -224, -46, -178]],
    paths: [[[10, -270], [10, -200], [10, -156], [10, -138]], [[-90, -138], [108, -138]], [[10, -200], [-20, -192]], [[10, -214], [80, -240], [140, -230]]],
    camps: [{ id: 'laknavaram', x: 146, z: -228 }], rocky: [{ x: -168, z: -132, r: 80, n: 80 }, { x: 186, z: -138, r: 80, n: 70 }], trees: 6.5, open: .22, palms: .06, lush: .14,
    sluices: [{ x: -44, to: [[-44, -160], [-60, -178]] }, { x: 58, to: [[58, -162], [50, -180]] }], landing: [10, 1], boat: [10, -127.6], houses: [['h1', -26, -194, 0], ['h2', -12, -186, .1]],
    goto: { bund: { at: [10, -142, 0], name: { en: 'Bund and boat', te: 'కట్ట, పడవ' } }, village: { at: [2, -194, -1.4], name: { en: 'Fishermen’s huts', te: 'జాలరుల గుడిసెలు' } } }, altars: [],
    sights: [{ id: 'l_lake', x: 10, z: -138, r: 12 }, { id: 'l_i0', x: -60, z: -36, r: 23, isle: true, quiet: true }, { id: 'l_i1', x: 44, z: -20, r: 21, isle: true, quiet: true }, { id: 'l_i2', x: 104, z: 30, r: 25, isle: true, quiet: true }, { id: 'l_i3', x: -128, z: 30, r: 23, isle: true, quiet: true }, { id: 'l_i4', x: -30, z: 40, r: 26, isle: true, quiet: true }, { id: 'l_i5', x: 48, z: 76, r: 22, isle: true, quiet: true }, { id: 'l_i6', x: -92, z: 98, r: 24, isle: true, quiet: true }, { id: 'l_i7', x: 128, z: 112, r: 21, isle: true, quiet: true }, { id: 'l_i8', x: 0, z: 128, r: 25, isle: true, quiet: true }, { id: 'l_i9', x: 74, z: 156, r: 22, isle: true, quiet: true }, { id: 'l_i10', x: -56, z: 178, r: 23, isle: true, quiet: true }, { id: 'l_i11', x: -150, z: 152, r: 20, isle: true, quiet: true }, { id: 'l_i12', x: 22, z: 206, r: 19, isle: true, quiet: true }],
    guide: { who: 'lakg', model: 'youth', tint: { dhoti: 0x9a8a66, sash: 0x2e4a5a }, at: [6.6, -140.4, .5], lines: 'laknavaram' },
    people: [['woman2', -18, -180, 2, 'idle2', { pallu: 0x245068 }], ['elder', -10, -195, 1, 'talk', { dhoti: 0x9a8a66 }], ['youth', -8.6, -193.4, -2.2, 'idle', { dhoti: 0xb49a64, sash: 0x5a4a20 }]],
    walkers: [[[6, -176], [10, -150], [-30, -138]], [[60, -138], [20, -139], [10, -160]], [[-16, -188], [8, -200], [10, -230]]],
    animals: [['horse', 16, -178, 0], ['dog', -2, -186, { range: 10 }], ['cow', 30, -168, { range: 9 }], ['cow', -30, -166, { range: 9 }], ['peacock', -30, 40, { range: 8 }], ['peacock', 104, 30, { range: 8 }], ['peacock', 60, -170, { range: 10 }], ['myna', 20, -150, 7], ['myna', -60, -36, 6], ['myna', 48, 76, 6], ['myna', 0, 128, 7], ['elephant', 90, -238, { route: [[90, -240], [40, -232], [12, -230], [40, -234]] }]],
    loose: [['pot', 3, -142], ['pot', 3.4, -142.5], ['crate', -14, -190], ['coconut', 16, -142], ['coconut', 16.3, -141.6]],
    goals: [goal('a', 'Stand on the great bund', 'పెద్ద కట్ట మీద నిలబడు', ['l_lake']), goal('b', 'Row the basket boat to three islands', 'పుట్టిలో మూడు లంకలకు వెళ్లు', ['isle']), goal('d', 'Raise a sluice', 'తూము ఎత్తు', ['sluice'])],
    cards: [
      c('l_lake', 'Record', 'Laknavaram Lake', 'లక్నవరం చెరువు', 'Hills stand on almost every side, so one bund was enough to hold a whole lake. It was made in Kakatiya times, about the 13th century, and still waters thousands of acres.', 'దాదాపు అన్ని వైపులా గుట్టలు ఉన్నాయి. అందుకే ఒక్క కట్టతోనే పెద్ద చెరువు నిలిచింది. కాకతీయుల కాలంలో, దాదాపు 13వ శతాబ్దంలో కట్టారు. నేటికీ వేల ఎకరాలకు నీళ్లు ఇస్తోంది.'),
      c('isle', 'Record', 'Thirteen islands', 'పదమూడు లంకలు', 'Thirteen islands rise from the water, the tops of hills the lake covered. The hanging bridges seen there today are modern, so they are not in this game.', 'నీళ్ల మధ్య పదమూడు లంకలు ఉన్నాయి. అవి చెరువులో మునిగిన గుట్టల శిఖరాలు. ఇప్పుడు కనిపించే వేలాడే వంతెనలు కొత్తవి, అందుకే ఈ ఆటలో లేవు.')],
  }),

  pakhal: () => new Area({
    id: 'pakhal', name: { en: 'Pakhal Lake', te: 'పాకాల చెరువు' }, models: [], bounds: { x0: -340, x1: 340, z0: -210, z1: 330 }, start: [20, -118, 0],
    lake: { x: 0, z: 90, rx: 262, rz: 172, level: 5.8, deep: 3.6, isles: [[-150, 120, 12, 6.6], [140, 60, 10, 6.2]] }, dam: { z: -84, x0: -196, x1: 200, slope: 22 },
    hills: [{ x: -264, z: -78, r: 84, h: 22 }, { x: 266, z: -80, r: 84, h: 24 }, { x: 320, z: 120, r: 70, h: 20 }, { x: -324, z: 140, r: 70, h: 22 }, { x: 60, z: 326, r: 90, h: 18, sx: 2 }], flats: [[44, -150, 76, -122, 12, .75]], fields: [[-60, -176, -14, -128], [-116, -172, -70, -128], [96, -172, 146, -128]],
    paths: [[[20, -210], [20, -150], [20, -104], [20, -84]], [[-196, -84], [200, -84]], [[20, -140], [58, -138]], [[20, -196], [-80, -196], [-160, -184], [-176, -150]], [[200, -84], [236, -40], [270, 20], [282, 70]]],
    camps: [{ id: 'pakhal', x: -178, z: -146 }], rocky: [{ x: -264, z: -78, r: 70, n: 60 }, { x: 266, z: -80, r: 70, n: 60 }], trees: 7.5, open: .14, palms: .05, lush: .18,
    sluices: [{ x: -52, to: [[-52, -108], [-40, -128]] }, { x: 106, to: [[106, -108], [116, -128]] }], landing: [20, 1], boat: [20, -73.6], houses: [['h1', 50, -140, 0], ['h2', 66, -134, 0], ['court', 60, -160, 3.14]],
    goto: { bund: { at: [20, -88, 0], name: { en: 'Pakhal bund', te: 'పాకాల కట్ట' } }, village: { at: [42, -140, 1.5], name: { en: 'Village below the bund', te: 'కట్ట కింది ఊరు' } }, wood: { at: [262, 6, 0], name: { en: 'Forest shore', te: 'అడవి ఒడ్డు' } } }, altars: [],
    sights: [{ id: 'p_lake', x: 20, z: -84, r: 12 }, { id: 'p_stone', x: 30, z: -85.6, r: 2.8, act: 'read', slab: [31, -87.2, 0] }, { id: 'p_wood', x: 268, z: 14, r: 22 }],
    guide: { who: 'pakg', model: 'noble', tint: {}, at: [26, -82.2, -1.2], lines: 'pakhal' },
    people: [['soldier', 23.6, -86.4, 3.1, 'idle', {}], ['woman2', 56, -132, 2, 'talk2', { pallu: 0x7a1c22 }], ['elder', 57.4, -130.6, -1.2, 'talk', { dhoti: 0x9a8a66 }]],
    walkers: [[[20, -110], [20, -90], [-40, -84]], [[90, -84], [30, -84], [150, -84]], [[52, -138], [24, -138], [20, -170]], [[-100, -84], [-60, -84], [-150, -84]]],
    animals: [['horse', 26, -112, 0], ['dog', 50, -132, { range: 10 }], ['cow', 70, -108, { range: 10 }], ['cow', 78, -114, { range: 10 }], ['cow', -30, -112, { range: 9 }], ['peacock', 256, -20, { range: 10 }], ['peacock', 272, 30, { range: 10 }], ['peacock', 40, -106, { range: 8 }], ['myna', 10, -96, 7], ['myna', 120, -84, 7], ['myna', 262, 10, 8], ['elephant', -40, -196, { route: [[-40, -197], [-120, -192], [-40, -195], [14, -190]] }]],
    loose: [['pot', 15, -88], ['pot', 15.4, -88.5], ['crate', 62, -130], ['coconut', 47, -130]],
    goals: [goal('a', 'Walk the bund of Pakhal', 'పాకాల కట్ట మీద నడువు', ['p_lake', 'p_stone']), goal('d', 'Raise a sluice', 'తూము ఎత్తు', ['sluice']), goal('c', 'Find the forest shore', 'అడవి ఒడ్డును కనుగొను', ['p_wood'])],
    cards: [
      c('p_lake', 'Record', 'Pakhal Lake', 'పాకాల చెరువు', 'Jagadala Mummadi, a minister’s son, built this lake in the reign of Ganapatideva. It is usually dated to about 1213.', 'గణపతిదేవుని కాలంలో మంత్రి కుమారుడు జగదాల ముమ్మడి ఈ చెరువును కట్టించాడు. సాధారణంగా 1213 ప్రాంతం అని చెబుతారు.'),
      c('p_stone', 'Record', 'The Pakhal inscription', 'పాకాల శాసనం', 'The stone praises the kings and names Mummadi as the builder. It also records a town founded beside the lake, and a gift of land to the poet who composed the verses. The slab in this game is our own drawing.', 'శాసనం రాజులను కీర్తించి, చెరువు కట్టించింది ముమ్మడి అని చెబుతుంది. చెరువు పక్కన ఒక ఊరు వెలసిందని, శ్లోకాలు రాసిన కవికి భూమి ఇచ్చారని కూడా ఉంది. ఈ ఆటలోని రాయి మేము గీసినది.'),
      c('p_wood', 'Record', 'The forest of Pakhal', 'పాకాల అడవి', 'Thick forest still stands round the lake. It is a wildlife sanctuary now, home to leopards, bears, deer and many birds.', 'చెరువు చుట్టూ నేటికీ దట్టమైన అడవి ఉంది. ఇప్పుడు అది అభయారణ్యం. చిరుతలు, ఎలుగుబంట్లు, జింకలు, ఎన్నో పక్షులు ఇక్కడ ఉంటాయి.')],
  }),
};
export const SLUICE_CARD = c('sluice', 'Record', 'The sluice', 'తూము', 'Kakatiya builders set tall stone posts in the water and closed the outlet with a plug on a rod. Lifting it sent the lake to the fields, and the tank keepers shared the water out.', 'కాకతీయులు నీటిలో ఎత్తైన రాతి స్తంభాలు నిలిపి, కింది రంధ్రాన్ని కర్రకు కట్టిన బిరడాతో మూసేవారు. దాన్ని ఎత్తితే చెరువు నీళ్లు పొలాలకు పారేవి. ఎవరికి ఎన్ని నీళ్లో చెరువు కాపరులు పంచేవారు.');
export const AREA_NAMES = { ramappa: { en: 'Ramappa Temple and Lake', te: 'రామప్ప గుడి, చెరువు' }, ghanpur: { en: 'Ghanpur temples', te: 'ఘనపురం కోట గుళ్లు' }, laknavaram: { en: 'Laknavaram Lake', te: 'లక్నవరం చెరువు' }, pakhal: { en: 'Pakhal Lake', te: 'పాకాల చెరువు' } };
/** the far place this page was loaded for, or null at home */
export const AREA = AREAS[AREA_ID]?.() ?? null;
