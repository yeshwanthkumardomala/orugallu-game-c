// Places to eat. Mouli sits on the mat and eats with his right hand from a leaf plate; health and breath come back with every mouthful,
// and for some minutes afterwards he hits harder and tires more slowly. The stalls and where they stand are ours, not a record.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { t } from './content.js';
import { Npc } from './npc.js';
import { O, BHADRA, HILLS, MATTE } from '../world/plan.js';
import { BOUNDS } from '../world/terrain.js';
import { AREA } from '../world/areas.js';

export const DISH = {
  meal: { en: 'Leaf meal: rice, dal, greens, ghee and curd', te: 'విస్తరి భోజనం: అన్నం, పప్పు, ఆకుకూర, నెయ్యి, పెరుగు' }, rotte: { en: 'Jowar bread and buttermilk', te: 'జొన్న రొట్టె, సల్ల' }, prasad: { en: 'Temple food: tamarind rice', te: 'గుడి ప్రసాదం: పులిహోర' },
  fruit: { en: 'Bananas and tender coconut', te: 'అరటిపండ్లు, లేత కొబ్బరి' }, ambali: { en: 'Millet gruel with onion', te: 'అంబలి, ఉల్లిగడ్డ' }, fish: { en: 'Rice and lake fish', te: 'అన్నం, చెరువు చేపలు' },
};
const W = { eat: { en: 'Sit and eat', te: 'కూసొని తిను' }, fed: { en: 'You are full and strong', te: 'కడుపు నిండింది, బలం వచ్చింది' }, fedSub: { en: 'Stronger blows and longer breath for four minutes', te: 'నాలుగు నిమిషాల దాకా దెబ్బ గట్టిగా, దమ్ము ఎక్కువగా' }, goal: { en: 'Eat at the food places', te: 'అన్నం దొరికే చోట్ల తిను' }, hungry: { en: 'You are hurt. Food is near:', te: 'దెబ్బలు తగిలినయ్. తిండి దగ్గర్లనే ఉంది:' }, gone: { en: 'The strength of the meal has worn off', te: 'తిన్న బలం తగ్గింది' } };
export { W as FOOD_WORDS };
export const FOOD_CARD = { id: 'food', kind: 'Invented', title: { en: 'Food on a leaf', te: 'విస్తరిలో భోజనం' }, body: { en: 'These cooks and their shades are our invention. The plates hold only what grew here then: rice, jowar and other millets, dal, greens, sesame, tamarind, banana, milk and ghee. There is no chilli, tomato or potato, because those plants came from the Americas centuries later.', te: 'ఈ వంటవాళ్లు, పందిళ్లు మా కల్పన. విస్తరిలో ఉన్నవి మాత్రం అప్పుడు ఇక్కడ పండినవే: వరి, జొన్న, చిరుధాన్యాలు, పప్పు, ఆకుకూరలు, నువ్వులు, చింతపండు, అరటి, పాలు, నెయ్యి. మిరపకాయ, టమాటా, ఆలుగడ్డ ఉండవు, ఎందుకంటే అవి ఎన్నో శతాబ్దాల తరువాత అమెరికా ఖండాల నుంచి వచ్చాయి.' } };
const SAY = [{ en: 'Eat, child. A fighter cannot live on courage.', te: 'తిను బిడ్డా. ధైర్యం ఒక్కటే కడుపు నింపదు.' }, { en: 'Sit, sit. There is enough for everyone.', te: 'కూసో, కూసో. అందరికీ సరిపోను ఉంది.' }, { en: 'Finish it all, or I will be angry.', te: 'మొత్తం తినాలె, లేకుంటే నాకు కోపమొస్తది.' }];
/** wished place, the point its open side looks to, dish, cook */
const HOME = AREA ? [] : [
  { id: 'camp', x: -72, z: 52, to: [-63, 46], dish: 'ambali' }, { id: 'temple', x: 12, z: 66, to: [2, 66], dish: 'prasad' }, { id: 'village', x: -5, z: 104, to: [2, 101], dish: 'rotte' }, { id: 'hill', x: HILLS[0].x + 58, z: HILLS[0].z + 22, to: [HILLS[0].x + 64, HILLS[0].z + 12], dish: 'fruit' },
  { id: 'matte', x: MATTE.x - 14, z: MATTE.z - 20, to: [MATTE.x - 6, MATTE.z - 16], dish: 'rotte' }, { id: 'lake', x: BHADRA.x - 14, z: BHADRA.z + 20, to: [BHADRA.x, BHADRA.z + 16], dish: 'prasad' }, { id: 'gate', x: O.x - 324, z: O.z + 13, to: [O.x - 322, O.z], dish: 'ambali' },
  { id: 'market', x: O.x - 82, z: O.z + 14, to: [O.x - 84, O.z], dish: 'meal' }, { id: 'rock', x: O.x + 116, z: O.z + 174, to: [O.x + 126, O.z + 168], dish: 'fruit' }, { id: 'east', x: O.x + 206, z: O.z + 13, to: [O.x + 208, O.z], dish: 'meal' },
];
const AWAY = AREA && [{ id: AREA.id, x: AREA.start[0] + Math.cos(AREA.start[2]) * 5, z: AREA.start[1] - Math.sin(AREA.start[2]) * 5, to: AREA.start, dish: AREA.wet ? 'fish' : 'meal' }];
const TINT = [{ pallu: 0x8a4a18, blouse: 0x3a2a1a }, { pallu: 0x2c5a5c, blouse: 0x23484a }, { pallu: 0x7a1c22, blouse: 0xc08a2a }, { pallu: 0xb08a4a, blouse: 0x5a1a22 }], V = new THREE.Vector3(), ease = k => k * k * (3 - 2 * k);

