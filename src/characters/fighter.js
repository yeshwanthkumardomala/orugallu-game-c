// Shared by the player and every opponent: movement, attacks with timed hit windows, guard, stagger, death.
import { STEP } from '../core/physics.js';
import * as THREE from 'three';
import { Character } from './character.js';

export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const WEAPONS = {
  sword: { reach: 1.95, arc: .30, light: ['light1', 'light2', 'light3'], heavy: 'heavy', dmg: [14, 14, 20], heavyDmg: 34, speed: 1.0, stam: 9, heavyStam: 24, tip: .86 },
  spear: { reach: 2.75, arc: .55, light: ['sp1', 'sp2', 'sp3'], heavy: 'sp_heavy', dmg: [16, 15, 24], heavyDmg: 38, speed: 1.0, guard: 'sp_guard', stam: 12, heavyStam: 28, tip: 1.2 },
  fists: { reach: 1.42, arc: .35, light: ['jab', 'cross', 'elbow'], heavy: 'upper', dmg: [9, 11, 15], heavyDmg: 26, speed: 1.0, guard: 'fs_guard', stam: 6, heavyStam: 17, tip: .2, bare: true },
  bow: { reach: 1.5, arc: .35, light: ['kick'], heavy: 'kick', dmg: [8], heavyDmg: 10, speed: 1.0, guard: 'bow_idle', stam: 9, heavyStam: 16, tip: .2, bare: true, shoots: 30 },
};
WEAPONS.curved = { ...WEAPONS.sword, dmg: [15, 15, 22], tip: .8 };
const STAND = { sword: 1.2, curved: 1.2, spear: 1.75, fists: .92, bow: 1.0 };

const STR = new THREE.LineBasicMaterial({ color: 0xcfc2a0 }), UPY = new THREE.Vector3(0, 1, 0);
export class Fighter {
  constructor(game, opts) {
    this.game = game; this.opts = opts; this.char = new Character(game.world, game.assets, opts); this.pos = this.char.root.position; this.radius = .33; this.height = 1.75; this.vy = 0; this.vel = new THREE.Vector3();
    this.yaw = opts.yaw ?? 0; this.aim = this.yaw; this.maxHp = this.hp = opts.hp ?? 60; this.maxStam = this.stam = 100; this.poise = this.maxPoise = opts.poise ?? 30;
    this.state = 'move'; this.t = 0; this.weapon = opts.weapon ?? 'sword'; this.grounded = true; this.stepPhase = 0; this.speed = 0;
    if (opts.weapon) this.arm(opts.weapon, opts.shield);
  }
  /** put a weapon in the right place: bows go in the left hand, fists leave both empty */
  arm(w, shield) { this.weapon = w; const c = this.char; if (w === 'bow') { c.hold('right', null); c.hold('left', 'bow'); if (!this.quiver) { this.quiver = c.wear('quiver', 'chest'); for (const o of this.quiver) { o.position.set(-.07, .06, -.165); o.rotation.set(-.12, 0, .38); } } } else { c.hold('right', w === 'fists' ? null : w); c.hold('left', shield ? shield === true ? 'shield' : shield : null); } }
  get W() { return WEAPONS[this.weapon]; }
  get alive() { return this.state !== 'dead'; }
  get busy() { return !['move', 'block'].includes(this.state); }
  place(x, z, yaw = this.yaw) { this.pos.set(x, 0, z); this.pos.y = this.game.world.physics.floor(x, z); this.vy = 0; this.yaw = this.aim = yaw; this.char.root.rotation.y = yaw; }
  set(state) { if (this.char.rag && state !== 'dead') { this.game.rigid.endRag(this.char); this.char.dead = false; } this.state = state; this.t = 0; this.hitDone = false; }
  turn(to, rate, dt) { const d = wrap(to - this.yaw); this.yaw = wrap(this.yaw + Math.sign(d) * Math.min(Math.abs(d), rate * dt)); }
  faceTo(p) { return Math.atan2(p.x - this.pos.x, p.z - this.pos.z); }
  dist(o) { const p = o.pos ?? o; return Math.hypot(p.x - this.pos.x, p.z - this.pos.z); }

