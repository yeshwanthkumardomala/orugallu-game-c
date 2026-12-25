// Animals: a horse to ride, temple elephants, village dogs, grazing cattle, peacocks, and mynas that fly up when you come close.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { t } from './content.js';
import { O, LAKE, inCity } from '../world/plan.js';

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a);
//            stride m   leg swing    knee   body bob   collision   height
const KIND = {
  horse: { gait: [[1.75, .30, .75, .012], [2.55, .44, 1.05, .035], [5.6, .74, 1.35, .10]], at: [2.4, 5.2], r: .58, h: 1.9 }, elephant: { gait: [[2.3, .24, .55, .03]], at: [], r: 1.15, h: 2.6 },
  dog: { gait: [[.52, .36, .7, .008], [.95, .62, 1.0, .02]], at: [1.7], r: .2, h: .6 }, cow: { gait: [[1.35, .27, .7, .012]], at: [], r: .55, h: 1.5 }, peacock: { gait: [[.42, .4, 0, .01]], at: [], r: .2, h: .8 }, myna: { r: .05, h: .2 },
};
const STEP = { bup_L: 0, fup_L: .25, bup_R: .5, fup_R: .75 }, TROT = { bup_L: 0, fup_R: 0, bup_R: .5, fup_L: .5 }, RUN = { bup_L: 0, bup_R: .12, fup_L: .45, fup_R: .57 };
const W = { ride: { en: 'Ride', te: 'స్వారీ చేయి' }, pet: { en: 'Pet the dog', te: 'కుక్కను నిమురు' }, feed: { en: 'Greet the elephant', te: 'ఏనుగును పలకరించు' }, rideTip: { touch: { en: 'Left thumb rides: push further to gallop. Tap the hand to get down.', te: 'ఎడమ బొటనవేలితో స్వారీ, దూరం లాగితే దౌడు. చేతి గుండీ నొక్కితే దిగుతావు.' }, en: 'Move to ride, sprint to gallop. Interact to get down.', te: 'కదిలితే గుర్రం నడుస్తుంది, పరుగు నొక్కితే దౌడు. దిగడానికి E.' }, call: { en: 'Your horse is coming', te: 'నీ గుర్రం వస్తోంది' }, far: { en: 'Find a horse first', te: 'ముందు ఒక గుర్రాన్ని వెతుకు' } };
export { W as ANIMAL_WORDS };