export class Food {
  constructor(m) {
    this.m = m; const g = this.g = m.g; this.eaten = new Set(); this.list = []; this.said = 0; m.codexList.push(FOOD_CARD);
    for (const q of AREA ? AWAY : HOME) { const s = this.#settle(q); if (!s) { console.warn('no room for food at ' + q.id); continue; } this.list.push(s); g.world.clear(s.x + Math.sin(s.yaw) * .5, s.z + Math.cos(s.yaw) * .5, 2.9); this.#build(s); g.interact.add({ x: s.sx, z: s.sz, r: 1.9, label: () => `${t(W.eat)}: ${t(DISH[s.dish])}`, on: () => !g.inCombat && !g.player.horse && !g.player.carrying && !(g.player.fed > 200 && g.player.hp >= g.player.maxHp), fn: () => this.eat(s) }); }
    this.#paths();
  }
  /** walkers go round the stalls */
  #paths() { const n = this.g.nav; n.busy = null; for (const s of this.list) n.build(Math.max(0, Math.floor(s.x - 4 - BOUNDS.x0)), Math.max(0, Math.floor(s.z - 4 - BOUNDS.z0)), Math.ceil(s.x + 4 - BOUNDS.x0), Math.ceil(s.z + 4 - BOUNDS.z0)); }
  /** the nearest level, empty ground to the wished place */
  #settle(q) {
    const w = this.g.world, ph = w.physics, S = (x, z) => w.terrain.surface(x, z);
    for (let r = 0; r < 22; r += 1.5) for (let i = 0, n = r ? Math.ceil(r * 3) : 1; i < n; i++) {
      const a = i / n * 6.283, x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r, yaw = Math.atan2(q.to[0] - x, q.to[1] - z), y = S(x, z); if (AREA?.wet?.(x, z, 4) || Math.hypot(x - q.to[0], z - q.to[1]) < 3.6) continue; let ok = true;
      for (let u = -2.4; u <= 2.4 && ok; u += .8) for (let v = -2.2; v <= 2.6 && ok; v += .8) { const X = x + Math.cos(yaw) * u + Math.sin(yaw) * v, Z = z - Math.sin(yaw) * u + Math.cos(yaw) * v; if (Math.abs(S(X, Z) - y) > .22 || Math.abs(ph.support(X, Z, y + 3, 9, 0) - S(X, Z)) > .25) ok = false; else for (const b of ph.near(X, Z)) if (Math.abs(X - b.x) < b.hx + .4 && Math.abs(Z - b.z) < b.hz + .4 && b.y1 > y + .2 && b.y0 < y + 2.6) { ok = false; break; } }
      if (ok) return { ...q, x, z, y, yaw, sx: x + Math.sin(yaw) * 1.35, sz: z + Math.cos(yaw) * 1.35 };
    }
    return null;
  }
  #mats() { const T = this.g.world.assets.tex, M = (o) => new THREE.MeshStandardMaterial({ roughness: .9, metalness: 0, ...o }), tx = (n, c) => M({ map: T[n + '_d'], normalMap: T[n + '_n'], color: c }); return Food.M ??= { wood: tx('weathered_planks', 0xf0c89a), thatch: tx('thatch_roof_angled', 0xe0c890), clay: tx('clay_plaster', 0xa85a34), mat: tx('withered_grass', 0xe0c48a), brass: M({ color: 0xc9973a, roughness: .35, metalness: .85 }), leaf: M({ color: 0x4d7a30, roughness: .8, side: THREE.DoubleSide }), rice: M({ color: 0xd8cdb0 }), dal: M({ color: 0xd9a02c, roughness: .55 }), green: M({ color: 0x2f4f1c, roughness: .7 }), bread: M({ color: 0xb98d55 }), fish: M({ color: 0x8a6a4a, roughness: .45 }) }; }
  #build(s) {
    const g = this.g, w = g.world, M = this.#mats(), P = {}, put = (m, geo, x, y, z, rx = 0, ry = 0, rz = 0) => { geo = geo.index ? geo.toNonIndexed() : geo; geo.applyMatrix4(new THREE.Matrix4().compose(V.set(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))); (P[m] ??= []).push(geo); }, box = (a, b, c) => new THREE.BoxGeometry(a, b, c), cyl = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n), dome = (r, k = .55) => new THREE.SphereGeometry(r, 14, 7, 0, 6.3, 0, 1.571).scale(1, k, 1), lathe = p => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), 16);
    // four posts, two poles and a sloping thatch
    for (const [x, z, h] of [[-1.55, -1.25, 2.55], [1.55, -1.25, 2.55], [-1.55, .55, 2.15], [1.55, .55, 2.15]]) { put('wood', cyl(.045, .055, h + .3, 8), x, h / 2 - .15, z); const X = s.x + Math.cos(s.yaw) * x + Math.sin(s.yaw) * z, Z = s.z - Math.sin(s.yaw) * x + Math.cos(s.yaw) * z; w.physics.post(X, Z, .09, s.y - 1, s.y + h); }
    const sl = Math.atan2(.4, 1.8); for (const [y, z] of [[2.57, -1.25], [2.17, .55]]) put('wood', cyl(.035, .035, 3.5, 7), 0, y, z, 0, 0, Math.PI / 2); put('thatch', box(3.9, .11, 2.75), 0, 2.45, -.3, sl); put('thatch', box(3.9, .17, .10), 0, 2.10, 1.02, sl);
    // low bench with the pots, a hearth beside the cook, mats in front
    put('wood', box(2.3, .05, .56), 0, .40, 0); for (const x of [-1.05, 1.05]) put('wood', box(.07, .40, .5), x, .19, 0); { const c = Math.abs(Math.cos(s.yaw)), n = Math.abs(Math.sin(s.yaw)); w.physics.box(s.x, s.z, 1.15 * c + .28 * n, 1.15 * n + .28 * c, s.y - 1, s.y + .5); }
    const pot = r => lathe([[0, 0], [.55 * r, 0], [r, .55 * r], [.95 * r, r], [.6 * r, 1.35 * r], [.78 * r, 1.5 * r], [.7 * r, 1.5 * r], [.5 * r, 1.3 * r]]), bowl = r => lathe([[0, 0], [.5 * r, 0], [r, .55 * r], [.93 * r, .55 * r], [.45 * r, .08 * r], [0, .08 * r]]);
    put('clay', pot(.17), -.85, .425, -.02); put('clay', pot(.14), -.52, .425, .06); put('brass', pot(.13), .88, .425, .02); put('clay', bowl(.17), .52, .425, .05); put('mat', box(1.0, .018, .95), 0, .012, 1.38); put('mat', box(.85, .016, .8), 1.15, .011, 1.42, 0, .12);
    const plate = (x, y, z) => { put('leaf', new THREE.CircleGeometry(.21, 20).rotateX(-Math.PI / 2), x, y + .012, z); put('leaf', new THREE.TorusGeometry(.205, .010, 5, 20).rotateX(Math.PI / 2), x, y + .014, z); };
    const serve = (x, y, z) => {
      plate(x, y, z); y += .012;
      if (/meal|prasad|fish/.test(s.dish)) { put(s.dish === 'prasad' ? 'dal' : 'rice', dome(.085, .7), x, y, z); }
      if (s.dish === 'meal') { put('dal', dome(.045, .4), x + .12, y, z + .03); put('green', dome(.045, .5), x - .12, y, z + .04); put('clay', bowl(.055), x + .06, y, z + .13); put('rice', new THREE.CircleGeometry(.045, 12).rotateX(-Math.PI / 2), x + .06, y + .026, z + .13); }
      if (s.dish === 'fish') for (const k of [-1, 1]) put('fish', new THREE.SphereGeometry(.06, 10, 6).scale(1.3, .32, .5), x + k * .11, y + .02, z + .08, 0, k * .5);
      if (s.dish === 'prasad') put('green', dome(.02, .5), x + .02, y + .055, z); if (s.dish === 'rotte') { for (let i = 0; i < 2; i++) put('bread', cyl(.12, .12, .009, 18), x - .03 + i * .03, y + .006 + i * .010, z); put('clay', bowl(.055), x + .13, y, z + .1); put('rice', new THREE.CircleGeometry(.045, 12).rotateX(-Math.PI / 2), x + .13, y + .026, z + .1); }
      if (s.dish === 'ambali') { put('clay', bowl(.11), x, y, z); put('bread', new THREE.CircleGeometry(.095, 14).rotateX(-Math.PI / 2), x, y + .052, z); put('rice', new THREE.SphereGeometry(.028, 8, 6), x + .15, y + .02, z); }
      if (s.dish === 'fruit') bananas(x, y + .02, z);
    }, bananas = (x, y, z) => { for (let i = 0; i < 4; i++) put('dal', new THREE.TorusGeometry(.10, .019, 6, 8, 1.7), x + (i - 1.5) * .034, y, z + .06, Math.PI / 2, 0, .7 + i * .06); };
    serve(0, .02, .92); serve(1.15, .02, 1.12); serve(.18, .425, .02);
    if (s.dish === 'fruit') { for (let i = 0; i < 7; i++) put('green', new THREE.SphereGeometry(.11, 12, 9).scale(1, 1.15, 1), -1.7 + (i % 3) * .21 + (i > 5 ? .1 : 0), .11 + (i > 5 ? .19 : 0), -.5 + (i / 3 | 0) * .21); bananas(-.2, .46, .05); bananas(-.16, .52, .04); }
    if (s.dish === 'rotte') for (let i = 0; i < 7; i++) put('bread', cyl(.15, .15, .011, 18), -.12, .432 + i * .013, .05, 0, i); if (s.dish === 'meal') { put('rice', dome(.15, .8), .52, .47, .05); }
    const G = s.group = new THREE.Group(); G.position.set(s.x, s.y, s.z); G.rotation.y = s.yaw; for (const k in P) { const q = new THREE.Mesh(mergeGeometries(P[k]), M[k]); q.castShadow = q.receiveShadow = true; if (k === 'wood' || k === 'thatch') w.statics.push(q); G.add(q); } w.scene.add(G);
    const hx = s.x + Math.cos(s.yaw) * -1.15 + Math.sin(s.yaw) * -.95, hz = s.z - Math.sin(s.yaw) * -1.15 + Math.cos(s.yaw) * -.95; if (/meal|rotte|ambali|fish/.test(s.dish)) w.fire(hx, s.y + .06, hz, .16, false);
  }
  eat(s) {
    const g = this.g, p = g.player, yaw = Math.atan2(s.x - s.sx, s.z - s.sz), c = Math.cos(yaw), n = Math.sin(yaw), at = (r, u, f) => new THREE.Vector3(s.sx + c * r + n * f, s.y + u, s.sz - n * r + c * f); if (p.lamp) p.lantern(false);
    p.pos.x = s.sx; p.pos.z = s.sz; p.yaw = p.aim = yaw; document.body.classList.add('eating'); document.querySelector('#tip').hidden = true; p.eat(s, () => { this.eaten.add(s.id); g.audio.heal(); g.ui.toast(t(W.fed), t(W.fedSub), 4200); this.m.learn('food'); g.saveSoon(); });
    const a = at(1.75, .95, .55), b = at(1.35, .85, .95), L = at(0, .72, .12); g.view.play(p.actFor, (cam, k) => { cam.position.lerpVectors(a, b, ease(k)); cam.lookAt(L); if (cam.fov !== 46) { cam.fov = 46; cam.updateProjectionMatrix(); } if (p.state !== 'eat') g.view.shot.t = 99; }, () => { document.body.classList.remove('eating'); cam55(g); g.view.snap(yaw + Math.PI); });
    if (s.cook) { s.cook.talkT = 4; s.cook.char.speaking = true; g.ui.said({ who: 'cook', ...SAY[this.said++ % SAY.length] }, 4); }
  }
  /** the nearest place, for the map, the compass and the hint */
  nearest(p) { let b = null, d = 1e9; for (const s of this.list) { const e = Math.hypot(s.sx - p.x, s.sz - p.z); if (e < d) { d = e; b = s; } } return b && { ...b, d }; }
  update(dt) {
    const g = this.g, p = g.player; for (const s of this.list) { const d = Math.hypot(s.x - p.pos.x, s.z - p.pos.z); s.group.visible = d < 120 || g.world.sunStatic.shadow.needsUpdate; if (d < 75 && !s.cook) { const i = this.list.indexOf(s); s.cook = this.m.npc['cook_' + s.id] = new Npc(g, 'cook_' + s.id, { model: COOK[i % COOK.length], tint: TINT[i % TINT.length] }, s.x - Math.sin(s.yaw) * .72, s.z - Math.cos(s.yaw) * .72, s.yaw, 'idle2'); s.cook.follow = true; } }
    if (p.fed > 0 && (p.fed -= dt) <= 0) { p.fed = 0; g.ui.toast(t(W.gone), '', 2200); }
    this.tipT = Math.max(0, (this.tipT ?? 0) - dt); if (!this.tipT && !g.inCombat && g.control && p.alive && p.hp < p.maxHp * .5) { const s = this.nearest(p.pos); if (s && s.d > 7 && s.d < 260) { this.tipT = 100; g.ui.tip(`${t(W.hungry)} ${Math.round(s.d)} m`, 6); } }
  }
  pack() { return { eaten: [...this.eaten], fed: Math.round(this.g.player.fed) }; }
  restore(q) { if (!q) return; this.eaten = new Set(q.eaten ?? []); this.g.player.fed = q.fed ?? 0; }
}
const COOK = ['woman', 'woman2', 'woman3'];
function cam55(g) { const c = g.view.camera; c.fov = 55; c.updateProjectionMatrix(); }
