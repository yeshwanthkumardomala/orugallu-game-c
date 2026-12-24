// Loads every model and texture once, reports real progress, and works both from a server and from the single-file build.
import * as THREE from 'three';
import { FORT } from './place.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const MODELS = ['gods', 'gods_lo', 'temple', 'temple_lo', 'namaqualand_boulder_02_lo', 'rock_moss_set_01_lo', 'site', 'weapons', 'flora', 'anims', 'hero', 'soldier', 'soldier_1', 'noble', 'noble_1', 'elder', 'elder_1', 'woman', 'woman_1', 'raider1', 'raider1_1', 'raider2', 'raider2_1', 'champ', 'champ_1', 'bhima', 'bhima_1', 'youth', 'youth_1', 'woman2', 'woman2_1', 'woman3', 'woman3_1', 'mail', 'mail_1', 'levy', 'levy_1', 'trader', 'trader_1',
  'namaqualand_boulder_02', 'rock_moss_set_01', 'stone_fire_pit', 'brass_pot_01', 'brass_pot_02', 'brass_vase_03', 'planter_pot_clay', 'wicker_basket_01', 'wooden_bucket_01', 'dead_tree_trunk'];
const FORT_SKIP = /^(site|raider|champ|hero|noble|gods$)/, FORT_ADD = ['fort', 'torana', 'torana_lo', 'rudrama', 'rudrama_1', 'gods', ...['h1', 'h2', 'court', 'weave', 'smith', 'potter', 'well', 'grain', 'shrine', 'wall', 'rock'].map(n => 'city_' + n)];
if (FORT) { const keep = MODELS.filter(n => !FORT_SKIP.test(n)); MODELS.length = 0; MODELS.push(...keep, ...FORT_ADD); }
const TILES = ['rock_surface', 'red_dirt_mud_01', 'red_laterite_soil_stones', 'grass_ground', 'dry_ground_rocks', 'withered_grass', 'leaves_forest_ground', 'palm_bark', 'weathered_planks', 'thatch_roof_angled', 'clay_plaster', 'brown_leather', 'cotton_jersey', 'trim'];
const SINGLE = ['leaf', 'plants', 'palm', 'sky'];
const DATA = FORT ? ['anims', 'temple', 'fort', 'torana', 'city'] : ['anims', 'temple', 'site']; if (FORT) TILES.push('torana');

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
  constructor(maxTex = 0) { this.maxTex = maxTex; }

  async load(onProgress) {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    await MeshoptDecoder.ready;
    const jobs = [
      ...DATA.map(n => async () => { this.data[n] = JSON.parse(new TextDecoder().decode(await bytes(`m/${n}.json`, () => {}))); }),
      ...MODELS.map(n => async () => { this.gltf[n] = await loader.parseAsync(await bytes(`m/${n}.glb`, () => {}), ''); if (this.maxTex) await this.#shrink(this.gltf[n].scene);
        if (n === 'weapons') { const s = this.gltf[n].scene, all = []; s.traverse(o => { if (o.name && o !== s && !(o.parent && all.includes(o.parent))) all.push(o); }); for (const o of all) { const g = new THREE.Group(); g.name = o.name; o.name = ''; o.parent.add(g); g.add(o); } } }),
      ...TILES.flatMap(n => ['d', 'n'].map(k => async () => { this.tex[`${n}_${k}`] = await this.#texture(`t/${n}_${k}.webp`, k === 'd', true); })),
      ...SINGLE.map(n => async () => { this.tex[n] = await this.#texture(`t/${n}.webp`, n !== 'sky', false); }),
      async () => { const d = new RGBELoader().parse(await bytes('t/env.hdr', () => {})); const t = new THREE.DataTexture(d.data, d.width, d.height, THREE.RGBAFormat, d.type); t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.flipY = true; t.needsUpdate = true; this.tex.env = t; },
    ];
    let done = 0;
    const queue = jobs.slice(), worker = async () => { while (queue.length) { await queue.shift()(); onProgress(++done / jobs.length); } };
    await Promise.all(Array.from({ length: 6 }, worker));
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
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  }
}