export class Beast {
  constructor(g, kind, x, z, yaw = 0, k = 1) {
    this.g = g; this.kind = kind; this.K = KIND[kind]; const src = g.assets.gltf[kind].scene; this.root = SkeletonUtils.clone(src); this.B = {}; this.rest = {}; this.root.traverse(o => { if (o.isBone) { this.B[o.name] = o; this.rest[o.name] = o.position.clone(); } if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.material = skinMat(g, o.material); } });
    this.root.scale.setScalar(k); this.pos = this.root.position; this.radius = this.K.r * k; this.height = this.K.h * k; this.yaw = yaw; this.v = 0; this.ph = Math.random(); this.down = 0; this.look = 0; this.home = { x, z }; g.world.scene.add(this.root); this.place(x, z);
    this.body = kind === 'myna' ? null : g.world.physics.post(x, z, this.radius, this.pos.y - .5, this.pos.y + this.height); if (this.body) this.body.on = false;
  }
  place(x, z) { const n = this.g.nav, c = n.cell(x, z); if (!n.free[c]) { const q = n.nearestFree(x, z); if (q >= 0) { const p = n.at(q); x = p.x; z = p.z; } } this.pos.set(x, this.g.world.physics.floor(x, z), z); this.root.rotation.y = this.yaw; }
  /** walk toward a point; returns how far is left */
  go(to, speed, dt, rate = 2.4) { const dx = to.x - this.pos.x, dz = to.z - this.pos.z, d = Math.hypot(dx, dz), a = wrap(Math.atan2(dx, dz) - this.yaw); this.yaw += Math.sign(a) * Math.min(Math.abs(a), rate * dt); this.v += ((Math.abs(a) > 1.2 ? speed * .35 : speed) - this.v) * Math.min(1, dt * 2.5); this.move(dt); return d; }
  move(dt) { const ph = this.g.world.physics, x = this.pos.x, z = this.pos.z; if (this.v > .02) ph.move(this, Math.sin(this.yaw) * this.v * dt, Math.cos(this.yaw) * this.v * dt, .32); if (this.kind === 'horse') { const hx = Math.sin(this.yaw) * 1.25, hz = Math.cos(this.yaw) * 1.25, q = { pos: { x: this.pos.x + hx, y: this.pos.y, z: this.pos.z + hz }, radius: .34, height: 2.3 }; ph.move(q, 0, .0001, .5); const ex = q.pos.x - this.pos.x - hx, ez = q.pos.z - this.pos.z - hz; if (Math.abs(ex) + Math.abs(ez) > .004) { this.pos.x += Math.max(-.12, Math.min(.12, ex)); this.pos.z += Math.max(-.12, Math.min(.12, ez)); this.v *= 1 - Math.min(1, dt * 5); } } this.blocked = this.v > .2 && Math.hypot(this.pos.x - x, this.pos.z - z) < this.v * dt * .25 ? (this.blocked ?? 0) + dt : 0; const y = ph.support(this.pos.x, this.pos.z, this.pos.y, .36); this.pos.y += (y - this.pos.y) * Math.min(1, dt * 11); }
  /** legs, back, neck and tail for the present speed */
  pose(dt) {
    const B = this.B, v = this.v, G = this.K.gait, k = this.root.scale.x, t = this.g.clock; if (!G) return; const i = this.K.at.filter(a => v > a * k).length, [stride, A0, F, bob] = G[i], live = Math.min(1, v / (stride * .35)), A = A0 * live; this.ph = (this.ph + v / (stride * k) * dt) % 1; const off = this.kind === 'horse' ? [STEP, TROT, RUN][i] : i ? this.kind === 'dog' ? RUN : TROT : STEP;
    if (B.legb_L) { B.legb_L.rotation.x = Math.sin(this.ph * TAU) * A; B.legb_R.rotation.x = -Math.sin(this.ph * TAU) * A; }
    else for (const n in off) { const a = (this.ph + off[n]) * TAU, c = Math.cos(a), s = Math.max(0, -Math.sin(a)) * live, side = n.slice(-2), f = n[0] === 'f'; B[n].rotation.x = -c * A - (f ? s * .22 : s * .16); B[(f ? 'flo' : 'blo') + side].rotation.x = f ? s * F : -s * F * .62; B[(f ? 'fft' : 'bft') + side].rotation.x = f ? s * F * .8 : s * F * .9; }
    const run = i === 2, pitch = run ? Math.sin(this.ph * TAU) * .085 : 0; if (B.hips) { B.hips.position.y = this.rest.hips.y + Math.sin(this.ph * TAU * (run ? 1 : 2)) * bob * live; B.hips.rotation.x = pitch; } if (B.chest) B.chest.rotation.x = -pitch * .5;
    this.down += ((this.eat && v < .1 ? 1 : 0) - this.down) * Math.min(1, dt * 1.6); const nod = Math.sin(this.ph * TAU * (run ? 1 : 2)) * .05 * live + Math.sin(t * 1.3 + this.home.x) * .02, d = this.down, chew = d * Math.sin(t * 5.2) * .03, turn = this.look = this.look + ((this.lookAt ?? 0) - this.look) * Math.min(1, dt * 2);
    if (B.neck1) { B.neck1.rotation.set((this.kind === 'cow' ? .85 : this.kind === 'dog' ? .5 : 1.0) * d + nod + (run ? .28 : 0), turn * .5, 0); } if (B.neck2) B.neck2.rotation.set(.75 * d + (run ? .12 : 0), turn * .25, 0); if (B.head) B.head.rotation.set((this.kind === 'cow' ? .35 : this.kind === 'elephant' ? 0 : -.25) * d + nod * .6 + chew, turn * (this.kind === 'elephant' ? .3 : .3), 0);
    if (B.tail1) { const w = this.kind === 'dog' ? (this.glad > 0 ? Math.sin(t * 17) * .6 : Math.sin(t * 2.2) * .12) : Math.sin(t * 1.6 + this.home.z) * .22 * (Math.sin(t * .37 + this.home.x) > .1 ? 1 : .25); B.tail1.rotation.set(run ? -.8 : -.06 * v, 0, this.kind === 'dog' ? 0 : w); if (this.kind === 'dog') B.tail1.rotation.y = w; B.tail2.rotation.set(run ? -.35 : 0, 0, w * .8); }
    if (B.ear_L) { const f = (Math.sin(t * 1.5 + this.home.x) * .5 + .5) * .42; B.ear_L.rotation.y = f - .1; B.ear_R.rotation.y = -f + .1; const s = Math.sin(t * .8 + this.home.x), g = this.trunk = (this.trunk ?? 0) + ((this.raise > 0 ? 1 : 0) - (this.trunk ?? 0)) * Math.min(1, dt * 1.7); B.tr1.rotation.set(.05 * s - g * .75, 0, s * .06); B.tr2.rotation.set(.08 * s - g * .75, 0, s * .10); B.tr3.rotation.set(.14 * s - g * .8, 0, s * .12); B.tr4.rotation.set(.22 * s - g * .5 - .15, 0, 0); this.raise = Math.max(0, (this.raise ?? 0) - dt); }
    this.root.rotation.set(0, this.yaw, 0);
  }
  /** true when it is worth moving at all */
  seen(far = 130) { const c = this.g.view.camera.position, d = Math.hypot(c.x - this.pos.x, c.z - this.pos.z), on = d < far; if ((d < 20) !== this.casts) { this.casts = d < 20; this.root.traverse(m => { if (m.isMesh) m.castShadow = this.casts; }); } this.root.visible = on && (d < 14 || !this.g.world.camDir || (this.pos.x - c.x) * this.g.world.camDir.x + (this.pos.z - c.z) * this.g.world.camDir.z > -4); return on; }
  block(on) { const b = this.body; if (!b) return; b.x = this.pos.x; b.z = this.pos.z; b.y0 = this.pos.y - .5; b.y1 = this.pos.y + this.height; b.on = on; }
}
const mats = new Map();
function skinMat(g, m) {
  if (mats.has(m.uuid)) return mats.get(m.uuid); const T = g.assets.tex, q = m.clone(); q.vertexColors = !!m.vertexColors; q.envMapIntensity = .9; if (m.name === 'hide' || m.name === 'cloth') { const n = (m.name === 'hide' ? T.brown_leather_n : T.cotton_jersey_n).clone(); n.wrapS = n.wrapT = THREE.RepeatWrapping; n.repeat.set(3, 3); n.needsUpdate = true; q.normalMap = n; q.normalScale.set(.55, .55); } q.shadowSide = THREE.DoubleSide; mats.set(m.uuid, q); mats.set(q.uuid, q); return q;
}