  /** moves outside the ordinary chain: shield bash, kick, running cut */
  special(clip, { dmg, kind = clip, target, lunge, speed = 1, knock = false }) {
    this.startAttack('heavy', 0, target); const m = this.char.meta[clip]; Object.assign(this.atk, { kind, clip, hit: m.hit / speed, dur: m.dur / speed, lunge: lunge ?? m.lunge ?? 1, dmg: dmg * (this.opts.damage ?? 1), knock }); this.char.play(clip, .08, { speed, restart: true });
  }
  startAttack(kind, i = 0, target) {
    const w = this.W, clip = kind === 'heavy' ? w.heavy : w.light[i % w.light.length], m = this.char.meta[clip], sp = w.speed * (this.opts.attackSpeed ?? 1);
    this.set('attack'); this.atk = { kind, i, clip, hit: m.hit / sp, dur: m.dur / sp, lunge: m.lunge ?? 1, dmg: (kind === 'heavy' ? w.heavyDmg : w.dmg[i % w.dmg.length]) * (this.opts.damage ?? 1), target, moved: 0 };
    if (target) { const need = this.dist(target) - (STAND[this.weapon] ?? 1.2); if (need > this.atk.lunge) this.atk.lunge = Math.min(need, (this.reachOut ?? .5) + this.atk.lunge); }
    this.char.play(clip, .09, { speed: sp, restart: true }); this.game.audio.whoosh(this.pos, kind === 'heavy' ? .8 : 1.1, this.atk.hit * .6);
    if (target) this.yaw = this.aim = this.faceTo(target.pos);
  }

  updateAttack(dt, foes) {
    const a = this.atk;
    if (this.t < a.hit + .04) { // step into the blow, but never through the opponent
      const gap = a.target?.alive ? this.dist(a.target) - (STAND[this.weapon] ?? 1.12) : 9, want = Math.min(a.lunge * dt / a.hit, Math.max(0, gap));
      if (a.target?.alive && this.t < a.hit * .8 && this.reachOut) this.yaw = this.aim = this.faceTo(a.target.pos);
      this.game.world.physics.move(this, Math.sin(this.yaw) * want, Math.cos(this.yaw) * want);
    }
    if (!this.hitDone && this.t >= a.hit) {
      this.hitDone = true; let any = false;
      for (const f of foes) {
        if (!f.alive || f === this) continue; const d = this.dist(f); if (d > (a.reach ?? this.W.reach) + (f === a.target ? .3 : 0) || Math.abs(f.pos.y - this.pos.y) > 1.3) continue;
        const c = Math.cos(wrap(this.faceTo(f.pos) - this.yaw)); if (c < this.W.arc && d > .7) continue;
        if (this.game.world.physics.sees({ x: this.pos.x, y: this.pos.y + 1.2, z: this.pos.z }, { x: f.pos.x, y: f.pos.y + 1.2, z: f.pos.z })) any = f.receive(this, a) || any;
      }
      return any;
    }
    return false;
  }

