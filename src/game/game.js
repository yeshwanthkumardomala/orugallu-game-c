// Ties everything together: the frame loop, combat bookkeeping, scenes, dialogue, pause and saving.
import { sunMap } from '../world/materials.js';
import * as THREE from 'three';
import { Renderer } from '../core/renderer.js';
import { View } from '../core/view.js';
import { Nav } from '../core/nav.js';
import { Fort } from '../world/fort.js';
import { Country } from '../world/country.js';
import { AREA } from '../world/areas.js';
import { Visit } from './visit.js';
import { O, inCity } from '../world/plan.js';
import { BOUNDS } from '../world/terrain.js';
import { Player } from '../characters/player.js';
import { Animals } from './animals.js';
import { Fx } from './fx.js';
import { Interact } from './interact.js';
import { Rigid } from '../core/rigid.js';
import { Mission } from './mission.js';
import { AT } from './arena.js';
import { t, WHO, BARK } from './content.js';
import { QUEEN } from '../core/place.js';
import { saveGame, saveSettings } from '../core/save.js';

export class Game {
  constructor({ assets, settings, input, audio, ui, renderer }) {
    Object.assign(this, { assets, settings, input, audio, ui, renderer }); this.enemies = []; this.claims = new Set(); this.skills = new Set(); this.loose = []; this.control = false; this.paused = true; this.slow = 0; this.fade = 1; this.fadeTo = 1; this.hurt = 0; this.mode = 'title'; this.clock = 0;
    this.world = AREA ? new Country(assets, renderer.q) : new Fort(assets, renderer.q); renderer.setScene(this.world.scene);
    this.rigid = new Rigid(this); for (const [m, k] of this.world.movables) this.rigid.add(m, k);
    this.nav = new Nav(this.world.physics); this.fx = new Fx(this.world.scene); this.interact = new Interact(this);
    renderer.onCut = n => this.#lighten(n);
    renderer.onLost = on => { if (on) { this.save(true); this.pause(true); ui.toast(t('ctxLost'), '', 6000); return; } const W = this.world; W.staticKey = ''; W.farAt = null; if (W.scene.environment) W.scene.environment.needsUpdate = true; this.relight = 3; };
    this.view = new View(this, renderer.camera, settings); this.player = new Player(this); this.player.place(-67, 43.6, 2.9); this.mission = AREA ? new Visit(this) : new Mission(this); this.animals = new Animals(this, AREA?.animals);
  }
  /** run something after so many seconds of play (stops while paused) */
  after(sec, fn) { (this.timers ??= []).push({ t: sec, fn }); }
  /** called when the machine cannot keep up even at low resolution */
  #lighten(n) {
    const W = this.world, R = this.renderer; if (n === 1) { if (R.bloom) R.bloom.enabled = false; W.q.grass = Math.floor(W.q.grass * .35); W.q.grassR = Math.min(W.q.grassR, 16); if (W.grassAt) W.grassAt.x = 1e9; W.q.treeNear = 10; W.q.lod = 4; }
    else if (n === 2) { W.q.templeNear = -1; W.q.people = 40; sunMap(W.sunLive, 512); }
    else { const L = ['phone', 'low', 'medium', 'high', 'ultra'], k = L.indexOf(this.settings.quality); if (k > 0) { this.settings.quality = L[k - 1]; this.settings.picked = true; saveSettings(this.settings); } }
    this.ui.toast(t('tuned'));
  }
  tips = { carry: () => `${this.input.label('light')} ${t('carryTip')}` };
  get inCombat() { return this.enemies.some(e => e.alive && e.fighting && !e.ally && e.kind !== 'sparring' && e.kind !== 'spy' && e.state !== 'yield'); }

  // ------------------------------------------------------------ starting and stopping
  title() { this.mode = 'title'; this.fadeTo = 0; this.control = false; this.input.wantLock = false; this.input.unlock(); this.ui.hud(false); }
  play(save) { this.view.pov = !!this.settings.pov; this.mode = 'play'; this.paused = false; this.fade = 1; this.fadeTo = 0; this.input.wantLock = true; this.ui.hud(true); this.control = true; if (save) this.player.aid = save.aid ?? 3; this.mission.begin(save ? Math.min(save.step, this.mission.steps.length - 1) : 0, save); if (save && save.step > 3) this.player.weapons = ['sword', 'spear', 'bow', 'fists']; this.input.lock(); }
  pause(on = true) { if (this.mode !== 'play' || this.paused === on) return; this.paused = on; this.pausedAt = performance.now(); this.input.clear(); if (on) { this.input.wantLock = false; this.input.unlock(); this.ui.pause(true); } else { this.input.wantLock = true; if (this.input.device === 'keys') this.input.lock(); this.ui.pause(false); } }
  save(quiet) { if (this.mode !== 'play') return; this.saveAt = 0; const ok = this.free ? this.mission.keep() : saveGame(this.mission.pack()); if (!quiet) this.ui.saved(ok); }
  /** small finds are written a moment later, together */
  saveSoon() { this.saveAt ||= this.clock + 2; }
  retry() { this.ui.dead(false); this.timers = []; this.fade = 1; this.fadeTo = 0; this.claims.clear(); this.control = true; this.mission.restart(); this.input.wantLock = true; if (this.input.device === 'keys') this.input.lock(); }

  /** leave the body and look around the whole place */
  flight(on) { const c = this.view.camera; if (on) { this.view.lock = null; this.view.fly = c.position.clone(); this.view.pitch = .1; this.control = false; this.player.v = 0; } else { this.view.fly = null; this.control = true; this.view.snap(this.view.yaw); } document.body.classList.toggle('flying', on); this.ui.toast(t(on ? 'flyOn' : QUEEN ? 'flyOffQ' : 'flyOff'), on ? t('flyHelp') : '', 4500); }
  /** the whole site, no story and no fighting */
  explore(at, story, saved) { this.free = true; this.mission.roaming = !story; this.view.pov = !!this.settings.pov; this.mode = 'play'; this.paused = false; this.fade = 1; this.fadeTo = 0; this.input.wantLock = true; this.ui.hud(true); this.control = true; story ? this.mission.reign(saved) : this.mission.wander(at); this.input.lock(); }

  // ------------------------------------------------------------ fighting
  nearestFoe(r) { let b = null, d = r; for (const e of this.enemies) if (e.alive && !e.ally && e.state !== 'yield' && e.dist(this.player) < d) { d = e.dist(this.player); b = e; } return b; }
  /** at most two opponents press the attack at once */
  claim(e) { if (this.claims.has(e)) return true; const max = this.settings.difficulty === 'story' ? 1 : 2; for (const c of this.claims) if (!c.alive) this.claims.delete(c); if (this.claims.size >= max) return false; this.claims.add(e); e.claimed = true; return true; }
  release(e) { this.claims.delete(e); e.claimed = false; }
  alertNear(e) { if (!e.ally && e.kind !== 'spy' && !this.mission.arena?.on) { e.vo ??= Math.random() < .5 ? 'r1' : 'r2'; this.bark(e, 'raid'); } for (const o of this.enemies) if (o !== e && !o.ally && o.alive && !o.fighting && o.dist(e) < 11 && o.kind !== 'sparring') this.after(.3 + Math.random() * .5, () => o.alive && o.alert()); }
  /** after a killing blow the body belongs to gravity */
  collapse(who, from) { const y = from?.yaw ?? who.yaw + Math.PI, heavy = from?.atk?.kind !== 'light'; this.after(.10, () => { if (who.alive || who.gone || who.char.rag || !who.char.root.visible) return; this.rigid.ragdoll(who.char, { x: Math.sin(y) * (heavy ? 2.5 : 1.5), y: heavy ? 1.3 : .5, z: Math.cos(y) * (heavy ? 2.5 : 1.5) }, (Math.random() - .5) * 2); }); }
  t(k) { return t(k); }
  /** an arrow leaves the string: it flies, drops, sticks in whatever it meets */
  shoot(who, from, at, speed, dmg) {
    const m = this.assets.gltf.weapons.scene.getObjectByName('arrow').clone(); m.traverse(o => { if (o.isMesh) o.castShadow = true; }); m.position.copy(from); const v = at.clone().sub(from).normalize().multiplyScalar(speed); this.world.scene.add(m); (this.arrows ??= []).push({ m, v, who, dmg, t: 0 }); this.audio.twang(from);
  }
  #fly(dt) {
    if (!this.arrows?.length) return; const up = this._up ??= new THREE.Vector3(0, 1, 0), d = this._ad ??= new THREE.Vector3(), c = this._ac ??= new THREE.Vector3();
    for (const a of this.arrows) {
      a.t += dt; if (a.stuck) { if (a.who === this.player && !a.on && a.t > .6 && a.m.position.distanceTo(this.player.pos) < 1.5) { this.player.arrows = Math.min(24, this.player.arrows + 1); a.gone = true; this.ui.arrows(this.player.arrows); this.audio.ui('move'); } else if (a.t > 60) a.gone = true; continue; }
      a.v.y -= 5.5 * dt; const l = a.v.length() * dt; d.copy(a.v).normalize(); a.m.quaternion.setFromUnitVectors(up, d); let best = null, bd = l;
      const foes = a.who === this.player || a.who.ally ? this.enemies.filter(e => e.alive && !e.ally && e.state !== 'yield') : [this.player, ...this.enemies.filter(e => e.ally && e.alive)];
      for (const f of foes) { if (!f.alive) continue; c.set(f.pos.x, 0, f.pos.z); const px = c.x - a.m.position.x, pz = c.z - a.m.position.z, h = Math.hypot(d.x, d.z) || 1e-6, s = (px * d.x + pz * d.z) / h, off = Math.abs(px * d.z - pz * d.x) / h, y = a.m.position.y + d.y / h * s; if (s < -.2 || s / 1 > l * h + .25 || off > .34 || y < f.pos.y + .05 || y > f.pos.y + 1.86) continue; if (s < bd + .25) { bd = Math.max(0, s); best = f; a.head = y > f.pos.y + 1.52; } }
      const wall = this.world.physics.ray(a.m.position, d, l + .02, 0);
      if (best && bd <= wall + .3) { a.m.position.addScaledVector(d, bd); a.stuck = true; a.t = 0; const yaw = a.who.yaw; a.who.yaw = Math.atan2(d.x, d.z); const hit = best.receive(a.who, { kind: a.head ? 'heavy' : 'light', dmg: a.dmg * (a.head ? 1.7 : 1), arrow: true }); a.who.yaw = yaw; if (!hit) { a.stuck = false; a.m.position.addScaledVector(d, .7); continue; } if (best.state === 'block' || best === this.player && best.blocked > 0) a.gone = true; else { a.on = best; best.char.bones[best.char.level][a.head ? 'head' : 'chest'].attach(a.m); if (best === this.player) a.t = 57; } if (a.who === this.player) { this.hitstop(.03); this.audio.ui('move'); } }
      else if (wall < l || a.m.position.y < this.world.terrain.surface(a.m.position.x, a.m.position.z) + .03) { a.m.position.addScaledVector(d, Math.max(0, Math.min(wall, l) - .30)); a.stuck = true; a.t = 0; this.audio.knock(a.m.position, 'wood', .35); this.rigid.strike(a.m.position, Math.atan2(d.x, d.z), .6); }
      else { a.m.position.addScaledVector(d, l); if (a.t > 6) a.gone = true; }
    }
    if (this.arrows.some(a => a.gone || a.on?.gone)) this.arrows = this.arrows.filter(a => { const x = a.gone || a.on?.gone; if (x) a.m.removeFromParent(); return !x; });
  }
  /** a blow aimed at a friend is turned aside: they flinch and complain, and nobody is hurt */
  nudge(p) {
    for (const n of Object.values(this.mission.npc)) { if (n.hidden || !n.char || n.dodged > this.clock) continue; const x = n.pos.x - p.pos.x, z = n.pos.z - p.pos.z, d = Math.hypot(x, z); if (d > 1.9 || Math.cos(Math.atan2(x, z) - p.yaw) < .4) continue; n.dodged = this.clock + 1.2; n.bumpT = .5; n.char.play(Math.random() < .5 ? 'hitL' : 'hitR', .06, { restart: true }); this.bark(n, 'bump', true); this.ui.toast(t(AT.own), '', 1800); return; }
  }
  /** someone in the street or a fighter says a short line, out loud and in small letters */
  bark(n, kind, always) {
    const now = this.clock; if (!always && now < (this.barkAt ?? 0)) return; const L = BARK[kind]; if (!L) return; const own = L.filter(l => l.who === n.vo), same = L.filter(l => l.who[0] === n.vo?.[0]), P = own.length ? own : same.length ? same : L, l = P[(n.said = (n.said ?? Math.random() * 9 | 0) + 1) % P.length];
    this.barkAt = now + 5; const len = 1 + t(l).length * .05; n.char.speaking = true; if (n.turn === undefined || n.spots) n.talkT = always || kind === 'greet' ? len : 0; this.ui.said(l, len + .8); const stop = this.clock; n.barkId = stop; this.after(len, () => { if (n.barkId === stop) n.char.speaking = false; });
    this.audio.say(l, n.pos).then(d => { if (d && n.barkId === stop) { if (n.talkT > 0) n.talkT = d + .2; n.barkId = stop + .001; n.char.speaking = true; this.ui.said(l, d + .6); this.after(d, () => { if (n.barkId === stop + .001) n.char.speaking = false; }); } });
  }
  onDisarm(who, from) { if (from === this.player) { this.ui.toast(t('disarmed'), '', 1300); this.shake(.4); } }
  hitstop(s) { this.slow = Math.max(this.slow, s); }
  shake(k) { this.view.trauma = Math.min(1, this.view.trauma + k); }
  onHit(who, from, a) { if (who === this.player) { this.hurt = 1; this.shake(.6); this.input.rumble(1, 160); } else if (from === this.player) { this.mission.event?.(a.kind); if (a.kind !== 'light') this.view.kick = 1; } }
  onBlock(who, from) { if (who === this.player) { this.mission.event?.('block'); this.input.rumble(.5, 90); } else if (from === this.player) this.mission.event?.(from.atk.kind); }
  onParry(who) { if (who === this.player) { this.mission.stats.parries++; this.mission.event?.('block'); this.player.riposte = 1.2; this.hitstop(.16); this.view.kick = 1; this.shake(.4); this.input.rumble(.9, 120); } }
  onDodge() { this.mission.event?.('dodge'); }
  onDeath(who) { this.release(who); if (this.view.lock === who) { this.view.lock = null; const n = this.nearestFoe(9); if (n && this.inCombat) this.view.lock = n; } if (who === this.player) { this.control = false; this.input.wantLock = false; this.after(1.7, () => { this.fadeTo = .72; this.input.unlock(); this.ui.dead(true, this.mission.tale ? [t('fellQ'), t('fellQSub')] : this.free || this.mission.finished ? [t(QUEEN ? 'fellQ' : 'fell'), t('fellFree')] : null); }); } else { this.mission.stats.kills++; if (!this.enemies.some(e => e.alive && !e.ally && e.fighting) && !this.view.shot) { this.slowmo = .9; } } }

  onKneel(f) { this.ui.tip(`${this.input.label('light')} ${t('finishHim')}`, 2.4, 'light'); this.audio.bell(f.pos, 1.6, .08); }

  /** a close side-on camera for finishing blows */
  finisher(a, v, dur) {
    const side = Math.random() < .5 ? 1 : -1, yaw = a.yaw, A = new THREE.Vector3(), B = new THREE.Vector3(); this.finishing = true; this.slowmo = Math.max(this.slowmo ?? 0, .45);
    this.view.play(dur * .92, (c, k) => { A.set((a.pos.x + v.pos.x) / 2, a.pos.y + 1.15, (a.pos.z + v.pos.z) / 2); const w = yaw + side * (1.25 - k * .35), d = 2.5 - k * .35; B.set(A.x + Math.sin(w) * d, A.y + .25, A.z + Math.cos(w) * d); const r = this.world.physics.ray(A, { x: Math.sin(w), y: .1, z: Math.cos(w) }, d, .15); if (r < d) B.lerpVectors(A, B, r / d); c.position.copy(B); c.lookAt(A.x, A.y - .1, A.z); if (c.fov !== 44) { c.fov = 44; c.updateProjectionMatrix(); } }, () => { this.finishing = false; this.view.yaw = yaw + Math.PI; });
  }
  /** a stone tossed ahead draws the attention of anyone who hears it land */
  throwStone() {
    const p = this.player, yaw = this.view.yaw + Math.PI, m = new THREE.Mesh(this._pebble ??= new THREE.DodecahedronGeometry(.05), this._pebMat ??= new THREE.MeshStandardMaterial({ color: 0x8a7f70, roughness: 1 })); p.yaw = p.aim = yaw;
    this.after(.36, () => { m.position.set(p.pos.x + Math.sin(yaw) * .4, p.pos.y + 1.7, p.pos.z + Math.cos(yaw) * .4); this.world.scene.add(m); this.loose.push({ m, v: new THREE.Vector3(Math.sin(yaw) * 11, 4.6, Math.cos(yaw) * 11), spin: 9, life: 8, land: q => { this.audio.clang(q, .5); this.fx.dust(q, 4); for (const e of this.enemies) if (e.alive && !e.ally && !e.fighting && e.dist(q) < 13) { e.last = { x: q.x, z: q.z }; e.notice = Math.max(e.notice, .5); e.ai = 'investigate'; e.wait = 0; e.path = null; } } }); });
  }
  dropWeapon(f) {
    const h = f.char.held.right?.[f.char.level]; if (!h) return; const m = h.clone(); h.updateWorldMatrix(true, false); m.matrix.copy(h.matrixWorld); m.matrix.decompose(m.position, m.quaternion, m.scale); this.world.scene.add(m); f.char.held.right.forEach(o => { o.visible = false; });
    this.loose.push({ m, v: new THREE.Vector3((Math.random() - .5) * 1.6, 1.4, (Math.random() - .5) * 1.6), spin: 4, life: 14, flat: true, land: q => this.audio.clang(q, .8) });
  }
  #looseThings(dt) {
    for (const o of this.loose) { o.life -= dt; if (o.done) continue; o.v.y -= 13 * dt; o.m.position.addScaledVector(o.v, dt); o.m.rotateX(o.spin * dt); const y = this.world.physics.support(o.m.position.x, o.m.position.z, o.m.position.y + .3, .3, 0) + .03; if (o.m.position.y <= y && o.v.y < 0) { o.m.position.y = y; o.done = true; if (o.flat) { o.m.rotation.set(Math.PI / 2, 0, Math.random() * 6.28); } o.land?.(o.m.position); } }
    if (this.loose.some(o => o.life <= 0)) this.loose = this.loose.filter(o => { if (o.life <= 0) o.m.removeFromParent(); return o.life > 0; });
  }

  surface(p) { if (AREA) return p.y > this.world.terrain.surface(p.x, p.z) + .12 ? 'stone' : 'soil'; if (inCity(p.x, p.z)) { const x = p.x - O.x; return p.y > .04 && (x < -238 || Math.abs(x) < 73) ? 'stone' : 'soil'; } if (p.y > .9 && Math.abs(p.x) < 18 && Math.abs(p.z) < 18 || Math.abs(p.x) < 13 && Math.abs(p.z - 42.5) < 8.6 || Math.hypot(p.x + 22, p.z - 40) < 2.6 || Math.abs(p.x) < 4.5 && Math.abs(p.z - 62) < 2.4) return 'stone'; return 'soil'; }

  // ------------------------------------------------------------ dialogue and scenes
  talk(who, lines, done, actor) {
    this.lastTalk = { who, actor, done }; const body = actor ?? this.mission.npc[who], p = this.player; this.talking = who; this.control = false; p.set('move'); p.v = 0; if (body && body !== p) { p.yaw = p.aim = p.faceTo(body.pos); if (body.turn && actor) body.yaw = body.aim = body.faceTo(p.pos); }
    let i = -1; const A = new THREE.Vector3(), B = new THREE.Vector3();
    const show = () => {
      const l = lines[++i]; const quietAll = () => { if (body) body.char.speaking = false; p.char.speaking = false; }; quietAll(); if (!l) { this.audio.hush(); this.ui.dialogue(null); this.view.stop(); this.talking = null; this.control = true; this.view.snap(p.yaw + Math.PI); this.talkNext = null; this.view.camera.fov = 55; this.view.camera.updateProjectionMatrix(); done?.(); return; }
      this.ui.dialogue({ who: t(WHO[l.who]), text: this.ui.both(l), last: i === lines.length - 1, options: l.options });
      const sp = l.who === 'malla' || l.who === 'rudrama' ? p : body, hushAt = d => this.after(d, () => { if (lines[i] === l && sp) sp.char.speaking = false; }); if (sp) { sp.char.speaking = true; sp.char.mood = l.mood ?? {}; } this.audio.hush();
      this.audio.say(l).then(d => { if (lines[i] !== l || !this.talking) return; if (!d) { hushAt(Math.min(7, 1 + t(l).length * .042)); return; } hushAt(d); if (!l.options && this.settings.auto !== false) this.after(d + .55, () => { if (lines[i] === l && this.talkNext === show && this.talking) show(); }); });
      if (l.options) { this.choosing = l.options; this.talkNext = null; } else this.talkNext = show; if (!body) return;
      const own = l.who === 'malla' || l.who === 'rudrama', from = own ? body : p, to = own ? p : body, side = own ? -1 : 1; this.talking = own ? 'malla' : who; if (body === p) return;
      this.view.play(60, (c, k, s) => { A.set(from.pos.x, from.pos.y + 1.62, from.pos.z); to.char.bone('head', B); const far = Math.hypot(B.x - A.x, B.z - A.z); if (far > 2.5) { const f = 1 - 2.3 / far; A.x += (B.x - A.x) * f; A.z += (B.z - A.z) * f; } const low = Math.max(0, A.y - B.y - .30); A.y -= low; B.y -= .16; if (this._hy === undefined || Math.abs(this._hy - B.y) > .5) this._hy = B.y; B.y = this._hy += (B.y - this._hy) * .06; const dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz) || 1, rx = -dz / L * side, rz = dx / L * side; c.position.set(A.x - dx / L * .55 + rx * (.62 + low * .75), A.y + .06, A.z - dz / L * .55 + rz * (.62 + low * .75)); c.position.x += Math.sin(s * .3) * .02; const tight = Math.max(0, L - 1.5) * .55; c.position.x += dx / L * tight; c.position.z += dz / L * tight; c.lookAt(B.x - rx * .10, B.y, B.z - rz * .10); if (c.fov !== 36) { c.fov = 36; c.updateProjectionMatrix(); } });
      if (own) p.char.play('talk2', .3); else p.char.play('idle', .3);
    };
    this.talkNext = show; show();
  }
  /** the player picked an answer: its lines follow, and the story remembers it */
  choose(k) { const o = this.choosing?.[k]; if (!o) return; this.choosing = null; this.audio.ui('ok'); this.mission.choices[o.key] = o.value; this.ui.dialogue(null); const { who, actor, done } = this.lastTalk; this.talk(who, o.reply, done, actor); }
  scene(shots, done) {
    this.control = false; this.inScene = true; this.ui.cinema(true); this.fade = 1; this.fadeTo = 0; let i = -1;
    const end = () => { this.audio.hush(); this.inScene = false; this.sceneEnd = null; this.view.stop(); this.ui.cinema(false); this.ui.subtitle(null); this.control = true; this.view.camera.fov = 55; this.view.camera.updateProjectionMatrix(); this.fade = .8; this.fadeTo = 0; done(); };
    const next = () => { const s = shots[++i]; if (!s) { end(); return; } this.audio.hush(); if (s.say) { this.ui.subtitle(null, this.ui.both(s.say), s.d); this.audio.say(s.say); } if (i) this.fade = .55; this.view.play(s.d, s.f, next); }; this.sceneEnd = end; next();
  }

  // ------------------------------------------------------------ every frame
  frame(real) {
    const dt0 = Math.min(real, 1 / 18), input = this.input; input.poll(dt0); this.clock += dt0; this.realDt = real; if (this.mode === 'play' && !this.paused) this.renderer.adapt(real);
    if (this.mode === 'title') { this.#titleShot(); if (this.ui.menuOpen) { if (input.hit('pause')) this.ui.back(); this.ui.navigate(input); } }
    else if (this.mode === 'play') {
      if (input.hit('pause') && performance.now() - (this.pausedAt ?? 0) > 250) { this.ui.menuOpen ? this.ui.back() : this.pause(true); }
      for (const k of ['map', 'quest', 'bag', 'skills']) if (input.hit(k) && !this.inScene && !this.talking) { if (this.paused && this.ui.page === k) this.pause(false); else { this.pause(true); this.ui.open(k); } }
      if (this.ui.menuOpen) this.ui.navigate(input);
      if (!this.paused) this.#step(dt0, input);
    }
    this.fade += (this.fadeTo - this.fade) * Math.min(1, dt0 * 2.6); this.hurt = Math.max(0, this.hurt - dt0 * 1.7);
    const cam = this.view.camera; this.world.sky.position.copy(cam.position); const focus = this.view.shot || this.view.fly || this.mode === 'title' ? cam.position : this.player.pos, indoor = this.world.indoor(focus);
    this.world.update(this.paused && this.mode === 'play' ? 0 : dt0, this.mode === 'title' ? this.titleFocus : !this.view.fly && this.player.pos.distanceTo(cam.position) < 30 ? this.player.pos : this.sceneFocus(cam), cam.position); this.fx.update(this.paused ? 0 : dt0, this.renderer.r.domElement.height);
    this.audio.listener(cam.position, Math.atan2(-cam.matrixWorld.elements[8], -cam.matrixWorld.elements[10]) , indoor); this.audio.update(dt0);
    if (this.relight > 0) { this.relight--; this.world.staticKey = ''; }
    if (this.mode === 'title' && this.world.q.view < 100) { const k = innerWidth * 9999 + innerHeight; if (this.stillFor === k && (this.stillN = (this.stillN ?? 0) + 1) > 6) { input.end(); return; } if (this.stillFor !== k) { this.stillFor = k; this.stillN = 0; } } // phones: the menu keeps one picture
    this.renderer.day = this.world.day.exposure; this.renderer.render(indoor, Math.max(this.hurt, this.player.alive && this.player.hp < 28 ? .35 + .15 * Math.sin(this.clock * 5) : 0), Math.min(1, Math.max(0, this.fade)), dt0); this.ui.fade(this.renderer.composer ? 0 : this.fade); input.end();
  }
  sceneFocus(cam) { const v = this._sf ??= new THREE.Vector3(), d = this._sd ??= new THREE.Vector3(); cam.getWorldDirection(d); return v.copy(cam.position).addScaledVector(d, 9).setY(0); }

  #step(dt0, input) {
    this.world.camDir = this.view.camera.getWorldDirection(this._cd ??= new THREE.Vector3());
    let dt = dt0; if (this.slow > 0) { this.slow -= dt0; dt *= .06; } else if (this.slowmo > 0) { this.slowmo -= dt0; dt *= .32; }
    this.#looseThings(dt); this.#fly(dt); this.rigid.update(dt);
    if (this.choosing) this.ui.pick(input); else if (this.talking && (input.hit('interact') || input.hit('confirm') || input.hit('jump') || input.hit('light'))) { this.audio.ui('move'); this.talkNext?.(); }
    if (this.inScene) { this.skip = input.held('interact') || input.held('jump') || input.held('confirm') || input.held('light') ? (this.skip ?? 0) + dt0 : 0; this.ui.skip(this.skip / 1.1); if (this.skip > 1.1) { this.skip = 0; this.ui.skip(0); this.sceneEnd?.(); } }
    if (input.hit('pov') && !this.inScene && !this.view.fly) { this.view.pov = !this.view.pov; this.settings.pov = this.view.pov; saveSettings(this.settings); if (!this.view.pov) this.view.snap(this.view.yaw); this.ui.toast(t(this.view.pov ? 'povOn' : 'povOff'), '', 1500); }
    if (input.hit('fly') && !this.inScene && !this.talking && !this.inCombat) this.flight(!this.view.fly);
    if (this.view.fly && this.inCombat) this.flight(false);
    if (this.control && input.hit('lock')) this.view.toggleLock();
    this.interact.update(input); this.player.update(dt, input);
    const p = this.player.pos; p.x = Math.max(BOUNDS.x0 + 6, Math.min(BOUNDS.x1 - 6, p.x)); p.z = Math.max(BOUNDS.z0 + 6, Math.min(BOUNDS.z1 - 6, p.z));
    for (const e of this.enemies) e.update(dt);
    for (const e of this.enemies) if (e.alive && e.state !== 'held' && this.player.state !== 'finish') { const dx = p.x - e.pos.x, dz = p.z - e.pos.z, d = Math.hypot(dx, dz), m = .74; if (d < m && d > .001 && Math.abs(p.y - e.pos.y) < 1.2) { this.world.physics.move(this.player, dx / d * (m - d) * .5, dz / d * (m - d) * .5); this.world.physics.move(e, -dx / d * (m - d) * .5, -dz / d * (m - d) * .5); } }
    if (this.enemies.some(e => e.gone)) this.enemies = this.enemies.filter(e => { if (e.gone) { this.release(e); e.char.dispose(); } return !e.gone; });
    if (this.timers?.length) { const L = this.timers; this.timers = []; for (const q of L) { q.t -= dt0; q.t <= 0 ? q.fn() : this.timers.push(q); } }
    if (this.saveAt && this.clock > this.saveAt) this.save(true); this.mission.update(dt); this.animals.update(dt); this.view.update(dt0, input);
    if (!this.inScene) this.audio.mode = this.inCombat ? 'fight' : ['camp', 'free', 'back'].includes(this.mission.id) && this.enemies.length || this.enemies.some(e => e.alive && !e.ally && e.kind !== 'sparring' && e.dist(this.player) < 45) ? 'danger' : ['king', 'free2'].includes(this.mission.id) ? 'triumph' : 'calm';
    this.ui.update(this, dt0);
  }
  #titleShot() { if (AREA) { const [x, z, y] = AREA.start, q = this.view.camera, h = this.world.terrain.surface(x, z); q.position.set(x - Math.sin(y) * 5, h + 3, z - Math.cos(y) * 5); q.lookAt(x + Math.sin(y) * 20, h + 2, z + Math.cos(y) * 20); this.titleFocus ??= new THREE.Vector3(x, 0, z); return; } const c = this.view.camera, a = this.clock * .03; c.fov = 38; c.updateProjectionMatrix(); c.position.set(12 + Math.sin(a) * 4, 2.6 + Math.sin(a * 1.3) * .4, 33 + Math.cos(a) * 2); c.lookAt(-6.5, 3.1, 4); this.titleFocus ??= new THREE.Vector3(2, 0, 22); for (const n of Object.values(this.mission.npc)) n.char.update(1 / 60, c.position); this.player.char.update(1 / 60, c.position); }
}
