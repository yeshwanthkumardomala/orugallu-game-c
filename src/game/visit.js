// A walk through Warangal Fort as Rudrama Devi: no fighting yet, four gates to find, the wall to climb. Stands in for Mission.
import * as THREE from 'three';
import { Mission } from './mission.js';
import { Npc } from './npc.js';
import { TORANAS } from '../world/fort.js';
import { t, MUSIC_CARD } from './content.js';
import { Band } from './band.js';
import { Arena } from './arena.js';
import { people, chatter, crowd, STREET } from './folk.js';
import { TANK, LOTS } from '../world/plan.js';
import { SUN_DIR } from '../world/materials.js';

const c = (id, kind, en, te, ben, bte) => ({ id, kind, title: { en, te }, body: { en: ben, te: bte } });
const CODEX = [
  MUSIC_CARD,
  c('t_n', 'Record', 'Kala Toranam', 'కళా తోరణం', 'Four matching gates once led to the Shiva temple at the centre of the fort. Four pillars carry each one, and it stands almost ten metres high.', 'కోట నడిబొడ్డున ఉన్న శివాలయానికి నాలుగు ఒకేలాంటి తోరణాలు దారి చూపేవి. ఒక్కోటి నాలుగు స్తంభాలపై దాదాపు పది మీటర్ల ఎత్తున నిలిచింది.'),
  c('t_e', 'Record', 'The geese', 'హంసలు', 'A goose stands on each end of the beam, its tail curling into leaves. The two face each other across the gate.', 'దూలం రెండు చివరలా ఒక్కో హంస నిలిచింది. వాటి తోకలు ఆకుల్లా మెలి తిరిగాయి. రెండూ ఎదురెదురుగా చూస్తాయి.'),
  c('t_s', 'Record', 'Beasts with leafy tails', 'ఆకుల తోక మృగాలు', 'Between the small towers a beast rears toward the middle, and its tail breaks into a spray of leaves. Lions climb the curved brackets below.', 'చిన్న శిఖరాల మధ్య ఒక మృగం ముందుకాళ్లు ఎత్తి నిలిచింది. దాని తోక ఆకుల గుత్తిగా విచ్చుకుంది. కింది వంపు బోదెలపై సింహాలు ఉన్నాయి.'),
  c('t_w', 'Record', 'Garlands and lotus buds', 'దండలు, తామర మొగ్గలు', 'Strings of beads hang on every pillar, and seven lotus buds hang under the beam. The gates show no god, only good fortune.', 'ప్రతి స్తంభం మీద పూసల దండలు వేలాడతాయి. దూలం కింద ఏడు తామర మొగ్గలు ఉన్నాయి. ఈ తోరణాలపై దేవతా రూపాలు లేవు, శుభ చిహ్నాలే ఉన్నాయి.'),
  c('wall', 'Record', 'The stone wall', 'రాతి కోట', 'Ganapatideva began this granite ring and Rudrama Devi raised it higher. The blocks are fitted together without mortar, with bastions that push out to the moat.', 'గణపతిదేవుడు ఈ రాతి కోటను మొదలుపెట్టాడు, రుద్రమదేవి మరింత ఎత్తు పెంచింది. సున్నం లేకుండా రాళ్లను అమర్చారు. బురుజులు అగడ్త వైపు ముందుకు వచ్చి ఉంటాయి.'),
  c('rock', 'Record', 'Ekashila, the single rock', 'ఏకశిల', 'Orugallu means one stone, and Ekashila says the same in Sanskrit. The rock stands beside a tank in the southern part of the fort. These steps and the shrine on top are our reconstruction.', 'ఓరుగల్లు అంటే ఒకే రాయి. ఏకశిల అన్నా అదే అర్థం. కోట దక్షిణ భాగంలో ఒక చెరువు పక్కన ఈ శిల ఉంది. ఈ మెట్లు, పైన గుడి మా ఊహా పునర్నిర్మాణం.'),
  c('house', 'Invented', 'A house round a courtyard', 'మండువా ఇల్లు', 'Rooms open on a small court that lets in light and rain, as in old Telugu village houses. No town house of the Kakatiya age survives, so this plan is taken from later tradition.', 'చిన్న నడిమి వాకిలి చుట్టూ గదులు ఉంటాయి. వెలుగు, వాన అందులోకి వస్తాయి. కాకతీయుల నాటి ఇల్లు ఏదీ మిగలలేదు, కాబట్టి తరువాతి కాలపు సంప్రదాయం నుండి ఈ నమూనా తీసుకున్నాం.'),
  c('moat', 'Record', 'The moat', 'అగడ్త', 'A ring of water about forty-six metres wide lay outside the wall. This crossing and the gate behind you are a reconstruction.', 'కోట బయట సుమారు నలభై ఆరు మీటర్ల వెడల్పు అగడ్త ఉండేది. ఈ వంతెన, మీ వెనుక ఉన్న ద్వారం మా ఊహా పునర్నిర్మాణం.'),
  c('linga', 'Reading', 'Svayambhu Shiva', 'స్వయంభూ శివుడు', 'The temple at the centre of the fort is in ruins today. The building you see is borrowed from the same dynasty’s Thousand Pillar Temple until its own plan can be drawn.', 'కోట మధ్యలోని ఆలయం నేడు శిథిలావస్థలో ఉంది. మీరు చూస్తున్న కట్టడం అదే వంశం వారి వేయి స్తంభాల గుడి నమూనా. అసలు ప్రణాళిక సిద్ధమయ్యే వరకు ఇది ఇక్కడ నిలుస్తుంది.'),
  c('rudrama', 'Record', 'Rudrama Devi', 'రుద్రమదేవి', 'She ruled the Kakatiya kingdom from the early 1260s under a king’s name, Rudradeva Maharaja, and wore a king’s dress.', 'ఆమె 1260ల మొదట్లో రుద్రదేవ మహారాజు అనే పేరుతో కాకతీయ రాజ్యాన్ని పాలించింది. రాజు వేషంలోనే సభలో కూర్చునేది.'),
];
const W = { title: { en: 'Explore the city of Orugallu', te: 'ఓరుగల్లు నగరాన్ని చుట్టి చూడు' }, rock: { en: 'Climb the single rock, Ekashila', te: 'ఏకశిల ఎక్కు' }, home: { en: 'Step inside a courtyard house', te: 'మండువా ఇంట్లోకి వెళ్లు' }, well: { en: 'Find a well', te: 'బావిని కనుగొను' }, gates: { en: 'Toranas seen', te: 'చూసిన తోరణాలు' }, wall: { en: 'Climb the west wall', te: 'పడమటి కోట గోడ ఎక్కు' }, pray: { en: 'Stand before Shiva', te: 'శివుని దర్శించు' }, look: { en: 'Study the carving', te: 'శిల్పాన్ని పరిశీలించు' }, done: { en: 'You have seen the heart of Orugallu', te: 'ఓరుగల్లు హృదయాన్ని చూశావు' }, tip: { en: 'You are Rudrama Devi. The street west leads to the great wall. V: her eyes. P: free camera.', te: 'నీవు రుద్రమదేవివి. పడమటి వీధి కోట గోడకు దారి తీస్తుంది. V: ఆమె కళ్ళ వెంట చూపు. P: స్వేచ్ఛా కెమెరా.' } };
const V = (x, y, z) => new THREE.Vector3(x, y, z), ease = k => k * k * (3 - 2 * k);