  /** returns true when the blow lands (blocked or not) */
  receive(from, a) {
    if (!this.alive || this.iframes > 0) return false;
    const g = this.game, front = Math.cos(wrap(this.faceTo(from.pos) - this.aim)) > .15, p = this.char.bone('chest', new THREE.Vector3());
    if (this.state === 'block' && front && a.kind !== 'grab' && a.kind !== 'sweep') {
      if (this.t < .2 && this.canParry) { g.fx.sparks(p, 26); g.audio.clang(p, 1.4); from.stagger(1.3); g.onParry?.(this, from); g.hitstop(.11); return true; }
      const cost = a.kind === 'heavy' ? 38 : 16; this.stam -= cost; g.fx.sparks(p, 12); g.audio.clang(p, a.kind === 'heavy' ? .75 : 1);
      if (this.stam <= 0) { this.stam = 0; this.stagger(1.1); } else { this.blocked = .28; this.char.play('blockhit', .05, { restart: true }); this.game.world.physics.move(this, Math.sin(from.yaw) * .25, Math.cos(from.yaw) * .25); }
      g.onBlock?.(this, from); g.shake(a.kind === 'heavy' ? .5 : .25); return true;
    }
    const side = wrap(this.faceTo(from.pos) - this.yaw), heavy = a.kind !== 'light';
    this.hp -= a.dmg * (this.state === 'kneel' ? 2 : 1); this.poise -= a.kind === 'heavy' ? 34 : a.kind === 'light' ? 15 : 40; this.lastHit = 0; g.fx.hit(p, from.yaw); g.audio.thud(p, heavy ? .8 : 1.05); g.audio.grunt?.(p, this.voice ??= .85 + Math.random() * .4, heavy); this.char.mood = { frown: 1, open: .5 }; this.moodT = .8; g.onHit?.(this, from, a);
    if (this.hp <= 0) { if (this.opts.immortal) this.hp = 1; else if (this.opts.yields) { this.hp = 1; this.set('yield'); this.iframes = 1e9; this.char.play('beg', .3); g.release?.(this); g.mission.yielded(this); return true; } else { this.die(from, a); return true; } }
    this.alert?.(from);
    if (a.disarm && !this.opts.armour && !this.W.bare) { g.dropWeapon?.(this); this.arm('fists'); g.fx.sparks(p, 18); g.audio.clang(p, 1.2); this.stagger(1.2); g.onDisarm?.(this, from); return true; }
    if (a.knock && !this.opts.armour) { this.yaw = this.aim = this.faceTo(from.pos); this.set('down'); this.char.play('knock', .05, { restart: true }); this.poise = this.maxPoise; return true; }
    if (this.poise <= 0) { this.poise = this.maxPoise; if (this.canKneel && this.hp < this.maxHp * .5) { this.set('kneel'); this.char.play('kneel', .1, { restart: true }); g.onKneel?.(this); } else this.stagger(1.05); }
    else if (!['stagger', 'kneel', 'down'].includes(this.state) && !(this.state === 'attack' && (this.opts.armour || this === g.player && this.atk.kind !== 'light') && a.kind === 'light')) { this.set('hit'); this.hitClip = Math.abs(side) > 2.3 ? 'hitB' : side > .7 ? 'hitL' : side < -.7 ? 'hitR' : this.hitClip === 'hit1' ? 'hit2' : 'hit1'; this.char.play(this.hitClip, .04, { restart: true, speed: 1.12 }); const k = heavy ? 2.6 : 1.5; this.push = { x: Math.sin(from.yaw) * k, z: Math.cos(from.yaw) * k }; }
    return true;
  }
  stagger(s) { if (!this.alive) return; this.set('stagger'); this.staggerFor = s; this.char.play('stagger', .08, { restart: true, speed: 1.267 / s }); }
  die(from, a) { const knelt = this.state === 'kneel' || a?.kind === 'finish'; this.hp = 0; this.set('dead'); this.char.dead = true; this.char.speaking = false; if (a?.kind !== 'takedown' && !knelt) this.game.collapse?.(this, from); if (a?.kind !== 'takedown') this.char.play(knelt ? 'slain' : a?.knock || a?.kind === 'heavy' && Math.random() < .5 ? 'death' : 'death2', .08, { restart: true }); this.game.dropWeapon?.(this); this.game.audio.fall(this.pos); this.game.onDeath?.(this, from); }

  common(dt) {
    this.t += dt; this.iframes = Math.max(0, (this.iframes ?? 0) - dt); this.lastHit = (this.lastHit ?? 9) + dt; this.poise = Math.min(this.maxPoise, this.poise + dt * 7);
    if (this.moodT > 0 && (this.moodT -= dt) <= 0) this.char.mood = this.calm ?? {};
    const ph = this.game.world.physics;
    if (this.push) { ph.move(this, this.push.x * dt, this.push.z * dt); this.push.x *= Math.exp(-dt * 7); this.push.z *= Math.exp(-dt * 7); if (Math.hypot(this.push.x, this.push.z) < .05) this.push = null; }
    const g = ph.support(this.pos.x, this.pos.z, this.pos.y, this.grounded ? this.climbs ?? STEP : .12);
    if (this.vy > 0 || this.pos.y > g + (this.grounded ? .45 : .02)) { this.vy -= 17 * dt; this.pos.y += this.vy * dt; this.grounded = false; if (this.pos.y <= g && this.vy <= 0) { this.pos.y = g; const v = this.vy; this.vy = 0; this.grounded = true; this.landed?.(v); } }
    else { this.pos.y += (g - this.pos.y) * Math.min(1, dt * 16); this.vy = 0; this.grounded = true; }
  }

