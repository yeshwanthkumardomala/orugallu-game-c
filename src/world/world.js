// Puts the whole place together: temple, site, ground, trees, boulders, props, sky, sun and fire.
import { blocks } from './blocks.js';
import { Glow, Lamps } from './lamps.js';
import * as THREE from 'three';
import { Terrain, BOUNDS, RAID, WELL, pathDist, noise, fbm, built, PATHS } from './terrain.js';
import { inCity, O, LAKE, BHADRA, CAMPS, HILLS, SIDDHA, MATTE, VILLAGE } from './plan.js';
import { Physics } from '../core/physics.js';
import { AREA } from './areas.js';
import { bakedStone, foliage, ground, SUN_DIR, time, LIGHT, sunMap } from './materials.js';
import { Day } from './day.js';

const rnd = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/** small things that belong to the physics engine rather than to the scenery */
export const LOOSE = /^(planter_pot_clay|brass_pot_0[12]|brass_vase_03|wicker_basket_01|wooden_bucket_01)$/;
const NONE = { x: 0, z: 0, a: 0 };
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();

/** compressed meshes store positions as small integers; expand before transforming them */
export function floatGeometry(g) {
  const o = new THREE.BufferGeometry(); o.setIndex(g.index);
  for (const n of Object.keys(g.attributes)) { const a = g.attributes[n], f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) f[i * a.itemSize + k] = a.getComponent(i, k); o.setAttribute(n, new THREE.BufferAttribute(f, a.itemSize)); }
  return o;
}

/** a spot somewhere beside one of the country roads */
const CR = PATHS.filter(p => p.some(([x, z]) => !inCity(x, z))).flatMap(p => p.slice(1).map((b, i) => [p[i], b, Math.hypot(b[0] - p[i][0], b[1] - p[i][1])])), CL = CR.reduce((a, q) => a + q[2], 0);
const along = (r, w) => { let d = r() * CL; for (const [a, b, l] of CR) { if (d < l) { const t = d / l, s = (r() < .5 ? -1 : 1) * (4 + r() * r() * w), nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; return [a[0] + (b[0] - a[0]) * t + nx * s, a[1] + (b[1] - a[1]) * t + nz * s]; } d -= l; } return [0, 82]; };

export class World {
  constructor(assets, quality) {
    this.assets = assets; this.q = quality; this.scene = new THREE.Scene(); this.statics = []; this.fires = []; this.lamps = []; this.movables = []; this.far ??= [];
    this.terrain = new Terrain(); this.physics = new Physics(this.terrain);
    const T = assets.tex;
    this._sky(T); this._sun(); this.day = new Day(this);
    const g = this.terrain.mesh(ground(T)); this.scene.add(g); this.far = g.children.map(m => [m, ...m.userData.at, 2.6]);
    this._temple(T); this._site(T); this._trees(T); this._rocks(); this._grass(T); this._props(); this._gods(T); this._motes(); this._birds(); this._looseThings();
  }

