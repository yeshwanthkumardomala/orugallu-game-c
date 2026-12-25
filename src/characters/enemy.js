// Opponent behaviour: patrol, notice, investigate, chase, circle, strike, guard, retreat.
import * as THREE from 'three';
import { AREA } from '../world/areas.js';
import { Fighter, wrap } from './fighter.js';

const cloth = (turban, sash, quilt, dhoti) => ({ turban, sash, quilt, dhoti });
export const KINDS = {
  raider: { model: ['raider1', 'raider2'], hp: 52, poise: 26, damage: .72, attackSpeed: .86, weapon: 'sword', shield: false, guard: .18, tint: cloth(0x2b2620, 0x3a3226, 0x4a3a28, 0x6b6250) },
  shield: { model: 'raider2', hp: 66, poise: 34, damage: .74, attackSpeed: .84, weapon: 'sword', shield: true, guard: .5, tint: cloth(0x2a3036, 0x24303a, 0x3c3a34, 0x5f5a4c) },
  spear: { model: ['raider1', 'soldier'], hp: 58, poise: 28, damage: .76, attackSpeed: .84, weapon: 'spear', shield: false, guard: .12, tint: cloth(0x4a3414, 0x3a2a14, 0x3a2c1c, 0x6e6450) },
  levy: { model: 'levy', hp: 60, poise: 40, damage: .74, attackSpeed: .84, weapon: 'curved', shield: 'tall', guard: .62, tint: cloth(0xb8ac90, 0, 0, 0xa89c80) },
  mail: { model: 'mail', hp: 96, poise: 58, damage: .92, attackSpeed: .80, weapon: 'sword', shield: false, guard: .34, armour: true, tint: cloth(0, 0x3a1c14, 0x2a2c30, 0x8a8068) },
  archer: { model: ['levy', 'raider1'], hp: 40, poise: 16, damage: .36, attackSpeed: .9, weapon: 'bow', shield: false, guard: 0, tint: cloth(0x5a4a30, 0x4a3a24, 0x4a3a28, 0x7a6c50) },
  brawler: { model: 'raider2', hp: 74, poise: 44, damage: .9, attackSpeed: .92, weapon: 'fists', shield: false, guard: .3, tint: cloth(0x2a2622, 0x5a1410, 0x3a2a22, 0x5a4c3a) },
  champion: { model: 'champ', hp: 230, poise: 80, damage: 1.05, attackSpeed: .92, weapon: 'sword', shield: true, guard: .42, armour: true, yields: true, tint: cloth(0x14161c, 0x5a1008, 0x2a1e1a, 0x3c362c) },
  sparring: { model: 'soldier', hp: 150, poise: 60, damage: .0, attackSpeed: .74, weapon: 'sword', shield: true, guard: .0, immortal: true },
  bhima: { model: 'bhima', hp: 300, poise: 90, damage: .55, attackSpeed: .86, weapon: 'sword', shield: true, guard: .5, immortal: true, ally: true, tint: {} },
  spy: { model: 'youth', hp: 30, poise: 10, damage: 0, attackSpeed: 1, yields: true, tint: cloth(0, 0x3a3226, 0, 0x5b5344) },
};

export class Enemy extends Fighter {
  constructor(game, kind, x, z, opts = {}) {
    const K = KINDS[kind], M = [K.model].flat().filter(n => game.assets.gltf[n]); super(game, { ...K, model: M.length ? M[Math.random() * M.length | 0] : 'levy', ...opts }); this.ally = !!K.ally; this.canKneel = !K.ally && !K.immortal && !K.yields; this.calm = K.ally ? {} : { frown: .55 }; this.char.mood = this.calm; this.kind = kind; this.place(x, z, opts.yaw ?? 0); this.home = { x, z }; this.route = opts.route; this.ri = 0; this.ai = opts.route ? 'patrol' : 'idle'; this.wait = 1 + Math.random() * 2; this.notice = 0; this.cool = .6 + Math.random(); this.side = Math.random() < .5 ? -1 : 1; this.think = Math.random() * .3; this.canParry = false; this.climbs = AREA ? .8 : .78;
    if (opts.hunting) this.alert();
  }