/** the horse under a rider */
class Horse extends Beast {
  constructor(...a) { super(a[0], 'horse', ...a.slice(1)); const g = this.g; this.saddle = 1.36 * this.root.scale.x; this.item = g.interact.add({ get x() { return self.pos.x; }, get z() { return self.pos.z; }, r: 2.3, label: () => t(W.ride), on: () => !this.rider && !g.inCombat && !g.player.carrying && g.player.alive && this.near(), fn: () => this.mount(g.player) }); const self = this; }
  near() { return true; }
  mount(p) { p.lantern(false); p.char.stow(true); this.block(false); this.rider = p; p.horse = this; p.set('ride'); p.v = 0; this.up = 0; this.from = p.pos.clone(); this.g.animals.mine = this; this.g.audio.whoosh(p.pos, .6); if (!this.g.taughtRide) { this.g.taughtRide = true; this.g.ui.tip(t(W.rideTip), 7); } this.g.view.pov = false; }
  dismount(thrown) {
    const p = this.rider; if (!p) return; const g = this.g; this.rider = null; p.horse = null; this.v = 0; for (const s of [1, -1, 0]) { const a = this.yaw + (s ? s * Math.PI / 2 : Math.PI), d = s ? 1.15 : 1.9, x = this.pos.x + Math.sin(a) * d, z = this.pos.z + Math.cos(a) * d; if (!g.nav.free[g.nav.cell(x, z)] && s) continue; p.pos.set(x, g.world.physics.support(x, z, this.pos.y + .3, .5), z); break; }
    p.vy = 0; p.grounded = true; p.yaw = p.aim = this.yaw; p.dir = this.yaw; if (!thrown) p.set('move'); this.home = { x: this.pos.x, z: this.pos.z }; g.audio.step(p.pos, g.surface(p.pos), 4);
  }
  /** called by the player each frame while mounted */
  ride(dt, input, free, mag, heading) {
    this.root.visible = true; const g = this.g, p = this.rider, sprint = free && input.held('sprint') && mag > .4 && p.stam > 2, want = mag < .08 ? 0 : sprint ? 9.2 : mag < .55 ? 1.8 : 4.3; this.up = Math.min(1, this.up + dt * 2.4);
    if (this.up < 1) { this.v = 0; } else { this.v += (want - this.v) * Math.min(1, dt * (want > this.v ? 1.5 : 2.3)); if (mag > .08) { const a = wrap(heading - this.yaw), rate = 2.9 - Math.min(1.7, this.v * .19); this.yaw = wrap(this.yaw + Math.sign(a) * Math.min(Math.abs(a), rate * dt)); this.bank = (this.bank ?? 0) + (Math.max(-1, Math.min(1, a)) * Math.min(1, this.v / 7) * -.10 - (this.bank ?? 0)) * Math.min(1, dt * 4); } else this.bank = (this.bank ?? 0) * (1 - Math.min(1, dt * 5)); if (sprint) { p.stam -= dt * 4; p.regen = .4; } this.move(dt); if (this.blocked > .05) this.v *= 1 - Math.min(1, dt * 8); }
    this.pose(dt); this.root.rotation.z = this.bank ?? 0; const hoof = Math.floor(this.ph * 4); if (hoof !== this.hoof && this.v > .4) { this.hoof = hoof; g.audio.step(this.pos, g.surface(this.pos), this.v > 5 ? 5.5 : 4); if (this.v > 4) g.fx.dust(this.pos, 3); }
    const k = this.up * this.up * (3 - 2 * this.up), y = this.pos.y + this.saddle - .98 + (this.B.hips.position.y - this.rest.hips.y), bx = this.pos.x - Math.sin(this.yaw) * .04, bz = this.pos.z - Math.cos(this.yaw) * .04; p.pos.set(this.from.x + (bx - this.from.x) * k, this.from.y + (y - this.from.y) * k + Math.sin(this.up * Math.PI) * .35, this.from.z + (bz - this.from.z) * k); if (this.up >= 1) p.pos.set(bx, y, bz); p.yaw = this.yaw; p.v = this.v; p.vy = 0; p.grounded = true;
    // riding men down, and a cut from the saddle
    this.cut = Math.max(0, (this.cut ?? 0) - dt); if (free && this.up >= 1 && input.hit('light') && this.cut <= 0 && !p.W.bare) { p.char.stow(false); p.quietFor = 0; this.cut = .85; p.char.playUp('light1', .08, { restart: true, speed: 1.15 }); g.audio.whoosh(p.pos, 1); g.after(.28, () => { for (const e of g.enemies) if (e.alive && !e.ally && e.dist(this) < 2.6) { e.receive(p, { kind: 'heavy', dmg: 30 + this.v * 2 }); g.hitstop(.05); g.shake(.4); } }); }
    if (this.v > 4.5) for (const e of g.enemies) if (e.alive && !e.ally && e.kind !== 'sparring' && !(e.trod > g.clock) && Math.hypot(e.pos.x - this.pos.x - Math.sin(this.yaw) * 1.1, e.pos.z - this.pos.z - Math.cos(this.yaw) * 1.1) < .95) { e.trod = g.clock + 1.5; e.receive(p, { kind: 'heavy', dmg: 24, knock: true }); g.shake(.5); g.audio.thud(e.pos, 1); }
    if (free && this.up >= 1 && this.v < 6 && (input.hit('interact') || input.hit('jump') || input.hit('dodge'))) { input.eat?.('interact'); input.eat?.('jump'); this.dismount(); }
  }
  update(dt) {
    if (this.rider || !this.seen(150) && !this.coming) return; const p = this.g.player;
    if (this.coming) { const d = this.pos.distanceTo(p.pos); if (d < 3 || p.horse) { this.coming = null; this.path = null; this.home = { x: this.pos.x, z: this.pos.z }; } else { this.re = (this.re ?? 0) - dt; if (this.re <= 0 || !this.path?.length) { this.re = 1.5; const n = this.g.nav; this.path = n.clear(this.pos, p.pos) ? [{ x: p.pos.x, z: p.pos.z }] : n.path(this.pos, p.pos, 20000) ?? [{ x: p.pos.x, z: p.pos.z }]; } if (this.go(this.path[0], d > 12 ? 8 : 3.4, dt, 3.4) < 1.6) this.path.shift(); this.block(false); this.pose(dt); return; } }
    this.v *= 1 - Math.min(1, dt * 4); const d = this.pos.distanceTo(p.pos); this.t = (this.t ?? R(2, 8)) - dt; if (this.t <= 0) { this.t = R(5, 12); this.eat = Math.random() < .5; } if (d < 6) this.eat = false; this.lookAt = d < 7 ? Math.max(-1, Math.min(1, wrap(Math.atan2(p.pos.x - this.pos.x, p.pos.z - this.pos.z) - this.yaw))) : 0; this.block(d < 12); this.pose(dt);
  }
}

