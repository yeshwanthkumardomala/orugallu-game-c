// Where the enemies are once the world is open: a band at each camp, asleep to the world until someone comes near. A beaten band stays away for a while.
import { CAMPS } from '../world/plan.js';
import { t } from './content.js';

export const CAMP_NAMES = { raid: { en: 'Raiders’ old camp', te: 'దొంగల పాత శిబిరం' }, road: { en: 'Robbers on the city road', te: 'నగర దారి దోపిడీ దొంగలు' }, lake: { en: 'Band by the lake', te: 'చెరువు గట్టు దొంగలు' }, north: { en: 'Band outside the north gate', te: 'ఉత్తర ద్వారం బయట మూక' }, east: { en: 'Kataka’s men at the east gate', te: 'తూర్పు ద్వారం దగ్గర కాటక అనుచరులు' }, grain: { en: 'Thieves in the potters’ quarter', te: 'కుమ్మరి వాడలో దొంగలు' }, ramappa: { en: 'Robbers east of the lake', te: 'చెరువు తూర్పున దొంగలు' }, ghanpur: { en: 'Temple thieves in the scrub', te: 'పొదల్లో గుడి దొంగలు' }, laknavaram: { en: 'Robbers in the hills', te: 'గుట్టల్లో దొంగలు' }, pakhal: { en: 'Robbers in the forest', te: 'అడవిలో దొంగలు' } };
const BAND = { raid: ['raider', 'shield', 'brawler', 'archer', 'spear'], road: ['raider', 'raider', 'spear'], lake: ['raider', 'archer', 'shield'], north: ['levy', 'spear', 'archer', 'mail'], east: ['mail', 'mail', 'levy', 'archer', 'spear'], grain: ['brawler', 'raider', 'shield'], ramappa: ['raider', 'spear', 'archer', 'brawler'], ghanpur: ['raider', 'shield', 'levy', 'archer'], laknavaram: ['spear', 'raider', 'brawler', 'archer'], pakhal: ['mail', 'raider', 'archer', 'spear', 'levy'] };
const SPOT = [[3.2, 1.6], [-3.4, 2.4], [.4, 4.6], [5.6, 5.0], [-5.8, 5.2]], SEEN = 95, GONE = 150, REST = 600;
const T = { near: { en: 'Enemies ahead', te: 'ముందు శత్రువులు ఉన్నారు' }, quiet: { en: 'Crouch to come close unseen', te: 'వంగి నడిస్తే కనిపించకుండా దగ్గరికి వెళ్లొచ్చు' }, won: { en: 'Camp cleared', te: 'శిబిరం తొలగింది' }, left: { en: 'camps left', te: 'శిబిరాలు మిగిలాయి' }, all: { en: 'Every road is safe', te: 'దారులన్నీ సురక్షితం' } };

export class Camps {
  constructor(m) { this.m = m; this.g = m.g; this.on = false; this.list = CAMPS.map(c => ({ ...c, size: BAND[c.id].length, cleared: false, back: 0, foes: null })); }
  get done() { return this.list.filter(c => c.cleared).length; }
  get open() { return this.on ? this.list.filter(c => !c.cleared && !c.back) : []; }
  /** where anyone hostile is known to be, for the map and the compass */
  get known() { return this.on ? this.list.filter(c => !c.back) : []; }
  reset() { for (const c of this.list) { if (c.foes) for (const e of c.foes) e.gone = true; c.foes = null; } }
  pack() { return this.list.filter(c => c.cleared).map(c => c.id); }
  load(ids = []) { for (const c of this.list) if (ids.includes(c.id)) { c.cleared = true; c.back = REST; } }
  #call(c) {
    const g = this.g; c.foes = BAND[c.id].map((k, i) => { const [a, b] = SPOT[i], x = c.x + a, z = c.z + b, n = g.nav, q = n.free[n.cell(x, z)] ? { x, z } : n.at(n.nearestFree(x, z)); return this.m.spawn(k, q.x, q.z, i === 2 ? { route: [[q.x, q.z], [c.x - 6, c.z + 6.5], [c.x + 6.5, c.z + 7]] } : { yaw: Math.atan2(c.x - q.x, c.z - q.z) + (i % 2 ? 2.4 : 0) }); });
  }
  update(dt) {
    if (!this.on) return; const g = this.g, p = g.player;
    for (const c of this.list) {
      const d = Math.hypot(p.pos.x - c.x, p.pos.z - c.z); c.d = d; if (c.back) { c.back = Math.max(0, c.back - dt); if (!c.back && d < 120) c.back = 5; continue; }
      if (!c.foes) { if (d < SEEN && p.alive) this.#call(c); continue; }
      if (d > GONE && !g.inCombat) { c.foes.forEach(e => { e.gone = true; }); c.foes = null; continue; }
      if (d < 38 && !c.told && !g.inCombat) { c.told = true; g.ui.toast(t(T.near), t(T.quiet), 3200); } if (d > 70) c.told = false;
      if (c.foes.every(e => !e.alive || e.state === 'yield')) { const first = !c.cleared; c.cleared = true; c.back = REST; c.foes = null; const left = this.list.length - this.done; g.audio.quest(); g.after(1.2, () => g.ui.toast(t(T.won), left ? `${left} ${t(T.left)}` : t(T.all), 4200)); p.aid = Math.min(6, p.aid + 1); p.arrows = Math.min(24, p.arrows + 8); g.ui.arrows(p.arrows); if (first) this.m.earn(); g.ui.objective(this.m); g.save(); }
    }
  }
}
