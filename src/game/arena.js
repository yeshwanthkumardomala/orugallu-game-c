// A practice ground for free play: a teacher of arms sends real opponents, a little harder each round.
import { Npc } from './npc.js';
import { Enemy } from '../characters/enemy.js';
import { t } from './content.js';

export const AT = { ask: { en: 'Practice fight', te: 'సాధన పోరు' }, stop: { en: 'End the practice', te: 'సాధన ఆపు' }, round: { en: 'Round', te: 'పోటీ' }, won: { en: 'Well fought', te: 'బాగా పోరాడావు' }, all: { en: 'You have beaten them all', te: 'అందరినీ ఓడించావు' }, sub: { en: 'Change weapon and try again', te: 'ఆయుధం మార్చి మళ్లీ ప్రయత్నించు' }, own: { en: 'They are your own people', te: 'వాళ్లు మనోళ్లే' }, go: { en: 'Practice fight: speak to the teacher in the yard', te: 'సాధన పోరు: ప్రాంగణంలో గురువుతో మాట్లాడు' } };
import { FORT } from '../core/place.js';
const ROUNDS = FORT ? [['levy'], ['levy', 'brawler'], ['spear', 'archer'], ['mail', 'levy', 'levy'], ['mail', 'mail', 'archer']] : [['raider'], ['levy', 'brawler'], ['spear', 'archer'], ['mail', 'raider', 'levy'], ['champion', 'archer']];
export class Arena {
  constructor(m, x, z, yaw = 0) {
    this.m = m; this.g = m.g; this.x = x; this.z = z; this.round = 0; const n = m.npc.teacher = new Npc(m.g, 'teacher', { model: 'mail', weapon: 'spear', tint: { sash: 0xb0761c, dhoti: 0xe0d6bc } }, x, z, yaw, 'idle'); n.follow = true; n.vo = 'g';
    m.g.interact.add({ x, z, r: 2.6, label: () => t(this.on ? AT.stop : AT.ask), on: () => !m.g.inCombat || this.on, fn: () => { if (this.on) this.end(); else { this.round = 0; this.begin(); } } });
  }
  begin() { const g = this.g; this.on = true; this.clear(); g.player.hp = g.player.maxHp; g.player.stam = 100; g.player.aid = Math.max(3, g.player.aid); g.player.arrows = Math.max(24, g.player.arrows); g.ui.toast(`${t(AT.round)} ${this.round + 1}`, '', 2200); this.foes = ROUNDS[this.round].map((k, i, a) => { const u = (i - (a.length - 1) / 2) * 2.4, e = new Enemy(g, k, this.x + 9 + Math.abs(u) * .4 + (k === 'archer' ? 5 : 0), this.z + u - 3, { yaw: -Math.PI / 2 }); e.opts = { ...e.opts, yields: false, damage: e.opts.damage * (g.settings.difficulty === 'story' ? .5 : .8) }; g.enemies.push(e); g.after(1.1, () => e.alive && this.on && e.alert(g.player.pos)); return e; }); }
  clear() { for (const e of this.foes ?? []) { this.g.release(e); e.gone = true; } this.foes = []; }
  end() { this.on = false; this.clear(); }
  update() {
    if (!this.on || !this.foes?.length || this.wait) return; const g = this.g; if (!g.player.alive) { this.end(); return; } if (Math.hypot(g.player.pos.x - this.x, g.player.pos.z - this.z) > 45) { this.end(); return; }
    if (this.foes.every(e => !e.alive || e.state === 'yield')) { this.wait = true; const last = this.round === ROUNDS.length - 1; g.audio.quest(); g.ui.toast(t(last ? AT.all : AT.won), last ? t(AT.sub) : '', 3000); g.after(3.6, () => { this.wait = false; if (!this.on) return; if (last) { this.end(); return; } this.round++; this.begin(); }); }
  }
}