/** cattle, peacocks, dogs and elephants: they wander, stop, eat and look round */
class Roamer extends Beast {
  constructor(g, kind, x, z, o = {}) {
    super(g, kind, x, z, R(0, 6), o.k ?? 1); this.o = o; this.wait = R(1, 9); this.eat = kind === 'cow'; this.i = 0; const self = this;
    if (kind === 'dog') g.interact.add({ get x() { return self.pos.x; }, get z() { return self.pos.z; }, r: 1.5, idle: true, label: () => t(W.pet), on: () => !g.inCombat && !g.player.horse && self.root.visible, fn: () => { g.player.act('pickup', .9, () => { self.friend = 150; self.glad = 6; g.audio.bark?.(self.pos); g.mission.learn('dog'); }); } });
    if (kind === 'elephant') g.interact.add({ get x() { return self.pos.x; }, get z() { return self.pos.z; }, r: 3.4, idle: true, label: () => t(W.feed), on: () => !g.inCombat && !g.player.horse && self.root.visible && !(self.raise > 0), fn: () => { g.player.act('namaste', 2.4, () => { self.raise = 4; self.wait = 6; g.audio.trumpet?.(self.pos); g.mission.learn('elephant'); }); } });
  }
  next() { const o = this.o; if (o.route) { this.i = (this.i + 1) % o.route.length; return { x: o.route[this.i][0], z: o.route[this.i][1] }; } for (let k = 0; k < 8; k++) { const a = R(0, 6.28), d = R(2, o.range ?? 9), x = this.home.x + Math.cos(a) * d, z = this.home.z + Math.sin(a) * d; if (this.g.nav.free[this.g.nav.cell(x, z)] && this.g.nav.clear(this.pos, { x, z })) return { x, z }; } return null; }
  update(dt) {
    if (!this.seen(this.kind === 'elephant' ? 170 : 110)) return; const g = this.g, p = g.player, d = Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z), k = this.kind; this.glad = Math.max(0, (this.glad ?? 0) - dt);
    if (k === 'dog') {
      if (this.friend > 0) { this.friend -= dt; if (d > 2.4) { this.eat = false; const n = g.nav; this.re = (this.re ?? 0) - dt; if (this.re <= 0) { this.re = .8; this.path = n.clear(this.pos, p.pos) ? null : n.path(this.pos, p.pos, 4000); } const to = this.path?.length ? this.path[0] : p.pos; if (this.go(to, d > 7 ? 5.4 : d > 4 ? 3 : 1.4, dt, 6) < .6 && this.path) this.path.shift(); this.glad = 1; } else { this.v *= 1 - Math.min(1, dt * 6); this.glad = 1; } if (d > 70) this.friend = 0; const e = g.enemies.find(q => q.alive && !q.ally && q.kind !== 'sparring' && q.dist(this) < 17); if (e && !((this.warned ?? 0) > g.clock)) { this.warned = g.clock + 5; g.audio.bark?.(this.pos); } this.pose(dt); return; }
      if (d < 3 && p.v < 2) this.glad = .5; if (g.inCombat && d < 14 || p.horse && d < 5) { const a = Math.atan2(this.pos.x - p.pos.x, this.pos.z - p.pos.z); this.to = { x: this.pos.x + Math.sin(a) * 6, z: this.pos.z + Math.cos(a) * 6 }; this.wait = 0; this.go(this.to, 4.6, dt, 7); this.pose(dt); return; }
    }
    if (k === 'peacock' && d < 4) { const a = Math.atan2(this.pos.x - p.pos.x, this.pos.z - p.pos.z); this.go({ x: this.pos.x + Math.sin(a) * 4, z: this.pos.z + Math.cos(a) * 4 }, 2.2, dt, 6); this.wait = .5; this.pose(dt); return; }
    const stop = k === 'elephant' && d < 4.2 && Math.abs(wrap(Math.atan2(p.pos.x - this.pos.x, p.pos.z - this.pos.z) - this.yaw)) < 1; if (this.wait > 0 || stop) { this.wait -= dt; this.v *= 1 - Math.min(1, dt * 3); if (this.wait <= 0 && !stop) { this.to = this.next(); this.eat = false; if (!this.to) this.wait = 3; } } else if (this.to && this.go(this.to, { elephant: 1.05, cow: .55, dog: .9, peacock: .45 }[k], dt, k === 'elephant' ? .7 : 2.2) < (k === 'elephant' ? 1.8 : .5) || this.blocked > 1.2 || !this.to) { this.blocked = 0; this.wait = k === 'elephant' ? R(1, 5) : R(5, 16); this.eat = k !== 'elephant' && Math.random() < .75; }
    this.lookAt = d < 6 ? Math.max(-.9, Math.min(.9, wrap(Math.atan2(p.pos.x - this.pos.x, p.pos.z - this.pos.z) - this.yaw))) : Math.sin(g.clock * .3 + this.home.x) * .3; this.block(d < 14 && k !== 'dog' && k !== 'peacock'); this.pose(dt);
  }
}

