// Things the player can use: the nearest one in reach is offered on screen.
import { t } from './content.js';

export class Interact {
  constructor(game) { this.g = game; this.list = []; this.near = null; }
  add(o) { this.list.push(o); return o; }
  update(input) {
    const p = this.g.player, busy = !this.g.control || !p.alive || p.state !== 'move'; let best = null, bd = 1e9;
    if (!busy) for (const o of this.list) { const dx = o.x - p.pos.x, dz = o.z - p.pos.z, d = Math.hypot(dx, dz); if (d < o.r && d < bd && o.on() && (!this.g.inCombat || o.combat)) { bd = d; best = o; } }
    // loose things: lift the nearest, or put down what is being carried
    const pl = this.g.player; if (pl.carrying) { const ok = !busy && pl.spot(); best = !busy && this.g.mission.water?.offer(pl.carrying) || (ok ? { idle: true, label: () => t('putDown'), fn: () => pl.putDown() } : null); } else if (!busy && !this.g.inCombat) { const o = this.g.rigid.reach(p.pos, p.yaw), d = o ? Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z) : 9; if (o && (!best || best.idle && d < bd)) best = { idle: true, label: () => t('pickUp'), fn: () => pl.lift(o) }; }
    // someone who has not noticed you, taken from behind
    if (!busy && !pl.carrying) for (const e of this.g.enemies) { if (!e.alive || e.ally || e.fighting || e.kind === 'sparring' || e.kind === 'spy' || e.state === 'yield') continue; const d = e.dist(p), a = Math.abs(Math.atan2(Math.sin(e.faceTo(p.pos) - e.yaw), Math.cos(e.faceTo(p.pos) - e.yaw))); if (d < 1.9 && a > 1.75) best = { label: () => t('takedown'), fn: () => p.execute(e, 'takedown') }; }
    this.near = best; this.g.ui.prompt(best ? best.label() : null);
    if (best && (input.hit('interact') || this.g.input.device !== 'keys' && input.hit('jump'))) { input.eat('interact'); input.eat('jump'); this.g.audio.ui('ok'); best.fn(); }
  }
}
