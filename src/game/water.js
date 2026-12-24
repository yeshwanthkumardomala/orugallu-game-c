// Fetching water: fill a bucket or a pot at a well, a tank or a lake, carry it without running, and pour it where it is needed.
import * as THREE from 'three';
import { t } from './content.js';
import { O, LAKE, LOTS, TANK } from '../world/plan.js';
import { WELL } from '../world/terrain.js';
import { AREA } from '../world/areas.js';

const HOLDS = /bucket|pot|vase/, W = { fill: { en: 'Fill with water', te: 'నీళ్లు నింపు' }, pour: { en: 'Pour the water', te: 'నీళ్లు పోయి' }, done: { en: 'The jars are full', te: 'కాగులు నిండాయి' }, thanks: { en: 'Thank you, child', te: 'సల్లగుండు బిడ్డా' }, spill: { en: 'Walk gently: running spills the water', te: 'మెల్లగా నడువు: పరుగెడితే నీళ్లు ఒలుకుతాయి' }, goal: { en: 'Carry water to the jars', te: 'కాగులకు నీళ్లు మొయ్యి' }, douse: { en: 'Put out the fire', te: 'మంట ఆర్పు' } };
export { W as WATER_WORDS };
const RED = { x: 6.2, z: 78.5 }, V = new THREE.Vector3();
export class Water {
  constructor(m) {
    this.m = m; const g = this.g = m.g, w = g.world; this.count = 0; this.of = 3;
    this.sources = AREA ? [] : [{ x: WELL[0], z: WELL[1], r: 9.2 }, { x: LAKE.x, z: LAKE.z, r: LAKE.r + 5 }, { x: TANK.x + O.x, z: TANK.z + O.z, r: TANK.r + 4 }, ...LOTS.filter(l => l.k === 'well').map(l => ({ x: l.x + O.x, z: l.z + O.z, r: 4.2 }))];
    // three great jars by the village path, and another three at the city temple
    this.jars = (AREA ? [] : [[RED.x, RED.z], [O.x + 22, O.z + 24]]).map(([x, z]) => { const G = new THREE.Group(), y = w.terrain.surface(x, z), clay = new THREE.MeshStandardMaterial({ color: 0x9a5030, roughness: .85, map: w.assets.tex.clay_plaster_d, normalMap: w.assets.tex.clay_plaster_n }), geo = new THREE.LatheGeometry([[0, 0], [.16, 0], [.30, .16], [.38, .40], [.34, .62], [.22, .76], [.19, .80], [.25, .86], [.24, .88], [.17, .82], [.19, .76], [.31, .60], [0, .55]].map(p => new THREE.Vector2(...p)), 28), tops = [];
      for (let i = 0; i < 3; i++) { const q = new THREE.Mesh(geo, clay), a = i / 3 * 6.283 + .4, d = .48; q.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); q.castShadow = q.receiveShadow = true; G.add(q); const s = new THREE.Mesh(new THREE.CircleGeometry(.2, 20).rotateX(-Math.PI / 2), this.mat()); s.position.set(q.position.x, .74, q.position.z); s.visible = false; G.add(s); tops.push(s); w.physics.post(x + q.position.x, z + q.position.z, .34, y - 1, y + .86); }
      G.position.set(x, y, z); w.scene.add(G); return { x, z, tops, n: 0 }; });
  }
  restore(L) { (L ?? []).forEach((n, i) => { const j = this.jars[i]; if (!j) return; j.n = n; j.tops.forEach((q, k) => { q.visible = k < n; }); this.count = Math.max(this.count, n); }); }
  mat() { return this._m ??= new THREE.MeshStandardMaterial({ color: 0x20343a, roughness: .06, metalness: 0, envMapIntensity: 1.3 }); }
  /** what can be done with the vessel in hand, asked by the interaction list before "put down" */
  offer(o) {
    if (!HOLDS.test(o.kind)) return null; const g = this.g, p = g.player.pos;
    if (!(o.water > 0)) { if (AREA ? AREA.wet(p.x, p.z, 3) : this.sources.some(s => Math.hypot(p.x - s.x, p.z - s.z) < s.r)) return { label: () => t(W.fill), fn: () => this.fill(o) }; return null; }
    const j = this.jars.find(q => q.n < 3 && Math.hypot(p.x - q.x, p.z - q.z) < 2.4); if (j) return { label: () => t(W.pour), fn: () => this.pour(o, j) };
    const f = g.world.fires.find(q => q.size > .3 && q.m.visible && Math.hypot(q.x - p.x, q.z - p.z) < 2.2); if (f) return { label: () => t(W.douse), fn: () => { this.#tip(o); this.#splash(f.x, f.y + .3, f.z, 26); g.audio.hiss?.(f); f.m.visible = false; g.after(90, () => { f.m.visible = true; }); } }; return null;
  }
  fill(o) {
    const g = this.g; g.player.act('setdown', .9, () => { o.water = 1; if (!o.top) { o.top = new THREE.Mesh(new THREE.CircleGeometry(o.r * .74, 22).rotateX(-Math.PI / 2), this.mat()); g.world.scene.add(o.top); } o.top.visible = true; g.audio.step?.(o.pos, 'soil', 4); this.#splash(o.pos.x, o.pos.y + o.hy, o.pos.z, 14); if (!this.told) { this.told = true; g.ui.tip(t(W.spill), 6); } });
  }
  #tip(o) { o.water = 0; o.top.visible = false; this.g.player.act('carry', .6, () => { }); }
  pour(o, j) {
    const g = this.g; this.#tip(o); g.after(.25, () => this.#splash(j.x, g.player.pos.y + 1, j.z, 22)); j.tops[j.n].visible = true; j.n++; this.count = Math.max(this.count, j.n); g.saveSoon(); g.audio.ui('ok'); if (j.n === 3) { g.audio.quest(); g.ui.toast(t(W.done), t(W.thanks), 3600); this.m.earn(); this.m.learn('water'); }
  }
  #splash(x, y, z, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = .3 + Math.random() * .9; this.g.fx.emit(x, y, z, Math.cos(a) * s, .6 + Math.random() * 1.4, Math.sin(a) * s, .62, .74, .80, .55, .03, .015, .5 + Math.random() * .3, 7); } }
  update(dt) {
    const g = this.g, o = g.player.carrying; for (const p of g.rigid.props) { if (!p.top) continue; const up = V.set(0, 1, 0).applyQuaternion(p.body.rotation()).y; if (p.gone || up < .7 && p.water > 0) { p.water = 0; p.top.visible = false; if (!p.gone) this.#splash(p.pos.x, p.pos.y, p.pos.z, 18); } p.top.visible = p.water > 0; p.top.position.set(p.pos.x, p.pos.y + p.hy * (.30 + .42 * p.water), p.pos.z); p.top.rotation.set(Math.sin(g.clock * 5) * .03, 0, Math.cos(g.clock * 4.3) * .03); }
    if (o?.water > 0 && g.player.v > 2.4) { o.water -= dt * .10; this.d = (this.d ?? 0) - dt; if (this.d < 0) { this.d = .16; this.#splash(o.pos.x, o.pos.y + o.hy, o.pos.z, 2); } if (o.water <= 0) { o.water = 0; g.ui.toast(t(W.spill), '', 2200); } }
  }
}