/** mynas on the ground: they peck, hop, and go up together when anyone comes near */
class Flock {
  constructor(g, x, z, n) { this.g = g; this.x = x; this.z = z; this.birds = Array.from({ length: n }, () => { const b = new Beast(g, 'myna', x + R(-3, 3), z + R(-3, 3), R(0, 6), 1.25); b.s = R(0, 9); return b; }); }
  update(dt) {
    const g = this.g, p = g.player.pos, d = Math.hypot(p.x - this.x, p.z - this.z); if (d > 75) { for (const b of this.birds) b.root.visible = false; return; }
    if (!this.air && (d < 5.5 || g.inCombat && d < 14)) { this.air = .01; this.away = Math.atan2(this.x - p.x, this.z - p.z); g.audio.flutter?.({ x: this.x, y: 1, z: this.z }); for (const b of this.birds) { b.a = this.away + R(-.7, .7); b.vy = R(2.2, 3.4); b.sp = R(4, 6.5); } } if (this.air) this.air += dt; if (this.air > 26) { this.air = 0; this.x += R(-9, 9); this.z += R(-9, 9); for (const b of this.birds) { b.place(this.x + R(-3, 3), this.z + R(-3, 3)); b.root.rotation.set(0, b.yaw, 0); } }
    for (const b of this.birds) { b.root.visible = !(this.air > 9); if (!b.root.visible) continue; const B = b.B; if (this.air) { b.pos.x += Math.sin(b.a) * b.sp * dt; b.pos.z += Math.cos(b.a) * b.sp * dt; b.pos.y += b.vy * dt; b.vy = Math.max(.7, b.vy - dt * .5); b.yaw += wrap(b.a - b.yaw) * Math.min(1, dt * 7); const f = Math.sin(g.clock * 34 + b.s) * .95; B.wing_L.rotation.set(0, 0, f + .15); B.wing_R.rotation.set(0, 0, -f - .15); B.head.rotation.x = 0; b.root.rotation.set(-.25, b.yaw, 0); } else { B.wing_L.rotation.set(0, 1.35, -.95); B.wing_R.rotation.set(0, -1.35, .95); const q = (g.clock * .7 + b.s) % 5; b.root.rotation.x = q < 1.4 ? Math.max(0, Math.sin(q * 9)) * .75 : 0; B.head.rotation.y = q > 2 ? Math.sin(q * 3 + b.s) * .7 : 0; if (q > 4.8 && !b.hop) { b.hop = 1; b.yaw += R(-1, 1); const x = b.pos.x + Math.sin(b.yaw) * .25, z = b.pos.z + Math.cos(b.yaw) * .25; if (Math.hypot(x - this.x, z - this.z) < 4) { b.pos.x = x; b.pos.z = z; b.pos.y = g.world.physics.support(x, z, b.pos.y, .3, 0); } } else if (q < 1) b.hop = 0; b.root.rotation.y = b.yaw; } }
  }
}

