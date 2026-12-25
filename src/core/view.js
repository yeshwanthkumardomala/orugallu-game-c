// Third-person camera: orbit, collision, lock-on, shake, and scripted shots for scenes.
import * as THREE from 'three';
import { BOUNDS } from '../world/terrain.js';
import { wrap } from '../characters/fighter.js';

export class View {
  constructor(game, camera, settings) { this.game = game; this.camera = camera; this.s = settings; this.yaw = 0; this.pitch = .16; this.dist = 3.4; this.cur = 3.4; this.focus = new THREE.Vector3(); this.trauma = 0; this.lock = null; this.shot = null; this.idle = 0; }
  snap(yaw) { const p = this.game.player.pos; this.yaw = yaw; this.pitch = .14; this.focus.set(p.x, p.y + 1.5, p.z); this.cur = this.dist; }
  toggleLock() { if (this.lock) { this.lock = null; return; } let b = null, s = 1e9; for (const e of this.game.enemies) { if (!e.alive || e.ally || e.state === 'yield' || e.dist(this.game.player) > 16) continue; const a = Math.abs(wrap(this.game.player.faceTo(e.pos) - this.yaw - Math.PI)), q = e.dist(this.game.player) + a * 5; if (q < s) { s = q; b = e; } } this.lock = b; if (!b) this.recenter = .4; }
  switchLock(dir) { if (!this.lock) return; const p = this.game.player, base = p.faceTo(this.lock.pos); let b = null, s = 9; for (const e of this.game.enemies) if (e.alive && !e.ally && e.state !== 'yield' && e !== this.lock && e.dist(p) < 16) { const a = wrap(p.faceTo(e.pos) - base) * -dir; if (a > .05 && a < s) { s = a; b = e; } } if (b) this.lock = b; }

