// Loads every model and texture once, reports real progress, and works both from a server and from the single-file build.
import * as THREE from 'three';
import { QUEEN } from './place.js';
import { AREA } from '../world/areas.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const MODELS = ['gods', 'gods_lo', 'temple', 'temple_lo', 'namaqualand_boulder_02_lo', 'rock_moss_set_01_lo', 'site', 'weapons', 'flora', 'anims', 'hero', 'soldier', 'soldier_1', 'noble', 'noble_1', 'elder', 'elder_1', 'woman', 'woman_1', 'raider1', 'raider1_1', 'raider2', 'raider2_1', 'champ', 'champ_1', 'bhima', 'bhima_1', 'youth', 'youth_1', 'woman2', 'woman2_1', 'woman3', 'woman3_1', 'mail', 'mail_1', 'levy', 'levy_1', 'trader', 'trader_1',
  'namaqualand_boulder_02', 'rock_moss_set_01', 'stone_fire_pit', 'brass_pot_01', 'brass_pot_02', 'brass_vase_03', 'planter_pot_clay', 'wicker_basket_01', 'wooden_bucket_01', 'dead_tree_trunk'];
MODELS.push('horse', 'elephant', 'dog', 'cow', 'myna', 'peacock'); MODELS.push('fort', 'torana', 'torana_far', ...['h1', 'h2', 'court', 'weave', 'smith', 'potter', 'well', 'grain', 'shrine', 'wall', 'rock', 'camp', 'bhadra'].map(n => 'city_' + n)); if (QUEEN) MODELS.push('rudrama', 'rudrama_1');
const TILES = ['rock_surface', 'red_dirt_mud_01', 'red_laterite_soil_stones', 'grass_ground', 'dry_ground_rocks', 'withered_grass', 'leaves_forest_ground', 'palm_bark', 'weathered_planks', 'thatch_roof_angled', 'clay_plaster', 'brown_leather', 'cotton_jersey', 'trim'];
const SINGLE = ['leaf', 'plants', 'palm', 'sky'];
const LITE = ['site', 'fort', 'torana']; // these have a lighter twin of the same shape
const DATA = ['anims', 'temple', 'site', 'fort', 'torana', 'city']; TILES.push('torana');

if (AREA) { // a far place brings its own temple or lake, and leaves the city at home
  const out = /^(temple|site|fort|torana|city_|gods)/; for (let i = MODELS.length - 1; i >= 0; i--) if (out.test(MODELS[i])) MODELS.splice(i, 1);
  MODELS.push(...AREA.models.flatMap(n => [n, n + '_lo']), 'city_h1', 'city_h2', 'city_court', 'city_camp'); if (AREA.altars.length) MODELS.push('gods', 'gods_lo'); if (AREA.lake) MODELS.push('sluice', 'landing', 'coracle');
  DATA.splice(0, DATA.length, 'anims', 'city', ...AREA.models); TILES.splice(TILES.indexOf('torana'), 1);
}

export async function bytes(path, onBytes) {
  const embedded = globalThis.__ASSETS__?.[path];
  if (embedded) { // single-file build: assets travel inside the page as base64
    const s = atob(embedded), a = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
    onBytes(a.length);
    return a.buffer;
  }
  const r = await fetch((globalThis.__BASE__ ?? '') + 'assets/' + path);
  if (!r.ok) throw new Error(`Could not load ${path} (${r.status})`);
  const b = await r.arrayBuffer();
  onBytes(b.byteLength);
  return b;
}

export class Assets {
  gltf = {}; tex = {}; data = {};
  constructor(q = {}) { this.maxTex = q.tex ?? 0; this.aniso = q.aniso ?? 8; this.lo = q.temple === 'lo'; }

  async load(onProgress) {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    await MeshoptDecoder.ready;
    const spare = new Set(this.lo ? MODELS.filter(n => MODELS.includes(n + '_lo')) : []); // light settings never fetch the finest models
    const jobs = [
      ...DATA.map(n => async () => { this.data[n] = JSON.parse(new TextDecoder().decode(await bytes(`m/${n}.json`, () => {}))); }),
      ...MODELS.filter(n => !spare.has(n)).map(n => async () => { this.gltf[n] = await loader.parseAsync(await bytes(`m/${this.lo && LITE.includes(n) && !(n === 'torana' && this.maxTex > 512) ? n + '_lo' : n}.glb`, () => {}), ''); if (this.maxTex) await this.#shrink(this.gltf[n].scene);
        if (n === 'weapons') { const s = this.gltf[n].scene, all = []; s.traverse(o => { if (o.name && o !== s && !(o.parent && all.includes(o.parent))) all.push(o); }); for (const o of all) { const g = new THREE.Group(); g.name = o.name; o.name = ''; o.parent.add(g); g.add(o); } } }),
      ...TILES.flatMap(n => ['d', 'n'].map(k => async () => { this.tex[`${n}_${k}`] = await this.#texture(`t/${n}_${k}.webp`, k === 'd', true); })),
      ...SINGLE.map(n => async () => { this.tex[n] = await this.#texture(`t/${n}.webp`, n !== 'sky', false); }),
      async () => { const d = new RGBELoader().parse(await bytes('t/env.hdr', () => {})); const t = new THREE.DataTexture(d.data, d.width, d.height, THREE.RGBAFormat, d.type); t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.flipY = true; t.needsUpdate = true; this.tex.env = t; },
    ];
    let done = 0;
    const queue = jobs.slice(), worker = async () => { while (queue.length) { await queue.shift()(); onProgress(++done / jobs.length); } };
    await Promise.all(Array.from({ length: 6 }, worker));
    for (const n of spare) this.gltf[n] = this.gltf[n + '_lo'];
    return this;
  }

  /** make the pictures inside a model smaller */
  async #shrink(root) {
    const seen = new Set(); root.traverse(m => { for (const x of m.material ? [m.material].flat() : []) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) if (x[k]) seen.add(x[k]); });
    for (const t of seen) { const i = t.image, w = i?.width; if (!w || w <= this.maxTex) continue; const b = await createImageBitmap(i, { premultiplyAlpha: 'none', colorSpaceConversion: 'none', resizeWidth: this.maxTex, resizeHeight: Math.round(i.height * this.maxTex / w), resizeQuality: 'high' }); i.close?.(); t.source = new THREE.Source(b); t.needsUpdate = true; }
  }
  async #texture(path, srgb, tile) {
    const o = { imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; let bmp = await createImageBitmap(new Blob([await bytes(path, () => {})], { type: 'image/webp' }), o);
    if (this.maxTex && bmp.width > this.maxTex && !/sky/.test(path)) { const k = this.maxTex / bmp.width, b = await createImageBitmap(bmp, { ...o, resizeWidth: this.maxTex, resizeHeight: Math.round(bmp.height * k), resizeQuality: 'high' }); bmp.close(); bmp = b; } // phones: a quarter of the memory
    const t = new THREE.Texture(bmp);
    t.flipY = false;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    if (tile) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = this.aniso;
    t.needsUpdate = true;
    return t;
  }
}
