// The city half of the map and everything that can be done there: gates to find, the wall and the rock to climb, a goddess by her lake, and the robber camps.
import * as THREE from 'three';
import { Npc } from './npc.js';
import { TORANAS } from '../world/fort.js';
import { t } from './content.js';
import { Band } from './band.js';
import { Camps } from './camps.js';
import { WATER_WORDS } from './water.js';
import { people, crowd, STREET } from './folk.js';
import { TANK, LOTS, O, LAKE, BHADRA, CAMPS, HILLS, SIDDHA, MATTE } from '../world/plan.js';
import { SUN_DIR } from '../world/materials.js';

const c = (id, kind, en, te, ben, bte) => ({ id, kind, title: { en, te }, body: { en: ben, te: bte } });
export const CITY_CODEX = [
  c('t_n', 'Record', 'Kala Toranam', 'కళా తోరణం', 'Four matching gates once led to the Shiva temple at the centre of the fort. Four pillars carry each one, and it stands almost ten metres high.', 'కోట నడిబొడ్డున ఉన్న శివాలయానికి నాలుగు ఒకేలాంటి తోరణాలు దారి చూపేవి. ఒక్కోటి నాలుగు స్తంభాలపై దాదాపు పది మీటర్ల ఎత్తున నిలిచింది.'),
  c('t_e', 'Record', 'The geese', 'హంసలు', 'A goose stands on each end of the beam, its tail curling into leaves. The two face each other across the gate.', 'దూలం రెండు చివరలా ఒక్కో హంస నిలిచింది. వాటి తోకలు ఆకుల్లా మెలి తిరిగాయి. రెండూ ఎదురెదురుగా చూస్తాయి.'),
  c('t_s', 'Record', 'Beasts with leafy tails', 'ఆకుల తోక మృగాలు', 'Between the small towers a beast rears toward the middle, and its tail breaks into a spray of leaves. Lions climb the curved brackets below.', 'చిన్న శిఖరాల మధ్య ఒక మృగం ముందుకాళ్లు ఎత్తి నిలిచింది. దాని తోక ఆకుల గుత్తిగా విచ్చుకుంది. కింది వంపు బోదెలపై సింహాలు ఉన్నాయి.'),
  c('t_w', 'Record', 'Garlands and lotus buds', 'దండలు, తామర మొగ్గలు', 'Strings of beads hang on every pillar, and seven lotus buds hang under the beam. The gates show no god, only good fortune.', 'ప్రతి స్తంభం మీద పూసల దండలు వేలాడతాయి. దూలం కింద ఏడు తామర మొగ్గలు ఉన్నాయి. ఈ తోరణాలపై దేవతా రూపాలు లేవు, శుభ చిహ్నాలే ఉన్నాయి.'),
  c('wall', 'Record', 'The stone wall', 'రాతి కోట', 'Ganapatideva began this granite ring and Rudrama Devi raised it higher. The blocks are fitted together without mortar, with bastions that push out to the moat.', 'గణపతిదేవుడు ఈ రాతి కోటను మొదలుపెట్టాడు, రుద్రమదేవి మరింత ఎత్తు పెంచింది. సున్నం లేకుండా రాళ్లను అమర్చారు. బురుజులు అగడ్త వైపు ముందుకు వచ్చి ఉంటాయి.'),
  c('rock', 'Record', 'Ekashila, the single rock', 'ఏకశిల', 'Orugallu means one stone, and Ekashila says the same in Sanskrit. The rock stands beside a tank in the southern part of the fort. These steps and the shrine on top are our reconstruction.', 'ఓరుగల్లు అంటే ఒకే రాయి. ఏకశిల అన్నా అదే అర్థం. కోట దక్షిణ భాగంలో ఒక చెరువు పక్కన ఈ శిల ఉంది. ఈ మెట్లు, పైన గుడి మా ఊహా పునర్నిర్మాణం.'),
  c('house', 'Invented', 'A house round a courtyard', 'మండువా ఇల్లు', 'Rooms open on a small court that lets in light and rain, as in old Telugu village houses. No town house of the Kakatiya age survives, so this plan is taken from later tradition.', 'చిన్న నడిమి వాకిలి చుట్టూ గదులు ఉంటాయి. వెలుగు, వాన అందులోకి వస్తాయి. కాకతీయుల నాటి ఇల్లు ఏదీ మిగలలేదు, కాబట్టి తరువాతి కాలపు సంప్రదాయం నుండి ఈ నమూనా తీసుకున్నాం.'),
  c('moat', 'Record', 'The moat', 'అగడ్త', 'A ring of water about forty-six metres wide lay outside the wall. This crossing and the gate behind you are a reconstruction.', 'కోట బయట సుమారు నలభై ఆరు మీటర్ల వెడల్పు అగడ్త ఉండేది. ఈ వంతెన, మీ వెనుక ఉన్న ద్వారం మా ఊహా పునర్నిర్మాణం.'),
  c('svayambhu', 'Reading', 'Svayambhu Shiva', 'స్వయంభూ శివుడు', 'The temple at the centre of the fort is in ruins today. The building you see is borrowed from the same dynasty’s Thousand Pillar Temple until its own plan can be drawn.', 'కోట మధ్యలోని ఆలయం నేడు శిథిలావస్థలో ఉంది. మీరు చూస్తున్న కట్టడం అదే వంశం వారి వేయి స్తంభాల గుడి నమూనా. అసలు ప్రణాళిక సిద్ధమయ్యే వరకు ఇది ఇక్కడ నిలుస్తుంది.'),
  c('rudrama', 'Record', 'Rudrama Devi', 'రుద్రమదేవి', 'She ruled the Kakatiya kingdom from the early 1260s under a king’s name, Rudradeva Maharaja, and wore a king’s dress.', 'ఆమె 1260ల మొదట్లో రుద్రదేవ మహారాజు అనే పేరుతో కాకతీయ రాజ్యాన్ని పాలించింది. రాజు వేషంలోనే సభలో కూర్చునేది.'),
  c('festival', 'Reading', 'Lamps and flowers', 'దీపాలు, పూలు', 'Women of Telangana still circle a mound of flowers at Bathukamma, and rows of lamps are lit in the month of Karthika. How old Bathukamma is, nobody can say for sure. We show it here to honour the living festival.', 'తెలంగాణ ఆడబిడ్డలు నేటికీ బతుకమ్మ చుట్టూ ఆడిపాడతారు. కార్తీక మాసంలో దీపాల వరుసలు వెలిగిస్తారు. బతుకమ్మ ఎంత పాతదో ఎవరూ కచ్చితంగా చెప్పలేరు. నేటి పండుగ మీద గౌరవంతో ఇక్కడ చూపించాం.'),
  c('reign_real', 'Record', 'King Rudradeva, a queen', 'రుద్రదేవ మహారాజు, ఒక రాణి', 'Rudrama Devi was co-ruler from about 1260 and ruled alone by 1263. Loyal chiefs such as Prasaditya stood by her when others rebelled. She added a hall to the Svayambhu temple, and a warrior on a lion was found in its ruins.', 'రుద్రమదేవి దాదాపు 1260 నుంచి తండ్రితో కలిసి, 1263 నాటికి ఒంటరిగా పాలించింది. కొందరు తిరగబడినప్పుడు ప్రసాదిత్యుడి వంటి నాయకులు ఆమెకు అండగా నిలిచారు. స్వయంభూ ఆలయానికి మండపం కట్టించింది. దాని శిథిలాల్లో సింహం మీది వీరనారి శిల్పం దొరికింది.'),
  c('reign_made', 'Invented', 'What we made up', 'మేము కల్పించినవి', 'The night of the spies, the letter, the cut wheel, the duel and all the words are ours. The war with Mahadeva of Devagiri is real, but his records and the later Telugu chronicle tell its end differently.', 'గూఢచారుల రాత్రి, ఉత్తరం, కోసిన చక్రం, ద్వంద్వ యుద్ధం, మాటలన్నీ మా కల్పన. దేవగిరి మహాదేవుడితో యుద్ధం నిజం. కానీ దాని ముగింపును అతని రికార్డులు ఒకలా, తర్వాతి తెలుగు చరిత్ర కథనం మరోలా చెబుతాయి.'),
  c('water', 'Record', 'Water', 'నీళ్లు', 'Tanks, wells and canals kept Kakatiya villages alive through the dry months. Inscriptions praise the digging of a tank as one of the greatest gifts.', 'ఎండాకాలంలో చెరువులు, బావులు, కాలువలే కాకతీయుల ఊళ్లను బతికించాయి. చెరువు తవ్వించడం గొప్ప దానాల్లో ఒకటని శాసనాలు కొనియాడతాయి.'),
  c('elephant', 'Record', 'Elephants', 'ఏనుగులు', 'Elephants carried kings and broke enemy lines, and they march in carved rows along Kakatiya temple platforms. The cloth and bells here are our design.', 'ఏనుగులు రాజులను మోసేవి, శత్రు సేనను చీల్చేవి. కాకతీయ ఆలయాల పీఠాల మీద ఏనుగుల వరుసలు చెక్కి ఉంటాయి. ఇక్కడి వస్త్రం, గంటలు మా రూపకల్పన.'),
  c('dog', 'Invented', 'A friend', 'ఒక నేస్తం', 'The village dog will follow you for a while and bark when enemies are near.', 'ఊరి కుక్క కాసేపు నీ వెంటే వస్తుంది. శత్రువులు దగ్గరుంటే మొరుగుతుంది.'),
  c('padmakshi', 'Record', 'Padmakshi Gutta', 'పద్మాక్షి గుట్ట', 'A Kannada inscription of 1117 records a Jain shrine on this hill, founded by Mailama, a minister’s wife. The goddess Padmakshi is worshipped here today. The black four-sided pillar is called Annakonda. The small shrine you see is our reconstruction.', '1117 నాటి కన్నడ శాసనం ఈ గుట్ట మీద మంత్రి భార్య మైలమ కట్టించిన జైన ఆలయాన్ని చెబుతుంది. నేడు ఇక్కడ పద్మాక్షి అమ్మవారిని కొలుస్తారు. నాలుగు ముఖాల నల్లరాతి స్తంభాన్ని అన్నకొండ అంటారు. ఈ చిన్న గుడి మా ఊహా పునర్నిర్మాణం.'),
  c('siddhesvara', 'Reading', 'Siddhesvara Temple', 'సిద్ధేశ్వరాలయం', 'It stands inside the first Kakatiya fort. No dated inscription is known for it; historians place it in the eleventh century by its style. The mud banks nearby joined the hills into that fort, and their exact line here is our guess.', 'ఇది కాకతీయుల తొలి కోట లోపల ఉంది. దీనికి కాలం చెప్పే శాసనం దొరకలేదు; శైలిని బట్టి పదకొండవ శతాబ్దం అంటారు. దగ్గర్లోని మట్టి కట్టలు గుట్టలను కలిపి కోటగా చేశాయి. ఇక్కడ వాటి వరుస మా అంచనా.'),
  c('aggalayya', 'Record', 'Aggalayya Gutta', 'అగ్గలయ్య గుట్ట', 'Jain teachers are carved into the rock of this hill, one of them about nine metres tall. The game does not show the carvings yet.', 'ఈ గుట్ట రాతి మీద జైన తీర్థంకరుల శిల్పాలు ఉన్నాయి. వాటిలో ఒకటి సుమారు తొమ్మిది మీటర్ల ఎత్తు. ఆ శిల్పాలు ఆటలో ఇంకా లేవు.'),
  c('nakkala', 'Reading', 'Nakkalagutta', 'నక్కలగుట్ట', 'The name is known today as a part of Hanamkonda. We found no Kakatiya record that names this hill, so only the hill itself is shown.', 'నేడు ఇది హనుమకొండలోని ఒక ప్రాంతం పేరు. ఈ గుట్టను పేర్కొన్న కాకతీయ శాసనం మాకు దొరకలేదు. అందుకే గుట్టను మాత్రమే చూపించాం.'),
  c('mattewada', 'Record', 'Mattewada', 'మట్టెవాడ', 'Small temples stood on both sides of the road from Anumakonda to Orugallu. A pillar found here carries an inscription of Ganapatideva, probably of 1228.', 'అనుమకొండ నుండి ఓరుగల్లు వెళ్లే దారికి రెండు వైపులా చిన్న గుళ్లు ఉండేవి. ఇక్కడ దొరికిన స్తంభం మీద గణపతిదేవుని శాసనం ఉంది, బహుశా 1228 నాటిది.'),
  c('ursu', 'Record', 'Ursu Gutta', 'ఉర్సు గుట్ట', 'A Sanskrit poem of sixty-two verses is cut into a dressed boulder on this hill, in three panels facing east. The lettering is of about the thirteenth century.', 'ఈ గుట్ట మీద చెక్కి నునుపు చేసిన బండపై అరవై రెండు శ్లోకాల సంస్కృత కావ్యం ఉంది. తూర్పు ముఖంగా మూడు భాగాల్లో చెక్కారు. లిపి సుమారు పదమూడవ శతాబ్దం నాటిది.'),
  c('lake', 'Record', 'Bhadrakali lake', 'భద్రకాళి చెరువు', 'Tradition gives this lake to Ganapatideva. The Kakatiyas were great builders of tanks, which stored the rains for their rice fields.', 'ఈ చెరువును గణపతిదేవుడు తవ్వించాడని చెబుతారు. కాకతీయులు ఎన్నో చెరువులు తవ్వించి, వాన నీటిని వరి పొలాలకు నిలిపారు.'),
  c('bhadra', 'Reading', 'Bhadrakali', 'భద్రకాళి', 'Tradition says a Chalukya king first raised a temple to the goddess here in the seventh century, and that the Kakatiyas took her as their own. The temple seen today was renewed in 1950, so this small shrine is our reconstruction.', 'ఏడవ శతాబ్దంలో చాళుక్య రాజు ఇక్కడ అమ్మవారి గుడి కట్టించాడని, కాకతీయులు ఆమెను తమ కులదేవతగా కొలిచారని చెబుతారు. నేటి ఆలయాన్ని 1950లో పునరుద్ధరించారు. కాబట్టి ఈ చిన్న గుడి మా ఊహా పునర్నిర్మాణం.'),
];
const W = { title: { en: 'Explore the city of Orugallu', te: 'ఓరుగల్లు నగరాన్ని చుట్టి చూడు' }, rock: { en: 'Climb the single rock, Ekashila', te: 'ఏకశిల ఎక్కు' }, home: { en: 'Step inside a courtyard house', te: 'మండువా ఇంట్లోకి వెళ్లు' }, well: { en: 'Find a well', te: 'బావిని కనుగొను' }, gates: { en: 'Toranas seen', te: 'చూసిన తోరణాలు' }, wall: { en: 'Climb the west wall', te: 'పడమటి కోట గోడ ఎక్కు' }, pray: { en: 'Stand before Shiva', te: 'శివుని దర్శించు' }, look: { en: 'Study the carving', te: 'శిల్పాన్ని పరిశీలించు' }, old: { en: 'Old places found', te: 'కనుగొన్న పాత స్థలాలు' }, camps: { en: 'Robber camps cleared', te: 'తొలగించిన దొంగల శిబిరాలు' }, lake: { en: 'Find Bhadrakali by her lake', te: 'చెరువు గట్టున భద్రకాళిని దర్శించు' }, ages: { en: 'This map joins two ages. The Thousand Pillar Temple is of 1163; the stone city was raised after 1199. Directions are true, and distances are one fifth of the real ones.', te: 'ఈ పటం రెండు కాలాలను కలుపుతుంది. వేయి స్తంభాల గుడి 1163 నాటిది; రాతి కోట 1199 తర్వాత కట్టినది. దిక్కులు నిజమైనవే; దూరాలు నిజమైన వాటిలో ఐదో వంతు.' }, done: { en: 'You have seen the heart of Orugallu', te: 'ఓరుగల్లు హృదయాన్ని చూశావు' }, tip: { touch: { en: 'You are Rudrama Devi. The street west leads to the great wall.', te: 'నీవు రుద్రమదేవివి. పడమటి వీధి కోట గోడకు దారి తీస్తుంది.' }, en: 'You are Rudrama Devi. The street west leads to the great wall. V: her eyes. P: free camera.', te: 'నీవు రుద్రమదేవివి. పడమటి వీధి కోట గోడకు దారి తీస్తుంది. V: ఆమె కళ్ళ వెంట చూపు. P: స్వేచ్ఛా కెమెరా.' } };
const V = (x, y, z) => new THREE.Vector3(x, y, z), ease = k => k * k * (3 - 2 * k);