export class Animals {
  constructor(g, set) {
    this.g = g; this.list = []; const few = g.world.q.crowd < 7, add = b => { this.list.push(b); return b; }, HOME = [
      ['horse', -20, 86, 1.2], ['horse', O.x - 118, O.z + 13, 3.1], ['horse', 150, 226, 2], ['elephant', O.x - 100, O.z - 2.5, { route: [[O.x - 215, O.z - 2.5], [O.x - 215, O.z + 2.5], [O.x - 82, O.z + 2.5], [O.x - 82, O.z - 2.5]] }], ['elephant', O.x + 96, O.z + 2.5, { route: [[O.x + 215, O.z + 2.5], [O.x + 215, O.z - 2.5], [O.x + 84, O.z - 2.5], [O.x + 84, O.z + 2.5]] }], ['elephant', 20, 90, { route: [[22, 90], [50, 108], [72, 130], [50, 106]], k: .92 }],
      ['dog', -50, 52, { range: 12 }], ['dog', 6, 70, { range: 12 }], ['dog', O.x - 110, O.z + 3, { range: 14 }], ['dog', O.x - 165, O.z - 3, { range: 14 }], ['cow', 34, 100, { range: 10 }], ['cow', 41, 96, { range: 9 }], ['cow', -26, 112, { range: 10 }], ['cow', LAKE.x - 62, LAKE.z - 44, { range: 10 }], ['cow', LAKE.x + 20, LAKE.z - 76, { range: 10 }], ['cow', O.x + 60, O.z + 46, { range: 7 }], ['cow', O.x - 130, O.z - 62, { range: 7 }],
      ['peacock', 30, -18, { range: 8 }], ['peacock', 160, 176, { range: 10 }], ['peacock', O.x + 40, O.z - 44, { range: 9 }], ['myna', 12, 57, 7], ['myna', -30, 30, 6], ['myna', O.x - 44, O.z - 40, 8], ['myna', O.x - 140, O.z + 5, 6], ['myna', 170, 226, 6], ['myna', 92, 170, 7]];
    (set ?? HOME).forEach(([k, x, z, o], i) => { if (few && !set && i % 2 && k !== 'horse' && k !== 'elephant') return; add(k === 'horse' ? new Horse(g, x, z, o ?? 0) : k === 'myna' ? new Flock(g, x, z, few ? 4 : o) : new Roamer(g, k, x, z, o)); });
  }
  call() { const g = this.g, P0 = g.player.pos, h = this.mine ??= this.list.filter(b => b.kind === 'horse' && !b.rider).sort((a, b) => a.pos.distanceTo(P0) - b.pos.distanceTo(P0))[0]; if (g.player.horse && !h?.rider) return; if (!h || h.rider) { if (!h) g.ui.toast(t(W.far), '', 1800); return; } g.audio.whistle?.(); const p = g.player.pos, d = Math.hypot(h.pos.x - p.x, h.pos.z - p.z); if (d > 70) { for (let i = 0; i < 40; i++) { const a = R(0, 6.28), x = p.x + Math.cos(a) * 38, z = p.z + Math.sin(a) * 38; if (g.nav.free[g.nav.cell(x, z)] && g.nav.path({ x, z }, p, 9000)) { h.pos.set(x, g.world.physics.floor(x, z), z); break; } } } h.coming = true; h.eat = false; g.ui.toast(t(W.call), '', 1800); }
  update(dt) { for (const b of this.list) b.update(dt); }
}
void inCity;
