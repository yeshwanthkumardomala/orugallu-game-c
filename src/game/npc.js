// Someone who stands about: breathes, turns to look, talks.
import * as THREE from 'three';
import { Character } from '../characters/character.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const STILL = /carve|dance|pray|dappu|dollu|tasha|sannai|nadas/;
export class Npc {
  constructor(game, id, opts, x, z, yaw, clip = 'idle') {
    this.game = game; this.id = id; this.char = new Character(game.world, game.assets, opts); this.pos = this.char.root.position; this.clip = clip; if (opts.weapon) this.char.hold('right', opts.weapon); if (opts.shield) this.char.hold('left', opts.shield === true ? 'shield' : opts.shield);
    this.body = game.world.physics.post(x, z, .4, -5, 5); this.place(x, z, yaw); this.char.play(clip, 0, { at: Math.random() * 2 }); this.phase = Math.random() * 9;
  }
  place(x, z, yaw) { const ph = this.game.world.physics; ph.boxes.splice(ph.boxes.indexOf(this.body), 1); for (const l of ph.grid.values()) { const i = l.indexOf(this.body); if (i >= 0) l.splice(i, 1); } this.pos.set(x, ph.floor(x, z), z); this.yaw = this.want = yaw; this.char.root.rotation.y = yaw; this.body = ph.post(x, z, .4, this.pos.y, this.pos.y + 1.7); }
  update(dt) {
    this.body.on = !this.hidden; if (this.hidden) { this.char.root.visible = false; return; } if (this.char.opts.always) this.char.root.visible = true;
    if (this.game.view.camera.position.distanceTo(this.pos) > 130 && this.game.player.pos.distanceTo(this.pos) > 130) { this.char.root.visible = false; return; }
    const p = this.game.player.pos, d = Math.hypot(p.x - this.pos.x, p.z - this.pos.z), talk = this.game.talking === this.id || this.talkT > 0; if (this.talkT > 0 && (this.talkT -= dt) <= 0) this.char.speaking = false;
    if (this.turns !== false) { const w = talk || this.follow && d < 5 ? Math.atan2(p.x - this.pos.x, p.z - this.pos.z) : this.want, k = Math.atan2(Math.sin(w - this.yaw), Math.cos(w - this.yaw)); this.yaw += k * Math.min(1, dt * 4); this.char.root.rotation.y = this.yaw; }
    this.char.play(talk ? 'talk' : this.clip, .3); this.char.update(dt, this.game.view.camera.position);
    if (d < 6 && this.char.level === 0 && !STILL.test(this.clip)) this.char.look(V(p.x, p.y + 1.6, p.z), .7);
    if (this.clip === 'carve' && !talk) { this.tick = (this.tick ?? 0) - dt; if (this.tick <= 0) { this.tick = .9; if (d < 30) this.game.audio.chisel(this.pos); } }
  }
  remove() { this.char.dispose(); this.body.on = false; }
}