const OLD = [...HILLS.map(q => ({ id: q.id, x: q.x, z: q.z })), { id: 'siddhesvara', x: SIDDHA.x, z: SIDDHA.z + 4 }, { id: 'mattewada', x: MATTE.x, z: MATTE.z }];
const near = (p, L) => L.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];

export class City {
  constructor(m) {
    const g = this.g = m.g, I = g.interact, w = g.world; this.m = m; this.#people(); people(m, STREET.map(([a, b, v, x, L]) => [a, b, v, x, L.map(([px, pz, ...r]) => [px + O.x, pz + O.z, ...r])]), 'street'); crowd(m); this.band = new Band(m, O.x - 113, O.z + 9, 2.7, 'city_'); this.camps = new Camps(m);
    w.lamps2.forEach((l, i) => w.lightLamp2(i));
    for (const a of w.altars2) I.add({ x: a.eye[0], z: a.eye[1], r: 1.6, label: () => t('pray'), on: () => !g.inCombat && g.player.pos.y > 1.7, fn: () => m.darshan(a) });
    for (const q of TORANAS) I.add({ x: q.x, z: q.z, r: 5, label: () => t(W.look), on: () => !g.inCombat, fn: () => this.study(q) });
    I.add({ x: BHADRA.x, z: BHADRA.z + 2.6, r: 2.4, label: () => t('pray'), on: () => !g.inCombat, fn: () => { const p = g.player; p.yaw = p.aim = Math.PI; g.audio.bell({ x: BHADRA.x, z: BHADRA.z }, .9, .35); p.act('namaste', 4.6, () => m.learn('bhadra')); } });
  }
  #people() {
    const g = this.g, q = g.world.q.crowd, add = (id, o, x, z, y, clip, up) => { const n = this.m.npc[id] = new Npc(g, id, o, x, z, y, clip); if (up) { n.pos.y = up; n.body.y0 = up; n.body.y1 = up + 2; } return n; }, S = { model: 'soldier', weapon: 'spear' };
    const L = [[S, -248.6, -3.6, -1.57, 'idle'], [S, -248.6, 3.6, -1.57, 'idle2'], [S, -70, -4.6, -1.57, 'idle'], [S, -70, 4.6, -1.57, 'idle2'], [{ model: 'elder', tint: { dhoti: 0xd8c08a, shawl: 0xb0561c } }, -8.6, 3.2, 1.57, 'pray'], [{ model: 'woman2', tint: { pallu: 0x2b5a4a, blouse: 0x5a1a22 } }, -100, 7.6, Math.PI, 'talk2'], [{ model: 'woman', tint: { pallu: 0x2e4a7a, blouse: 0x7a4a16 } }, -101.4, 3.6, .2, 'idle'], [{ model: 'elder' }, -46, -19, 2.4, 'carve'], [{ model: 'youth', tint: { dhoti: 0x8a7a5c } }, -127.6, -7.4, 0, 'idle2'],
      [{ model: 'woman', tint: { pallu: 0x7a1c22 } }, -128.4, -3.8, Math.PI, 'talk2'], [{ model: 'woman2', tint: { pallu: 0x245068 } }, -176, 7.4, Math.PI, 'idle'], [{ model: 'elder', tint: { shawl: 0x6a5a2a } }, -203, 33, -2, 'idle2'], [{ model: 'youth' }, -152, 18, 2.6, 'idle'], [S, 71, -4.6, 1.57, 'idle'], [S, 71, 4.6, 1.57, 'idle2'], [{ model: 'woman', tint: { dhoti: 0x9a2a1c, pallu: 0xc08a2a, blouse: 0x1f4a3c } }, 0, 66, 0, 'pray'], [{ model: 'bhima', weapon: 'sword' }, -236.5, 8, 1.2, 'idle']];
    L.slice(0, q + 5).forEach(([o, x, z, y, k], i) => { const n = add('p' + i, { ...o }, x + O.x, z + O.z, y, k); n.follow = o.model !== 'soldier' && k !== 'carve'; if (k === 'carve') n.turns = false; });
    [[-244.6, -10], [-244.6, 12], [-251, 17], [-244.6, 62], [-244.6, -66]].forEach(([x, z], i) => add('w' + i, S, x + O.x, z + O.z, -1.57, i % 2 ? 'idle' : 'idle2', 7.62));
  }
  /** a slow look along the beam from close by */
  study(q) {
    const g = this.g, p = g.player, c0 = Math.cos(q.ry), s0 = Math.sin(q.ry), at = (x, y, z) => V(q.x + x * c0 + z * s0, y, q.z - x * s0 + z * c0), side = Math.sign(SUN_DIR.x * s0 + SUN_DIR.z * c0) || 1; g.control = false; document.body.classList.add('darshan');
    const P = [[at(-6.6, 8.4, 5.2 * side), at(-4.6, 8.4, 0)], [at(-2.4, 9.1, 4.4 * side), at(-2.2, 8.7, 0)], [at(1.6, 8.6, 4.6 * side), at(1.2, 8.4, 0)], [at(5.4, 7.3, 5.0 * side), at(4.8, 7.4, 0)], [at(4.2, 3.6, 9.5 * side), at(1.4, 5.8, 0)]], A = new THREE.CatmullRomCurve3(P.map(a => a[0])), B = new THREE.CatmullRomCurve3(P.map(a => a[1])), b = V(0, 0, 0);
    g.view.play(14, (cam, k) => { k = ease(k); A.getPoint(k, cam.position); cam.lookAt(B.getPoint(k, b)); if (cam.fov !== 40) { cam.fov = 40; cam.updateProjectionMatrix(); } }, () => { document.body.classList.remove('darshan'); g.control = true; cam55(g); g.view.snap(g.view.yaw); });
  }
  goals() {
    const c = this.m.codex, n = TORANAS.filter(q => c.has(q.id)).length; return [{ k: 'camps', n: this.camps.done, of: CAMPS.length, label: t(W.camps) }, { k: 'g', n, of: 4, label: t(W.gates) }, { k: 'w', n: +c.has('wall'), of: 1, label: t(W.wall) }, { k: 'p', n: +c.has('svayambhu'), of: 1, label: t(W.pray) }, { k: 'r', n: +c.has('rock'), of: 1, label: t(W.rock) }, { k: 'h', n: +c.has('house'), of: 1, label: t(W.home) }, { k: 'b', n: +c.has('bhadra'), of: 1, label: t(W.lake) }, { k: 'j', n: this.m.water?.count ?? 0, of: 3, label: t(WATER_WORDS.goal) }, { k: 'o', n: OLD.filter(q => c.has(q.id)).length, of: OLD.length, label: t(W.old) }];
  }
  /** where a goal can be met: the places still undone */
  places(k, p) {
    const c = this.m.codex, at = (x, z, y = 0) => ({ x: x + O.x, z: z + O.z, y }), S = this.g.world.terrain;
    switch (k) {
      case 'camps': return this.camps.open.map(q => ({ x: q.x, z: q.z, foe: true })); case 'g': return TORANAS.filter(q => !c.has(q.id)).map(q => ({ x: q.x, z: q.z, y: 0 })); case 'w': return [at(-238.5, 29)]; case 'p': return [at(-8, 0, 2)]; case 'r': return [at(TANK.x, TANK.z + 34)];
      case 'h': { const h = near({ x: p.x - O.x, z: p.z - O.z }, LOTS.filter(l => l.k === 'court').map(l => ({ x: l.x, z: l.z }))); return [at(h.x, h.z)]; } case 'b': return [{ x: BHADRA.x, z: BHADRA.z + 3 }]; case 'o': return OLD.filter(q => !c.has(q.id)).map(q => ({ x: q.x, z: q.z, y: S.surface(q.x, q.z) })); case 'j': return this.m.water?.jars.filter(j => j.n < 3).map(j => ({ x: j.x, z: j.z })) ?? [];
    } return [];
  }
  /** the goal being followed; the player may choose another on the list. Otherwise the nearest peaceful one */
  track(p) {
    const L = this.goals().filter(q => q.n < q.of), old = L.find(q => q.k === this.m.track); if (old && (this.places(old.k, p).length || old.k !== 'camps')) return old.k; let best = null, bd = 1e9;
    for (const q of L) { const t0 = near(p, this.places(q.k, p)); if (!t0) continue; const d = Math.hypot(t0.x - p.x, t0.z - p.z) * (q.k === 'camps' ? 3 : q.k === 'j' ? 1.6 : 1); if (d < bd) { bd = d; best = q.k; } } this.m.track = best; return best;
  }
  next(p) { const k = this.track(p); return k ? near(p, this.places(k, p)) ?? null : null; }
  update(dt) {
    const m = this.m, p = this.g.player.pos, x = p.x - O.x, z = p.z - O.z; this.band.update();
    if (Math.hypot(p.x - LAKE.x, p.z - LAKE.z) < LAKE.r + 14) m.learn('lake'); for (const q of OLD) if (Math.hypot(p.x - q.x, p.z - q.z) < 13) m.learn(q.id);
    if (Math.max(Math.abs(x), Math.abs(z)) < 350) { for (const q of TORANAS) if (Math.hypot(p.x - q.x, p.z - q.z) < 11) m.learn(q.id); if (x < -236 && x > -262 && p.y > 6.5) m.learn('wall'); if (x < -262 && x > -310 && Math.abs(z) < 6) m.learn('moat'); if (Math.hypot(x - TANK.x, z - TANK.z) < 5 && p.y > 9) m.learn('rock'); if (LOTS.some(l => l.k === 'court' && Math.abs(x - l.x) < 5 && Math.abs(z - l.z) < 5)) m.learn('house'); }
    this.camps.update(dt);
  }
}
function cam55(g) { const c1 = g.view.camera; c1.fov = 55; c1.updateProjectionMatrix(); }
export { W as CITY_WORDS };
