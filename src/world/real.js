// Where the Kakatiya places really are. Latitude and longitude are from kakatiya.info, Wikipedia and Mapcarta (read December 2026).
// near: the source itself calls the point approximate. The game map and the drawn map are both made from this one list.
export const PLACES_REAL = [
  { id: 'temple', en: 'Thousand Pillar Temple', te: 'వేయి స్తంభాల గుడి', lat: 18.00376, lon: 79.5747, kind: 'temple', when: '1163' },
  { id: 'aggalayya', en: 'Aggalayya Gutta', te: 'అగ్గలయ్య గుట్ట', lat: 18.0002, lon: 79.5706, kind: 'hill', when: 'undated' },
  { id: 'padmakshi', en: 'Padmakshi Gutta', te: 'పద్మాక్షి గుట్ట', lat: 17.99795, lon: 79.567, kind: 'hill', when: '1117' },
  { id: 'siddhesvara', en: 'Siddhesvara Temple', te: 'సిద్ధేశ్వరాలయం', lat: 17.9958, lon: 79.5729, kind: 'temple', when: '11th century' },
  { id: 'anumakonda', en: 'Anumakonda Fort', te: 'అనుమకొండ కోట', lat: 17.99688, lon: 79.56997, kind: 'fort', when: 'late 11th century', near: true },
  { id: 'bhadrakali', en: 'Bhadrakali Temple', te: 'భద్రకాళి గుడి', lat: 17.99489, lon: 79.58305, kind: 'temple', when: 'undated' },
  { id: 'nakkala', en: 'Nakkalagutta', te: 'నక్కలగుట్ట', lat: 18.0031, lon: 79.55327, kind: 'hill', when: 'no Kakatiya record found' },
  { id: 'mattewada', en: 'Mattewada temples', te: 'మట్టెవాడ గుళ్లు', lat: 17.9775, lon: 79.5955, kind: 'temple', when: '1228', near: true },
  { id: 'stepwell', en: 'Shivanagar stepwell', te: 'శివనగర్ మెట్ల బావి', lat: 17.9689, lon: 79.5997, kind: 'water', when: 'undated', near: true },
  { id: 'ursu', en: 'Ursu Gutta', te: 'ఉర్సు గుట్ట', lat: 17.9642, lon: 79.5819, kind: 'hill', when: '13th century', near: true },
  { id: 'svayambhu', en: 'Svayambhu Temple and four toranas', te: 'స్వయంభూ ఆలయం, నాలుగు తోరణాలు', lat: 17.95632, lon: 79.61541, kind: 'temple', when: '13th century' },
];
export const REGION_REAL = [
  { id: 'temple', en: 'Anumakonda', te: 'అనుమకొండ', lat: 18.00376, lon: 79.5747, kind: 'city', when: 'first capital' },
  { id: 'fort', en: 'Orugallu', te: 'ఓరుగల్లు', lat: 17.95632, lon: 79.61541, kind: 'city', when: 'later capital' },
  { id: 'ramappa', en: 'Ramappa Temple and Lake', te: 'రామప్ప గుడి, చెరువు', lat: 18.25944, lon: 79.9425, kind: 'temple', when: '1213' },
  { id: 'ramappalake', en: 'Ramappa Lake', te: 'రామప్ప చెరువు', lat: 18.2385, lon: 79.9398, kind: 'water', when: '1213' },
  { id: 'laknavaram', en: 'Laknavaram Lake', te: 'లక్నవరం చెరువు', lat: 18.1483, lon: 80.0769, kind: 'water', when: 'Kakatiya period' },
  { id: 'ghanpur', en: 'Ghanpur temples', te: 'ఘనపురం కోట గుళ్లు', lat: 18.31722, lon: 79.87639, kind: 'temple', when: '13th century' },
  { id: 'pakhal', en: 'Pakhal Lake', te: 'పాకాల చెరువు', lat: 17.95, lon: 79.9833, kind: 'water', when: '13th century' },
];
/** the two standing rings of Orugallu, across, and the traced third one (metres) */
export const RINGS = { stone: 1300, earth: 2470, outer: 12200 };
const Z = PLACES_REAL[0], MLAT = 110650, MLON = 111320 * Math.cos(Z.lat * Math.PI / 180);
/** metres east and south of the Thousand Pillar Temple */
export const metres = q => ({ x: (q.lon - Z.lon) * MLON, z: (Z.lat - q.lat) * MLAT });