  /** choose walk, jog or run from real speed, so the feet match the ground */
  locomotion(speed, back = false, part = 'play') {
    this.speed = speed; const c = this.char;
    const ready = this.ready ? this.W.guard ?? 'guard' : null; if (speed < .15) { c[part](ready ?? this.opts.idle ?? 'idle', .22); return; }
    const m = c.meta, k = this.opts.height ?? 1, n = speed < 2.05 ? 'walk' : speed < 4.1 ? 'jog' : 'run';
    const sp = { speed: speed / (m[n].speed * k) * (back ? -1 : 1) };
    if (ready && part === 'play' && speed < 4.1) { c.playLow(n, .2, sp); c.playUp(ready, .2); } else c[part](n, .2, sp);
    this.stepPhase += speed / (m[n].speed * k) * (1 / 60) / m[n].dur * 2;
  }
  footsteps(dt) {
    if (!this.grounded || this.speed < .3) return; this.stepT = (this.stepT ?? 0) - dt * (this.speed < 2.05 ? 1.75 : this.speed < 4.1 ? 2.6 : 3.6);
    if (this.stepT <= 0) { this.stepT = 1; const near = this.pos.distanceTo(this.game.view.camera.position); if (near < 22) { this.game.audio.step(this.pos, this.game.surface(this.pos), this.speed); if (this.speed > 3 && this.pos.y < 1) this.game.fx.dust(this.pos, 2); } }
  }
  /** the string bends to the drawing hand and the arrow lies on it */
  #string() {
    const L = this.char.level, bow = this.char.held.left?.[L]; if (this.weapon !== 'bow' || !bow || this.char.stowed) return; bow.userData.str ??= (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); const l = new THREE.Line(g, STR); l.frustumCulled = false; bow.add(l); const a = this.game.assets.gltf.weapons.scene.getObjectByName('arrow').clone(); a.position.set(0, 0, 0); bow.add(a); return { l, a }; })();
    const { l, a } = bow.userData.str, q = l.geometry.attributes.position, m = this._sm ??= new THREE.Vector3(); let on = this.drawn > 0 && this.nocked !== false; if (on) { this.char.bone('fing1_R', m); bow.updateWorldMatrix(true, false); bow.worldToLocal(m); const d = Math.hypot(m.x, m.y, m.z + .18); if (d > .75) on = false; } if (!on) m.set(0, 0, -.18);
    q.setXYZ(0, 0, .655, -.178); q.setXYZ(1, m.x, m.y, m.z); q.setXYZ(2, 0, -.655, -.178); q.needsUpdate = true; a.visible = on; if (on) { const d = this._sd ??= new THREE.Vector3(); d.set(.022, .01, .05).sub(m).normalize(); a.quaternion.setFromUnitVectors(UPY, d); a.position.copy(m).addScaledVector(d, .40); }
  }
  finish(dt, look) {
    const lv = Math.min(1, (this.v ?? 0) / 5), dy = wrap(this.yaw - (this.py ?? this.yaw)) / Math.max(dt, .004); this.py = this.yaw; this.lean = (this.lean ?? 0) + (Math.max(-.16, Math.min(.16, dy * lv * -.045)) - (this.lean ?? 0)) * Math.min(1, dt * 7); this.tip2 = (this.tip2 ?? 0) + (Math.max(-.10, Math.min(.12, ((this.v ?? 0) - (this.pv ?? 0)) / Math.max(dt, .004) * .012)) - (this.tip2 ?? 0)) * Math.min(1, dt * 6); this.pv = this.v ?? 0;
    this.char.root.rotation.set(this.alive ? this.tip2 : 0, this.yaw, this.alive ? this.lean : 0, 'YXZ'); this.char.update(dt, this.game.view.camera.position); this.#string();
    const tw = Math.max(-1.25, Math.min(1.25, wrap(this.aim - this.yaw))); if (this.alive) { const ph = this.game.world.physics; if (this.char.level === 0 && this.grounded && ['move', 'block', 'act'].includes(this.state) && (this.speed ?? 0) < 4.2) this.char.plant((x, z) => ph.support(x, z, this.pos.y, .42, 0), dt); this.char.twist(tw); if (look && this.char.level === 0) this.char.look(look, .7); }
  }
}
