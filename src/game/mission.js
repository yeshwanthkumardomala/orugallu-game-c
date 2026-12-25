// Chapter one, "The King's Stone": an ordered list of steps, each able to set itself up from a saved checkpoint.
import { Food } from './food.js';
import * as THREE from 'three';
import { Character } from '../characters/character.js';
import { spawner } from './spawn.js';
import { TALK, NARR, STEPS, SUBS, TIPS, CLUES, FINDS, CODEX, WHO, t } from './content.js';
import { Npc } from './npc.js';
import { Band } from './band.js';
import { Arena, AT } from './arena.js';
import { people, chatter, COURT } from './folk.js';
import { Festival } from './festival.js';
import { Water } from './water.js';
import { City, CITY_CODEX, CITY_WORDS as CW } from './city.js';
import { RAID } from '../world/terrain.js';
import { O, BHADRA, HILLS, MATTE } from '../world/plan.js';
import { Reign } from './reign.js';
import { loadSlot, saveSlot, clearSlot } from '../core/save.js';
import { QUEEN } from '../core/place.js';

const STONE = { x: -22, z: 40 }, V = (x, y, z) => new THREE.Vector3(x, y, z), ease = k => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k;

/** places the map can take you to in free play */
export const PLACES = {
  temple: { at: [0, 31, Math.PI], name: { en: 'Thousand Pillar Temple', te: 'వేయి స్తంభాల గుడి' } }, padmakshi: { at: [HILLS[0].x + 62, HILLS[0].z + 11, -Math.PI / 2 - .1], name: { en: 'Padmakshi hill', te: 'పద్మాక్షి గుట్ట' } }, matte: { at: [MATTE.x - 6, MATTE.z - 16, 0], name: { en: 'Mattewada', te: 'మట్టెవాడ' } }, village: { at: [4, 88, 0], name: { en: 'Village', te: 'గ్రామం' } }, lake: { at: [BHADRA.x, BHADRA.z + 15, Math.PI], name: { en: 'Bhadrakali lake', te: 'భద్రకాళి చెరువు' } },
  gate: { at: [O.x - 318, O.z, Math.PI / 2], name: { en: 'West gate of the fort', te: 'కోట పడమటి ద్వారం' } }, city: { at: [O.x - 93, O.z, Math.PI / 2], name: { en: 'Market street', te: 'అంగడి వీధి' } }, rock: { at: [O.x + 126, O.z + 166, Math.PI], name: { en: 'Ekashila', te: 'ఏకశిల' } }, east: { at: [O.x + 215, O.z, Math.PI / 2], name: { en: 'East gate', te: 'తూర్పు ద్వారం' } },
};

export class Mission {
  constructor(game) {
    this.g = game; this.i = 0; this.npc = {}; this.found = new Set(); this.codex = new Set(); this.lit = new Set(); this.stats = { time: 0, kills: 0, parries: 0 }; this.sub = []; this.marker = null; this.choices = {}; this.points = 0;
    this.steps = this.#steps(); this.#people(); people(this, COURT); this.codexList = [...CODEX, ...CITY_CODEX]; this.city = new City(this); this.festival = new Festival(this); this.water = new Water(this); this.food = new Food(this); chatter(this); this.band = new Band(this, -11, 55.6, 2.6); this.#sideTasks(); this.#tracks();
  }

