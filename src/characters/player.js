// Mouli, a fictional guardsman of the Kakatiya court.
import { Glow } from '../world/lamps.js';
import * as THREE from 'three';
import { Fighter, wrap } from './fighter.js';
import { QUEEN } from '../core/place.js';

const ease = k => k * k * (3 - 2 * k);
export class Player extends Fighter {
  constructor(game) {
    super(game, { model: QUEEN ? 'rudrama' : 'hero', tint: QUEEN ? { quilt: 0x6a1a20, dhoti: 0xe6d8b8, sash: 0xa06a1c, shawl: 0xb8862c } : undefined, always: true, hp: 160, poise: 70, weapon: 'sword', shield: true, damage: 1.3 });
    this.canParry = true; this.combo = 0; this.buffer = null; this.regen = 0; this.aid = 3; this.charge = 0; this.weapons = ['sword', 'spear', 'bow', 'fists']; this.reachOut = 1.5; this.arrows = 24; this.voice = 1; this.quietFor = 9; this.fed = 0; this.maxStam = this.stam = 150; this.char.sheath();
  }
  equip(w) { this.quietFor = 0; this.arm(w, w === 'sword'); for (const o of this.char.spare ?? []) o.visible = w !== 'sword'; this.drawn = 0; if (this.quiver) for (const o of this.quiver) o.visible = w === 'bow'; this.game.audio.draw(this.pos); }