  // ---------------------------------------------------------------- sky, sun, haze
  _sky(T) {
    const env = T.env, s = this.scene;
    s.environment = env; s.environmentIntensity = .62; s.environmentRotation.set(0, -.2, 0);
    s.fog = new THREE.FogExp2(0xc3b29d, .0036);
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: T.sky }, sun: { value: SUN_DIR }, off: LIGHT.off, tint: LIGHT.tint, haze: LIGHT.haze, night: LIGHT.night, dusk: LIGHT.dusk, glow: LIGHT.glow },
      vertexShader: 'varying vec3 d; void main() { d = position; vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1. ); gl_Position = p.xyww; }',
      fragmentShader: /* glsl */`uniform sampler2D t; uniform vec3 sun, tint, haze; uniform float off, night, glow, dusk; varying vec3 d;
        float hh( vec3 p ) { return fract( sin( dot( p, vec3( 12.9, 78.2, 37.7 ) ) ) * 43758.5 ); }
        void main() { vec3 n = normalize( d ); float u = atan( n.z, n.x ) / 6.28318 + .5 + off, v = acos( clamp( n.y, -1., 1. ) ) / 3.14159;
          vec3 c = textureLod( t, vec2( fract( u ), min( v * .94, .485 ) ), 0. ).rgb; c = c * c * 8.;
          float k = max( dot( n, sun ), 0. ); c = c * vec3( .92, .98, 1.08 ) * mix( tint, vec3( .040, .058, .098 ) + vec3( .30, .13, .10 ) * dusk * ( 1. - n.y * .8 ), night ) + mix( vec3( 1., .72, .42 ), vec3( .5, .6, .8 ), night ) * glow * ( pow( k, 12. ) * .35 + pow( k, 160. ) * 1.1 + smoothstep( .99975, .9999, k ) * 22. );
          if ( night > .3 ) { vec3 q = n * 190., i = floor( q ); float r = hh( i ); if ( r > .9935 ) c += vec3( .8, .88, 1. ) * smoothstep( .34, .05, length( fract( q ) - .5 ) ) * ( .3 + fract( r * 917. ) * 1.6 ) * ( night - .3 ) * smoothstep( .02, .25, n.y ); float m = max( dot( n, sun ), 0. ); c += vec3( 1., .97, .88 ) * smoothstep( .99962, .99972, m ) * ( .8 + .35 * hh( floor( n * 260. ) ) ) * 1.6 * smoothstep( .9, 1., night ); }
          c = mix( c, haze * 1.25, smoothstep( .16, .0, n.y ) * .8 );
          gl_FragColor = vec4( c, 1. );
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), m); this.sky.frustumCulled = false; this.sky.renderOrder = 10; s.add(this.sky);
  }

  _sun() {
    const mk = (i, size, range) => {
      const l = new THREE.DirectionalLight(0xffdcb6, i); l.castShadow = true; sunMap(l, size); l.shadow.bias = -.00035; l.shadow.normalBias = .035; l.shadow.radius = 1.6;
      Object.assign(l.shadow.camera, { left: -range, right: range, top: range, bottom: -range, near: 1, far: 260 }); this.scene.add(l, l.target); return l;
    };
    this.sunStatic = mk(5.2, this.q.staticShadow, 50); this.sunLive = mk(1e-4, this.q.liveShadow, 13);
    this.sunStatic.shadow.autoUpdate = false; this.staticKey = ''; this.lamps_ = new Lamps(this.scene, this.q.lamps ?? 3);
  }

  /** keep the sun shadows around the player; the big building shadow is only redrawn when they walk into a new block */
  updateSun(focus) {
    const cell = 22, kx = Math.round(focus.x / cell), kz = Math.round(focus.z / cell), k = kx + ',' + kz + ',' + this.day.step;
    const st = this.staticKey !== k;
    if (st) { this.staticKey = k; this.sunStatic.target.position.set(kx * cell, 0, kz * cell); this.sunStatic.position.copy(this.sunStatic.target.position).addScaledVector(SUN_DIR, 120); this.sunStatic.shadow.needsUpdate = true; }
    if (st || this.wasSt) for (const m of this.statics) m.castShadow = st; this.wasSt = st; // people-only on ordinary frames
    this.sunLive.shadow.autoUpdate = true;
    this.sunLive.target.position.set(Math.round(focus.x * 10) / 10, focus.y, Math.round(focus.z * 10) / 10); this.sunLive.position.copy(this.sunLive.target.position).addScaledVector(SUN_DIR, 60);
  }

  /** 0 in the open, 1 deep inside the hall */
  indoor(q) {
    if (q.y < 1.7) return 0; const p = this._in ??= { x: 0, z: 0 }; p.x = q.x; p.z = q.z; if (q.x > 200) { p.x -= O.x; p.z -= O.z; }
    const hall = Math.abs(p.x) < 7.6 && Math.abs(p.z) < 7.6, porch = Math.abs(p.x) < 4.8 && p.z >= 7 && p.z < 12;
    if (hall) return Math.min(1, .55 + (7.6 - p.z) * .06); return porch ? Math.max(0, Math.min(.55, (12 - p.z) * .12)) : 0;
  }

  // ---------------------------------------------------------------- architecture
  _stone(T) {
    const r = T.rock_surface_d, n = T.rock_surface_n, side = THREE.DoubleSide;
    return this._mats ??= {
      granite: bakedStone(r, n, { color: 0xd6d1c6 }), floor: bakedStone(r, n, { color: 0xccc5b8, rough: .72, stain: 0, bump: .55 }), statue: bakedStone(r, n, { color: 0xdccfbd, scale: .9 }),
      dolerite: bakedStone(r, n, { color: 0x74757a, rough: .55, scale: .7, bump: .35, stain: 0 }), sanctum: bakedStone(r, n, { color: 0x6b655d, stain: 0 }),
      trim: bakedStone(r, n, { color: 0xc6c1b7, uvd: T.trim_d, uvn: T.trim_n }), trimdark: bakedStone(r, n, { color: 0x8d8e92, rough: .55, uvd: T.trim_d, uvn: T.trim_n }),
      wood: bakedStone(T.weathered_planks_d, T.weathered_planks_n, { color: 0xa88a68, scale: .9, stain: 0 }), cloth: bakedStone(T.cotton_jersey_d, T.cotton_jersey_n, { color: 0x8c877a, scale: 2.4, bump: .3, stain: 0, side }), cloth2: bakedStone(T.cotton_jersey_d, T.cotton_jersey_n, { color: 0x6d5038, scale: 2.4, bump: .3, stain: 0, side }),
      rope: bakedStone(T.weathered_planks_d, T.weathered_planks_n, { color: 0xc8ab78, stain: 0 }), mud: bakedStone(T.clay_plaster_d, T.clay_plaster_n, { color: 0x9a5a38, scale: .6, stain: 0 }), thatch: bakedStone(T.thatch_roof_angled_d, T.thatch_roof_angled_n, { color: 0xd9bd8c, scale: .8, stain: 0 }), dark: new THREE.MeshBasicMaterial({ color: 0x0a0705 }),
      inscr: this._inscription(r, n),
    };
  }

  _inscription(r, n) {
    // Modern Telugu wording for the game, not a copy of the real 1163 inscription (see docs/HISTORICAL_RESEARCH.md)
    const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const g = c.getContext('2d');
    g.fillStyle = '#47494d'; g.fillRect(0, 0, 512, 1024); g.textAlign = 'center';
    const L = ['శ్రీ', 'స్వస్తి', 'శక వర్షంబులు 1084', 'అనుమకొండ పుర వరమున', 'కాకతీయ రుద్రదేవ', 'మహారాజు', 'శ్రీ రుద్రేశ్వర దేవరకు', 'దేవాలయము నిర్మించి', 'స్వతంత్ర రాజ్యము', 'చాటిన శాసనము', 'చంద్రార్క స్థాయిగా', 'నిలుచు గాక', '॥ మంగళ మహా శ్రీ ॥'];
    g.fillStyle = '#d0c7b4'; g.beginPath(); g.arc(150, 64, 26, 0, 7); g.fill(); g.beginPath(); g.arc(360, 64, 28, 0, 7); g.fill(); g.fillStyle = '#47494d'; g.beginPath(); g.arc(372, 54, 24, 0, 7); g.fill();
    for (let i = 0; i < L.length; i++) { g.font = '38px "Tiro Telugu", "Noto Sans Telugu", Gautami, serif'; const y = 158 + i * 66; g.fillStyle = 'rgba(0,0,0,.5)'; g.fillText(L[i], 257, y + 3, 470); g.fillStyle = '#d3cab8'; g.fillText(L[i], 256, y, 470); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(26, y + 20, 460, 2); }
    const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    this.inscrTex = t;
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: .5, metalness: 0 }); m.color.setScalar(.75); return m;
  }

  _addStatic(src, mats, cast = true) {
    const g = new THREE.Group();
    src.updateMatrixWorld(true);
    src.traverse(o => {
      if (!o.isMesh || o.material.name === 'sanctum') return;
      const mat = mats[o.material.name || o.name] ?? mats[o.name]; if (!mat) throw new Error('no material for ' + o.name);
      for (const geo of o.geometry.index?.count > 12000 ? blocks(o, 9) : [o.geometry]) { const m = new THREE.Mesh(geo, mat); m.applyMatrix4(o.matrixWorld); m.name = o.name; m.receiveShadow = true; m.castShadow = cast; if (cast && !['trim', 'trimdark', 'inscr'].includes(o.material.name)) this.statics.push(m); g.add(m); }
    });
    this.scene.add(g); return g;
  }

  _temple(T) {
    const d = this.assets.data.temple, ph = this.physics;
    if (this.q.temple !== 'lo') this.temple = this._addStatic(this.assets.gltf.temple.scene, this._stone(T));
    const n = this.statics.length; this.templeLo = this._addStatic(this.assets.gltf.temple_lo.scene, this._stone(T)); if (this.temple) this.statics.length = n; // the detailed one casts the shadow
    for (const c of d.col) c[0] === 'ramp' ? ph.ramp(c[1], c[2], c[3], c[4], c[5], c[6]) : ph.box(...c);
    for (const [a, b] of [[17.45, 13.9], [16.1, 15.6], [14.8, 17.45], [13.9, 17.45]]) ph.box(0, 0, a, b, -2, d.P0);
    // the three shrine rooms, seen only from their thresholds
    const room = new THREE.MeshStandardMaterial({ map: T.rock_surface_d, normalMap: T.rock_surface_n, color: 0x6e5c46, roughness: .95, side: THREE.BackSide, envMapIntensity: 0, emissive: 0x120b06 });
    for (const [x, z, w, dd] of [[-12.55, 0, 6.0, 3.5], [12.55, 0, 6.0, 3.5], [0, -12.55, 3.5, 6.0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 2.92, dd), room.clone()); m.position.set(x, d.F0 + 1.47, z); m.receiveShadow = true; const open = x < 0 ? 0 : x > 0 ? 1 : 4; const g = m.geometry; const ix = Array.from(g.index.array); ix.splice(open * 6, 6); g.setIndex(ix); this.scene.add(m); }
    ph.box(0, 1.5, 7.4, 10.4, d.F0 + 3.05, 8, { camOnly: true }); // the ceiling, for the camera
  }

  _site(T) {
    const d = this.assets.data.site, ph = this.physics; this.info = d;
    const mats = this._stone(T);
    this.site = this._addStatic(this.assets.gltf.site.scene, mats);
    for (const c of d.col) ph.box(c[0], c[1], c[2], c[3], c[4], c[5] === 1.6 ? 2.7 : c[5]); // tents block the camera up to the ridge
    // raiders' camp stands on a rise: lift its pieces is unnecessary because the ground there is level with the model
    for (const [x, z] of d.lamps) this.lamps.push({ x, z, lit: false, y: 1.36, fire: this.fire(x, 1.40, z, .16, false) });
    const w = new THREE.Mesh(new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x141c17, roughness: .1, metalness: 0, envMapIntensity: .22, transparent: true, opacity: .9 }));
    w.position.set(WELL[0], -1.78, WELL[1]); w.receiveShadow = true; this.scene.add(w);
    w.material.onBeforeCompile = s => { s.uniforms.uTime = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vq;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvq = position.xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying vec2 vq;').replace('#include <normal_fragment_maps>', 'vec2 rp = vec2( sin( vq.x * 5. + uTime * 1.3 ) + sin( vq.y * 7. - uTime ), cos( vq.y * 6. + uTime * 1.1 ) + sin( vq.x * 8. + uTime * .7 ) ) * .012; normal = normalize( normal + ( viewMatrix * vec4( rp.x, 0., rp.y, 0. ) ).xyz );'); };
    this._banners(d.banners);
  }

  _banners(list) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 768; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 768); gr.addColorStop(0, '#8e2a12'); gr.addColorStop(1, '#6e1d0c'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 0); g.lineTo(256, 640); g.lineTo(128, 768); g.lineTo(0, 640); g.fill();
    g.strokeStyle = '#d9a441'; g.lineWidth = 9; g.strokeRect(16, 14, 224, 600); g.fillStyle = '#d9a441'; g.beginPath(); g.arc(128, 170, 42, 0, 7); g.fill(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; g.beginPath(); g.moveTo(128 + Math.cos(a - .1) * 50, 170 + Math.sin(a - .1) * 50); g.lineTo(128 + Math.cos(a) * 74, 170 + Math.sin(a) * 74); g.lineTo(128 + Math.cos(a + .1) * 50, 170 + Math.sin(a + .1) * 50); g.fill(); }
    g.beginPath(); g.arc(128, 380, 56, 0, 7); g.fill(); g.fillStyle = '#7d2410'; g.beginPath(); g.arc(128, 356, 52, 0, 7); g.fill(); g.fillStyle = '#d9a441'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(48 + i * 40, 520, 9, 0, 7); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, alphaTest: .5, roughness: .9 });
    m.onBeforeCompile = s => { s.uniforms.uTime = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', 'vec3 transformed = position; { vec2 o = ( modelMatrix * vec4( 0., 0., 0., 1. ) ).xz; float k = position.x; float w = sin( k * 3.4 - uTime * 3.2 + position.y * .8 + o.x ) * .16 + sin( k * 6. - uTime * 5. + o.y ) * .05; transformed.z += w * smoothstep( 0., .5, k ); }'); };
    const geo = new THREE.PlaneGeometry(.95, 2.6, 10, 10).translate(.5, 0, 0);
    for (const [x, z] of list) { const b = new THREE.Mesh(geo, m); b.position.set(x, 3.75 + this.terrain.surface(x, z), z); b.rotation.y = -.5 + noise(x, z) * .4; b.castShadow = true; b.receiveShadow = true; this.scene.add(b); }
  }

  // ---------------------------------------------------------------- trees, bushes
  _trees(T) {
    const r = rnd(1163), t = this.terrain, list = [], ph = this.physics;
    const ok = (x, z, d) => !list.some(q => Math.hypot(q.x - x, q.z - z) < d);
    const add = (x, z, k, s) => { const y = t.surface(x, z); list.push({ x, y: y - .1, z, k, s, a: r() * 6.28 }); ph.post(x, z, k ? .3 : .42 * s, y - 1, y + 5); };
    if (!AREA) for (const [x, z, s] of [[-52, 34, .6], [48, -52, .62], [44, 34, .55], [-50, -58, .58], [-92, 24, .6], [-150, 9, .5], [-112, -22, .55], [-182, -26, .6], [-196, 22, .55], [-226, -34, .6], [-222, 48, .58], [-134, 58, .62], [92, 24, .6], [30, 92, .62], [-28, -96, .6]]) add(x + O.x, z + O.z, 0, s);
    if (!AREA) {
    for (const [x, z, s] of [[-33, -27, .62], [32, 14, .58], [-36, 57, .6], [34, 56, .55], [-47, 46, .62], [-78, 48, .7], [-76, 26, .66], [-53, 24, .6], [27, 82, .62], [-26, 78, .62], [-22, 68, .55]]) add(x, z, 0, s);
    for (const [x, z] of [[-45, 58], [-47, 62], [9, 70], [-6, 88], [16, 86], [36, -20], [-36, -8], [36, 30], [-70, 60], [-80, 38], [-56, -4], [-44, -20]]) add(x, z, 1 + (r() * 3 | 0), .9 + r() * .25);
    }
    if (!AREA) for (const q of HILLS) for (let i = 0; i < 46; i++) { const a = r() * 6.283, d = q.r * (.4 + r() * .75), x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d; if (pathDist(x, z) > 4.5 && ok(x, z, 5) && list.filter(o => Math.hypot(o.x - q.x, o.z - q.z) < q.r * 1.2).length < 15) add(x, z, i % 5 === 0 ? 1 + (r() * 3 | 0) : 0, i % 5 === 0 ? .9 : .34 + r() * .22); }
    const taken = AREA ? (x, z) => pathDist(x, z) < 4.5 || AREA.wet(x, z, 2) || AREA.built(x, z, 4) || t.slope(x, z) > .75 || fbm(x * .03, z * .03 + 50) < AREA.open : (x, z) => VILLAGE.some(v => Math.hypot(x - v[1], z - v[2]) < 10) || (inCity(x, z) ? built(x, z) || pathDist(x, z) < 6 : Math.abs(x) < 47 && z > -40 && z < 70 || pathDist(x, z) < 5 || Math.hypot(x + 64, z - 40) < 17 || Math.hypot(x + 59, z - 58) < 15 || Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 4 || Math.hypot(x - BHADRA.x, z - BHADRA.z) < 17 || Math.hypot(x - SIDDHA.x, z - SIDDHA.z) < 12 || Math.hypot(x - MATTE.x, z - MATTE.z) < 24 || HILLS.some(q => Math.hypot(x - q.x, z - q.z) < q.r * .42) || t.slope(x, z) > .75 || fbm(x * .03, z * .03 + 50) < .36), atCamp = (x, z, d) => CAMPS.some(c => Math.hypot(x - c.x, z - c.z) < d);
    for (let i = 0; i < 16000 && list.length < this.q.trees * (AREA?.trees ?? 4.5); i++) {
      let x = BOUNDS.x0 - 12 + r() * (BOUNDS.x1 - BOUNDS.x0 + 24), z = BOUNDS.z0 - 12 + r() * (BOUNDS.z1 - BOUNDS.z0 + 24); if (AREA ? i % 3 === 1 : i % 3) [x, z] = along(r, 46);
      if (taken(x, z) || atCamp(x, z, 15)) continue;
      const palm = r() < (AREA?.palms ?? .2); if (ok(x, z, palm ? 4 : 7.5)) add(x, z, palm ? 1 + (r() * 3 | 0) : 0, palm ? .8 + r() * .4 : .42 + r() * .3);
    }
    this.treeList = list;
    const f = {}; this.assets.gltf.flora.scene.updateMatrixWorld(true); this.assets.gltf.flora.scene.traverse(o => { if (o.isMesh) (f[o.parent.name && /tree|palm/.test(o.parent.name) ? o.parent.name : o.name] ??= []).push(o); });
    const bark = new THREE.MeshStandardMaterial({ map: T.palm_bark_d, normalMap: T.palm_bark_n, roughness: .95, color: 0x9d8a78 }), pbark = new THREE.MeshStandardMaterial({ map: T.palm_bark_d, normalMap: T.palm_bark_n, roughness: .95, color: 0x8d8580 });
    const leaf = foliage(T.leaf, { sway: .035, trans: .3, tint: 0xd8dcae, vertexColors: true, alphaTest: .4 }), pleaf = foliage(T.palm, { sway: .02, tint: 0xd6d8b0, vertexColors: true, alphaTest: .4 });
    const mats = { wood_bark: bark, leafcard: leaf, palmtrunk: pbark, palmcard: pleaf };
    this.treeSets = ['tree0', 'tree1', 'palm1', 'palm2', 'palm3'].map(n => {
      const src = f[n]; if (!src) throw new Error('flora missing ' + n + ' have ' + Object.keys(f));
      return src.map(o => { const g = floatGeometry(o.geometry).applyMatrix4(o.matrixWorld); const i = new THREE.InstancedMesh(g, mats[o.material.name], list.length); i.frustumCulled = false; i.castShadow = i.receiveShadow = true; this.statics.push(i); this.scene.add(i); return i; });
    });
    // bushes: three crossed photographs of the real shrub
    const cards = (cells, w, h, y = 0) => { const p = [], n = [], u = [], id = []; for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3 + .2, c = Math.cos(a), s = Math.sin(a), [x0, y0, x1, y1] = cells, b = p.length / 3; for (const [e, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { p.push(c * e * w / 2, y + v * h, s * e * w / 2); n.push(c * e * .5, .75, s * e * .5); u.push(e < 0 ? x0 : x1, v ? y0 : y1); } id.push(b, b + 1, b + 2, b, b + 2, b + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(id); return g; };
    this.cards = cards;
    const inside = (x, z, m) => this.physics.boxes.some(b => b.y1 > .3 && Math.abs(x - b.x) < b.hx + m && Math.abs(z - b.z) < b.hz + m); // nothing grows through tents, walls or platforms
    const bm = foliage(T.plants, { sway: .05, tint: 0xb3b088 }); this.plantMat = bm;
    const spots = []; for (let i = 0; i < 30000 && spots.length < this.q.bushes * 4; i++) { let x = BOUNDS.x0 + r() * (BOUNDS.x1 - BOUNDS.x0), z = BOUNDS.z0 + r() * (BOUNDS.z1 - BOUNDS.z0); if (AREA ? i % 4 === 1 : i % 4) [x, z] = along(r, 34); const wall = !AREA && Math.abs(x) < 41 && z > -35 && z < 63; if (pathDist(x, z) < 3.2 || built(x, z) || wall && !(Math.min(40 - Math.abs(x), z + 34, 62 - z) < 2.4) || Math.hypot(x + 64, z - 40) < 11 || Math.hypot(x + 60, z - 49) < 9 || atCamp(x, z, 12) || Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 1 || Math.hypot(x - BHADRA.x, z - BHADRA.z) < 15 || Math.hypot(x - SIDDHA.x, z - SIDDHA.z) < 10 || Math.hypot(x - MATTE.x, z - MATTE.z) < 22 || Math.hypot(x - 16, z - 73) < 6 || Math.hypot(x + 58, z - 69) < 9 || fbm(x * .06 + 9, z * .06) < .42 || inside(x, z, 1.5)) continue; spots.push([x, z]); }
    const cg = [0, 1, 2, 3].map(c => cards([c * .25 + .004, .254, c * .25 + .246, .497], 1.7, 1.7, -.04)), sq = new Map(); spots.forEach(([x, z], i) => { const k = `${i % 4},${Math.floor(x / 90)},${Math.floor(z / 90)}`; if (!sq.has(k)) sq.set(k, []); sq.get(k).push([x, z]); });
    for (const [k, L] of sq) { const im = new THREE.InstancedMesh(cg[+k[0]], bm, L.length); L.forEach(([x, z], i) => { const s = .7 + r() * .95; im.setMatrixAt(i, M.compose(P.set(x, t.surface(x, z), z), Q.setFromEuler(E.set(0, r() * 6.28, 0)), S.set(s, s, s))); }); im.computeBoundingSphere(); im.castShadow = im.receiveShadow = true; this.statics.push(im); this.scene.add(im); this.far.push([im, L[0][0], L[0][1], .8]); }
  }

  _placeTrees(cam) {
    const n = [0, 0, 0, 0, 0];
    const R = (this.q.view ?? 170) * 1.8; for (const t of this.treeList) { const D = Math.hypot(t.x - cam.x, t.z - cam.z); if (D > R) continue; const near = D < this.q.treeNear, k = t.k ? 1 + t.k : near ? 0 : 1; M.compose(P.set(t.x, t.y, t.z), Q.setFromEuler(E.set(0, t.a, 0)), S.set(t.s, t.s, t.s)); for (const m of this.treeSets[k]) m.setMatrixAt(n[k], M); n[k]++; }
    this.treeSets.forEach((s, k) => s.forEach(m => { m.count = n[k]; m.instanceMatrix.needsUpdate = true; }));
  }

  // ---------------------------------------------------------------- scanned boulders
  _rocks() {
    const r = rnd(77), t = this.terrain, src = [], A = this.assets.gltf;
    const lo = []; for (const n of ['namaqualand_boulder_02', 'rock_moss_set_01']) for (const [q, out] of [['', src], ['_lo', lo]]) A[n + q].scene.traverse(o => { if (o.isMesh) { o.updateWorldMatrix(true, false); const g = floatGeometry(o.geometry).applyMatrix4(o.matrixWorld); g.computeBoundingBox(); const b = g.boundingBox, c = b.getCenter(new THREE.Vector3()); g.translate(-c.x, -b.min.y, -c.z); const s = b.getSize(new THREE.Vector3()); out.push({ g, m: o.material, r: (s.x + s.z) / 4, h: s.y, L: [] }); } });
    const add = (x, z, s, sink = .25) => { const near = this.q.crowd > 5 && s > .6 && (pathDist(x, z) < 13 || Math.hypot(x - RAID[0], z - RAID[1]) < 30); const k = src[(r() * src.length) | 0], y = t.surface(x, z); (near ? k : lo[src.indexOf(k)]).L.push([x, y - k.h * s * sink, z, s, r() * 6.28]); if (k.h * s > .7) this.physics.post(x, z, k.r * s * .82, y - 2, y + k.h * s * .74, { solid: true }); };
    if (AREA) { for (const q of AREA.rocky ?? []) for (let i = 0; i < q.n; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * q.r, x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d; if (pathDist(x, z) > 3.5 && !AREA.built(x, z, 3)) add(x, z, i % 3 ? .3 + r() * .7 : 1.1 + r() * 2.6, .3); } for (let i = 0; i < 260; i++) { const x = BOUNDS.x0 + r() * (BOUNDS.x1 - BOUNDS.x0), z = BOUNDS.z0 + r() * (BOUNDS.z1 - BOUNDS.z0); if (pathDist(x, z) > 3 && !AREA.wet(x, z) && !AREA.built(x, z, 3)) add(x, z, i % 6 ? .12 + r() * .3 : .8 + r() * 1.8); } }
    else { for (const q of HILLS) for (let i = 0; i < 34; i++) { const a = r() * 6.28, d = q.top + 5 + r() * (q.r - q.top - 6), x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d; if (pathDist(x, z) > 4) add(x, z, i < 20 ? 1.4 + r() * 3.4 : .5 + r() * .6, .3); }
      for (let i = 0; i < 620; i++) { let x = BOUNDS.x0 + r() * (BOUNDS.x1 - BOUNDS.x0), z = BOUNDS.z0 + r() * (BOUNDS.z1 - BOUNDS.z0); if (i % 3) [x, z] = along(r, 40); if (!VILLAGE.some(v => Math.hypot(x - v[1], z - v[2]) < 11) && (x > 95 || z > 112 || z < -104) && !built(x, z) && pathDist(x, z) > 4 && Math.hypot(x - LAKE.x, z - LAKE.z) > LAKE.r && Math.hypot(x - BHADRA.x, z - BHADRA.z) > 15 && Math.hypot(x - SIDDHA.x, z - SIDDHA.z) > 10 && Math.hypot(x - MATTE.x, z - MATTE.z) > 20 && !CAMPS.some(c => Math.hypot(x - c.x, z - c.z) < 11)) add(x, z, i < 170 ? .8 + r() * 2.4 : .12 + r() * .3); } }
    if (!AREA) {
    const [rx, rz] = RAID;
    for (let i = 0; i < 34; i++) { const a = i / 34 * 6.28, d = 21 + r() * 5; const x = rx + Math.cos(a) * d, z = rz + Math.sin(a) * d; if (pathDist(x, z) > 5.5) add(x, z, 1.5 + r() * 2.2); }
    for (const [x, z, s] of [[-44, -6, 2.4], [-42, -16, 2.0], [-60, -20, 2.6], [-47, -34, 2.2], [-66, -36, 2.8], [-60, 4, 2.0], [-62, -8, 1.6], [-70, -14, 3.0], [54, 6, 3], [58, 30, 2.6], [52, -30, 3.2], [22, -50, 3], [-10, -52, 2.6], [-30, -56, 3], [48, 74, 2.4], [-88, 60, 2.8], [-94, 30, 3.2], [-92, 6, 3]]) { add(x, z, s); add(x + r() * 4 - 2, z + r() * 4 - 2, s * .5); add(x + r() * 5 - 2.5, z + r() * 5 - 2.5, s * .35); }
    for (let i = 0; i < 90; i++) { const a = r() * 6.28, x = -16 + Math.cos(a) * (84 + r() * 20), z = 2 + Math.sin(a) * (86 + r() * 18); if (pathDist(x, z) > 9 && z < 112) add(x, z, 1.8 + r() * 3.2, .3); }
    for (let i = 0; i < 160; i++) { const x = BOUNDS.x0 + r() * 200, z = BOUNDS.z0 + r() * 200; if (!(Math.abs(x) < 42 && z > -36 && z < 64) && pathDist(x, z) > 2.4 && Math.hypot(x + 64, z - 40) > 12) add(x, z, .12 + r() * .22); }
    }
    for (const k of [...src, ...lo]) { const sq = new Map(); for (const q of k.L) { const i = `${Math.floor(q[0] / 80)},${Math.floor(q[2] / 80)}`; if (!sq.has(i)) sq.set(i, []); sq.get(i).push(q); } k.m.color?.set(0xc9b9a6); for (const L of sq.values()) { const im = new THREE.InstancedMesh(k.g, k.m, L.length); L.forEach(([x, y, z, s, a], i) => im.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(0, a, 0)), S.set(s, s, s)))); im.computeBoundingSphere(); im.castShadow = im.receiveShadow = true; this.statics.push(im); this.scene.add(im); this.far.push([im, L[0][0], L[0][2], 1.4]); } }
  }

  // ---------------------------------------------------------------- grass that follows the player
  _grass(T) {
    const n = this.q.grass; if (!n) return;
    this.grass = [0, 1].map(k => { const m = new THREE.InstancedMesh(this.cards([.02, .505 + k * .25, .98, .748 + k * .25], 1.15, .5, -.03), this._grassMat ??= foliage(T.plants, { sway: .10, tint: 0xf4e0a4, alphaTest: .35, trans: .9, gain: 1.7 }), n); m.frustumCulled = false; m.receiveShadow = true; m.count = 0; this.scene.add(m); return m; });
    this.grassAt = { x: 1e9, z: 0 };
    const nx = Math.ceil(BOUNDS.x1 - BOUNDS.x0), nz = Math.ceil(BOUNDS.z1 - BOUNDS.z0), G = this.bare = new Uint8Array(nx * nz); this.bareW = nx; for (const b of this.physics.boxes) { if (b.y1 < .3) continue; for (let i = Math.max(0, Math.floor(b.x - b.hx - .3 - BOUNDS.x0)); i <= Math.min(nx - 1, b.x + b.hx + .3 - BOUNDS.x0); i++) for (let j = Math.max(0, Math.floor(b.z - b.hz - .3 - BOUNDS.z0)); j <= Math.min(nz - 1, b.z + b.hz + .3 - BOUNDS.z0); j++) G[j * nx + i] = 1; }
  }
  /** no bush or grass where something new has been set down */
  clear(x, z, r) {
    for (let i = Math.floor(x - r - BOUNDS.x0); i <= x + r - BOUNDS.x0; i++) for (let j = Math.floor(z - r - BOUNDS.z0); j <= z + r - BOUNDS.z0; j++) if (this.bare) this.bare[j * this.bareW + i] = 1;
    const m = new THREE.Matrix4(), e = m.elements; for (const im of this.statics) { if (!im.isInstancedMesh || im.material !== this.plantMat) continue; let hit = false; for (let k = 0; k < im.count; k++) { im.getMatrixAt(k, m); if (Math.hypot(e[12] - x, e[14] - z) < r + .8) { m.makeScale(0, 0, 0); im.setMatrixAt(k, m); hit = true; } } if (hit) im.instanceMatrix.needsUpdate = true; }
  }
  _growGrass(c) {
    if (!this.grass || Math.hypot(c.x - this.grassAt.x, c.z - this.grassAt.z) < 4) return;
    this.grassAt = { x: c.x, z: c.z }; const R = this.q.grassR, st = .82, t = this.terrain, N = [0, 0];
    for (let i = Math.floor((c.x - R) / st); i < (c.x + R) / st; i++) for (let j = Math.floor((c.z - R) / st); j < (c.z + R) / st; j++) {
      const a = noise(i * 7.3 + .5, j * 3.7 + .5), b = noise(i * 1.9 + 9.5, j * 5.1 + .5), x = (i + a) * st, z = (j + b) * st, d = Math.hypot(x - c.x, z - c.z); if (d > R) continue;
      if (!AREA && Math.abs(x) < 20 && Math.abs(z) < 20 || (built(x, z, 1) || Math.max(Math.abs(x - WELL[0]), Math.abs(z - WELL[1])) < 8.4 || Math.abs(x) < 13.3 && Math.abs(z - 42.5) < 9)) continue;
      if (this.bare[Math.floor(z - BOUNDS.z0) * this.bareW + Math.floor(x - BOUNDS.x0)]) continue; const w = t.cover(x, z), k = (i * 13 + j * 7) & 1; if (w[1] < .18 + a * .75 || N[k] >= this.q.grass) continue;
      const s = (.6 + b * .7) * Math.min(1, (R - d) / 6 + .1); M.compose(P.set(x, t.surface(x, z), z), Q.setFromEuler(E.set(0, a * 9, 0)), S.set(s * 1.15, s * (.7 + w[1] * .7), s * 1.15)); this.grass[k].setMatrixAt(N[k]++, M);
    }
    this.grass.forEach((g, k) => { g.count = N[k]; g.instanceMatrix.needsUpdate = true; });
  }

  // ---------------------------------------------------------------- pots, baskets, fires
  _props() {
    const A = this.assets.gltf, put = (n, x, z, s = 1, a = 0, y) => { const g = A[n].scene.clone(); g.position.set(x, y ?? this.terrain.surface(x, z), z); g.scale.setScalar(s); g.rotation.y = a; this.scene.add(g); if (y === undefined && LOOSE.test(n)) { this.movables.push([g, n]); return g; } g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; this.statics.push(o); } }); return g; };
    {
    put('stone_fire_pit', -65.5, 37.5, .8); this.fire(-65.5, .22, 37.5, .5, true); this.physics.post(-65.5, 37.5, .5, -1, .4);
    const [rx, rz] = RAID, ry = this.terrain.surface(rx, rz); put('stone_fire_pit', rx, rz, .8); this.fire(rx, ry + .22, rz, .5, true); this.physics.post(rx, rz, .5, -1, ry + .4);
    for (const [n, x, z, s, a] of [['planter_pot_clay', -69.6, 36.6, 1.6, 0], ['planter_pot_clay', -69.9, 37.3, 1.3, 1], ['wicker_basket_01', -63.6, 35.2, 1.3, .4], ['wooden_bucket_01', -68.7, 44.2, 1, .8], ['planter_pot_clay', -55.2, 66.2, 1.8, 0], ['planter_pot_clay', -54.6, 66.7, 1.4, 0], ['wicker_basket_01', -61.5, 68.4, 1.5, 2], ['planter_pot_clay', 11, 73.8, 1.7, 0], ['wicker_basket_01', 17.2, 72.4, 1.5, 1], ['wooden_bucket_01', 20.8, 41.4, 1, .3], ['planter_pot_clay', 20.4, 43.6, 1.8, .3], ['planter_pot_clay', 20.1, 44.3, 1.5, .3], ['wooden_bucket_01', -29.5, 19.5, 1, .3], ['wicker_basket_01', -30.8, 12, 1.4, 1], ['planter_pot_clay', rx + 3, rz - 5, 1.7, 0], ['wicker_basket_01', rx - 4, rz - 4, 1.4, 1], ['wooden_bucket_01', rx + 5, rz + 1.6, 1, 0]]) { put(n, x, z, s, a); this.physics.post(x, z, .2 * s, -1, 1.1); }
    for (const [x, z, a] of [[-65.6, 39.7, .1], [-63.4, 37.2, 1.5]]) { put('dead_tree_trunk', x, z, .75, a); }
    }
    const F0 = this.assets.data.temple.F0;
    for (const [n, x, z, s] of [['brass_pot_01', -8.3, 1.25, .9], ['brass_vase_03', -8.3, -1.3, 1.5], ['brass_pot_02', -8.05, 1.0, .8], ['brass_pot_01', 8.3, 1.25, .8], ['brass_pot_01', 1.3, -8.3, .8]]) put(n, x, z, s, 0, F0);
    for (const [x, z] of [[-8.25, 1.75], [-8.25, -1.75], [8.25, 1.75], [8.25, -1.75], [1.75, -8.25], [-1.75, -8.25]]) { const l = new THREE.Mesh(this._lampGeo ??= new THREE.LatheGeometry([[0, 0], [.17, 0], [.18, .03], [.06, .06], [.035, .3], [.05, .34], [.035, .38], [.03, .82], [.05, .86], [.05, .9], [.15, .95], [.17, .99], [.15, .985], [.0, .96]].map(p => new THREE.Vector2(...p)), 24), this._brass ??= new THREE.MeshStandardMaterial({ color: 0xb98b3e, metalness: 1, roughness: .34 })); l.position.set(x, F0, z); l.castShadow = true; this.statics.push(l); this.scene.add(l); this.fire(x, F0 + 1.0, z, .09, true); }
    this.hallLights = [[-7, 3.2, 0], [7, 3.2, 0], [0, 3.2, -5]].map(([x, y, z]) => { const l = new Glow(0xffb374, 14, 13, 1.6); l.position.set(x, y, z); this.scene.add(l); return l; });
    this.fireLight = new Glow(0xff8a3a, 0, 15, 1.7); this.scene.add(this.fireLight);
  }

  /** the deities: Shiva west, Vishnu north, Surya east, and Ganesha by the north wall of the hall */
  _gods(T) {
    const F0 = this.assets.data.temple.F0, hi = this.q.temple !== 'lo', src = this.assets.gltf[hi ? 'gods' : 'gods_lo'].scene; src.updateMatrixWorld(true); const M2 = {};
    this.altars = [{ n: 'linga', x: -12.9, z: 0, a: Math.PI / 2, s: 1, eye: [-8.0, 0], up: .95 }, { n: 'vishnu', x: 0, z: -13.2, a: 0, s: 1.02, eye: [0, -8.0], up: 1.35 }, { n: 'surya', x: 13.2, z: 0, a: -Math.PI / 2, s: 1.02, eye: [8.0, 0], up: 1.35 }, { n: 'ganesha', x: -5.6, z: -6.45, a: 0, s: .95, eye: [-5.6, -4.7], up: .75 }];
    for (const g of this.altars) {
      const o = src.getObjectByName(g.n).clone(true); o.traverse(m => {
        if (!m.isMesh) return; const n = m.material.name; m.castShadow = false; m.receiveShadow = false;
        m.material = M2[n] ??= (() => { const q = m.material.clone(); q.vertexColors = true; q.envMapIntensity = n === 'stone' ? .22 : .3; q.side = THREE.DoubleSide; if (n === 'stone') { q.color.set(0x222225); q.roughness = .34; q.onBeforeCompile = s => { s.uniforms.tG = { value: T.rock_surface_n }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vOP = ( modelMatrix * vec4( position, 1. ) ).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tG; varying vec3 vOP;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor += ( texture2D( tG, vOP.xy * 3. + vOP.z ).x - .5 ) * .5;'); }; } return q; })();
      });
      const h = new THREE.Group(); h.add(o); h.position.set(g.x, F0 + .02, g.z); h.rotation.y = g.a; h.scale.setScalar(g.s); this.scene.add(h); g.obj = h;
      const c = Math.cos(g.a), s = Math.sin(g.a); for (const e of g.n === 'ganesha' ? [-.62, .62] : [-1.05, 1.05]) { const fx = g.x + c * e + s * .75, fz = g.z - s * e + c * .75; const l = new THREE.Mesh(this._lampGeo, this._brass); l.scale.setScalar(.62); l.position.set(fx, F0, fz); this.scene.add(l); this.fire(fx, F0 + .62, fz, .07, true); }
    }
    this.physics.box(-5.6, -6.6, .62, .55, F0 - .2, F0 + 1.5);
    this.altarLight = new Glow(0xffc890, 0, 7, 1.5); this.scene.add(this.altarLight);
  }

  fire(x, y, z, size, lit) {
    this._fireMat ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: time },
      vertexShader: 'varying vec2 u; varying float r; void main() { u = uv; vec4 w = modelMatrix * vec4( 0., 0., 0., 1. ); r = w.x * 3.1 + w.z * 1.7; vec3 s = vec3( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ), 1. ); vec4 v = viewMatrix * w; vec3 up = ( viewMatrix * vec4( 0., 1., 0., 0. ) ).xyz; v.xyz += vec3( 1., 0., 0. ) * position.x * s.x + up * ( position.y + .5 ) * s.y; gl_Position = projectionMatrix * v; }',
      fragmentShader: /* glsl */`uniform float uTime; varying vec2 u; varying float r; float h( vec2 p ) { return fract( sin( dot( p, vec2( 12.98, 78.2 ) ) ) * 43758.5 ); } float n( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f *= f * ( 3. - 2. * f ); return mix( mix( h( i ), h( i + vec2( 1, 0 ) ), f.x ), mix( h( i + vec2( 0, 1 ) ), h( i + vec2( 1, 1 ) ), f.x ), f.y ); }
        void main() { float y = u.y, x = ( u.x - .5 ) * 2.; x += ( n( vec2( y * 3. - uTime * 2.6, r ) ) - .5 ) * y * 1.1; float w = .52 * sqrt( y + .02 ) * pow( 1. - y, .75 ) * 1.9; float d = smoothstep( w, w * .25, abs( x ) ) * smoothstep( 0., .06, y ); d *= .7 + .5 * n( vec2( x * 3., y * 4. - uTime * 4. + r ) );
          vec3 c = mix( vec3( 1.9, .42, .05 ), vec3( 2.6, 1.7, .7 ), smoothstep( .35, .95, d ) ); gl_FragColor = vec4( c * d * 1.15, d );
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    const m = new THREE.Mesh(this._fireGeo ??= new THREE.PlaneGeometry(1, 1), this._fireMat); m.position.set(x, y, z); m.scale.set(size * 1.3, size * 2.4, 1); m.visible = lit; m.renderOrder = 5; this.scene.add(m);
    const f = { m, x, y, z, size }; this.fires.push(f); return f;
  }

  _motes() {
    const n = 260, p = new Float32Array(n * 3), r = rnd(5); for (let i = 0; i < n; i++) p.set([(r() - .5) * 13, 2.1 + r() * 2.7, r() * 17 - 6], i * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.motes = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: time }, vertexShader: 'uniform float uTime; varying float a; void main() { vec3 p = position + .3 * vec3( sin( uTime * .13 + position.y * 5. ), sin( uTime * .1 + position.x * 3. ), cos( uTime * .11 + position.z * 4. ) ); vec4 v = viewMatrix * vec4( p, 1. ); a = ( .5 + .5 * sin( uTime * .6 + position.x * 9. ) ) * smoothstep( .4, 1.5, -v.z ) * smoothstep( -6., 9., p.z ); gl_PointSize = clamp( 16. / -v.z, 1., 5. ); gl_Position = projectionMatrix * v; }', fragmentShader: 'varying float a; void main() { float d = length( gl_PointCoord - .5 ); gl_FragColor = vec4( vec3( 1., .82, .55 ) * .5, smoothstep( .5, .1, d ) * a * .55 ); }' })); this.motes.frustumCulled = false; this.scene.add(this.motes);
  }

  /** a loose flock wheeling over the court */
  _birds() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .16, 0, 0, -.14, -.42, .02, -.06, 0, 0, .16, .42, .02, -.06, 0, 0, -.14, 0, .01, -.12, -.06, 0, -.27, .06, 0, -.27], 3));
    const m = new THREE.MeshBasicMaterial({ color: 0x1d1a18, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uTime = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\n { float f = sin( uTime * 9. + instanceMatrix[ 3 ].y * 9. ); transformed.y += abs( position.x ) * ( f * .65 + .12 ); }'); };
    this.birds = new THREE.InstancedMesh(g, m, 16); this.birds.frustumCulled = false; this.scene.add(this.birds); this.flock = Array.from({ length: 16 }, (_, i) => ({ r: 15 + noise(i, 3) * 26, h: 13 + noise(i, 8) * 9, s: .13 + noise(i, 5) * .05, p: i * .19 + noise(i, 1) * .6, k: 1.1 + noise(i, 9) * .5 }));
  }
  _fly() { const t = time.value; this.flock.forEach((b, i) => { const a = t * b.s + b.p; M.compose(P.set(6 + Math.cos(a) * b.r, b.h + Math.sin(t * .4 + i) * 1.2, 8 + Math.sin(a) * b.r * .8), Q.setFromEuler(E.set(0, -a, -.35, 'YXZ')), S.setScalar(b.k)); this.birds.setMatrixAt(i, M); }); E.order = 'XYZ'; this.birds.instanceMatrix.needsUpdate = true; }

  /** water pots, coconuts, chests and stones to carry about; list: [kind, x, z, y?, turn?] */
  loose(list) {
    const T = this.assets.tex, prof = [[0, 0], [.07, 0], [.115, .02], [.160, .075], [.175, .135], [.165, .190], [.125, .235], [.080, .255], [.074, .272], [.098, .292], [.102, .300], [.092, .300], [.070, .278], [.074, .255], [.118, .230], [.156, .185], [.160, .12], [.10, .03], [0, .025]].map(p => new THREE.Vector2(...p));
    const L = this._looseKit ??= { pot: [new THREE.LatheGeometry(prof, 30), new THREE.MeshStandardMaterial({ map: T.clay_plaster_d, normalMap: T.clay_plaster_n, color: 0xc9603a, roughness: .82 })], coconut: [(() => { const g = new THREE.SphereGeometry(.082, 18, 14); g.scale(1, 1.14, 1); g.translate(0, .094, 0); return g; })(), new THREE.MeshStandardMaterial({ map: T.palm_bark_d, normalMap: T.palm_bark_n, color: 0x8a6a45, roughness: .95 })], crate: null, stone: [(() => { const g = new THREE.IcosahedronGeometry(.17, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = .82 + .30 * fbm(p.getX(i) * 7 + 3, p.getY(i) * 7 + p.getZ(i) * 5); p.setXYZ(i, p.getX(i) * k * 1.15, p.getY(i) * k * .85 + .14, p.getZ(i) * k); } g.computeVertexNormals(); return g; })(), new THREE.MeshStandardMaterial({ map: T.rock_surface_d, normalMap: T.rock_surface_n, color: 0xb9b2a6, roughness: .9 })] };
    for (const [n, x, z, y, a] of list) {
      let m; if (n === 'crate') { m = new THREE.Group(); const w = new THREE.MeshStandardMaterial({ map: T.weathered_planks_d, normalMap: T.weathered_planks_n, color: 0xa9825c, roughness: .85 }), b = new THREE.MeshStandardMaterial({ map: T.weathered_planks_d, color: 0x5f4227, roughness: .8 }); const add = (g, mt, px, py, pz) => { const q = new THREE.Mesh(g, mt); q.position.set(px, py, pz); m.add(q); }; add(new THREE.BoxGeometry(.52, .32, .34), w, 0, .18, 0); add(new THREE.BoxGeometry(.56, .045, .38), b, 0, .36, 0); for (const s of [-1, 1]) { add(new THREE.BoxGeometry(.04, .36, .37), b, s * .19, .18, 0); add(new THREE.BoxGeometry(.54, .035, .36), b, 0, s > 0 ? .02 : .18, 0); } } else m = new THREE.Mesh(...L[n]);
      m.position.set(x, y ?? Math.max(this.physics.support(x, z, 3, .1, 0), this.terrain.surface(x, z)), z); m.rotation.y = a ?? noise(x * 3, z * 7) * 6; this.scene.add(m); this.movables.push([m, n]);
    }
  }
  /** the first chapter's own set */
  _looseThings() { this.loose([['pot', -8.6, 30.6], ['pot', -9.1, 31.0], ['pot', -8.8, 31.4], ['coconut', -7.6, 30.4], ['coconut', -7.35, 30.7], ['coconut', -7.5, 31.0], ['crate', -10.2, 30.9, undefined, .3], ['crate', -10.2, 30.9, .39, .1], ['stone', 9.2, 31.8], ['stone', 9.7, 32.2], ['stone', 9.4, 32.6], ['pot', 11.2, 30.4], ['pot', -65.2, 41.6], ['pot', -64.8, 41.9], ['crate', -69.2, 40.4], ['stone', -62, 43.6], ['pot', 23.2, 36.0], ['pot', 23.6, 35.6], ['pot', 22.8, 35.6], ['coconut', -13.4, 38.2], ['coconut', -13.1, 38.4], ['stone', -33.8, 12.6], ['stone', -33.4, 13.2], ['crate', -58.6, -58.2], ['crate', -58.6, -58.2, undefined, .4], ['pot', -60.4, -57.4], ['pot', -60.8, -57.9], ['pot', -55.6, -51.4], ['stone', -52.6, -38.4], ['stone', -52.2, -38.9]]); }

  lightLamp(i, on = true) { const l = this.lamps[i]; l.lit = on; l.fire.m.visible = on; }

  update(dt, focus, cam) {
    time.value += dt; this.day.update(dt);
    this.updateSun(focus);
    if (this.temple && this.templeLo) { const far = Math.hypot(cam.x, cam.z) > this.q.templeNear; this.temple.visible = !far || this.sunStatic.shadow.needsUpdate; this.templeLo.visible = far && !this.temple.visible; }
    if (!this.farAt || Math.hypot(cam.x - this.farAt.x, cam.z - this.farAt.z) > 5) { this.farAt = { x: cam.x, z: cam.z }; const R = this.q.view ?? 170; for (const f of this.far) f[0].visible = Math.hypot(cam.x - f[1], cam.z - f[2]) < R * f[3] + 30; }
    this.treeT = (this.treeT ?? 0) - dt; if (this.treeT <= 0) { this.treeT = .6; this._placeTrees(cam); }
    this._growGrass(focus); this._fly();
    const home = !AREA && focus.x < 200; this.motes.visible = home && this.indoor(focus) > 0;
    const fl = .85 + .15 * Math.sin(time.value * 11) * Math.sin(time.value * 7.3); const hx = home ? 0 : O.x, hz = home ? 0 : O.z; this.hallLights.forEach((l, i) => { l.position.x = [-7, 7, 0][i] + hx; l.position.z = [0, 0, -5][i] + hz; l.intensity = Math.abs(focus.x - hx) < 26 && Math.abs(focus.z - hz) < 26 ? 14 * fl : 0; });
    let al = this.altars[0] ?? NONE, ad = 1e9; for (const g of [...this.altars, ...this.altars2 ?? []]) { const d = Math.hypot(g.x - focus.x, g.z - focus.z); g.obj.visible = d < 34; if (d < ad) { ad = d; al = g; } }
    this.altarLight.position.set(al.x + Math.sin(al.a) * 2.7 + Math.cos(al.a) * .3, (al.y ?? this.assets.data.temple?.F0 ?? 0) + 1.75, al.z + Math.cos(al.a) * 2.7 - Math.sin(al.a) * .3); this.altarLight.intensity = ad < 14 ? 12 * fl : 0;
    let best = null, bd = 16 + this.day.night * 8; for (const f of this.fires) if (f.m.visible && f.size > .12) { const d = Math.hypot(f.x - focus.x, f.z - focus.z); if (d < bd) { bd = d; best = f; } }
    if (best) { this.fireLight.position.set(best.x, best.y + .6, best.z); this.fireLight.intensity = (best.size > .3 ? 16 : 5) * fl * (1 + this.day.night * .4); } else this.fireLight.intensity = 0;
    this.lamps_.update(dt || .016, focus);
  }
}