  update(dt, input) {
    const c = this.camera, p = this.game.player;
    if (this.shot) { p.char.head(true); p.char.root.visible = true; this.shot.t += dt; this.shot.fn(c, Math.min(1, this.shot.t / this.shot.dur), this.shot.t); this.#shake(dt); if (this.shot && this.shot.t >= this.shot.dur) { const s = this.shot; this.shot = null; s.done?.(); } return; }
    if (this.fly) { // free camera: look, move, rise and sink
      const f = this.fly, k = (input.held('sprint') ? 17 : 6) * dt; this.yaw -= input.look.x; this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch + input.look.y)); const cp = Math.cos(this.pitch); D.set(-Math.sin(this.yaw) * cp, -Math.sin(this.pitch), -Math.cos(this.yaw) * cp);
      f.addScaledVector(D, input.move.y * k); f.x += Math.cos(this.yaw) * input.move.x * k; f.z -= Math.sin(this.yaw) * input.move.x * k; f.y += ((input.held('jump') ? 1 : 0) - (input.held('dodge') ? 1 : 0)) * k; f.x = Math.max(BOUNDS.x0 + 6, Math.min(BOUNDS.x1 - 6, f.x)); f.z = Math.max(BOUNDS.z0 + 6, Math.min(BOUNDS.z1 - 6, f.z)); f.y = Math.max(this.game.world.terrain.height(f.x, f.z) + .4, Math.min(60, f.y));
      c.position.copy(f); c.lookAt(L.copy(f).add(D)); if (c.fov !== 60) { c.fov = 60; c.updateProjectionMatrix(); } p.char.root.visible = true; return;
    }
    const near = this.lock?.alive ? this.lock : (this.lock = null), lx = input.look.x, ly = input.look.y;
    if (near) {
      if (near.dist(p) > 20) this.lock = null; const want = p.faceTo(near.pos) + Math.PI; this.yaw += wrap(want - this.yaw) * Math.min(1, dt * 5); this.pitch += (.2 - this.pitch) * Math.min(1, dt * 3);
      this.flick = Math.max(0, (this.flick ?? 0) - dt); if (Math.abs(lx) > .06 && this.flick <= 0) { this.switchLock(Math.sign(lx)); this.flick = .4; }
    } else {
      this.yaw -= lx; this.pitch = Math.max(-.55, Math.min(1.1, this.pitch + ly)); this.idle = lx || ly ? 0 : this.idle + dt;
      if (this.recenter > 0) { this.recenter -= dt; this.yaw += wrap(p.yaw + Math.PI - this.yaw) * Math.min(1, dt * 9); }
      else if (this.s.follow !== false && !this.pov && this.idle > (this.game.input.locked ? 1.6 : .7) && p.v > 1) this.yaw += wrap(p.yaw + Math.PI - this.yaw) * Math.min(1, dt * 1.5) * Math.abs(Math.sin(wrap(p.yaw + Math.PI - this.yaw))); // gentle follow for pads and touch
    }
    const inside = this.game.world.indoor(p.pos), fight = this.game.inCombat, want = (this.s.distance ?? 1) * (p.state === 'aim' ? 1.55 : inside > .3 ? 2.35 : p.horse ? 4.9 : fight ? near ? 2.9 : 3.3 : 3.1); this.dist += (want - this.dist) * Math.min(1, dt * 2.2);
    if (this.pov) { // through Mouli's eyes
      const y = this.yaw + Math.PI, run = Math.min(1, (p.v ?? 0) / 3), b = this.game.clock * (p.v > 4 ? 13 : 9); this.pitch = Math.max(-1.25, Math.min(1.25, this.pitch)); const low = p.state === 'dodge' ? .75 : p.alive ? 0 : 1.1; this.eyeLow = (this.eyeLow ?? 0) + (low - (this.eyeLow ?? 0)) * Math.min(1, dt * 9); this.eyeY = this.eyeY === undefined || Math.abs(this.eyeY - p.pos.y) > 1.5 ? p.pos.y : this.eyeY + (p.pos.y - this.eyeY) * Math.min(1, dt * 14);
      c.position.set(p.pos.x + Math.sin(y) * .17 + Math.cos(b * .5) * .012 * run, this.eyeY + 1.63 - this.eyeLow + Math.sin(b) * .022 * run, p.pos.z + Math.cos(y) * .17); const cp2 = Math.cos(this.pitch); c.lookAt(L.set(c.position.x + Math.sin(y) * cp2, c.position.y - Math.sin(this.pitch), c.position.z + Math.cos(y) * cp2)); this.focus.set(p.pos.x, p.pos.y + 1.52, p.pos.z);
      this.kick = Math.max(0, (this.kick ?? 0) - dt * 4.5); const f2 = 72 + (p.v > 4.3 ? 5 : 0) - this.kick * 4; if (Math.abs(c.fov - f2) > .1) { c.fov += (f2 - c.fov) * Math.min(1, dt * 8); c.updateProjectionMatrix(); } p.char.root.visible = true; p.char.head(false); this.#shake(dt); return;
    }
    p.char.head(true);
    this.sideK = (this.sideK ?? .4) + ((p.state === 'aim' ? .56 : near || fight ? .60 : .40) - (this.sideK ?? .4)) * Math.min(1, dt * 6); const side = this.sideK, target = V.set(p.pos.x, p.pos.y + 1.52, p.pos.z); this.focus.x += (target.x - this.focus.x) * Math.min(1, dt * 16); this.focus.z += (target.z - this.focus.z) * Math.min(1, dt * 16); this.focus.y += (target.y - this.focus.y) * Math.min(1, dt * 8);
    const cp = Math.cos(this.pitch), d = D.set(Math.sin(this.yaw) * cp, Math.sin(this.pitch), Math.cos(this.yaw) * cp), rx = Math.cos(this.yaw) * side, rz = -Math.sin(this.yaw) * side, o = O.copy(this.focus);
    const sideRoom = this.game.world.physics.ray(o, { x: rx / side, y: 0, z: rz / side }, side + .2, .1); const k = Math.max(0, Math.min(1, (sideRoom - .2) / side)); o.x += rx * k; o.z += rz * k;
    const free = this.game.world.physics.ray(o, d, this.dist, inside > .3 ? .26 : .16, inside > .3 ? .3 : .5); this.cur += (free - this.cur) * Math.min(1, dt * (free < this.cur ? 24 : 4)); if (this.cur > free) this.cur = Math.max(free, this.cur - dt * 30);
    c.position.copy(o).addScaledVector(d, Math.max(.45, this.cur)); const gy = this.game.world.terrain.height(c.position.x, c.position.z) + .22; if (c.position.y < gy) c.position.y = gy;
    if (near) { L.set(near.pos.x, near.pos.y + 1.25, near.pos.z).lerp(o, .55); c.lookAt(L); } else c.lookAt(L.copy(o).addScaledVector(d, -4));
    this.kick = Math.max(0, (this.kick ?? 0) - dt * 4.5); const f = (p.state === 'aim' ? 40 : 55) + (p.v > 4.3 ? 6 : 0) - this.kick * 5; if (Math.abs(c.fov - f) > .1) { c.fov += (f - c.fov) * Math.min(1, dt * (this.kick ? 22 : p.state === 'aim' ? 9 : 4)); c.updateProjectionMatrix(); }
    { const a = c.position, bx = this.focus.x - a.x, by = this.focus.y - a.y, bz = this.focus.z - a.z, L2 = bx * bx + by * by + bz * bz, len = Math.sqrt(L2); for (const e of [...this.game.enemies, ...Object.values(this.game.mission.npc)]) { const q = e.pos; if (Math.abs(q.x - a.x) > 6 || Math.abs(q.z - a.z) > 6) continue; const k = ((q.x - a.x) * bx + (q.z - a.z) * bz) / (bx * bx + bz * bz), dx = q.x - a.x - bx * k, dz = q.z - a.z - bz * k, near = Math.hypot(q.x - a.x, q.z - a.z) < .75; if ((near || k > 0 && k * len < len - 1.05 && dx * dx + dz * dz < .22) && a.y < q.y + 2.1) e.char.root.visible = false; } }
    p.char.root.visible = this.cur > .62; this.#shake(dt);
  }
  #shake(dt) { this.trauma = Math.max(0, this.trauma - dt * 1.9); if (this.s.shake === false || !this.trauma) return; const k = this.trauma ** 2, t = performance.now() * .001; this.camera.rotateX(Math.sin(t * 61) * k * .014); this.camera.rotateY(Math.sin(t * 53 + 2) * k * .014); this.camera.rotateZ(Math.sin(t * 47 + 5) * k * .010); }
  /** run a scripted shot; fn(camera, k 0..1, seconds) */
  play(dur, fn, done) { this.shot = { dur, fn, done, t: 0 }; }
  stop() { this.shot = null; }
}
const V = new THREE.Vector3(), D = new THREE.Vector3(), O = new THREE.Vector3(), L = new THREE.Vector3();
