// Townspeople who go about their day: they walk between places, rest, greet, step aside, and run from a fight.
import * as THREE from 'three';
import { Npc } from './npc.js';
import { inCity, CAMPS } from '../world/plan.js';
import { pathDist } from '../world/terrain.js';

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export class Folk extends Npc {
  /** opts.vo is the voice, opts.head something carried on the head, spots the places visited in turn: [x, z, what to do there, facing] */
  constructor(g, id, opts, spots) {
    super(g, id, opts, spots[0][0], spots[0][1], spots[0][3] ?? 0, spots[0][2] ?? 'idle'); this.spots = spots; this.k = 0; this.wait = 2 + Math.random() * 8; this.body.on = false; this.radius = .3; this.height = 1.7; this.vo = opts.vo; this.v = 0; this.legs = .92 + Math.random() * .16; this.follow = false;
    if (opts.head) { const s = g.assets.gltf[opts.head]?.scene; if (s) this.char.bones.forEach(b => { const o = s.clone(), box = new THREE.Box3().setFromObject(o), h = box.max.y - box.min.y, k = .24 / h; o.scale.multiplyScalar(k); o.position.set(-(box.min.x + box.max.x) / 2 * k, .205 - box.min.y * k, .0 - (box.min.z + box.max.z) / 2 * k); o.traverse(m => { if (m.isMesh) m.castShadow = true; }); b.head.add(o); }); this.char.capped = true; }
  }
  #go(to, speed, dt) {
    const g = this.game; this.repath = (this.repath ?? 0) - dt; if (!this.path || this.repath <= 0 && !this.path.length) { this.path = g.nav.clear(this.pos, to) ? [to] : g.nav.path(this.pos, to) ?? [to]; this.repath = 2; }
    while (this.path.length > 1 && Math.hypot(this.path[0].x - this.pos.x, this.path[0].z - this.pos.z) < .6) this.path.shift(); const q = this.path[0]; let dx = q.x - this.pos.x, dz = q.z - this.pos.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const p = g.player.pos, px = this.pos.x - p.x, pz = this.pos.z - p.z, d = Math.hypot(px, pz); if (d < 1.5 && d > .01 && px * dx + pz * dz < 0) { const s = Math.sign(dx * pz - dz * px) || 1; dx += -dz * s * -.9; dz += dx * s * .9; const n = Math.hypot(dx, dz); dx /= n; dz /= n; } // step round the player
    this.v += (speed - this.v) * Math.min(1, dt * 4); const x0 = this.pos.x, z0 = this.pos.z; g.world.physics.move(this, dx * this.v * dt, dz * this.v * dt); this.stuck = Math.hypot(this.pos.x - x0, this.pos.z - z0) < this.v * dt * .2 ? (this.stuck ?? 0) + dt : 0;
    this.yaw += wrap(Math.atan2(dx, dz) - this.yaw) * Math.min(1, dt * 6); return Math.hypot(to.x - this.pos.x, to.z - this.pos.z);
  }
  /** keep only the places that can be reached on foot, moved to the nearest open ground */
  #check() {
    const g = this.game, n = g.nav, q0 = this.spots.find(q => n.free[n.cell(q[0], q[1])]) ?? this.spots[0];
    this.spots = this.spots.filter(q => { const a = { x: q[0], z: q[1] }; if (!n.free[n.cell(a.x, a.z)]) { const c = n.nearestFree(a.x, a.z); if (c < 0) return false; const p = n.at(c); q[0] = p.x; q[1] = p.z; } return q === q0 || !!n.path({ x: q0[0], z: q0[1] }, { x: q[0], z: q[1] }, 30000); });
    const q = this.spots[0] ?? q0; if (!this.spots.length) this.spots = [q0]; this.pos.set(q[0], g.world.physics.floor(q[0], q[1]), q[1]); this.checked = true;
  }
  update(dt) {
    if (this.game.player.pos.distanceTo(this.pos) > 150) { this.char.root.visible = false; return; }
    if (!this.checked) this.#check();
    if (this.hidden) { this.char.root.visible = false; return; } const g = this.game, p = g.player, c = this.char, d = Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z), far = d > 70; if (far && (this.skip = !this.skip)) { this.owe = dt; } if (this.owe && !this.skip) { dt += this.owe; this.owe = 0; }
    this.calmT = Math.max(0, (this.calmT ?? 0) - dt); let clip = 'idle', sp = 1;
    const ph = g.world.physics, busy = this.talkT > 0;
    if (g.inCombat && d < 20) { if (!(this.calmT > 0)) { this.path = null; const a = Math.atan2(this.pos.x - p.pos.x, this.pos.z - p.pos.z) + (Math.random() - .5); this.away = { x: this.pos.x + Math.sin(a) * 14, z: this.pos.z + Math.cos(a) * 14 }; } this.calmT = 4; }
    if (this.calmT > 0 && this.away) { if (this.#go(this.away, 3.6, dt) < 1.2 || this.stuck > .6) { this.away = { x: this.pos.x + (Math.random() - .5) * 16, z: this.pos.z + (Math.random() - .5) * 16 }; this.path = null; this.stuck = 0; } clip = 'jog'; sp = this.v / c.meta.jog.speed; if (this.calmT <= .1) { this.path = null; this.away = null; } }
    else if (busy) { this.talkT -= dt; this.v = 0; this.yaw += wrap(Math.atan2(p.pos.x - this.pos.x, p.pos.z - this.pos.z) - this.yaw) * Math.min(1, dt * 5); clip = this.id.length % 2 ? 'talk' : 'talk2'; if (this.talkT <= 0) c.speaking = false; }
    else if (this.bumpT > 0) { this.bumpT -= dt; clip = null; }
    else if (this.wait > 0) { this.wait -= dt; this.v = 0; const s = this.spots[this.k]; clip = s[2] ?? 'idle'; if (s[3] !== undefined) this.yaw += wrap(s[3] - this.yaw) * Math.min(1, dt * 3); if (this.wait <= 0) { this.k = (this.k + 1) % this.spots.length; this.path = null; } }
    else { const s = this.spots[this.k]; if (this.#go({ x: s[0], z: s[1] }, 1.22 * this.legs, dt) < .55) { this.wait = 5 + Math.random() * 11; this.path = null; } else if (this.stuck > 1.5) { this.stuck = 0; this.k = (this.k + 1) % this.spots.length; this.path = null; } clip = 'walk'; sp = Math.max(.5, this.v / c.meta.walk.speed); }
    // people are solid: they give way when walked into, and say so when run into
    if (d < .66 && d > .001 && Math.abs(p.pos.y - this.pos.y) < 1.2) { const k = .66 - d, x = (this.pos.x - p.pos.x) / d, z = (this.pos.z - p.pos.z) / d; ph.move(this, x * k, z * k); if (p.v > 2.6 && !(this.bumpT > 0) && !(this.bumped > 0)) { this.bumpT = .5; this.bumped = 5; c.play(Math.random() < .5 ? 'hitL' : 'hitR', .06, { restart: true }); g.bark(this, 'bump', true); } }
    this.bumped = Math.max(0, (this.bumped ?? 0) - dt);
    for (const n of Object.values(g.mission.npc)) if (n !== this && n.spots && !n.hidden) { const x = this.pos.x - n.pos.x, z = this.pos.z - n.pos.z, e = Math.hypot(x, z); if (e < .6 && e > .001) ph.move(this, x / e * (.6 - e) * .5, z / e * (.6 - e) * .5); }
    const y = ph.support(this.pos.x, this.pos.z, this.pos.y, .42); this.pos.y += (y - this.pos.y) * Math.min(1, dt * 10); c.root.rotation.y = this.yaw; if (clip) c.play(clip, .28, clip === 'walk' || clip === 'jog' ? { speed: sp } : {}); c.update(dt, g.view.camera.position);
    if (d < 5 && c.level === 0 && clip !== 'jog' && !/carve|pray/.test(clip)) c.look(V.set(p.pos.x, p.pos.y + 1.6, p.pos.z), .7);
    if (d < 3.4 && !busy && !g.talking && !g.inCombat && !g.inScene) { this.hello = (this.hello ?? Math.random() * 2) - dt; if (this.hello <= 0) { this.hello = 40 + Math.random() * 40; g.bark(this, !p.char.stowed && p.weapon !== 'fists' ? 'blade' : 'greet'); } }
  }
}
const V = new THREE.Vector3();

const DRAPE = [[0x9a4418, 0x3a2a1a], [0xcfc4ae, 0x3c4a52], [0x24201f, 0x24201f], [0x8c1d18, 0x8c1d18], [0x2c5a5c, 0x23484a], [0xc08a2a, 0x6a1a20]];
const drape = i => { const [a, b] = DRAPE[i % DRAPE.length]; return { dhoti: a, pallu: a, blouse: b, sash: [0x7a5a1a, 0x2a4a3a, 0x8a1c14, 0x3a2a4a][i % 4], ...(i % 3 ? {} : { gold: 0xb9bdc2 }) }; };
/** model, tint, voice, extras, route */
export const COURT = [
  ['woman3', drape(0), 'f1', { head: 'brass_pot_01' }, [[21, 41, 'idle'], [6, 55, 'idle2'], [1, 68, 'idle'], [14, 56, 'idle2']]],
  ['trader', { quilt: 0x2a6a78, sash: 0xa8782a, turban: 0xc2561c, dhoti: 0xd8cba4 }, 'm1', {}, [[-13, 47, 'talk'], [-34, 44, 'idle'], [-52, 40.5, 'idle2'], [-30, 52, 'idle']]],
  ['woman3', drape(1), 'f2', {}, [[4, 57, 'idle2'], [-9, 48, 'idle'], [2, 24, 'pray', 3.14], [-20, 45.5, 'idle', 3.14]]],
  ['mail', { sash: 0x5a1a14, dhoti: 0xb8ad92 }, 'g', { weapon: 'sword' }, [[-57, 44, 'idle', 1.2], [-40, 52, 'idle2'], [-6, 57, 'idle'], [-38, 30, 'idle2']]],
  ['levy', { turban: 0xcdbf9c, sash: 0x4a3a22, dhoti: 0xcfc2a2 }, 'g', { weapon: 'curved', shield: 'tall' }, [[18, 52, 'idle'], [24, 26, 'idle2'], [22, 6, 'idle'], [24, 40, 'idle2']]],
  ['woman3', drape(3), 'f1', { head: 'wicker_basket_01' }, [[-48, 50, 'idle'], [-16, 52, 'idle2'], [8, 62, 'idle'], [-28, 60, 'idle']]],
  ['youth', { dhoti: 0xb49a64, sash: 0x2e4a5a }, 'm2', {}, [[-29, 20, 'carve', 2.4], [-24, 30, 'idle'], [-35, 24, 'idle2'], [-30, 38, 'idle']]],
  ['trader', { quilt: 0x7a2a22, sash: 0x2a3a4a, turban: 0xd8c9a0, dhoti: 0xe0d6bc }, 'm2', {}, [[12, 72, 'talk2'], [2, 63, 'idle'], [10, 45, 'idle2'], [16, 60, 'idle']]],
  ['woman3', drape(4), 'f2', {}, [[-4, 27, 'idle'], [16, 30, 'idle2'], [18, 44, 'idle'], [4, 34, 'idle']]],
  ['youth', { dhoti: 0xc4b894, sash: 0x8a1c14 }, 'm1', {}, [[-18, 34, 'idle2'], [-40, 38, 'idle'], [-24, 54, 'idle2']]],
  ['woman3', drape(2), 'f1', {}, [[-44, 60, 'idle'], [-56, 66, 'idle2'], [-30, 66, 'idle']]],
  ['trader', { quilt: 0x4a5a2c, sash: 0x6a1a14, turban: 0x8a1c14, dhoti: 0xd4c8a8 }, 'm1', {}, [[26, 62, 'idle'], [6, 74, 'idle2'], [-12, 72, 'idle']]],
];
export const STREET = [
  ['trader', { quilt: 0x2a6a78, sash: 0xa8782a, turban: 0xc2561c, dhoti: 0xd8cba4 }, 'm1', {}, [[-104, 4, 'talk'], [-126, -3, 'idle'], [-150, 3, 'idle2'], [-116, 2, 'idle']]],
  ['woman3', drape(0), 'f1', { head: 'brass_pot_01' }, [[-90, 5, 'idle'], [-120, 1, 'idle2'], [-165, -4, 'idle'], [-140, 4, 'idle']]],
  ['mail', { sash: 0x5a1a14, dhoti: 0xb8ad92 }, 'g', { weapon: 'sword' }, [[-80, 5, 'idle2'], [-110, -3, 'idle'], [-85, -5, 'idle']]],
  ['woman3', drape(1), 'f2', {}, [[-108, -4, 'idle'], [-95, 2, 'idle2'], [-78, 3, 'idle', 1.57]]],
  ['levy', { turban: 0xcdbf9c, sash: 0x4a3a22, dhoti: 0xcfc2a2 }, 'g', { weapon: 'curved', shield: 'tall' }, [[-228, 5, 'idle'], [-200, -3, 'idle2'], [-170, 3, 'idle']]],
  ['woman3', drape(3), 'f1', { head: 'wicker_basket_01' }, [[-134, 4, 'idle'], [-160, 1, 'idle2'], [-190, 4, 'idle']]],
  ['youth', { dhoti: 0xb49a64, sash: 0x2e4a5a }, 'm2', {}, [[-130, -5, 'idle2'], [-100, 1, 'idle'], [-88, -4, 'idle']]],
  ['trader', { quilt: 0x7a2a22, sash: 0x2a3a4a, turban: 0xd8c9a0, dhoti: 0xe0d6bc }, 'm2', {}, [[-180, -4, 'talk2'], [-205, 3, 'idle'], [-150, -2, 'idle2']]],
  ['woman3', drape(4), 'f2', {}, [[-60, 20, 'idle'], [-60, -20, 'idle2'], [-40, -30, 'idle']]],
  ['trader', { quilt: 0x4a5a2c, sash: 0x6a1a14, turban: 0x8a1c14, dhoti: 0xd4c8a8 }, 'm1', {}, [[50, 6, 'idle'], [40, 30, 'idle2'], [58, -14, 'idle']]],
];
export function people(m, list, id = 'folk') {
  const g = m.g, n = { 5: 3, 6: 4, 9: 8, 12: 12 }[g.world.q.crowd] ?? 8;
  list.slice(0, n).forEach(([model, tint, vo, x, spots], i) => { const f = new Folk(g, id + i, { model, tint, vo, ...x }, spots); m.npc[f.id] = f; });
}
/** a crowd that keeps up with the player: whoever is left far behind takes up a new errand nearby, out of sight */
const CROWD = [['woman3', drape(0), 'f1', { head: 'brass_pot_01' }], ['trader', { quilt: 0x2a6a78, sash: 0xa8782a, turban: 0xc2561c, dhoti: 0xd8cba4 }, 'm1', {}], ['woman2', { pallu: 0x245068, blouse: 0x7a4a16 }, 'f2', {}], ['youth', { dhoti: 0xb49a64, sash: 0x2e4a5a }, 'm2', {}], ['woman3', drape(3), 'f1', { head: 'wicker_basket_01' }], ['elder', { shawl: 0x6a5a2a }, 'm1', {}], ['levy', { turban: 0xcdbf9c, sash: 0x4a3a22, dhoti: 0xcfc2a2 }, 'g', { weapon: 'spear' }], ['woman', { pallu: 0x7a1c22, blouse: 0x2b5a4a }, 'f2', {}], ['trader', { quilt: 0x7a2a22, sash: 0x2a3a4a, turban: 0xd8c9a0, dhoti: 0xe0d6bc }, 'm2', {}], ['woman3', drape(4), 'f2', {}], ['youth', { dhoti: 0xc4b894, sash: 0x8a1c14 }, 'm1', { head: 'wicker_basket_01' }], ['mail', { sash: 0x5a1a14, dhoti: 0xb8ad92 }, 'g', { weapon: 'sword' }]];
class Passer extends Folk {
  update(dt) {
    const g = this.game, p = g.player.pos; if (!g.free && !g.mission.finished && !inCity(p.x, p.z)) { this.char.root.visible = false; this.checked = false; return; } if (!this.checked || Math.hypot(p.x - this.pos.x, p.z - this.pos.z) > 72) { if ((this.look = (this.look ?? Math.random()) - dt) > 0) { if (!this.checked) this.char.root.visible = false; return; } this.look = .8; if (!this.#near(p)) return; }
    super.update(dt);
  }
  #near(p) {
    const n = this.game.nav, S = []; for (let i = 0; i < 40 && S.length < 4; i++) { const a = Math.random() * 6.283, d = S.length ? 8 + Math.random() * 26 : 34 + Math.random() * 26, o = S[0] ?? [p.x, p.z], x = o[0] + Math.cos(a) * d, z = o[1] + Math.sin(a) * d; if (!(inCity(x, z) || pathDist(x, z) < 4) || CAMPS.some(c => Math.hypot(c.x - x, c.z - z) < 34) || !n.free[n.cell(x, z)] || inCity(x, z) && Math.abs(n.h[n.cell(x, z)]) > .5 || S.length && !n.path({ x: S[0][0], z: S[0][1] }, { x, z }, 2500)) continue; S.push([x, z, S.length % 2 ? 'idle' : 'idle2']); }
    if (S.length < 2) return false; this.spots = S; this.k = 1; this.wait = 0; this.path = null; this.checked = true; this.pos.set(S[0][0], this.game.world.physics.floor(S[0][0], S[0][1]), S[0][1]); return true;
  }
}
export function crowd(m) { const g = m.g, n = { 5: 5, 6: 6, 9: 9, 12: 12 }[g.world.q.crowd] ?? 8; CROWD.slice(0, n).forEach(([model, tint, vo, x], i) => { const f = new Passer(g, 'pass' + i, { model, tint, vo, ...x }, [[-60, 0]]); m.npc[f.id] = f; }); }
/** anyone in the street can be spoken to; people with a part in the story keep their own words */
export function chatter(m) {
  const g = m.g; for (const n of Object.values(m.npc)) { if (!n.vo) n.vo = /^woman/.test(n.char.opts.model) ? n.id.length % 2 ? 'f1' : 'f2' : n.char.opts.model === 'soldier' ? 'g' : /^(x|p|c)\d/.test(n.id) ? 'm1' : null; if (!n.vo || /band/.test(n.id) || /carve|pray|dance/.test(n.clip) && !n.spots) continue;
    g.interact.add({ get x() { return n.pos.x; }, get z() { return n.pos.z; }, r: 1.9, idle: true, label: () => g.t('chat'), on: () => !n.hidden && !g.inCombat && !(n.talkT > 0), fn: () => g.bark(n, n.vo === 'g' ? 'guard' : 'greet', true) }); }
}
