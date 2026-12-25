// A day at one of the far places: wonders to find, a guide who knows them, water to let out, and a band of robbers to clear. Stands in for Mission there.
import { Food, FOOD_WORDS } from './food.js';
import * as THREE from 'three';
import { AREA, SLUICE_CARD } from '../world/areas.js';
import { SUN_DIR } from '../world/materials.js';
import { Mission } from './mission.js';
import { Camps } from './camps.js';
import { Npc } from './npc.js';
import { Band } from './band.js';
import { Boat } from './boat.js';
import { Water } from './water.js';
import { people, chatter } from './folk.js';
import { loadSlot, saveSlot } from '../core/save.js';
import { spawner } from './spawn.js';
import { CITY_CODEX } from './city.js';
import { GUIDES, t, MUSIC_CARD } from './content.js';

const W = { look: { en: 'Look closely', te: 'దగ్గర్నుంచి చూడు' }, read: { en: 'Read the stone', te: 'శాసనం చదువు' }, brick: { en: 'Put the brick in the water', te: 'ఇటుకను నీళ్లలో వెయ్యి' }, sluice: { en: 'Raise the sluice', te: 'తూము ఎత్తు' }, shut: { en: 'Close the sluice', te: 'తూము మూయి' }, flows: { en: 'The water runs to the fields', te: 'నీళ్లు పొలాలకు పారుతున్నాయి' }, done: { en: 'You have seen all that was planned here', te: 'ఇక్కడ చూడవలసినవన్నీ చూశావు' }, title: { en: 'Explore', te: 'చుట్టి చూడు' }, home: { en: 'Open the map to travel on or go home.', te: 'మరో చోటికి గానీ ఇంటికి గానీ వెళ్లడానికి పటం తెరువు.' }, robbers: { en: 'Clear the robbers’ camp', te: 'దొంగల శిబిరాన్ని తొలగించు' }, talk: { en: 'Talk to', te: 'మాట్లాడు:' } };
const V = (x, y, z) => new THREE.Vector3(x, y, z), TINTS = [0x9a4418, 0x2c5a5c, 0xc08a2a, 0x8c1d18, 0x4a5a2c, 0x245068];
export class Visit {
  constructor(game) {
    Object.assign(this, { g: game, i: 1, id: 'free2', finished: true, npc: {}, found: new Set(), codex: new Set(), lit: new Set(), seen: new Set(), isles: new Set(), stats: { time: 0, kills: 0, parries: 0 }, choices: {}, points: 0, marker: null, steps: [{ id: 'gate' }, { id: 'free2' }, { id: 'end' }] });
    this.codexList = [...AREA.cards, ...(AREA.sluices ? [SLUICE_CARD] : []), MUSIC_CARD, ...CITY_CODEX.filter(c => ['water', 'elephant', 'dog'].includes(c.id))]; this.spawn = spawner(this); this.camps = new Camps(this); this.city = { camps: this.camps, goals: () => this.goals() };
    const g = game, I = g.interact, w = g.world, q = w.q.crowd, G = AREA.guide, add = (id, o, x, z, y, c) => this.npc[id] = new Npc(g, id, o, x, z, y, c);
    const gd = add('guide', { model: G.model, tint: G.tint, always: true }, ...G.at); gd.follow = true; I.add({ x: G.at[0], z: G.at[1], r: 2.5, label: () => `${t(W.talk)} ${t(GUIDES[AREA.id].name)}`, on: () => !g.inCombat, fn: () => g.talk('guide', GUIDES[AREA.id].lines, () => { this.met = true; }) });
    AREA.people.slice(0, q + 2).forEach(([m, x, z, y, c, tint], i) => { const n = add('x' + i, { model: m, tint, weapon: m === 'soldier' ? 'spear' : undefined }, x, z, y, c); n.follow = m !== 'soldier' && !/carve|dance/.test(c); if (/carve|dance/.test(c)) n.turns = false; });
    people(this, AREA.walkers.map((s, i) => [['trader', 'woman3', 'youth', 'woman3', 'mail', 'trader'][i % 6], { dhoti: [0xd8cba4, TINTS[i % 6], 0xb49a64][i % 3], pallu: TINTS[(i + 2) % 6], blouse: TINTS[(i + 4) % 6], sash: TINTS[(i + 1) % 6], quilt: TINTS[(i + 3) % 6], turban: 0xc2561c }, ['m1', 'f1', 'm2', 'f2', 'g', 'm1'][i % 6], i % 6 === 1 ? { head: 'brass_pot_01' } : i % 6 === 3 ? { head: 'wicker_basket_01' } : i % 6 === 4 ? { weapon: 'sword' } : {}, s.map((p, k) => [...p, k % 2 ? 'idle2' : 'idle'])]));
    this.band = AREA.band && q > 5 ? new Band(this, ...AREA.band) : null; chatter(this); this.water = new Water(this); this.food = new Food(this); if (AREA.boat) this.boat = new Boat(g, ...AREA.boat);
    for (const s of AREA.sights) if (s.act) I.add({ x: s.x, z: s.z, r: s.r, label: () => t(W[s.act]), on: () => !g.inCombat && !(s.act === 'brick' && this.dip > 0), fn: () => this.#act(s) });
    for (const a of w.altars) I.add({ x: a.eye[0], z: a.eye[1], r: 1.6, label: () => t('pray'), on: () => !g.inCombat && g.player.pos.y > a.y - .3, fn: () => this.darshan(a) });
    for (const s of w.sluices) I.add({ x: s.x, z: s.z, r: 2.6, label: () => t(s.open ? W.shut : W.sluice), on: () => !g.inCombat, fn: () => g.player.act('heavy', .9, () => { s.open = !s.open; if (!s.open) { s.k = 0; s.geo.setDrawRange(0, 0); return; } g.audio.splash?.({ x: s.x, y: 1, z: s.z }); this.learn('sluice'); g.ui.toast(t(W.flows), '', 4200); }) });
    if (AREA.id === 'ramappa') this.#basin();
  }
  get name() { return AREA.name; }
  /** a stone trough and one brick of the tower beside it */
  #basin() {
    const g = this.g, w = g.world, T = g.assets.tex, x = 28.6, z = 14.2, y = w.terrain.surface(x, z), st = w._mat(T).granite, B = (a, b, c, px, py, pz) => { const m = new THREE.Mesh(w._block(a, b, c), st); m.position.set(x + px, y + py, z + pz); m.castShadow = m.receiveShadow = true; w.scene.add(m); };
    B(1.5, .2, 1.1, 0, .1, 0); for (const s of [-1, 1]) { B(1.5, .7, .16, 0, .4, s * .5); B(.16, .7, 1.1, s * .72, .4, 0); } const wa = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .9).rotateX(-Math.PI / 2), w.water(0x2c4a4c, .8)); wa.position.set(x, y + .6, z); w.scene.add(wa); w.physics.box(x, z, .8, .6, y - 1, y + .75);
    this.brick = new THREE.Mesh(new THREE.BoxGeometry(.38, .13, .22), new THREE.MeshStandardMaterial({ map: T.clay_plaster_d, normalMap: T.clay_plaster_n, color: 0xc07a58, roughness: 1 })); this.brick.castShadow = true; this.brick.position.set(x + .5, y + .83, z + .5); this.brick.rotation.y = .5; w.scene.add(this.brick); this.bAt = { x, y: y + .6, z };
  }
  #act(s) {
    const g = this.g; if (s.act === 'read') { g.player.act('namaste', 1.6, () => this.learn(s.id)); return; } if (s.act === 'brick') { g.player.act('setdown', .9, () => { this.dip = 14; this.drop = 0; g.audio.splash?.(this.bAt); this.learn(s.id); }); return; }
    g.control = false; document.body.classList.add('darshan'); const pt = s.view, A = new THREE.CatmullRomCurve3(pt.map(q => V(...q[0]))), B = new THREE.CatmullRomCurve3(pt.map(q => V(...q[1]))), b = V(0, 0, 0), ease = k => k * k * (3 - 2 * k);
    g.view.play(9, (c, k) => { k = ease(k); A.getPoint(k, c.position); c.lookAt(B.getPoint(k, b)); if (c.fov !== 42) { c.fov = 42; c.updateProjectionMatrix(); } }, () => { document.body.classList.remove('darshan'); g.control = true; g.view.camera.fov = 55; g.view.camera.updateProjectionMatrix(); g.view.snap(g.view.yaw); this.learn(s.id); });
  }
  darshan(a) {
    const g = this.g, p = g.player; g.control = false; document.body.classList.add('darshan'); p.yaw = p.aim = Math.atan2(a.x - p.pos.x, a.z - p.pos.z); g.audio.bell({ x: a.x, z: a.z }, .9, .35); p.act('namaste', 7.6, () => { }); const A = V(a.eye[0], a.y + 1.72, a.eye[1] + .55), B = V(a.x + 2.75, a.y + a.up + .12, a.z), C = V(a.x, a.y + a.up, a.z);
    g.view.play(7.2, (c, k) => { const e = Math.min(1, k * 1.25); c.position.lerpVectors(A, B, e * e * (3 - 2 * e)); c.lookAt(C); if (c.fov !== 42) { c.fov = 42; c.updateProjectionMatrix(); } }, () => { document.body.classList.remove('darshan'); g.control = true; p.set('move'); g.view.camera.fov = 55; g.view.camera.updateProjectionMatrix(); g.view.snap(p.yaw + Math.PI); g.audio.bell({ x: a.x, z: a.z }, 1.2, .2); });
  }
  /** what was seen here stays seen; lessons are shared with free play at home */
  keep() { const w = loadSlot('world') ?? {}; saveSlot('world', { ...w, points: this.points, skills: [...this.g.skills] }); return saveSlot('area.' + AREA.id, { seen: [...this.seen], codex: [...this.codex], isles: [...this.isles], food: this.food.pack(), camps: this.camps.pack() }); }
  recall() { const g = this.g, w = loadSlot('world'), q = loadSlot('area.' + AREA.id); if (w) { this.points = w.points ?? 0; g.skills = new Set(w.skills ?? []); this.applySkills(); g.player.hp = g.player.maxHp; } if (q) { this.seen = new Set(q.seen); this.codex = new Set(q.codex); this.isles = new Set(q.isles); this.food.restore(q.food); this.camps.load(q.camps); } }
  learn(id) { this.g.saveSoon(); if (this.codex.has(id)) return; const q = this.codexList.find(o => o.id === id); this.seen.add(id); if (!q) return; this.codex.add(id); this.g.audio.bell(null, 1.1, .12); this.g.ui.discover(q); }
  earn() { this.points++; }
  train(id) { Mission.prototype.train.call(this, id); }
  applySkills() { Mission.prototype.applySkills.call(this); }
  yielded() { } strikeStone() { } pack() { return {}; }
  begin() { this.wander(); }
  wander() { const g = this.g, [x, z, y] = AREA.start; if (!this.known) { this.known = true; this.recall(); } this.camps.on = true; g.world.day.run = true; g.player.weapons = ['sword', 'spear', 'bow', 'fists']; g.player.place(x, z, y); g.view.snap(y + Math.PI); g.ui.objective(this); g.ui.toast(t(AREA.name), t(W.home), 6000); }
  go(k) { const g = this.g, [x, z, y] = AREA.goto[k].at; if (g.player.horse) g.player.horse.dismount(true); g.player.place(x, z, y); g.view.snap(y + Math.PI); g.fade = 1; g.fadeTo = 0; }
  restart() { const g = this.g; this.falls = (this.falls ?? 0) + 1; this.camps.reset(); g.enemies.forEach(e => e.char.dispose()); g.enemies = []; g.player.char.play('idle', 0); g.player.set('move'); g.player.hp = g.player.maxHp; g.player.stam = g.player.maxStam; g.player.aid = Math.max(3, g.player.aid); this.wander(); }
  goals() { return [...AREA.goals.map(q => ({ k: q.k, label: t(q.label), of: q.ids[0] === 'isle' ? 3 : q.of, n: q.ids[0] === 'isle' ? Math.min(3, this.isles.size) : q.ids.filter(i => this.seen.has(i)).length })), { k: 'food', label: t(FOOD_WORDS.goal), of: 1, n: this.food.eaten.size }, { k: 'camp', label: t(W.robbers), of: 1, n: this.camps.done }]; }
  get objective() { return this.over ? W.done : AREA.name; }
  subs() { const k = this.track; return this.goals().filter(q => q.n < q.of).sort((a, b) => (b.k === k) - (a.k === k)).slice(0, 3).map(q => ({ ...q, now: q.k === k })); }
  follow(k) { this.track = k; this.g.audio.ui('move'); this.g.ui.objective(this); }
  /** where a goal can be met */
  places(k) {
    if (k === 'food') return this.food.list.filter(s => !this.food.eaten.has(s.id)).map(s => ({ x: s.sx, z: s.sz })); if (k === 'camp') return this.camps.open.map(c => ({ x: c.x, z: c.z, foe: true })); const q = AREA.goals.find(o => o.k === k), g = this.g; if (!q) return [];
    if (q.ids[0] === 'isle') return g.player.horse?.shore ? AREA.sights.filter(s => s.isle && !this.seen.has(s.id)) : [this.boat.pos]; if (q.ids[0] === 'sluice') return g.world.sluices; return AREA.sights.filter(s => q.ids.includes(s.id) && !this.seen.has(s.id));
  }
  update(dt) {
    const g = this.g, p = g.player.pos; this.stats.time += dt; this.band?.update(); this.camps.update(dt); this.water.update(dt); this.food.update(dt); this.boat?.update(); for (const n of Object.values(this.npc)) n.update(dt);
    for (const s of AREA.sights) if (!s.act && !this.seen.has(s.id) && Math.hypot(p.x - s.x, p.z - s.z) < s.r && !g.player.horse) { this.seen.add(s.id); if (s.isle) { this.isles.add(s.id); g.audio.quest(); this.learn('isle'); } this.learn(s.id); }
    if (this.dip > 0) { this.dip -= dt; const b = this.brick, a = this.bAt; this.drop = Math.min(1, this.drop + dt * 1.8); const c = g.clock; if (this.dip > 0) { b.position.set(a.x + Math.sin(c * .35) * .22, a.y + .02 + Math.sin(c * 2.2) * .018 - Math.sin(this.drop * Math.PI) * .12, a.z + Math.cos(c * .28) * .1); b.rotation.set(Math.sin(c * 1.7) * .05, .5 + c * .12, Math.cos(c * 1.3) * .05); } else { b.position.set(a.x + .5, a.y + .23, a.z + .5); b.rotation.set(0, .5, 0); } }
    const sig = this.goals().map(q => q.n).join() + this.track; if (sig !== this.sig) { this.sig = sig; g.ui.objective(this); } if (!this.over && this.goals().every(q => q.n >= q.of)) { this.over = true; g.audio.quest(); g.after(5, () => { g.ui.objective(this); g.ui.toast(t(W.done), t(W.home), 6000); }); }
    const close = L => L.map(q => ({ x: q.x, z: q.z, foe: q.foe, d: Math.hypot(q.x - p.x, q.z - p.z) })).sort((a, b) => a.d - b.d)[0], open = this.goals().filter(q => q.n < q.of);
    if (!open.some(q => q.k === this.track)) this.track = open.map(q => ({ k: q.k, d: (close(this.places(q.k))?.d ?? 1e9) * (q.k === 'camp' ? 3 : 1) })).sort((a, b) => a.d - b.d)[0]?.k; this.marker = close(this.places(this.track)) ?? null;
  }
}
void SUN_DIR;
