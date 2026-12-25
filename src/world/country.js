// One of the far places: its temple or its lake, the bund with its sluices, the fields below, a few houses.
import { Glow } from './lamps.js';
import * as THREE from 'three';
import { World } from './world.js';
import { AREA } from './areas.js';
import { WELL, pathDist } from './terrain.js';
import { bakedStone, foliage, time, wetNight } from './materials.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// Ramappa's walls are rosy sandstone; Ghanpur's a paler, greyer brown
const TINT = { red: { granite: [1.42, 1.13, .98], floor: [1.22, 1.06, .95], statue: [1.42, 1.13, .98], trim: [1.32, 1.06, .92] }, grey: { granite: [1.22, 1.13, 1.0], floor: [1.10, 1.04, .94], statue: [1.22, 1.12, .98], trim: [1.14, 1.06, .95] } };
export class Country extends World {
  _mat(T) {
    if (this._cm) return this._cm; const r = T.rock_surface_d, n = T.rock_surface_n, m = this._cm = { ...this._stone(T) }, t = TINT[AREA.tint]; if (t) for (const k in t) { m[k] = k === 'trim' ? bakedStone(r, n, { uvd: T.trim_d, uvn: T.trim_n }) : bakedStone(r, n, { ...(k === 'floor' ? { rough: .72, stain: 0, bump: .55 } : k === 'statue' ? { scale: .9 } : {}) }), m[k].color.setRGB(...t[k]); }
    m.brick = bakedStone(T.clay_plaster_d, T.clay_plaster_n, { color: 0xffffff, scale: .8, bump: .8, stain: .9 }); m.brick.color.setRGB(1.35, .88, .68); m.gilt = new THREE.MeshStandardMaterial({ color: 0xc79a45, metalness: 1, roughness: .32 }); m.tile = bakedStone(T.clay_plaster_d, T.clay_plaster_n, { color: 0x9c7054, scale: 1.3, bump: .9, stain: .6 }); m.brass = bakedStone(T.clay_plaster_d, T.clay_plaster_n, { color: 0xd9a24a, scale: 2, bump: .1, stain: 0 });
    m.cloth = bakedStone(T.cotton_jersey_d, T.cotton_jersey_n, { color: 0xb5742a, scale: 2.4, bump: .3, stain: 0, side: THREE.DoubleSide }); m.cloth2 = bakedStone(T.cotton_jersey_d, T.cotton_jersey_n, { color: 0x8e2f22, scale: 2.4, bump: .3, stain: 0, side: THREE.DoubleSide }); return m;
  }
  /** set a finished model down with its colliders; ry in quarter turns for the colliders' sake */
  _pset(scene, cols, x, y, z, ry, far = 1.6) {
    const mats = this._mat(this.assets.tex), M = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z), R = new THREE.Matrix4(), c = Math.cos(ry), s = Math.sin(ry), h = Math.abs(c) > .7; scene.updateMatrixWorld(true);
    scene.traverse(o => { if (!o.isMesh) return; const mat = mats[o.material.name]; if (!mat) throw new Error('no material for ' + o.material.name); const m = new THREE.Mesh(o.geometry, mat); m.applyMatrix4(R.multiplyMatrices(M, o.matrixWorld)); m.castShadow = m.receiveShadow = true; this.statics.push(m); this.scene.add(m); this.far.push([m, x, z, far]); });
    for (const b of cols) this.physics.box(x + b[0] * c + b[1] * s, z - b[0] * s + b[1] * c, h ? b[2] : b[3], h ? b[3] : b[2], b[4] + y, b[5] + y, b[5] - b[4] > 1.4 ? { solid: true } : {});
  }
  _temple(T) {
    this.info = { cage: [1e6, 1e6] }; const n = AREA.models[0]; if (!n) return; const d = this.assets.data[n], ph = this.physics, mats = this._mat(T); this.F0 = d.F0;
    if (this.q.temple !== 'lo') this.temple = this._addStatic(this.assets.gltf[n].scene, mats); const k = this.statics.length; this.templeLo = this._addStatic(this.assets.gltf[n + '_lo'].scene, mats); if (this.temple) this.statics.length = k;
    ph.decks = []; for (const c of d.col) { ph.box(...c, c[5] - c[4] > 3 && Math.min(c[2], c[3]) > .3 ? { solid: true } : {}); const m = Math.min(c[2], c[3]); if (c[4] < -.5 && c[5] > .15 && (m < .25 && c[5] < d.F0 + .05 && Math.max(c[2], c[3]) > .9 || m > 1.2 && c[5] < 1.7)) ph.decks.push({ x: c[0], z: c[1], hx: c[2], hz: c[3], y: c[5] }); } for (const c of [...d.deck ?? [], ...d.floor ?? []]) { ph.box(...c); ph.decks.push({ x: c[0], z: c[1], hx: c[2], hz: c[3], y: c[5] }); }
    if (d.floor) { ph.box(0, 0, 12, 12, d.F0 + 3.05, 8, { camOnly: true }); const w = new THREE.Mesh(new THREE.BoxGeometry(6, 2.92, 3.5), new THREE.MeshStandardMaterial({ map: T.rock_surface_d, normalMap: T.rock_surface_n, color: 0x6e5c46, roughness: .95, side: THREE.BackSide, envMapIntensity: 0, emissive: 0x120b06 })); w.position.set(-12.55, d.F0 + 1.47, 0); const g = w.geometry, ix = Array.from(g.index.array); ix.splice(0, 6); g.setIndex(ix); w.receiveShadow = true; this.scene.add(w); }
  }
  _site(T) {
    const A = this.assets.gltf, D = this.assets.data.city, t = this.terrain, L = AREA.lake, ph = this.physics;
    for (const [k, x, z, ry] of AREA.houses ?? []) { const q = D[k]; this._pset(A['city_' + k].scene, q.col, x, t.surface(x, z), z, ry); for (const b of q.cam) ph.box(x + b[0], z + b[1], b[2], b[3], b[4], b[5], { camOnly: true, solid: true }); }
    AREA.camps.forEach((c, i) => { const y = t.surface(c.x, c.z); this._pset(A.city_camp.scene, D.camp.col, c.x, y, c.z, [0, Math.PI / 2, Math.PI][i % 3], 1.4); this.fire(c.x, y + .22, c.z, .5, true); });
    this.sluices = []; if (!L) return; const B = AREA.bounds, z0 = AREA.dam.z + 1;
    const w = this.lakeMesh = new THREE.Mesh(new THREE.PlaneGeometry(L.rx * 2.7, B.z1 - z0).rotateX(-Math.PI / 2), this.water(0x1f3634, .93)); w.position.set(L.x, L.level, (B.z1 + z0) / 2); w.receiveShadow = true; this.scene.add(w);
    // stone facing along the water side of the bund, and the way down to the boat
    const r = (i => () => { i = i * 16807 % 2147483647; return i / 2147483647; })(41), q = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), land = AREA.landing?.[0] ?? 1e9;
    for (let x = AREA.dam.x0; x < AREA.dam.x1; x += 1.5) for (let k = 0; k < 6; k++) { const X = x + (k % 2) * .75 + r() * .3, z = AREA.dam.z + 3.4 + k * 1.25 + r() * .3; if (Math.abs(X - land) < 5 && k > 0) continue; const y = t.surface(X, z); q.push([X, y + .02, z, r]); }
    const im = new THREE.InstancedMesh(this._block(1.5, .7, 1.35), this._mat(T).granite, q.length); q.forEach(([x, y, z], i) => { const s = Math.atan(t.surface(x, z - .6) - t.surface(x, z + .6)) / 1.2; im.setMatrixAt(i, M.compose(V(x, y, z), Q.setFromEuler(E.set(s + (r() - .5) * .12, (r() - .5) * .2, (r() - .5) * .1)), V(1, 1, 1))); }); im.computeBoundingSphere(); im.castShadow = im.receiveShadow = true; this.statics.push(im); this.scene.add(im);
    if (AREA.landing) this._pset(A.landing.scene, [], land, L.level + .55, AREA.dam.z + 4.4, Math.PI, 1.6);
    for (const s of AREA.sluices ?? []) this._psluice(s, T); this._pfields(T);
  }
  _block(w, h, d) { const g = new THREE.BoxGeometry(w, h, d, 2, 1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i) / w, b = p.getZ(i) / d; p.setY(i, p.getY(i) * (1 - .18 * (a * a + b * b))); } g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(p.count * 4).fill(1), 4)); return g; }
  water(color, opacity) {
    const m = new THREE.MeshStandardMaterial({ color, roughness: .08, metalness: 0, envMapIntensity: .75, transparent: opacity < 1, opacity });
    m.onBeforeCompile = s => { wetNight(s); s.uniforms.uTime = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vq;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvq = ( modelMatrix * vec4( position, 1. ) ).xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying vec2 vq;').replace('#include <normal_fragment_maps>', 'vec2 rp = ( vec2( sin( vq.x * 1.7 + uTime * 1.1 + sin( vq.y * .6 ) ) + sin( vq.y * 2.6 - uTime * 1.3 + vq.x ), cos( vq.y * 2.1 + uTime * .9 ) + sin( vq.x * 3.1 + uTime * 1.5 - vq.y ) ) * .020 + vec2( sin( vq.x * .31 + uTime * .4 ), cos( vq.y * .27 - uTime * .35 ) ) * .016 ) / ( 1. + length( vViewPosition ) * .055 ); normal = normalize( normal + ( viewMatrix * vec4( rp.x, 0., rp.y, 0. ) ).xyz );'); };
    return m;
  }
  /** the tower in the water, its rod, and the channel that fills when the rod is raised */
  _psluice(s, T) {
    const L = AREA.lake, z = AREA.dam.z + 11.4, y = L.level + .75, ph = this.physics; this._pset(this.assets.gltf.sluice.scene, [], s.x, y, z, Math.PI, 2.4); ph.box(s.x, z - 3.8, .75, 3.3, y - 2, y + .53); for (const k of [-1, 1]) ph.box(s.x + k * 1.05, z, .36, .36, -2, y + 3.8, { solid: true });
    // brick mouth on the dry side
    const dz = AREA.dam.z - (AREA.dam.slope ?? 19) + 1.5, t = this.terrain, g = new THREE.Group(), gr = this._mat(T).granite; for (const [w, h, d, x, yy] of [[.5, 1.7, 2.4, -1.1, .6], [.5, 1.7, 2.4, 1.1, .6], [3.1, .45, 2.8, 0, 1.6]]) { const m = new THREE.Mesh(this._block(w, h, d), gr); m.position.set(x, yy, 0); m.castShadow = m.receiveShadow = true; this.statics.push(m); g.add(m); } const dark = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.4), new THREE.MeshBasicMaterial({ color: 0x070504 })); dark.rotation.y = Math.PI; dark.position.set(0, .7, .3); g.add(dark); g.position.set(s.x, t.surface(s.x, dz) - .1, dz); this.scene.add(g); ph.box(s.x, dz, 1.4, 1.2, -1, g.position.y + 1.8, { solid: true });
    const P = [[s.x, dz - .6], ...s.to], pos = [], id = []; let n = 0; for (let i = 0; i < P.length - 1; i++) { const [a, b] = [P[i], P[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.ceil(l / 1.2), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; for (let k = i ? 1 : 0; k <= m; k++) { const x = a[0] + (b[0] - a[0]) * k / m, zz = a[1] + (b[1] - a[1]) * k / m, hh = Math.max(t.surface(x, zz), t.surface(x + nx * .8, zz + nz * .8), t.surface(x - nx * .8, zz - nz * .8)) + .05; pos.push(x + nx * .85, hh, zz + nz * .85, x - nx * .85, hh, zz - nz * .85); if (n) id.push(n * 2 - 2, n * 2 - 1, n * 2, n * 2 - 1, n * 2 + 1, n * 2); n++; } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(id); geo.computeVertexNormals(); const mat = this.water(0x3a5450, .9); mat.side = THREE.DoubleSide; const c = new THREE.Mesh(geo, mat); c.renderOrder = 1; geo.setDrawRange(0, 0); this.scene.add(c);
    this.sluices.push({ x: s.x, z: AREA.dam.z + 2.4, mouth: V(s.x, g.position.y + .5, dz - 1), geo, n: id.length, k: 0, open: false, end: s.to.at(-1) });
  }
  /** rice below the bund: shallow water, low mud ridges, bright young plants */
  _pfields(T) {
    const t = this.terrain, plant = foliage(T.plants, { sway: .07, tint: 0xa9d06a, alphaTest: .35, trans: .9, gain: 1.5 }), mud = bakedStone(T.clay_plaster_d, T.clay_plaster_n, { color: 0x7c6248, scale: .6, stain: 0 }), spots = []; this.paddy = [];
    for (const [x0, z0, x1, z1] of AREA.fields) { const w = (x1 - x0) / 2, nz = Math.max(2, Math.round((z1 - z0) / 17)), d = (z1 - z0) / nz; for (let i = 0; i < 2; i++) for (let j = 0; j < nz; j++) { const cx = x0 + w * (i + .5), cz = z0 + d * (j + .5); let y = -1e9; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) y = Math.max(y, t.surface(cx + a * w * .45, cz + b * d * .45)); y += .06; const m = new THREE.Mesh(new THREE.PlaneGeometry(w - .7, d - .7).rotateX(-Math.PI / 2), this._pw ??= this.water(0x4a5a48, .86)); m.position.set(cx, y, cz); m.receiveShadow = true; this.scene.add(m); this.paddy.push(m);
      for (const [a, b, e, f] of [[cx, cz - d / 2, w + .5, .6], [cx, cz + d / 2, w + .5, .6], [cx - w / 2, cz, .6, d], [cx + w / 2, cz, .6, d]]) { const q = new THREE.Mesh(this._block(e, .42, f), mud); q.position.set(a, y + .02, b); q.receiveShadow = true; this.scene.add(q); } for (let a = -w / 2 + .9; a < w / 2 - .6; a += .95) for (let b = -d / 2 + .9; b < d / 2 - .6; b += .95) spots.push([cx + a + Math.sin(a * 9 + b) * .1, y - .03, cz + b]); } }
    this._rice = [plant, spots];
  }
  _grass(T) { super._grass(T); const [mat, L] = this._rice ?? []; if (!L?.length) return; const g = this.cards([.02, .505, .98, .748], .85, .62, -.03), im = new THREE.InstancedMesh(g, mat, L.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = V(0, 1, 0); L.forEach(([x, y, z], i) => im.setMatrixAt(i, M.compose(V(x, y, z), Q.setFromAxisAngle(Y, i * 2.4), V(1, .85 + (i % 7) * .05, 1)))); im.computeBoundingSphere(); im.receiveShadow = true; this.scene.add(im); }
  _props() {
    this.hallLights = []; this.fireLight = new Glow(0xff8a3a, 0, 15, 1.7); this.scene.add(this.fireLight); this._lampGeo = new THREE.LatheGeometry([[0, 0], [.17, 0], [.18, .03], [.06, .06], [.035, .3], [.05, .34], [.035, .38], [.03, .82], [.05, .86], [.05, .9], [.15, .95], [.17, .99], [.15, .985], [.0, .96]].map(p => new THREE.Vector2(...p)), 24); this._brass = new THREE.MeshStandardMaterial({ color: 0xb98b3e, metalness: 1, roughness: .34 });
    const lamp = (x, z, y) => { const l = new THREE.Mesh(this._lampGeo, this._brass); l.position.set(x, y, z); l.castShadow = true; this.statics.push(l); this.scene.add(l); this.fire(x, y + 1, z, .13, true); };
    if (AREA.id === 'ramappa') { for (const z of [1.75, -1.75]) lamp(-8.4, z, this.F0); for (const [x, z] of [[24.6, 3.4], [24.6, -3.4]]) lamp(x, z, this.terrain.surface(x, z)); this.hallLights = [[-7, 3.2 + 1, 0], [3, 4.2, 0]].map(([x, y, z]) => { const l = new Glow(0xffb374, 9, 13, 1.6); l.position.set(x, y, z); this.scene.add(l); return l; }); }
    if (AREA.id === 'ghanpur') for (const [x, z] of [[12.4, 2.4], [12.4, -2.4], [6.6, -19.4]]) lamp(x, z, this.terrain.surface(x, z));
    for (const s of AREA.sights) if (s.slab) { const [x, z] = s.slab, y = this.terrain.surface(x, z), m = new THREE.Mesh(this._block(1.15, 2.5, .3), this._mat(this.assets.tex).dolerite); m.position.set(x, y + 1.05, z); m.castShadow = m.receiveShadow = true; this.statics.push(m); this.scene.add(m); this.physics.box(x, z, .6, .2, y - 1, y + 2.3); }
  }
  _gods(T) {
    this.altars = []; this.altarLight = new Glow(0xffc890, 0, 7, 1.5); this.scene.add(this.altarLight); if (!AREA.altars.length) return; const src = this.assets.gltf[this.q.temple !== 'lo' ? 'gods' : 'gods_lo'].scene; src.updateMatrixWorld(true);
    for (const g of AREA.altars) { const o = src.getObjectByName(g.n).clone(true); o.traverse(m => { if (!m.isMesh) return; const n = m.material.name; m.material = m.material.clone(); m.material.vertexColors = true; m.material.side = THREE.DoubleSide; m.material.envMapIntensity = .25; if (n === 'stone') { m.material.color.set(0x222225); m.material.roughness = .34; } }); const h = new THREE.Group(); h.add(o); h.position.set(g.x, this.F0 + .02, g.z); h.rotation.y = g.a; this.scene.add(h); this.altars.push({ ...g, obj: h, y: this.F0 }); for (const e of [-1.05, 1.05]) { const x = g.x + .75, z = g.z - e, l = new THREE.Mesh(this._lampGeo, this._brass); l.scale.setScalar(.62); l.position.set(x, this.F0, z); this.scene.add(l); this.fire(x, this.F0 + .62, z, .07, true); } }
  }
  _motes() { super._motes(); this.motes.visible = false; }
  _looseThings() { this.loose(AREA.loose); }
  indoor(q) { if (AREA.id !== 'ramappa' || q.y < this.F0 - .4) return 0; const x = Math.abs(q.x), z = Math.abs(q.z); return x < 7.6 && z < 7.6 ? .6 : x < 12 && z < 4.8 || z < 12 && x < 4.8 ? .3 : 0; }
  update(dt, focus, cam) {
    super.update(dt, focus, cam); for (const s of this.sluices) if (s.open && s.k < 1) { s.k = Math.min(1, s.k + dt * .16); s.geo.setDrawRange(0, Math.floor(s.k * s.n / 6) * 6); } if (this.temple) { const far = Math.hypot(cam.x, cam.z) > this.q.templeNear + 12; this.temple.visible = !far || this.sunStatic.shadow.needsUpdate; this.templeLo.visible = far && !this.temple.visible; }
  }
}
void WELL; void pathDist;