export class Visit {
  constructor(game) {
    Object.assign(this, { g: game, i: 1, id: 'visit', npc: {}, found: new Set(), codex: new Set(), lit: new Set(), stats: { time: 0, kills: 0, parries: 0 }, choices: {}, points: 0, marker: null, codexList: CODEX, steps: [{ id: 'gate' }, { id: 'visit' }, { id: 'end' }] });
    this.#people(); people(this, STREET); crowd(this); chatter(this); this.band = new Band(this, -113, 9, 2.7); const I = game.interact, w = game.world;
    w.lamps.forEach((l, i) => I.add({ x: l.x, z: l.z, r: 1.5, label: () => t('light'), on: () => !this.lit.has(i), fn: () => game.player.act('pickup', .8, () => { this.lit.add(i); w.lightLamp(i); game.audio.bell(l, 1.2, .12); }) }));
    for (const a of w.altars) I.add({ x: a.eye[0], z: a.eye[1], r: 1.6, label: () => t('pray'), on: () => game.player.pos.y > 1.7, fn: () => { Mission.prototype.darshan.call(this, a); this.prayed = true; } });
    for (const q of TORANAS) I.add({ x: q.x, z: q.z, r: 5, label: () => t(W.look), on: () => true, fn: () => this.#study(q) });
  }
  #people() {
    const g = this.g, add = (id, o, x, z, y, clip, up) => { const n = this.npc[id] = new Npc(g, id, o, x, z, y, clip); if (up) { n.pos.y = up; n.body.y0 = up; n.body.y1 = up + 2; } return n; }, S = { model: 'soldier', weapon: 'spear' };
    const L = [[S, -248.6, -3.6, -1.57, 'idle'], [S, -248.6, 3.6, -1.57, 'idle2'], [S, -70, -4.6, -1.57, 'idle'], [S, -70, 4.6, -1.57, 'idle2'], [{ model: 'elder', tint: { dhoti: 0xd8c08a, shawl: 0xb0561c } }, -8.6, 3.2, 1.57, 'pray'], [{ model: 'woman2', tint: { pallu: 0x2b5a4a, blouse: 0x5a1a22 } }, -100, 7.6, Math.PI, 'talk2'], [{ model: 'woman', tint: { pallu: 0x2e4a7a, blouse: 0x7a4a16 } }, -101.4, 3.6, .2, 'idle'], [{ model: 'elder' }, -46, -19, 2.4, 'carve'], [{ model: 'youth', tint: { dhoti: 0x8a7a5c } }, -127.6, -7.4, 0, 'idle2'],
      [{ model: 'woman', tint: { pallu: 0x7a1c22 } }, -128.4, -3.8, Math.PI, 'talk2'], [{ model: 'woman2', tint: { pallu: 0x245068 } }, -176, 7.4, Math.PI, 'idle'], [{ model: 'elder', tint: { shawl: 0x6a5a2a } }, -203, 33, -2, 'idle2'], [{ model: 'youth' }, -152, 18, 2.6, 'idle'], [S, 71, -4.6, 1.57, 'idle'], [S, 71, 4.6, 1.57, 'idle2'], [{ model: 'woman', tint: { dhoti: 0x9a2a1c, pallu: 0xc08a2a, blouse: 0x1f4a3c } }, 0, 66, 0, 'pray'], [{ model: 'bhima', weapon: 'sword' }, -236.5, 8, 1.2, 'idle']];
    L.slice(0, g.world.q.crowd + 5).forEach(([o, x, z, y, k], i) => { const n = add('p' + i, { ...o }, x, z, y, k); n.follow = o.model !== 'soldier' && k !== 'carve'; if (k === 'carve') n.turns = false; });
    [[-244.6, -10], [-244.6, 12], [-251, 17], [-244.6, 62], [-244.6, -66]].forEach(([x, z], i) => add('w' + i, S, x, z, -1.57, i % 2 ? 'idle' : 'idle2', 7.62));
  }
  /** a slow look along the beam from close by */
  #study(q) {
    const g = this.g, p = g.player, c0 = Math.cos(q.ry), s0 = Math.sin(q.ry), at = (x, y, z) => V(q.x + x * c0 + z * s0, y, q.z - x * s0 + z * c0), side = Math.sign(SUN_DIR.x * s0 + SUN_DIR.z * c0) || 1; g.control = false; document.body.classList.add('darshan');
    const P = [[at(-6.6, 8.4, 5.2 * side), at(-4.6, 8.4, 0)], [at(-2.4, 9.1, 4.4 * side), at(-2.2, 8.7, 0)], [at(1.6, 8.6, 4.6 * side), at(1.2, 8.4, 0)], [at(5.4, 7.3, 5.0 * side), at(4.8, 7.4, 0)], [at(4.2, 3.6, 9.5 * side), at(1.4, 5.8, 0)]], A = new THREE.CatmullRomCurve3(P.map(a => a[0])), B = new THREE.CatmullRomCurve3(P.map(a => a[1])), b = V(0, 0, 0);
    g.view.play(14, (cam, k) => { k = ease(k); A.getPoint(k, cam.position); cam.lookAt(B.getPoint(k, b)); if (cam.fov !== 40) { cam.fov = 40; cam.updateProjectionMatrix(); } }, () => { document.body.classList.remove('darshan'); g.control = true; cam55(g); g.view.snap(g.view.yaw); });
  }
  learn(id) { if (this.codex.has(id)) return; const q = CODEX.find(o => o.id === id); if (!q) return; this.codex.add(id); this.g.audio.bell(null, 1.1, .12); this.g.ui.discover(q); }
  earn() {} train() {} yielded() {} strikeStone() {} pack() { return {}; }
  wander() { const g = this.g; this.arena ??= new Arena(this, -52, -18, 1.57); g.world.lamps.forEach((l, k) => { this.lit.add(k); g.world.lightLamp(k); }); g.player.place(-93, 0, Math.PI / 2); g.view.snap(-Math.PI / 2); g.ui.objective(this); g.ui.tip(t(W.tip), 10); g.after(12, () => this.learn('rudrama')); }
  begin() { this.wander(); }
  restart() { this.g.player.hp = 100; this.wander(); }
  get objective() { return this.over ? W.done : W.title; }
  subs() { const n = TORANAS.filter(q => this.codex.has(q.id)).length; return [{ k: 'g', n, of: 4, label: t(W.gates) }, { k: 'w', n: +this.codex.has('wall'), of: 1, label: t(W.wall) }, { k: 'p', n: +!!this.prayed, of: 1, label: t(W.pray) }, { k: 'r', n: +this.codex.has('rock'), of: 1, label: t(W.rock) }, { k: 'h', n: +this.codex.has('house'), of: 1, label: t(W.home) }]; }
  update(dt) {
    this.stats.time += dt; this.band.update(); this.arena?.update(); for (const n of Object.values(this.npc)) n.update(dt); const p = this.g.player.pos, was = this.sig;
    for (const q of TORANAS) if (Math.hypot(p.x - q.x, p.z - q.z) < 11) this.learn(q.id);
    if (p.x < -236 && p.x > -262 && p.y > 6.5) this.learn('wall'); if (p.x < -262) this.learn('moat'); if (Math.hypot(p.x - TANK.x, p.z - TANK.z) < 5 && p.y > 9) this.learn('rock'); const L = LOTS.find(l => l.k === 'court' && Math.abs(p.x - l.x) < 5 && Math.abs(p.z - l.z) < 5); if (L) this.learn('house');
    this.sig = this.subs().map(s => s.n).join(); if (this.sig !== was) this.g.ui.objective(this);
    if (!this.over && this.subs().every(s => s.n >= s.of)) { this.over = true; this.g.audio.quest(); this.g.after(6, () => { this.g.ui.objective(this); this.g.ui.toast(t(W.done), '', 6000); }); }
    const next = TORANAS.filter(q => !this.codex.has(q.id)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; this.marker = next ? { x: next.x, z: next.z, y: 0 } : !this.codex.has('wall') ? { x: -238.5, z: 29, y: 0 } : !this.prayed ? { x: -8, z: 0, y: 2 } : !this.codex.has('rock') ? { x: TANK.x, z: TANK.z + 34, y: 0 } : !this.codex.has('house') ? LOTS.filter(l => l.k === 'court').map(l => ({ x: l.x, z: l.z, y: 0 })).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0] : null;
  }
}
function cam55(g) { const c1 = g.view.camera; c1.fov = 55; c1.updateProjectionMatrix(); }