  update(dt, input) {
    this.common(dt); this.opts.damage = this.fed > 0 ? 1.6 : 1.3; const g = this.game, free = g.control && this.alive; this.ready = g.inCombat; this.riposte = Math.max(0, (this.riposte ?? 0) - dt); this.calm = g.inCombat ? { frown: .7 } : {}; if (!(this.moodT > 0)) this.char.mood = this.calm;
    this.regen -= dt; if (this.regen <= 0 && this.state !== 'block') this.stam = Math.min(this.maxStam, this.stam + dt * (this.fed > 0 ? 58 : 42));
    if (!g.inCombat && this.alive && this.lastHit > 5 && this.hp < this.maxHp * .7) this.hp = Math.min(this.maxHp * .7, this.hp + dt * 3.5);
    const cam = g.view, mx = free ? input.move.x : 0, my = free ? input.move.y : 0, mag = Math.min(1, Math.hypot(mx, my)), heading = cam.yaw + Math.PI + Math.atan2(mx, my) * -1;
    const lock = cam.lock?.alive ? cam.lock : null;
    // weapon away when there is no danger, out again the moment there is
    this.quietFor = g.inCombat || lock || ['attack', 'block', 'finish', 'hit', 'stagger'].includes(this.state) ? 0 : this.quietFor + dt; const away = !!this.carrying || this.quietFor > 3.2; if (away !== !!this.char.stowed) { this.char.stow(away); g.audio.draw(this.pos); }
    if (this.horse) { if (this.state !== 'ride') { if (['hit', 'act', 'move', 'block'].includes(this.state)) this.set('ride'); else this.horse.dismount(true); } }
    if (this.state === 'ride' && this.horse) { const L = mag > .08 ? heading : this.yaw; this.horse.ride(dt, input, free, mag, L); this.speed = 0; this.char.playLow('idle', .2); if (!(this.horse?.cut > .1)) this.char.playUp('carry', .25); this.aim = this.yaw; this.finish(dt, null); if (this.horse && this.horse.sits !== false) this.char.sit(this.horse.up); else if (this.horse?.hand && this.horse.up >= 1) this.char.grip(this.horse.hand(.82), this.horse.hand(.46)); return; }
    if (this.state === 'ride') this.set('move'); // set down by a journey or a fall
    if (free && input.hit('horse') && this.state === 'move') g.animals?.call();
    if (free) this.#actions(input, mag, heading, lock);
    switch (this.state) {
      case 'move': case 'block': {
        const guard = this.state === 'block', tired = this.stam < 2, sprint = free && !this.carrying && input.held('sprint') && mag > .5 && !guard && !tired;
        let sp = mag < .05 ? 0 : guard || this.quiet && !sprint ? 1.25 : sprint ? 5.1 : mag < .55 ? 1.35 : 3.35; if (lock && !sprint) sp = Math.min(sp, 2.7); if (this.carrying) sp = Math.min(sp, this.carrying.k.mass > 10 ? 1.9 : 2.9);
        if (sprint) { this.stam -= dt * 9; this.regen = .5; }
        this.v = (this.v ?? 0) + (sp - (this.v ?? 0)) * Math.min(1, dt * (sp > (this.v ?? 0) ? 7 : 11));
        if (sp > 0) this.dir = this.dir === undefined ? heading : this.dir + wrap(heading - this.dir) * Math.min(1, dt * 14);
        let back = false;
        if ((lock || guard || cam.pov) && !sprint) {
          this.aim = lock ? this.faceTo(lock.pos) : cam.pov ? cam.yaw + Math.PI : this.aim;
          if (sp > 0) { let legs = this.dir; if (Math.abs(wrap(legs - this.aim)) > 1.75) { legs = wrap(legs + Math.PI); back = true; } this.turn(legs, 11, dt); } else this.turn(this.aim, 8, dt);
        } else { if (sp > 0) { const turn = wrap(this.dir - this.yaw); this.turn(this.dir, 6 + Math.abs(turn) * 4, dt); } this.aim = this.yaw; }
        if (this.v > .05) g.world.physics.move(this, Math.sin(this.dir ?? 0) * this.v * dt, Math.cos(this.dir ?? 0) * this.v * dt);
        if (guard) { this.locomotion(this.v < .2 ? 0 : this.v, back, 'playLow'); this.blocked = Math.max(0, (this.blocked ?? 0) - dt); if (this.blocked <= 0) this.char.playUp('block', .1, { speed: this.t < .3 ? 1.6 : 0 }); if (this.v < .2) this.char.playLow('block', .14, { speed: this.t < .3 ? 1.6 : 0 }); }
        else if (this.carrying) { this.locomotion(this.v < .15 ? 0 : this.v, back, 'playLow'); this.char.playUp('carry', .2); }
        else if (this.lamp && this.char.stowed) { this.locomotion(this.v < .15 ? 0 : this.v, back, 'playLow'); this.char.playUp('lantern', .2); }
        else { this.locomotion(this.v < .15 ? 0 : this.v, back); }
        this.footsteps(dt); if (!this.grounded && this.state === 'move' && this.vy < -3) this.char.play('jump', .2, { at: .35, speed: .3 });
        break;
      }
      case 'attack': {
        if (!this.hitDone && this.t >= this.atk.hit && g.rigid.strike(this.pos, this.yaw, this.W.reach * .8)) g.hitstop(.04);
        const landed = this.updateAttack(dt, g.enemies.filter(e => !e.ally && e.state !== 'yield')); if (landed) { g.hitstop(this.atk.kind === 'light' ? .06 : .10); g.shake(this.atk.kind === 'heavy' ? .7 : .35); g.input.rumble(this.atk.kind === 'heavy' ? .9 : .5, 110); }
        if (!this.told && this.t >= this.atk.hit) { this.told = true; if (!landed) g.nudge(this); }
        const open = this.atk.hit + (this.atk.kind === 'heavy' ? .26 : .15);
        if (this.t > open && this.buffer) { const b = this.buffer; this.buffer = null; b === 'dodge' ? this.dodge(mag ? heading : this.yaw + Math.PI, mag > 0) : this.attack(b, heading, mag); break; }
        if (this.t > open + .16 && mag > .2 || this.t >= this.atk.dur) { this.set('move'); this.v = 0; this.combo = this.t >= this.atk.dur ? 0 : this.combo; }
        break;
      }
      case 'aim': { // bow drawn: slow steps, the body follows the eye
        const l = cam.lock?.alive ? cam.lock : null; this.quietFor = 0; this.aim = l ? this.faceTo(l.pos) : cam.yaw + Math.PI; this.yaw = this.yaw + wrap(this.aim - this.yaw) * Math.min(1, dt * 14); const hold = free && (input.held('block') || this.quick); this.v = (this.v ?? 0) + ((mag > .1 ? 1.2 : 0) - (this.v ?? 0)) * Math.min(1, dt * 8);
        if (mag > .1) this.dir = heading; if (this.v > .05) g.world.physics.move(this, Math.sin(this.dir ?? 0) * this.v * dt, Math.cos(this.dir ?? 0) * this.v * dt);
        if (this.loosed > 0) { this.loosed -= dt; this.nocked = false; if (this.loosed <= 0) { this.nocked = true; this.quick = false; this.t = 0; this.char.playUp('bow_draw', .12, { restart: true }); } } else { this.drawn = Math.min(1, this.t / .42); if (this.v < .15) this.char.playLow('bow_draw', .15); else { this.char.playLow('walk', .2, { speed: .85 }); this.speed = this.v; this.footsteps(dt); } this.char.playUp('bow_draw', .12);
          if ((this.quick || input.hit('light')) && this.drawn >= (this.quick ? .9 : .6)) this.#loose(); }
        if (!hold && !(this.loosed > 0)) { this.set('move'); this.drawn = 0; } else if (input.hit('dodge')) { this.drawn = 0; this.dodge(mag ? heading : this.aim + Math.PI, mag > 0); } break;
      }
      case 'dodge': { const k = this.t / .62, sp = 6.6 * (1 - k * k * .75); g.world.physics.move(this, Math.sin(this.dir) * sp * dt, Math.cos(this.dir) * sp * dt); if (this.t > .40 && this.after) { const a = this.after; this.after = null; this.attack(a, heading, mag); break; } if (this.t > .62) { this.set('move'); this.v = 2.4; } break; }
      case 'hit': if (this.t > .38) this.set('move'); break;
      case 'stagger': if (this.t > this.staggerFor) this.set('move'); break;
      case 'down': if (this.t > 1.75) this.set('move'); break;
      case 'finish': { const f = this.victim, m = this.char.meta[this.fclip]; if (!this.hitDone && this.t > m.hit) { this.hitDone = true; f.state = f.state === 'held' ? 'kneel' : f.state; f.iframes = 0; f.hp = Math.min(f.hp, 1); g.audio.thud(f.pos, .7); g.fx.hit(f.char.bone('chest', f.pos.clone()), this.yaw); g.hitstop(.14); g.shake(.6); g.input.rumble(1, 180); f.die(this, { kind: this.fclip }); } if (this.t > m.dur) this.set('move'); break; }
      case 'climb': { const c = this.climb, k = Math.min(1, this.t / c.d), u = Math.max(0, Math.min(1, (k - .12) / .48)), f = Math.max(0, Math.min(1, (k - .42) / .40)), e = v => v * v * (3 - 2 * v); this.pos.set(c.x + (c.tx - c.x) * e(f), c.y + (c.ty - c.y) * e(u), c.z + (c.tz - c.z) * e(f)); this.vy = 0; if (k >= 1) { this.grounded = true; this.set('move'); this.v = 0; g.audio.step(this.pos, g.surface(this.pos), 3); } break; }
      case 'eat': { // four mouthfuls, each giving back a part of what is missing
        const T = this.t, u = (T - .9) / 1.45, i = Math.floor(u), f = u - i; this.quietFor = 9; this.bite = i >= 0 && i < 4 ? Math.max(0, Math.sin(Math.min(1, f / .8) * Math.PI)) ** 1.3 : 0; this.seat = Math.min(1, T / .7, Math.max(0, (this.actFor - T) / .6)); this.char.play('idle', .3); this.char.mood = { open: this.bite > .75 ? .55 : f > .6 && Math.sin(T * 17) > 0 ? .16 : 0 };
        if (i > this.bites - 1 && i < 4 && f > .4) { this.bites = i + 1; this.hp = Math.min(this.maxHp, this.hp + this.missing / 4); this.stam = this.maxStam; g.audio.step(this.pos, 'soil', .5); } if (T > this.actFor) { this.fed = 240; this.hp = this.maxHp; this.char.mood = {}; this.set('move'); const q = this.actEnd; this.actEnd = null; q?.(); } break; }
      case 'act': if (this.t > this.actFor) { this.set('move'); const f = this.actEnd; this.actEnd = null; f?.(); } break;
      case 'air': { g.world.physics.move(this, Math.sin(this.dir) * this.v * dt, Math.cos(this.dir) * this.v * dt, .12); if (this.grounded && this.t > .15) { this.set('move'); this.char.play('land', .06, { restart: true, speed: 1.6 }); g.audio.step(this.pos, g.surface(this.pos), 5); } break; }
      default:
    }
    if (this.lamp) { if (!this.char.stowed || this.carrying || !this.alive) this.lantern(false); else { const h = this.char.bone('fing1_L', this._lh ??= this.pos.clone()), f = 1 + Math.sin(g.clock * 11) * .05 + Math.sin(g.clock * 23.7) * .04; this.lamp.position.copy(h); this.lamp.rotation.set(Math.sin(g.clock * 3) * .05 * Math.min(1, this.v), this.yaw, Math.cos(g.clock * 2.6) * .05); this.lampLight.intensity = 9 * f; } }
    if (this.carrying) this.#haul(dt);
    if (this.trail) g.fx.trail(this, this.state === 'attack' && this.t > this.atk.hit - .15 && this.t < this.atk.hit + .1);
    this.finish(dt, lock && this.state === 'move' ? lock.char.root.position.clone().setY(lock.pos.y + 1.6) : null);
    if (this.state !== 'act') this.herb = false; const lift = this.herb ? Math.max(0, Math.min(1, this.t / .4, (1.25 - this.t) / .35)) : 0; if (this.state === 'eat') this.char.feast(ease(this.seat), ease(this.bite)); else if (lift) { this.char.taste(ease(lift)); this.char.mood = { open: lift > .9 ? .4 : 0 }; } this.#morsel(lift);
  }
  /** sit down to a meal: what is missing comes back with each mouthful */
  eat(s, end) { this.char.stow(true); this.quietFor = 9; this.set('eat'); this.v = 0; this.actFor = 7.4; this.actEnd = end; this.bites = 0; this.bite = 0; this.seat = 0; this.missing = this.maxHp - this.hp; this.dishKind = s.dish; }
  #morsel(lift) { const on = lift > .15 && this.t < .75 || this.state === 'eat' && this.bite > .12 && (this.t - .9) / 1.45 % 1 < .45; if (!on) { if (this.ball) this.ball.visible = false; return; } if (!this.ball) { this.ball = new THREE.Mesh(new THREE.SphereGeometry(.020, 8, 6), new THREE.MeshStandardMaterial({ color: 0xeee2c0, roughness: .9 })); this.game.world.scene.add(this.ball); } this.ball.visible = true; this.ball.material.color.set(lift ? 0x4d8a2a : 0xeee2c0); this.char.bone('fing1_R', this.ball.position); this.ball.position.y -= .03; }

  #actions(input, mag, heading, lock) {
    const g = this.game, s = this.state;
    if (this.carrying) { // both hands are full: put it down, throw it, or let it go
      if (s === 'move' && (input.hit('light') || input.hit('throw'))) this.hurl(); else if (input.hit('dodge') || input.hit('swap') || input.hit('heavy') && s === 'move') this.letGo(); return;
    }
    if (input.hit('aid') && this.aid > 0 && this.hp < this.maxHp && s === 'move') { this.aid--; this.herb = true; this.act('idle', 1.25, () => { this.hp = Math.min(this.maxHp, this.hp + (g.skills.has('herbs') ? 125 : 75)); g.audio.heal(); }); return; }
    if (input.hit('swap') && s === 'move' && this.weapons.length > 1) { this.equip(this.weapons[(this.weapons.indexOf(this.weapon) + 1) % this.weapons.length]); g.ui.weapon(this.weapon); }
    if (input.hit('dodge')) { if (s === 'attack') this.buffer = 'dodge'; else if (s === 'move' || s === 'block') this.dodge(mag ? heading : this.aim + Math.PI, mag > 0); return; }
    if (input.hit('lamp')) this.lantern(!this.lamp);
    if (input.hit('sneak')) { this.quiet = !this.quiet; g.ui.quiet(this.quiet); }
    if (input.hit('throw') && s === 'move' && !g.inCombat) { this.act('throw', .8); g.throwStone(); return; }
    if (input.hit('jump') && s === 'move' && this.grounded && !(g.interact.near && input.device !== 'keys') && this.#ledge()) return;
    if (input.hit('jump') && s === 'move' && this.grounded && !g.interact.near && this.stam > 6) { this.vy = 5.4; this.grounded = false; this.dir ??= this.yaw; this.set('air'); this.char.play('jump', .07, { restart: true, speed: .95 }); this.stam -= 6; this.regen = .4; return; }
    if (s === 'dodge' && !this.W.bare && (input.hit('light') || input.hit('heavy'))) { this.after = input.hit('heavy') ? 'sweep' : 'side'; return; }
    if (s === 'air' && !this.W.bare && input.hit('light') && this.t > .08) { this.vy = Math.min(this.vy, 0); this.attack('leap', heading, mag); return; }
    if (this.weapon === 'bow') { if (s === 'move' && this.grounded && (input.held('block') || input.hit('light'))) { if (this.arrows < 1) { if (input.hit('light') || input.hit('block')) g.ui.toast(g.t('noArrows'), '', 1400); } else { this.quick = !input.held('block'); this.quiet = false; this.set('aim'); this.drawn = 0; this.nocked = true; this.loosed = 0; this.char.playUp('bow_draw', .12, { restart: true }); if (this.quick) { const f = g.nearestFoe(26); if (f && !g.view.lock) g.view.yaw += wrap(this.faceTo(f.pos) + Math.PI - g.view.yaw); } return; } } if (s === 'aim' || input.hit('light')) return; }
    if (input.hit('throw') && g.inCombat && (s === 'move' || s === 'block')) { this.attack('grab', heading, mag); return; }
    for (const k of ['light', 'heavy']) if (input.hit(k)) { if (s === 'attack') { if (this.t > this.atk.hit * .5) this.buffer = k; } else if (s === 'move' || s === 'block') { this.combo = 0; this.quiet = false; const run = s === 'move' && this.v > 4.2; this.attack(s === 'block' ? k === 'light' && this.weapon === 'sword' ? 'bash' : 'kick' : run ? k === 'light' ? 'dash' : 'kick' : k, heading, mag); return; } }
    if (input.held('block') && s === 'move' && this.grounded) { this.set('block'); this.aim = lock ? this.faceTo(lock.pos) : this.game.nearestFoe(4) ? this.faceTo(this.game.nearestFoe(4).pos) : this.yaw; }
    else if (s === 'block' && !input.held('block')) this.set('move');
  }

  attack(kind, heading, mag) {
    this.told = false; const g = this.game; if (this.stam < 4) { g.ui.tired(); return; }
    const cost = kind === 'heavy' ? this.W.heavyStam : kind === 'light' ? this.W.stam : 16; this.stam = Math.max(0, this.stam - cost); this.regen = .75;
    let best = g.view.lock?.alive ? g.view.lock : null, score = 1e9;
    if (!best) for (const e of g.enemies) { if (!e.alive || e.ally || e.state === 'yield') continue; const d = this.dist(e); if (d > (/side|sweep|leap/.test(kind) ? 5.4 : 3.8)) continue; const a = Math.abs(wrap(this.faceTo(e.pos) - (mag > .2 ? heading : this.yaw))), after = kind === 'side' || kind === 'sweep', q = d + (after ? 0 : a * 1.5); if ((a < 2 || after) && q < score) { score = q; best = e; } }
    if (best?.state === 'kneel' && this.dist(best) < 2.4) { this.execute(best, 'finish'); return; }
    if (!best && g.view.pov) this.yaw = this.aim = g.view.yaw + Math.PI; else if (!best && mag > .2) this.yaw = this.aim = heading;
    const target = best && this.dist(best) < 5.5 ? best : null, gap = m => target ? Math.max(m, Math.min(3.9, this.dist(target) - 1.25)) : m; this.trail = true;
    if (kind === 'bash') this.special('bash', { dmg: 9, target, knock: g.skills.has('bash') });
    else if (kind === 'kick') this.special('kick', { dmg: 10, target, knock: true });
    else if (kind === 'leap') this.special('leap', { dmg: 32, kind: 'heavy', target, lunge: 2.2, speed: 1.35 });
    else if (kind === 'side') this.special('side', { dmg: 24, kind: 'heavy', target, lunge: gap(1.2) });
    else if (kind === 'sweep') { this.special('sweep', { dmg: 12, kind: 'sweep', target, knock: true, lunge: gap(.6) }); }
    else if (kind === 'grab') { this.special('grab', { dmg: 10, kind: 'grab', target, knock: true }); this.atk.reach = 1.5; }
    else if (kind === 'dash' && this.W.bare) this.special('elbow', { dmg: 20, kind: 'heavy', target, lunge: 2.3 });
    else if (kind === 'dash') this.special(this.weapon === 'spear' ? 'sp3' : 'light3', { dmg: 24, kind: 'heavy', target, lunge: 2.5, speed: 1.12 });
    else this.startAttack(kind, this.combo++, target);
    if (this.riposte > 0 && kind === 'heavy') this.atk.disarm = true;
    if (this.riposte > 0) { this.atk.dmg *= g.skills.has('riposte') ? 2.2 : 1.4; this.riposte = 0; }
  }
  #loose() {
    const g = this.game, c = g.view.camera, d = c.getWorldDirection(this._ld ??= this.pos.clone()), from = this.char.bone('hand_L', this.pos.clone()), l = g.view.lock?.alive ? g.view.lock : this.quick ? g.nearestFoe(26) : null, at = this.pos.clone();
    if (l) at.set(l.pos.x, l.pos.y + 1.2 + this.dist(l) * .012, l.pos.z); else { const r = Math.min(60, g.world.physics.ray(c.position, d, 60, 0)); at.copy(c.position).addScaledVector(d, Math.max(4, r)); at.y += r * .010; }
    this.arrows--; g.shoot(this, from, at, 34, 22 + 10 * this.drawn); this.loosed = .50; this.drawn = 0; this.char.playUp('bow_loose', .03, { restart: true }); g.view.kick = .5; g.input.rumble(.4, 70); this.stam = Math.max(0, this.stam - 5); this.regen = .4; g.ui.arrows?.(this.arrows);
  }
  /** finish a kneeling opponent, or take an unaware one from behind */
  execute(f, clip) {
    if (clip === 'finish' && this.weapon === 'spear') clip = 'sp1'; else if (clip === 'finish' && this.W.bare) clip = 'upper';
    const g = this.game, back = clip === 'takedown', dx = back ? -Math.sin(f.yaw) : (this.pos.x - f.pos.x) / (this.dist(f) || 1), dz = back ? -Math.cos(f.yaw) : (this.pos.z - f.pos.z) / (this.dist(f) || 1), gap = back ? .42 : clip === 'sp1' ? 1.75 : 1.05;
    this.pos.x = f.pos.x + dx * gap; this.pos.z = f.pos.z + dz * gap; this.yaw = this.aim = this.faceTo(f.pos); if (!back) f.yaw = f.aim = f.faceTo(this.pos);
    f.set('held'); f.push = null; if (back) { f.char.play('taken', .08, { restart: true }); } this.victim = f; this.fclip = clip; this.set('finish'); this.iframes = 2; this.char.play(clip, .08, { restart: true }); g.finisher(this, f, this.char.meta[clip].dur);
  }
  dodge(dir, forward) {
    if (this.stam < 12) { this.game.ui.tired(); return; } this.stam -= 18; this.regen = .6; this.set('dodge'); this.dir = dir; this.iframes = .42; this.yaw = this.aim = dir;
    this.char.play('roll', .06, { restart: true, speed: 1.18 }); this.game.audio.roll(this.pos); this.game.fx.dust(this.pos, 7); this.game.onDodge?.();
  }
  /** pull up onto something between knee and head height */
  #ledge() {
    const ph = this.game.world.physics, p = this.pos, sx = Math.sin(this.yaw), sz = Math.cos(this.yaw); let top = -9, at = 0; for (const d of [.55, .75, .95]) { const h = ph.support(p.x + sx * d, p.z + sz * d, p.y, 2.05, 0); if (h > p.y + .5) { top = h; at = d; break; } }
    if (top < p.y + .5) return false; const tx = p.x + sx * (at + .36), tz = p.z + sz * (at + .36), h2 = ph.support(tx, tz, p.y, 2.05, 0); if (Math.abs(h2 - top) > .25) return false; for (const b of ph.near(tx, tz)) if (b.on && !b.camOnly && b.y1 > h2 + .3 && b.y0 < h2 + 1.6 && Math.abs(tx - b.x) < b.hx + .25 && Math.abs(tz - b.z) < b.hz + .25) return false;
    this.set('climb'); this.climb = { x: p.x, y: p.y, z: p.z, tx, ty: h2, tz, d: .62 + (h2 - p.y) * .28 }; this.grounded = true; this.v = 0; this.stam = Math.max(0, this.stam - 10); this.regen = .5; this.char.play('climb', .08, { restart: true, speed: 1.12 / this.climb.d }); this.game.audio.grunt?.(p, 1); return true;
  }
  /** an oil lantern for dark halls and the night */
  lantern(on) {
    if (on && (this.game.inCombat || this.carrying)) return; if (!on) { this.lamp?.removeFromParent(); this.lamp = null; return; } this.quietFor = 9; this.char.stow(true); if (!this.lampObj) { const o = this.lampObj = this.game.assets.gltf.weapons.scene.getObjectByName('lantern').clone(); o.position.set(0, 0, 0); const f = new THREE.Mesh(new THREE.SphereGeometry(.022, 10, 8).scale(1, 1.7, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.6, .8) })); f.position.y = -.27; this.lampLight = new Glow(0xffa850, 9, 11, 1.7); this.lampLight.position.y = -.24; o.add(f, this.lampLight); }
    this.lamp = this.lampObj; this.game.world.scene.add(this.lamp); this.game.audio.knock(this.pos, 'metal', .2);
  }
  // ---------------------------------------------------------------- lifting and carrying
  lift(o) { const g = this.game; this.yaw = this.aim = Math.atan2(o.pos.x - this.pos.x, o.pos.z - this.pos.z); const high = o.pos.y - o.hy - this.pos.y > .42; this.char.stow(true); this.quietFor = 9; g.rigid.hold(o); this.from = o.pos.clone(); this.fromYaw = o.yaw0; this.grabbed = 0; this.carrying = o; this.act(high ? 'carry' : 'lift', high ? .45 : 1.02, () => {}); this.liftHit = high ? .12 : .5; if (!g.taughtCarry) { g.taughtCarry = true; g.ui.tip(g.tips.carry(), 7); } }
  /** where it would land if put down now */
  spot() { const o = this.carrying, d = .46 + o.r, x = this.pos.x + Math.sin(this.yaw) * d, z = this.pos.z + Math.cos(this.yaw) * d, y = this.game.rigid.top(x, z, this.pos.y + 1.45, o); return y === null || y - this.pos.y > 1.25 || y - this.pos.y < -1.2 ? null : { x, y, z }; }
  putDown() { const s = this.spot(); if (!s) return; const o = this.carrying, low = s.y - this.pos.y < .42; this.dropAt = { x: s.x, y: s.y + o.hy + .012, z: s.z, hit: low ? .52 : .26 }; this.act(low ? 'setdown' : 'carry', low ? 1.0 : .4, () => {}); }
  letGo() { const o = this.carrying; if (!o) return; this.carrying = null; this.dropAt = null; this.game.rigid.release(o, { x: Math.sin(this.yaw) * .8, y: 0, z: Math.cos(this.yaw) * .8 }); }
  hurl() { const g = this.game, o = this.carrying, y = g.view.yaw + Math.PI; this.yaw = this.aim = y; this.act('hurl', .72); g.audio.grunt?.(this.pos, 1); g.after(.30, () => { if (this.carrying !== o) return; this.carrying = null; const k = Math.min(1, 7 / (4 + o.k.mass * .5)) * 9.5, up = 2.6 - g.view.pitch * 5; g.rigid.release(o, { x: Math.sin(y) * k, y: Math.max(.5, up), z: Math.cos(y) * k }); g.audio.whoosh(this.pos, .8); }); }
  #haul(dt) {
    const o = this.carrying, r = this.game.rigid, L = this.char.bone('fing1_L', this._hl ??= this.pos.clone()), R = this.char.bone('fing1_R', this._hr ??= this.pos.clone()), a = this._ha ??= this.pos.clone(); a.copy(L).add(R).multiplyScalar(.5); a.y += o.hy * .35 - .02; a.x += Math.sin(this.yaw) * Math.max(0, o.r - .14); a.z += Math.cos(this.yaw) * Math.max(0, o.r - .14);
    if (this.dropAt && this.state === 'act') { const s = this.dropAt, k = Math.min(1, this.t / s.hit); a.lerp(s, k * k * (3 - 2 * k)); r.carry(o, a, this.yaw); if (this.t >= s.hit) { r.carry(o, s, this.yaw); this.carrying = null; this.dropAt = null; r.release(o); this.game.audio.knock(o.pos, o.k.snd, .3); } return; }
    if (this.state === 'act' && this.t < this.liftHit) { this.grabbed = 0; r.carry(o, this.from, this.fromYaw); return; }
    this.grabbed = Math.min(1, (this.grabbed ?? 1) + dt * 5); if (this.grabbed < 1) a.lerp(this.from, 1 - this.grabbed); r.carry(o, a, this.yaw);
    if (['hit', 'stagger', 'down', 'dead', 'dodge', 'climb', 'air'].includes(this.state)) this.letGo();
  }
  act(clip, dur, end) { this.set('act'); this.actFor = dur; this.actEnd = end; this.v = 0; this.char.play(clip, .15, { restart: true }); }
  landed(v) { if (v < -9) { this.hp = Math.max(1, this.hp + (v + 9) * 6); this.game.shake(.6); } }
}
