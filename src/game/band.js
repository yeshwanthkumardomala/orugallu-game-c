// The festival band: five musicians whose hands follow the music that is really playing. Press interact beside them for another rhythm.
import { Npc } from './npc.js';
import { t } from './content.js';

const TUNES = ['street', 'perini', 'triumph'];
//        who       plays     wears            right hand  left hand   place in the arc
const MEN = [
  ['youth', 'dappu', 'dappu', 'stick', 'cane', -2.5, { dhoti: 0xc9b48a, sash: 0x8a1c14 }], ['levy', 'dollu', 'dollu', 'stick', null, -1.2, { dhoti: 0xd9cfb8, sash: 0x2a4a3a, turban: 0xb0461c }], ['elder', 'nadas', 'nadaswaram', null, null, 0, { shawl: 0x8a1c14 }],
  ['elder', 'sannai', 'sannai', null, null, 1.15, { shawl: 0xb0761c }], ['youth', 'tasha', 'tasha', 'cane', 'cane', 2.4, { dhoti: 0xc9b48a, sash: 0xb0761c }],
];
const BONE = { dappu: 'chest', dollu: 'spine1', tasha: 'spine1', sannai: 'head', nadaswaram: 'head' };

export class Band {
  constructor(m, x, z, yaw, id = '') {
    const g = this.g = m.g; this.m = m; this.x = x; this.z = z; this.tune = 0; this.t = 0; this.men = [];
    for (const [model, clip, item, r, l, u, tint] of MEN) {
      const back = .10 * u * u, n = new Npc(g, 'band_' + id + clip, { model, tint, hide: model === 'hero' ? ['leather'] : [] }, x + Math.cos(yaw) * u + Math.sin(yaw) * back, z - Math.sin(yaw) * u + Math.cos(yaw) * back, yaw - u * .12, clip);
      n.turns = false; n.play = clip; const fit = { youth: '_y', elder: '_e', levy: '_l' }[model] ?? ''; n.char.wear(item + fit, BONE[item]); if (BONE[item] !== 'head') n.char.strap(item + '_strap' + fit, BONE[item]); if (r) n.char.hold('right', r); if (l) n.char.hold('left', l); m.npc['band_' + id + clip] = n; this.men.push(n);
    }
    this.src = { x, z, tune: TUNES[0], on: true };
    g.interact.add({ x: x + Math.sin(yaw) * 1.6, z: z + Math.cos(yaw) * 1.6, r: 3.2, idle: true, label: () => t("rhythm"), on: () => this.src.on, fn: () => { this.tune = (this.tune + 1) % 3; const k = this.src.tune = TUNES[this.tune]; g.ui.toast(t(k), t(k + 'Sub'), 2600); } });
  }
  /** before the people are animated: stop when swords are out, keep every stick on the beat otherwise */
  update() {
    const g = this.g, far = Math.hypot(g.player.pos.x - this.x, g.player.pos.z - this.z) > 150; if (far) return; g.audio.band = this.src; const on = !g.inCombat && !g.inScene && !g.enemies.some(e => e.alive && e.fighting && e.kind !== 'sparring'); this.src.on = on; const b = g.audio.beatTime; this.t = b ?? g.clock;
    for (const n of this.men) { n.clip = on ? n.play : 'idle'; if (on) for (const part of ['lo', 'up']) n.char.actions.forEach(a => { const q = a[n.play + part]; if (q) { const d = q.getClip().duration; q.time = ((this.t % d) + d) % d; } }); }
    if (Math.hypot(g.player.pos.x - this.x, g.player.pos.z - this.z) < 9) this.m.learn('music');
  }
}