  // ------------------------------------------------------------ everyone who is not fighting
  #people() {
    const g = this.g, q = g.world.q.crowd, add = (id, o, x, z, y, c) => this.npc[id] = new Npc(g, id, o, x, z, y, c);
    add('bhima', { model: 'bhima', weapon: 'sword', shield: true }, -64.2, 38.6, 1.2);
    add('ramoju', { model: 'elder' }, -29.6, 16.1, 2.4, 'carve'); add('akka', { model: 'woman' }, 19.6, 37.2, -1.2, 'idle2'); add('priest', { model: 'elder', tint: { dhoti: 0xd8c08a, shawl: 0xb0561c } }, -5.4, 22.2, 1.4);
    add('soma', { model: 'youth', tint: { dhoti: 0x8a7a5c, sash: 0x4a4236 } }, RAID[0] + 8.5, RAID[1] + 3.5, 0, 'idle2');
    this.npc.soma.body.on = false;
    const extras = [['woman2', 22.5, 38.4, 1.9, 'idle', { pallu: 0x2b5a4a, blouse: 0x5a1a22 }], ['soldier', -3.2, 59.2, 0, 'idle', {}], ['soldier', 3.2, 59.2, 0, 'idle2', {}], ['woman', 1.6, 14.4, Math.PI, 'pray', { pallu: 0x2e4a7a, blouse: 0x7a4a16 }], ['woman2', 14.2, 71.5, 2.6, 'talk2', { pallu: 0x7a1c22 }], ['elder', 15.4, 70.4, -.9, 'talk', { dhoti: 0x9a8a66 }], ['youth', 6.2, 39.6, 2.2, 'carve', { sash: 0x2e3b2c }], ['youth', -31.8, 11.4, .6, 'carve', { sash: 0x5a4a20 }], ['woman', -56.6, 64, 2.4, 'idle2', { pallu: 0x245068 }], ['soldier', -70.2, 45, 1.2, 'idle', {}], ['woman2', -2.6, 9.0, 3.0, 'idle', { pallu: 0x8a5a16 }], ['hero', 10.4, 50.4, 3.6, 'carve', { sash: 0x3a1c40 }]];
    extras.slice(0, q).forEach(([m, x, z, y, c, tint], i) => { const n = add('x' + i, { model: m, tint, weapon: m === 'soldier' ? 'spear' : undefined, hide: m === 'hero' ? ['leather'] : [] }, x, z, y, c); n.follow = m !== 'soldier' && c !== 'carve'; });
  }

  /** stand before a deity with folded hands: a slow approach of the gaze, never past the threshold for the body */
  darshan(w) {
    const g = this.g, p = g.player, F0 = g.assets.data.temple.F0, dx = Math.sin(w.a), dz = Math.cos(w.a); p.yaw = p.aim = Math.atan2(w.x - p.pos.x, w.z - p.pos.z); g.control = false; document.body.classList.add('darshan'); g.audio.bell({ x: w.x, z: w.z }, .9, .35); p.act('namaste', 7.6, () => { });
    const A = V(w.eye[0] - dx * .0 + dz * .55, F0 + 1.72, w.eye[1] + dx * .55), B = V(w.x + dx * (w.n === 'ganesha' ? 1.75 : 2.75), F0 + w.up + .12, w.z + dz * (w.n === 'ganesha' ? 1.75 : 2.75)), C = V(w.x, F0 + w.up, w.z);
    g.view.play(7.2, (c, k) => { c.position.lerpVectors(A, B, ease(Math.min(1, k * 1.25))); c.lookAt(C); if (c.fov !== 42) { c.fov = 42; c.updateProjectionMatrix(); } }, () => { document.body.classList.remove('darshan'); g.control = true; p.set('move'); g.view.snap(p.yaw + Math.PI); g.audio.bell({ x: w.x, z: w.z }, 1.2, .2); this.learn(w.card ?? w.n); });
  }

  #sideTasks() {
    const g = this.g, I = g.interact;
    g.world.lamps.forEach((l, i) => I.add({ x: l.x, z: l.z, r: 1.5, label: () => t('light'), on: () => !this.lit.has(i), fn: () => g.player.act('pickup', .8, () => { this.lit.add(i); g.world.lightLamp(i); g.audio.bell(l, 1.2, .12); g.ui.objective(this); if (this.lit.size === 6) { this.learn('lamp'); this.earn(); g.player.aid += 2; g.ui.toast(t('lamps'), t('done')); } g.ui.side(this); }) }));
    for (const f of FINDS) {
      const m = g.assets.gltf[f.prop].scene.clone(), y = f.y ?? g.world.terrain.surface(f.x, f.z); m.position.set(f.x, y, f.z); m.scale.setScalar(f.s); m.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); g.world.scene.add(m); f.mesh = m;
      I.add({ x: f.x, z: f.z, r: 1.5, label: () => t('take'), on: () => !this.found.has(f.id), fn: () => g.player.act('pickup', .9, () => { this.found.add(f.id); m.visible = false; g.fx.glow({ x: f.x, y, z: f.z }); this.learn(f.id); if (this.found.size % 3 === 0) this.earn(); g.ui.side(this); }) });
    }
    for (const w of g.world.altars) I.add({ x: w.eye[0], z: w.eye[1], r: 1.6, label: () => t('pray'), on: () => !g.inCombat && g.player.pos.y > 1.7, fn: () => this.darshan(w) });
  }
  earn() { this.points++; this.g.after(1.5, () => { this.g.audio.quest(); this.g.ui.toast(t('newpoint'), `${this.g.input.label('skills')} ${t('skills')}`, 6500, 'skills'); }); }
  train(id) { if (!this.points || this.g.skills.has(id)) return; this.points--; this.g.skills.add(id); this.applySkills(); this.g.player.hp = this.g.player.maxHp; this.g.audio.bell(null, 1.2, .2); this.g.save(); }
  applySkills() { const p = this.g.player, k = this.g.skills; p.maxHp = k.has('heart') ? 215 : 160; p.maxStam = k.has('breath') ? 210 : 150; }
  learn(id) { if (this.codex.has(id)) return; this.codex.add(id); this.g.saveSoon(); const c = this.codexList.find(q => q.id === id); this.g.audio.bell(null, 1.1, .12); this.g.ui.discover(c); }

  // ------------------------------------------------------------ the steps
  get id() { return this.tale?.id ?? this.steps[this.i]?.id; }
  #steps() {
    const g = this.g, I = g.interact, talkTo = (id, who, lines, x, z) => I.add({ x, z, r: 2.4, label: () => `${t('talk')} ${t(WHO[who])}`, on: () => this.id === id && !this.busy, fn: () => { this.busy = true; g.talk(who, typeof lines === 'function' ? lines() : lines, () => { this.busy = false; this.next(); }); } });
    const spawn = spawner(this);
    this.spawn = spawn;
    talkTo('talkBhima', 'bhima', TALK.bhima1, -64.2, 38.6); talkTo('ramoju', 'ramoju', TALK.ramoju, -29.6, 16.1); talkTo('priest', 'priest', TALK.priest, -5.4, 22.2); talkTo('akka', 'akka', TALK.akka, 19.6, 37.2);
    talkTo('king', 'rudra', () => [...TALK.rudra.slice(0, 2), ...(this.choices.champ === 'kill' ? TALK.kingKilled : TALK.kingSpared), TALK.rudra[2]], STONE.x + 3.4, STONE.z + 1);
    for (const [k, x, z, r] of [['nandi', 0, 21.4, 2.6], ['stone', STONE.x, STONE.z + 2.4, 2.2], ['pillar', 1.9, 3.2, 1.9]]) I.add({ x, z, r, label: () => t('inspect'), on: () => !this.codex.has(k) && (g.free || this.i >= this.steps.findIndex(q => q.id === 'inspect')), fn: () => { this.learn(k); const s = this.sub.find(q => q.k === k); if (s) { s.n = 1; g.ui.objective(this); if (this.sub.every(q => q.n >= q.of)) this.next(); } } });
    CLUES.forEach((c, i) => { I.add({ x: c.x, z: c.z, r: 1.8, label: () => t('examine'), on: () => this.id === 'clues' && this.clue === i, fn: () => g.player.act('pickup', .9, () => { g.ui.subtitle('malla', t(c), 5.5); this.clue++; if (this.clue >= CLUES.length) this.next(); else this.marker = { x: CLUES[this.clue].x, z: CLUES[this.clue].z }; }) }); });
    const cage = g.world.info.cage; I.add({ x: cage[0], z: cage[1] + 1.7, r: 1.9, label: () => t('open'), on: () => this.id === 'free' && !this.busy, fn: () => { this.busy = true; g.player.yaw = Math.PI; g.player.act('heavy', .7, () => { g.audio.thud(g.player.pos, .7); g.fx.dust({ x: cage[0], y: g.player.pos.y + .8, z: cage[1] + 1.1 }, 12); g.talk('soma', TALK.soma, () => { this.busy = false; this.next(); }); }); } });

    return [
      { id: 'intro', at: [-67.4, 42.2, 2.7], start: () => this.#intro() },
      { id: 'talkBhima', at: [-67.4, 42.2, 2.7], marker: { x: -64.2, z: 38.6 }, start: () => { g.ui.tip(t(TIPS.move), 7); } },
      { id: 'spar', at: [-63.5, 46.5, .6], marker: { x: -62, z: 50 }, start: () => {
        this.sub = [{ k: 'light', n: 0, of: 3, a: 'light' }, { k: 'heavy', n: 0, of: 1, a: 'heavy' }, { k: 'block', n: 0, of: 2, a: 'block' }, { k: 'dodge', n: 0, of: 1, a: 'dodge' }, { k: 'bash', n: 0, of: 1, a: 'light' }];
        const e = spawn('sparring', -62, 50, { yaw: Math.PI }); this.partner = e; e.fighting = true;
        const stage = () => this.sub.find(s => s.n < s.of)?.k;
        e.spar = (dt, d) => { e.cool -= dt; const st = stage(), p = g.player; if (st === 'block' || st === 'dodge') { if (d > 1.7) { g.world.physics.move(e, Math.sin(e.faceTo(p.pos)) * 1.5 * dt, Math.cos(e.faceTo(p.pos)) * 1.5 * dt); e.turn(e.faceTo(p.pos), 5, dt); e.aim = e.yaw; e.locomotion(1.5); } else { e.turn(e.faceTo(p.pos), 5, dt); e.aim = e.yaw; e.char.play('guard', .2); if (e.cool <= 0 && p.alive && g.control) { e.startAttack('light', Math.random() * 3 | 0, p); e.cool = 2; } } } else { e.turn(e.faceTo(p.pos), 5, dt); e.aim = e.yaw; e.char.play('guard', .2); } };
        this.event = k => { if (stage() !== k && !(k === 'light' && stage() === 'heavy')) return; const s = this.sub.find(q => q.k === k); if (!s || s.n >= s.of) return; s.n++; g.audio.ui('ok'); g.ui.objective(this); if (k === 'light' && s.n === s.of) g.ui.tip(`${g.input.label('heavy')} ${t('a_heavy')}`, 5, 'heavy'); if (k === 'heavy') g.ui.tip(t(TIPS.parry), 7); if (this.sub.every(q => q.n >= q.of)) { this.event = null; g.after(.7, () => { if (this.id === 'spar') g.talk('bhima', TALK.bhima2, () => this.next()); }); } };
        g.ui.tip(`${g.input.label('light')} ${t('a_light')}`, 6, 'light');
      }, end: () => { this.earn(); this.partner?.char.dispose(); g.enemies = g.enemies.filter(e => e !== this.partner); this.partner = null; } },
      { id: 'gate', at: [-58, 40, 1.5], marker: { x: -35, z: 36 }, start: () => { g.player.weapons = ['sword', 'spear']; g.ui.tip(`${g.input.label('swap')} ${t(TIPS.swap)}`, 7, 'swap'); }, update: () => { if (g.player.pos.x > -37 && Math.abs(g.player.pos.z - 36) < 14) this.next(); } },
      { id: 'inspect', at: [-34, 36, 1.5], start: () => { this.sub = ['nandi', 'stone', 'pillar'].map(k => ({ k, n: this.codex.has(k) ? 1 : 0, of: 1 })); if (this.sub.every(q => q.n)) this.next(); }, update: () => { const o = { nandi: { x: 0, z: 21.6 }, stone: { x: STONE.x, z: STONE.z + 2 }, pillar: { x: 1.9, z: 3.2, y: 2 } }, left = this.sub.filter(s => !s.n).map(s => o[s.k]).sort((a, b) => g.player.dist(a) - g.player.dist(b)); this.marker = left[0]; } },
      { id: 'priest', at: [-3, 27, 3.4], marker: { x: -5.4, z: 22.2 } },
      { id: 'lamps', at: [-3, 24, 0], update: () => {
        // halfway round, two of the men who took the oil boy come back for the rest
        if (this.lit.size === 3 && !this.thieves) { const l = g.world.lamps.map((q, i) => ({ x: q.x, z: q.z, i })).filter(q => !this.lit.has(q.i)).sort((a, b) => g.player.dist(b) - g.player.dist(a))[0], n = g.nav; this.thieves = [[2.2, 1.5], [-2, 2.4]].map(([a, b], i) => { const p = n.at(n.nearestFree(l.x + a, l.z + b)); return spawn(i ? 'brawler' : 'raider', p.x, p.z, { yaw: Math.random() * 6 }); }); g.ui.tip(t('thieves'), 6); }
        const foe = this.thieves?.filter(e => e.alive && !e.gone) ?? []; if (this.lit.size === 6 && foe.length) { this.marker = { x: foe[0].pos.x, z: foe[0].pos.z, foe: true }; if (this.sub[0].n !== 6) { this.sub[0].n = 6; g.ui.objective(this); } return; }
        const L = g.world.lamps, left = L.map((l, i) => ({ x: l.x, z: l.z, i })).filter(l => !this.lit.has(l.i)).sort((a, b) => g.player.dist(a) - g.player.dist(b)); this.marker = left[0] ?? null;
        if (this.sub[0].n !== this.lit.size) { this.sub[0].n = this.lit.size; g.ui.objective(this); } if (!left.length) this.next();
      }, start: () => { this.thieves = null; this.sub = [{ k: 'lamps', n: this.lit.size, of: 6 }]; } },
      { id: 'ramoju', at: [-10, 30, -1], marker: { x: -29.6, z: 16.1 } },
      { id: 'akka', at: [-10, 26, 1.2], marker: { x: 19.6, z: 37.2 } },
      { id: 'chase', at: [17, 39, -1.9], start: () => this.#chase(), update: dt => { const e = this.runner; if (e && e.state !== 'yield') { this.marker = { x: e.pos.x, z: e.pos.z, y: e.pos.y }; if (g.player.dist(e) < 1.35 && !this.busy) { e.push = null; g.player.v = 0; g.fx.dust(e.pos, 10); g.audio.thud(e.pos, .8); g.shake(.4); e.receive(g.player, { kind: 'light', dmg: 99 }); } } void dt; }, end: () => { this.runner = null; } },
      { id: 'clues', at: [-38, 36, -1.57], start: () => { this.clue = 0; this.hint = 0; this.tracks.visible = true; g.ui.tip(t(TIPS.track), 7); }, update: dt => { this.hint += dt; const c = CLUES[this.clue]; if (c) this.marker = this.hint > 28 || this.clue === 0 ? { x: c.x, z: c.z } : null; if (this.clue !== this.lastClue) { this.lastClue = this.clue; this.hint = 0; } } },
      { id: 'camp', at: [-49, -11, 3.3], marker: { x: RAID[0], z: RAID[1] }, start: () => this.#camp(), update: dt => {
        const h = this.horn, n = this.foes.filter(e => !e.alive).length;
        if (h.alive && h.fighting && !h.blown && h.state === 'move') { h.blowT = (h.blowT ?? 0) + dt; if (h.blowT > 2.4) { h.blown = true; h.set('held'); h.char.play('horn', .15, { restart: true }); g.ui.tip(t(TIPS.horn), 2.2); g.after(1.7, () => { if (!h.alive || h.state !== 'held') return; h.set('move'); g.audio.horn(h.pos); const [x, z] = RAID; for (const q of [[x - 9, z + 8], [x + 10, z + 10]]) this.foes.push(spawn('raider', ...q, { hunting: true })); this.sub[0].of = this.foes.length; g.ui.objective(this); }); } }
        if (!h.alive && !this.sub[1].n) { this.sub[1].n = 1; g.ui.objective(this); if (!h.blown) this.quietHorn = true; }
        if (n !== this.sub[0].n) { this.sub[0].n = n; g.ui.objective(this); if (n === this.foes.length) { this.earn(); this.next(); } }
      } },
      { id: 'free', at: [RAID[0] + 5, RAID[1] + 7, 2.6], marker: { x: cage[0], z: cage[1] + 1.4 } },
      { id: 'back', at: [RAID[0] + 5, RAID[1] + 8, .3], marker: { ...STONE }, start: () => { this.npc.soma.place(RAID[0] + 9, RAID[1] + 6.5, 0); this.clock = 80; this.late = false; g.fade = .8; this.sub = [{ k: 'time', n: 80, of: 1, timer: true }]; this.stone = 100; this.foes = [spawn('raider', -50, -8, { yaw: 3 }), spawn('spear', -48.5, 2, { yaw: 3 })]; }, update: dt => {
        this.clock -= dt; const c = Math.max(0, Math.ceil(this.clock)); if (c !== this.sub[0].n) { this.sub[0].n = c; g.ui.objective(this); if (c < 10 && c) g.audio.ui('move'); }
        if (this.clock <= 0) { if (!this.late) { this.late = true; g.audio.horn({ x: STONE.x, y: 2, z: STONE.z }); g.ui.toast(t({ en: 'They are striking the king’s stone!', te: 'రాజశాసనాన్ని కొడుతున్నరు!' }), t({ en: 'Run! It cannot stand this for long.', te: 'ఉరుకు! అది ఎక్కువసేపు తట్టుకోదు.' }), 4500); } this.stone -= dt * 1.4; this.knockT = (this.knockT ?? 0) - dt; if (this.knockT <= 0) { this.knockT = 1.6; g.audio.clang({ x: STONE.x, z: STONE.z }, .5); } g.ui.stone(this.stone); if (this.stone <= 0) { this.stone = 1; this.strikeStone({ pos: { x: STONE.x, y: 0, z: STONE.z } }); } }
        for (let i = 0; i < 2; i++) if (Math.random() < dt * 9) g.fx.emit(STONE.x + 8 + Math.random() * 3, 1, STONE.z - 4 + Math.random() * 3, .5, 3 + Math.random(), .2, .10, .09, .08, .5, 1.2, 7, 7, -.05);
        if (Math.hypot(g.player.pos.x - STONE.x, g.player.pos.z - STONE.z) < 15) { this.stone = this.clock > 0 ? 100 : Math.max(45, this.stone); g.enemies.forEach(e => { if (e.dist(g.player) > 18) e.gone = true; }); this.next(); }
      } },
      { id: 'defend', at: [-30, 36, 1.4], marker: { ...STONE }, start: () => { this.stone = this.stone > 40 && !this.falls ? this.stone : 100; g.ui.stone(this.stone); this.npc.bhima.hidden = true; this.pal = spawn('bhima', -18.6, 41.6, { yaw: 1.4 }); g.ui.tip(t(TIPS.stone), 6); this.wave = this.reached ?? 0; this.#wave(); }, update: () => { const left = this.foes.filter(e => e.alive && e.state !== 'yield').length, n = this.foes.length - left; if (this.sub[0].n !== n) { this.sub[0].n = n; g.ui.objective(this); } if (!left && !this.busy) { this.busy = true; g.after(1.6, () => { this.busy = false; if (this.id === 'defend' && g.player.alive) this.#wave(); }); } }, end: () => { g.ui.boss(null); g.ui.stone(null); this.earn(); } },
      { id: 'king', at: [-27, 44, 2], marker: { x: STONE.x + 3.4, z: STONE.z + 1 }, start: () => this.#court() },
      { id: 'free2', at: [-20, 44.5, Math.PI], start: () => { this.#court(); this.finished = true; this.#open(); }, update: () => { const p = g.player.pos, sig = this.subs().map(q => q.k + q.n).join(); if (sig !== this.sig) { this.sig = sig; g.ui.objective(this); } this.marker = this.city.next(p); } },
    ];
  }

  #chase() {
    const g = this.g, e = this.spawn('spy', 12.2, 50.4, { yaw: -2.4 }), way = [[14.6, 55], [3, 59.4], [0, 66], [-7, 80], [-24, 79.5], [-39, 75], [-49, 66.5], [-57, 58], [-57, 47], [-50, 37.4], [-46, 36]]; this.runner = e; let i = 0, path = [], go = 0;
    e.calm = e.char.mood = { brows: 1, open: .25 }; g.ui.tip(t(TIPS.chase), 5); g.audio.shout(e.pos);
    e.run = dt => {
      go += dt; const p = g.player, d = e.dist(p); if (e.state !== 'move') { if (e.t > .4) e.set('move'); return; } if (go < .7) { e.turn(e.faceTo(p.pos), 8, dt); return; }
      if (!path.length) { if (i >= way.length) { if (d < 3.4) { e.receive(p, { kind: 'light', dmg: 99 }); return; } i = 1; } const w = way[i++]; path = g.nav.path(e.pos, { x: w[0], z: w[1] }) ?? [{ x: w[0], z: w[1] }]; }
      if (d > 24) { e.v = 0; e.turn(e.faceTo(p.pos), 5, dt); e.aim = e.yaw; e.char.play('idle2', .3); return; } // far ahead: he stops for breath and looks back
      const q = path[0], dx = q.x - e.pos.x, dz = q.z - e.pos.z, l = Math.hypot(dx, dz); if (l < .7) { path.shift(); return; }
      const sp = d > 15 ? 3.0 : d > 8 ? Math.max(3.2, 4.3 - go * .02) : 4.75 - Math.min(1.5, go * .035); e.v = (e.v ?? 0) + (sp - (e.v ?? 0)) * Math.min(1, dt * 4); g.world.physics.move(e, dx / l * e.v * dt, dz / l * e.v * dt); e.turn(Math.atan2(dx, dz), 9, dt); e.aim = e.yaw; e.locomotion(e.v); e.footsteps(dt); if (Math.random() < dt * 5) g.fx.dust(e.pos, 1);
    };
  }

  #camp() {
    const g = this.g, s = this.spawn, [x, z] = RAID, spared = this.choices.spy === 'spare', warned = this.choices.spy === 'threaten';
    this.horn = s('spear', x - 2.4, z + 1.9, { yaw: 2.3, model: 'raider2', tint: { turban: 0x6a1408, sash: 0x8a1c0c, quilt: 0x4a2418, dhoti: 0x6b6250 } });
    this.foes = [s('raider', -56, -36, { route: [[-56, -36], [-53, -27], [-59, -40]] }), s('shield', x + 3, z + 3, { yaw: .5 }), this.horn, s('brawler', x + 7, z + 6.6, { route: [[x + 7, z + 6.6], [x - 1, z + 7]] })]; this.foes.push(s('archer', x + 9, z - 3, { yaw: .6 })); if (!spared) this.foes.push(s('spear', -58, -42, { route: [[-58, -42], [-55, -34]] }));
    if (warned) this.foes.forEach(e => { if (e !== this.horn) { e.notice = .6; e.last = { x: -53, z: -30 }; e.ai = 'investigate'; e.wait = 0; } });
    this.sub = [{ k: 'foes', n: 0, of: this.foes.length }, { k: 'horn', n: 0, of: 1 }]; g.ui.tip(t(warned ? TIPS.warned : TIPS.stealth), 8);
  }

  strikeStone(e) { if (this.tale) { this.tale.strike(e); return; } const g = this.g; this.stone -= 8; g.audio.clang({ x: STONE.x, z: STONE.z }, .6); g.fx.sparks(V((e.pos.x * .3 + STONE.x * .7), e.pos.y + 1.2, (e.pos.z * .3 + STONE.z * .7)), 10); g.ui.stone(this.stone); if (this.stone <= 0 && g.player.alive && !this.broken) { this.broken = true; g.control = false; g.input.wantLock = false; g.after(1, () => { g.fadeTo = .72; g.input.unlock(); g.ui.dead(true, true); }); } }

  yielded(f) {
    if (this.tale) { this.tale.yielded(f); return; }
    const g = this.g, p = g.player; this.busy = true; g.view.lock = null; g.slowmo = .8;
    if (f.kind === 'spy') { g.after(.8, () => g.talk('spy', TALK.spy, () => { this.busy = false; const spare = this.choices.spy === 'spare'; f.gone = true; g.fade = .7; if (!spare) g.ui.toast(t(TIPS.warned), '', 5000); this.next(); }, f)); return; }
    this.foes.forEach(e => { if (e !== f && e.alive) { e.set('yield'); e.iframes = 1e9; e.char.play('beg', .3); } }); g.ui.boss(null);
    g.after(1.1, () => { if (p.dist(f) < 1.2 || p.dist(f) > 3) { const a = f.faceTo(p.pos); p.pos.x = f.pos.x + Math.sin(a) * 1.7; p.pos.z = f.pos.z + Math.cos(a) * 1.7; } f.yaw = f.aim = f.faceTo(p.pos); g.talk('champ', TALK.champDown, () => {
      const end = () => { g.enemies.forEach(e => { if (!e.ally && e !== f) e.gone = true; }); this.busy = false; this.next(); };
      if (this.choices.champ === 'kill') { f.iframes = 0; p.execute(f, 'finish'); g.after(2.3, end); } else end();
    }, f); });
  }

  #wave() {
    const g = this.g, w = this.wave++, s = this.spawn, hunt = { hunting: true }, goal = { hunting: true, goal: STONE }; this.reached = w;
    if (w === 0) { this.foes = [s('raider', -14, 31, hunt), s('raider', -10, 46, goal), s('spear', -31, 47, hunt)]; g.ui.tip(t(TIPS.warn), 7); }
    else if (w === 1) { this.foes = [s('levy', -14, 33, hunt), s('raider', -15, 49, goal), s('archer', -36, 30, hunt), s('spear', -36, 47, hunt)]; g.player.aid = Math.max(1, g.player.aid); }
    else if (w === 2) {
      const c = s('champion', -13.2, 37, { yaw: -1.5 }); this.foes = [c, s('mail', -14.5, 47, {})]; this.busy = true; this.foes.forEach(e => { e.ai = 'idle'; });
      const p = g.player; if (p.dist(STONE) > 13) p.place(-24, 36.6, 1.5);
      g.talk('champ', TALK.champ, () => { this.busy = false; this.foes.forEach(e => e.alert()); g.ui.boss(c); }, c);
    } else { this.next(); return; }
    this.sub = [{ k: 'wave', n: 0, of: this.foes.length }]; g.ui.objective(this);
  }

  /** oil spots and footprints from the west gate to the camp */
  #tracks() {
    const g = this.g, c = document.createElement('canvas'); c.width = 128; c.height = 64; const q = c.getContext('2d'); q.fillStyle = 'rgba(28,14,6,.9)'; q.beginPath(); q.ellipse(32, 24, 9, 15, 0, 0, 7); q.fill(); q.beginPath(); q.ellipse(32, 48, 7, 9, 0, 0, 7); q.fill(); const gr = q.createRadialGradient(96, 32, 2, 96, 32, 28); gr.addColorStop(0, 'rgba(12,8,4,.95)'); gr.addColorStop(.7, 'rgba(16,10,5,.8)'); gr.addColorStop(1, 'rgba(16,10,5,0)'); q.fillStyle = gr; q.fillRect(64, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c), pos = [], uv = [], ix = [], line = [...CLUES.map(o => [o.x, o.z]), [-56, -34]]; const quad = (x, z, a, w, h, u) => { const b = pos.length / 3, s = Math.sin(a), k = Math.cos(a); for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const px = x + e * w * k + f * h * s, pz = z - e * w * s + f * h * k; pos.push(px, g.world.terrain.surface(px, pz) + .025, pz); uv.push(u + (e + 1) / 4, (f + 1) / 2); } ix.push(b, b + 2, b + 1, b, b + 3, b + 2); };
    for (let i = 0; i < line.length - 1; i++) { const [ax, az] = line[i], [bx, bz] = line[i + 1], L = Math.hypot(bx - ax, bz - az), a = Math.atan2(bx - ax, bz - az); for (let d = 0; d < L; d += .38) { const f = d / L, w = Math.sin(d * .35) * .5, side = Math.round(d / .38) % 2 ? .13 : -.13; for (const o of [0, .55]) quad(ax + (bx - ax) * f + Math.cos(a) * (w + side + o), az + (bz - az) * f - Math.sin(a) * (w + side + o), a + Math.PI, .11, .15, 0); if (Math.random() < .3) quad(ax + (bx - ax) * f + w + Math.random() * .5, az + (bz - az) * f, Math.random() * 6, .12 + Math.random() * .2, .12 + Math.random() * .16, .5); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix); geo.computeVertexNormals(); this.tracks = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide })); this.tracks.visible = false; this.tracks.receiveShadow = true; g.world.scene.add(this.tracks);
  }

  #court() { // everyone gathers at the stone
    if (this.npc.rudra) return; const g = this.g, add = (id, o, x, z, y, c) => this.npc[id] = new Npc(g, id, o, x, z, y, c);
    add('rudra', { model: 'noble', height: 1.03 }, STONE.x + 3.4, STONE.z + 1, 1.2); this.npc.bhima.hidden = false; this.npc.bhima.place(STONE.x + 5.4, STONE.z + 2.4, 1); this.npc.ramoju.place(STONE.x - 3.6, STONE.z + 3.2, .8); this.npc.ramoju.clip = 'idle'; this.npc.soma.place(STONE.x - 4.6, STONE.z + 2.6, .8);
    [['woman2', -28.4, 47, 2.6, 'idle'], ['elder', -26.8, 48.4, 2.8, 'idle2'], ['woman', -25.4, 49.2, 3, 'idle2'], ['soldier', -17, 47.6, -2.6, 'idle'], ['soldier', -29.6, 43.6, 2.0, 'idle']].slice(0, g.world.q.crowd).forEach(([m, x, z, y, c], i) => add('c' + i, { model: m, weapon: m === 'soldier' ? 'spear' : undefined, tint: m.startsWith('woman') ? { pallu: [0x7a1c22, 0x245068, 0x2b5a4a][i % 3] } : {} }, x, z, y, c));
    if (g.world.q.crowd > 6) { add('d1', { model: 'woman', tint: { dhoti: 0x9a2a1c, pallu: 0xc08a2a, blouse: 0x1f4a3c } }, -20.6, 47.4, Math.PI, 'dance').turns = false; add('d2', { model: 'woman2', tint: { dhoti: 0xb0761c, pallu: 0x7a1420, blouse: 0x4a1420 } }, -23.6, 47.4, Math.PI, 'dance').turns = false; }
  }

  // ------------------------------------------------------------ scenes
  #intro() {
    const g = this.g, cam = (a, b, la, lb, fov = 40) => (c, k) => { k = ease(k); c.position.lerpVectors(a, b, k); c.lookAt(V().lerpVectors(la, lb, k)); if (c.fov !== fov) { c.fov = fov; c.updateProjectionMatrix(); } };
    g.scene([
      { d: 6.5, say: NARR.i1, f: cam(V(-34, 9, 60), V(-22, 7, 54), V(0, 4, 0), V(0, 4, 4), 34) }, { d: 6.5, say: NARR.i2, f: cam(V(6.5, 2.2, 29.5), V(4.2, 2.8, 25.5), V(0, 2.2, 22), V(0, 3.4, 6), 38) },
      { d: 8, say: NARR.i3, f: cam(V(0, 3.4, 13.4), V(0, 3.3, 4.6), V(0, 3.5, 0), V(-6, 3.2, -1), 52) }, { d: 7, say: NARR.i4, f: cam(V(-19.4, 1.1, 44.6), V(-20.6, 1.9, 43.4), V(-22, 1.6, 40), V(-22, 2.1, 40), 36) },
      { d: 3.6, f: cam(V(-64.4, 1.9, 40.2), V(-65.6, 1.7, 41.2), V(-67.4, 1.25, 42.2), V(-67.4, 1.4, 42.2), 38) },
    ], () => this.next());
  }
  proclaim() {
    const g = this.g, S = STONE, r = this.npc.rudra; r.clip = 'talk2'; r.want = .2; const cam = (a, b, la, lb, fov) => (c, k) => { k = ease(k); c.position.lerpVectors(a, b, k); c.lookAt(V().lerpVectors(la, lb, k)); c.fov = fov; c.updateProjectionMatrix(); }; g.player.place(S.x + .6, S.z + 6.4, Math.PI); g.audio.mode = 'triumph'; g.audio.bell(null, .6, .3);
    g.scene([{ d: 8, say: NARR.e1, f: cam(V(S.x + 6.2, 1.75, S.z + 5.4), V(S.x + 5.2, 1.7, S.z + 4.2), V(S.x + 3, 1.5, S.z + .8), V(S.x + 2.6, 1.6, S.z + .6), 36) }, { d: 7, say: NARR.e2, f: cam(V(S.x - 1, 1.2, S.z + 11.5), V(S.x - .4, 2.2, S.z + 10), V(S.x, 1.5, S.z + 3), V(S.x, 2.2, S.z), 46) }, { d: 7, say: NARR.e3, f: cam(V(S.x + 3, 3.4, S.z + 13), V(S.x - 8, 11, S.z + 27), V(S.x + 2, 2, S.z), V(0, 3, 6), 44) }], () => { r.clip = 'idle'; this.next(); g.ui.complete(this); });
  }

  // ------------------------------------------------------------ progress
  /** finds, lamps, camps, lessons and jars of an earlier day */
  restore(q) {
    const g = this.g; this.found = new Set(q.found ?? []); this.codex = new Set(q.codex ?? []); this.lit = new Set(q.lit ?? []); this.stats = q.stats ?? this.stats; this.choices = q.choices ?? {}; this.city.camps.load(q.camps); this.points = q.points ?? 0; g.skills = new Set(q.skills ?? []); this.applySkills(); g.player.hp = g.player.maxHp; for (const k of this.lit) g.world.lightLamp(k); for (const f of FINDS) if (this.found.has(f.id)) f.mesh.visible = false; this.water.restore(q.jars); this.food.restore(q.food); this.reigned = !!q.reigned;
  }
  /** what free play and the queen's story leave behind when the page is closed */
  keep() { const a = saveSlot('world', { ...this.pack(), reigned: this.reigned }); return this.tale ? saveSlot('queen', this.tale.pack()) && a : a; }
  begin(i = 0, saved) { this.roaming = false;
    if (saved) this.restore(saved);
    const at = saved?.id ? this.steps.findIndex(q => q.id === saved.id) : i; this.i = at < 0 ? 1 : at; if (this.i > this.steps.findIndex(q => q.id === 'clues')) this.tracks.visible = true; this.enter(true);
  }
  /** the whole map lies open: camps wake, and a teacher of arms waits in each yard */
  #open() { this.city.camps.on = true; this.open = true; this.g.world.day.run = true; this.arena ??= new Arena(this, -30, 52, 1.2); this.arena2 ??= new Arena(this, O.x - 52, O.z - 18, 1.57, 'teacher2'); }
  /** free play, from the temple court or from the market street of the city */
  wander(at = 'temple') {
    const g = this.g, old = !this.finished && loadSlot('world'); if (old) this.restore(old); this.choices.champ = 'spare'; this.i = this.steps.length - 1; this.enter(true); g.world.lamps.forEach((l, k) => { this.lit.add(k); g.world.lightLamp(k); }); g.player.weapons = ['sword', 'spear', 'bow', 'fists'];
    this.go(at); g.ui.tip(t(QUEEN ? CW.tip : TIPS.wander), 9); g.after(11, () => g.ui.tip(t(AT.go), 8)); g.after(22, () => g.ui.tip(t(CW.ages), 12)); if (QUEEN) g.after(12, () => this.learn('rudrama'));
  }
  /** Rudrama Devi's own story, played in the same city */
  reign(saved) { const g = this.g; this.wander('city'); g.timers = []; this.city.camps.on = false; if (!saved) clearSlot('queen'); this.tale = new Reign(this); this.tale.begin(saved); }
  /** set the player down at a known place */
  go(at) { const g = this.g, [x, z, y] = PLACES[at].at; g.player.horse?.dismount(true); g.player.place(x, z, y); g.view.snap(y + Math.PI); g.fade = 1; g.fadeTo = 0; }
  enter(place) {
    const s = this.steps[this.i], g = this.g; this.sub = []; this.marker = s.marker ?? null; this.event = null; this.busy = false;
    const late = this.i > this.steps.findIndex(q => q.id === 'free'); if (late && this.id !== 'king' && !this.npc.rudra) this.npc.soma.place(-27, 43, 1);
    if (late && this.id !== 'king') this.npc.bhima.place(-36, 40, -1.5); if (this.id !== 'defend') { g.enemies.forEach(e => { if (e.ally) e.gone = true; }); this.npc.bhima.hidden = false; }
    if (place && s.id === 'free2') { const p = g.player.pos, q = Object.keys(PLACES).filter(k => PLACES[k].at).sort((a, b) => Math.hypot(PLACES[a].at[0] - p.x, PLACES[a].at[1] - p.z) - Math.hypot(PLACES[b].at[0] - p.x, PLACES[b].at[1] - p.z))[0]; this.go(q); } else if (place) { g.player.place(...s.at); g.view.snap(s.at[2] + Math.PI); }
    s.start?.(); g.ui.objective(this); g.ui.side(this);
  }
  next() {
    const s = this.steps[this.i], g = this.g; s.end?.(); if (s.id === 'king') { s.id = 'king-done'; this.proclaim(); return; } if (s.id === 'king-done') s.id = 'king';
    this.i++; this.falls = 0; if (s.id !== 'intro') { g.audio.quest(); } this.enter(false); g.save();
    if (s.id === 'intro') { g.player.place(...this.steps[1].at); g.view.snap(this.steps[1].at[2] + Math.PI); }
  }
  /** after a defeat: clear the field and set the current step up again */
  follow(k) { this.track = k; this.g.audio.ui('move'); this.g.ui.objective(this); }
  restart() { const g = this.g; this.falls = (this.falls ?? 0) + 1; this.city.camps.reset(); this.arena?.end(); this.arena2?.end(); g.enemies.forEach(e => e.char.dispose()); g.enemies = []; this.broken = false; this.npc.bhima.hidden = false; g.player.horse?.dismount(true); g.ui.boss(null); g.ui.stone(null); g.player.char.play('idle', 0); g.player.set('move'); g.player.hp = g.player.maxHp; g.player.stam = g.player.maxStam; g.player.aid = Math.max(3, g.player.aid); if (this.tale) { this.tale.restart(); return; } this.enter(true); }
  get objective() { if (this.tale) return this.tale.objective; return STEPS[this.id] ?? STEPS[this.steps[this.i]?.id]; }
  subs() { if (this.tale) return this.tale.subs(); if (this.id === 'free2') { const k = this.city.track(this.g.player.pos); return this.city.goals().filter(q => q.n < q.of).sort((a, b) => (b.k === k) - (a.k === k)).slice(0, 3).map(q => ({ ...q, now: q.k === k })); } return this.sub.map(s => ({ ...s, label: t(SUBS[s.k]) })); }
  update(dt) { if (!this.finished) this.stats.time += dt; if (this.tale) this.tale.update(dt); else this.steps[this.i]?.update?.(dt); if (this.tale) this.marker = this.tale.marker; this.band.update(); this.arena?.update(); this.arena2?.update(); this.city.update(dt); this.festival.update(dt); this.water.update(dt); this.food.update(dt); for (const n of Object.values(this.npc)) n.update(dt); }
  pack() { return { step: Math.max(1, this.i), id: this.steps[Math.max(1, this.i)].id, choices: this.choices, points: this.points, skills: [...this.g.skills], found: [...this.found], codex: [...this.codex], lit: [...this.lit], stats: this.stats, camps: this.city.camps.pack(), jars: this.water.jars.map(j => j.n), food: this.food.pack(), aid: this.g.player.aid }; }
}