  alert(from) { if (this.ai === 'defeated') return; if (!this.fighting) { this.game.audio.shout(this.pos); this.game.alertNear?.(this); } this.fighting = true; this.notice = 1; this.last = { x: this.game.player.pos.x, z: this.game.player.pos.z }; this.ready = true; if (['idle', 'patrol', 'investigate', 'alert', 'return'].includes(this.ai)) this.ai = 'chase'; void from; }
  get eye() { return { x: this.pos.x, y: this.pos.y + 1.6, z: this.pos.z }; }

  /** who to fight: raiders want the player or Bhimana, Bhimana wants the nearest raider */
  #target() {
    const g = this.game; if (this.ally) { let b = null, d = 30; for (const e of g.enemies) if (e.alive && !e.ally && e.fighting && e.state !== 'yield' && e.dist(this) < d) { d = e.dist(this); b = e; } return b; }
    const a = g.enemies.find(e => e.ally); return a && this.dist(a) < this.dist(g.player) - 1.5 && this.dist(a) < 6 ? a : g.player;
  }

  #senses(dt) {
    const p = this.foe; if (!p?.alive || this.kind === 'sparring') return false; if (this.ally) { this.sees = true; return true; }
    const d = this.dist(p), a = Math.abs(wrap(this.faceTo(p.pos) - this.yaw)), range = this.fighting ? 30 : 17;
    const inCone = d < range && (a < 1.05 || d < 2.2 || this.fighting), sees = inCone && this.game.world.physics.sees(this.eye, { x: p.pos.x, y: p.pos.y + 1.4, z: p.pos.z });
    const loud = (p.v > 4 ? 11 : p.v > 2.2 ? 6 : p.quiet ? .8 : 2.2) * (this.game.skills?.has('silent') ? .6 : 1), hears = d < loud && p.state !== 'act';
    if (sees) this.notice = Math.min(1.2, this.notice + dt * (this.fighting ? 9 : 1.9 * (1.25 - d / range))); else if (hears && !this.fighting) { this.notice = Math.min(.75, this.notice + dt * .9); } else this.notice = Math.max(0, this.notice - dt * .22);
    if (sees || hears) this.last = { x: p.pos.x, z: p.pos.z };
    this.sees = sees; return sees;
  }

  #walk(target, speed, dt, face) {
    // follow the grid path, straight if the way is clear
    this.repath = (this.repath ?? 0) - dt; this.detour = Math.max(0, (this.detour ?? 0) - dt);
    if (this.repath <= 0 || !this.path) { this.repath = .55 + Math.random() * .3; const n = this.game.nav; this.path = !(this.detour > 0) && n.clear(this.pos, target) ? [target] : n.path(this.pos, target) ?? [target]; }
    while (this.path.length > 1 && Math.hypot(this.path[0].x - this.pos.x, this.path[0].z - this.pos.z) < .55) this.path.shift();
    const q = this.path[0]; if (!q) return 9; let dx = q.x - this.pos.x, dz = q.z - this.pos.z; const l = Math.hypot(dx, dz); if (l < .12) { this.v = 0; return l; }
    dx /= l; dz /= l; for (const e of this.game.enemies) if (e !== this && e.alive) { const ex = this.pos.x - e.pos.x, ez = this.pos.z - e.pos.z, d = Math.hypot(ex, ez); if (d < 1.3 && d > .01) { dx += ex / d * (1.3 - d) * 1.4; dz += ez / d * (1.3 - d) * 1.4; } }
    const n = Math.hypot(dx, dz) || 1; dx /= n; dz /= n; this.v = (this.v ?? 0) + (speed - (this.v ?? 0)) * Math.min(1, dt * 6); const x0 = this.pos.x, z0 = this.pos.z; this.game.world.physics.move(this, dx * this.v * dt, dz * this.v * dt, this.climbs);
    if (this.v > .8 && Math.hypot(this.pos.x - x0, this.pos.z - z0) < this.v * dt * .3) { this.stuck = (this.stuck ?? 0) + dt; if (this.stuck > .7) { this.stuck = 0; this.detour = 2.5; this.path = null; this.game.release(this); } } else this.stuck = 0;
    const dir = Math.atan2(dx, dz); let legs = dir, back = false; if (face !== undefined) { this.aim = this.aim + wrap(face - this.aim) * Math.min(1, dt * 9); if (Math.abs(wrap(dir - this.aim)) > 1.75) { legs = wrap(dir + Math.PI); back = true; } } this.turn(legs, 8, dt); if (face === undefined) this.aim = this.yaw; this.locomotion(this.v, back); this.footsteps(dt); return l;
  }
  #stand(dt, face) { this.v = 0; if (face !== undefined) { this.turn(face, 5, dt); } this.aim = this.yaw; this.char.play(this.fighting ? this.W.guard ?? 'guard' : 'idle', .25); this.speed = 0; }

  /** archers keep their distance, take aim long enough to be seen, and shove anyone who gets close */
  #archer(dt, p, d) {
    const g = this.game, face = this.faceTo(p.pos); if (this.state === 'aim') { this.turn(face, 5, dt); this.aim = this.yaw; this.drawn = Math.min(1, this.t / .5); this.char.play('bow_draw', .12);
      if (this.t > this.holdFor) { const e = g.settings.difficulty === 'hard' ? .25 : g.settings.difficulty === 'story' ? .9 : .5, far = d * .045 * e + (p.v ?? 0) * .16 * e, at = new THREE.Vector3(p.pos.x + (Math.random() - .5) * 2 * far, p.pos.y + 1.15 + d * .012 + (Math.random() - .5) * far, p.pos.z + (Math.random() - .5) * 2 * far); g.shoot(this, this.char.bone('hand_L', new THREE.Vector3()), at, 27, 24 * this.opts.damage); this.nocked = false; this.drawn = 0; this.char.play('bow_loose', .03, { restart: true }); this.set('loosed'); } this.finish(dt, p.pos); return; }
    if (this.state === 'loosed') { if (this.t > .5) { this.nocked = true; this.set('move'); this.cool = 1.4 + Math.random() * 1.8; } this.finish(dt); return; }
    this.cool -= dt; if (d < 2.0 && this.cool < .6) { this.special('kick', { dmg: 9, target: p, knock: false }); this.cool = 1.6; this.finish(dt); return; }
    if (d < 6 && (this.retreat = (this.retreat ?? 2.5) - dt) > 0) { this.#walk({ x: this.pos.x - Math.sin(face) * 4, z: this.pos.z - Math.cos(face) * 4 }, 2.4, dt, face); this.repath = 0; } else if (!this.sees || d > 21) { this.retreat = 2.5; this.#walk({ x: p.pos.x, z: p.pos.z }, 3.2, dt); }
    else { if (d > 7) this.retreat = 2.5; this.#stand(dt, face); if (this.cool <= 0 && Math.abs(wrap(face - this.yaw)) < .25) { this.set('aim'); this.holdFor = .95 + Math.random() * .5; this.nocked = true; g.fx.warn(this); } }
    this.finish(dt, p.pos);
  }

  update(dt) {
    this.common(dt); const g = this.game; if (!this.foe?.alive || (this.retarget = (this.retarget ?? 0) - dt) < 0) { this.retarget = .6; this.foe = this.#target(); } const p = this.foe ?? g.player, d = this.dist(p); this.stam = Math.min(100, this.stam + dt * 14);
    if (!this.alive) { this.ai = 'defeated'; if (this.t > 9 && this.t < 12) this.pos.y -= dt * .12; if (this.t > 12) { this.gone = true; } this.finish(dt); return; }
    if (this.state === 'yield' || this.state === 'held') { this.finish(dt); return; }
    if (this.state === 'down') { if (this.t > 1.9) this.set('move'); this.finish(dt); return; }
    if (this.state === 'kneel') { if (this.t > 2.6) { this.set('move'); this.hp = Math.max(this.hp, 12); } this.finish(dt); return; }
    if (this.kind === 'spy') { this.run?.(dt); this.finish(dt); return; }
    if (this.state === 'strike') { if (!this.hitDone && this.t > .5) { this.hitDone = true; g.mission.strikeStone(this); } if (this.t > 1.35) this.set('move'); this.finish(dt); return; }
    if (this.state === 'hit') { if (this.t > .42) this.set('move'); this.finish(dt); return; }
    if (this.state === 'stagger') { this.ai = this.kind === 'sparring' ? this.ai : 'chase'; if (this.t > this.staggerFor) this.set('move'); this.finish(dt); return; }
    if (this.state === 'attack') { if (this.t < this.atk.hit * .55) this.turn(this.faceTo(p.pos), 3.2, dt), this.aim = this.yaw; this.updateAttack(dt, [p]); if (this.t >= this.atk.dur) { this.set('move'); if (this.chain > 0 && d < this.W.reach + .5 && p.alive) { this.chain--; this.startAttack(this.kind === 'champion' && Math.random() < .35 ? 'heavy' : 'light', this.atk.i + 1, p); } else { this.cool = (this.opts.pace ?? 1) * (.9 + Math.random() * 1.3); g.release(this); } } this.finish(dt, p.pos); return; }
    if (this.state === 'block') { this.turn(this.faceTo(p.pos), 5, dt); this.aim = this.yaw; this.blocked = Math.max(0, (this.blocked ?? 0) - dt); if (this.blocked <= 0) this.char.play('block', .1, { speed: this.t < .3 ? 1.6 : 0 }); if (this.t > this.blockFor) this.set('move'); this.finish(dt); return; }
    if (this.kind === 'sparring') { if (this.hp <= 1) { this.hp = this.maxHp; this.stagger(1.4); this.finish(dt); return; } this.spar?.(dt, d); this.finish(dt, p.pos); return; }
    if (this.ally && !this.foe) { this.fighting = this.ready = false; const h = this.home; if (this.dist({ x: h.x, z: h.z }) > 1.2) this.#walk(h, 2.6, dt); else this.#stand(dt); this.finish(dt, g.player.pos); return; }
    if (this.ally && !this.fighting) { this.fighting = this.ready = true; this.ai = 'chase'; }
    this.#senses(dt);
    if (this.weapon === 'bow' && this.fighting && p.alive) { this.#archer(dt, p, d); return; }
    // some raiders go for the king's stone instead of the man
    if (this.opts.goal && this.fighting && this.dist(g.player) > 3.4 && this.lastHit > 2.5) { const q = this.opts.goal, l = Math.hypot(q.x - this.pos.x, q.z - this.pos.z); g.release(this); if (l > 2.75) this.#walk(q, 3, dt); else { this.turn(this.faceTo(q), 6, dt); this.aim = this.yaw; if (Math.abs(wrap(this.faceTo(q) - this.yaw)) < .3) { this.set('strike'); this.char.play('heavy2', .12, { restart: true }); } else this.#stand(dt, this.faceTo(q)); } this.finish(dt); return; }
    if (!this.fighting) { if (this.notice >= 1) this.alert(); else if (this.notice > .38 && this.ai !== 'investigate') { this.ai = 'investigate'; this.wait = 0; } }
    switch (this.ai) {
      case 'idle': this.#stand(dt); break;
      case 'patrol': { const q = this.route[this.ri]; if (this.wait > 0) { this.wait -= dt; this.#stand(dt); } else if (this.#walk({ x: q[0], z: q[1] }, 1.3, dt) < .5 && Math.hypot(q[0] - this.pos.x, q[1] - this.pos.z) < .7) { this.ri = (this.ri + 1) % this.route.length; this.wait = 1.5 + Math.random() * 2.5; this.path = null; } break; }
      case 'investigate': { const l = this.last ?? this.home; if (Math.hypot(l.x - this.pos.x, l.z - this.pos.z) > 1.4 && this.wait <= 0) this.#walk(l, 1.55, dt); else { this.wait += dt; this.#stand(dt, this.yaw + Math.sin(this.wait * 1.6) * .06); if (this.wait > 3.2 && this.notice < .2) { this.ai = 'return'; this.path = null; } } break; }
      case 'return': if (this.#walk(this.home, 1.4, dt) < .8 && Math.hypot(this.home.x - this.pos.x, this.home.z - this.pos.z) < 1) this.ai = this.route ? 'patrol' : 'idle'; break;
      case 'chase': {
        if (!p.alive) { this.#stand(dt); break; }
        if (!this.sees) { this.lost = (this.lost ?? 0) + dt; if (this.lost > 14 && d > 32) { this.fighting = false; this.ai = 'return'; this.notice = 0; break; } } else this.lost = 0;
        const goal = this.sees ? p.pos : this.lost < 3 ? p.pos : this.last ?? p.pos;
        if (d > 3.6 || !this.sees) this.#walk({ x: goal.x, z: goal.z }, d > 9 ? 4.4 : 3.3, dt); else { this.ai = 'engage'; this.path = null; }
        break;
      }
      case 'engage': {
        if (d > 5 || !p.alive) { this.ai = 'chase'; g.release(this); break; }
        this.cool -= dt; const face = this.faceTo(p.pos), R = this.W.reach;
        if (p.state === 'attack' && p.t < p.atk.hit && d < 2.6 && !this.reacted) { this.reacted = true; if (Math.random() < this.opts.guard && this.stam > 25) { this.set('block'); this.blockFor = .55 + Math.random() * .7; break; } } else if (p.state !== 'attack') this.reacted = false;
        if (this.hp < this.maxHp * .28 && this.kind !== 'champion' && !this.ally && !this.fled && Math.random() < dt * .5) { this.fled = true; this.retreat = 2.2; g.release(this); }
        if (this.retreat > 0) { this.retreat -= dt; this.#walk({ x: this.pos.x - Math.sin(face) * 3, z: this.pos.z - Math.cos(face) * 3 }, 1.9, dt, face); this.repath = 0; break; }
        if (this.cool <= 0 && (this.ally || p.ally || g.claim(this))) {
          if (d < R - .1) { this.chain = this.kind === 'champion' ? 1 + (Math.random() * 2 | 0) : Math.random() < .4 ? 1 : 0; this.startAttack(Math.random() < (this.kind === 'champion' ? .34 : .16) ? 'heavy' : 'light', 0, p); if (this.atk.kind === 'heavy') g.fx.warn(this); break; }
          this.#walk({ x: p.pos.x, z: p.pos.z }, 2.9, dt, face); this.repath = Math.min(this.repath, .2); break;
        }
        // wait for a turn: keep a respectful distance and circle
        const ring = this.claimed ? R : 2.9 + (this.side > 0 ? .35 : 0), a = face + Math.PI + this.side * .5; if (Math.random() < dt * .25) this.side *= -1;
        const tx = p.pos.x + Math.sin(a) * ring, tz = p.pos.z + Math.cos(a) * ring; if (Math.hypot(tx - this.pos.x, tz - this.pos.z) > .45) { this.#walk({ x: tx, z: tz }, 1.45, dt, face); this.repath = Math.min(this.repath, .15); } else this.#stand(dt, face);
        break;
      }
      default:
    }
    this.finish(dt, this.fighting && p ? new THREE.Vector3(p.pos.x, p.pos.y + 1.6, p.pos.z) : null);
  }
}
