import { Glow } from './lamps.js';
// Warangal Fort: the temple centre with its four toranas, the market street, the west wall, gate and moat.
import { blocks } from './blocks.js';
import * as THREE from 'three';
import { World, LOOSE } from './world.js';
import { ring, TURNS, turn, TANK, LOTS, O, LAKE, BHADRA, CAMPS, HILLS, SIDDHA, MATTE, VILLAGE } from './plan.js';
import { bakedStone, time, wetNight } from './materials.js';

/** the gates stand 150 m apart north to south and 132 m east to west */
export const TORANAS = [{ id: 't_n', x: 0, z: -75, ry: 0 }, { id: 't_e', x: 66, z: 0, ry: Math.PI / 2 }, { id: 't_s', x: 0, z: 75, ry: 0 }, { id: 't_w', x: -66, z: 0, ry: Math.PI / 2 }].map(q => ({ ...q, x: q.x + O.x, z: q.z + O.z }));

/** cut one long mesh into blocks so that only what the camera sees is drawn */
export class Fort extends World {
  /** the temple in the middle of the city borrows the building of the Thousand Pillar Temple */
  _temple(T) {
    super._temple(T); const d = this.assets.data.temple, ph = this.physics, n = this.scene.children.length; void n; const mats = this._stone(T), put = g => { g.position.set(O.x, 0, O.z); return g; };
    if (this.temple) this.temple2 = put(this._addStatic(this.assets.gltf.temple.scene, mats)); const k = this.statics.length; this.temple2Lo = put(this._addStatic(this.assets.gltf.temple_lo.scene, mats)); if (this.temple2) this.statics.length = k;
    for (const c of d.col) c[0] === 'ramp' ? ph.ramp(c[1] + O.x, c[2] + O.z, c[3], c[4], c[5], c[6]) : ph.box(c[0] + O.x, c[1] + O.z, ...c.slice(2)); for (const [a, b] of [[17.45, 13.9], [16.1, 15.6], [14.8, 17.45], [13.9, 17.45]]) ph.box(O.x, O.z, a, b, -2, d.P0);
    const room = new THREE.MeshStandardMaterial({ map: T.rock_surface_d, normalMap: T.rock_surface_n, color: 0x6e5c46, roughness: .95, side: THREE.BackSide, envMapIntensity: 0, emissive: 0x120b06 });
    for (const [x, z, w, dd] of [[-12.55, 0, 6.0, 3.5], [12.55, 0, 6.0, 3.5], [0, -12.55, 3.5, 6.0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 2.92, dd), room); m.position.set(x + O.x, d.F0 + 1.47, z + O.z); m.receiveShadow = true; const open = x < 0 ? 0 : x > 0 ? 1 : 4, ix = Array.from(m.geometry.index.array); ix.splice(open * 6, 6); m.geometry.setIndex(ix); this.scene.add(m); }
    ph.box(O.x, O.z + 1.5, 7.4, 10.4, d.F0 + 3.05, 8, { camOnly: true });
  }
  _site(T) {
    super._site(T); this._outer();
    const d = this.assets.data.fort, ph = { box: (x, z, ...r) => this.physics.box(x + O.x, z + O.z, ...r), ramp: (x, z, ...r) => this.physics.ramp(x + O.x, z + O.z, ...r) }; this.city = d; const root = new THREE.Group(); root.position.set(O.x, 0, O.z); this.scene.add(root); this.root = root;
    const mats = { ...this._stone(T), granite: bakedStone(T.rock_surface_d, T.rock_surface_n, { color: 0xd9d6d0, scale: .42, stain: .8 }), mud: bakedStone(T.clay_plaster_d, T.clay_plaster_n, { color: 0xc99a72, scale: .5, stain: .5 }), cloth: bakedStone(T.cotton_jersey_d, T.cotton_jersey_n, { color: 0x5e4122, scale: 5, bump: .7, stain: 0, side: THREE.DoubleSide }), cloth2: bakedStone(T.cotton_jersey_d, T.cotton_jersey_n, { color: 0x4a1a14, scale: 5, bump: .7, stain: 0, side: THREE.DoubleSide }) };
    const src = this.assets.gltf.fort.scene; src.updateMatrixWorld(true);
    // the west road, its houses, gate, wall and moat stand once in the file and are set down four times; the geometry is shared, so three more cost almost no memory
    src.traverse(o => { if (!o.isMesh) return; const mat = mats[o.material.name]; if (!mat) throw new Error('no material for ' + o.material.name); for (const g of blocks(o, 44)) { const c = g.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(o.matrixWorld), arm = c.x < -80; for (let k = 0; k < (arm ? 4 : 1); k++) { const m = new THREE.Mesh(g, mat); m.applyMatrix4(o.matrixWorld); if (k) m.applyMatrix4(new THREE.Matrix4().makeRotationY(TURNS[k])); m.receiveShadow = true; m.castShadow = true; const [x, z] = turn(c.x, c.z, k); this.far.push([m, x + O.x, z + O.z, ring(x, z) > 225 ? 2.2 : 1]); if (o.material.name !== 'trim') this.statics.push(m); root.add(m); } } });
    for (const c of d.col) for (let k = 0; k < (c[0] < -72 ? 4 : 1); k++) { const [x, z] = turn(c[0], c[1], k); ph.box(x, z, k > 1 ? c[3] : c[2], k > 1 ? c[2] : c[3], c[4], c[5]); }
    for (const c of d.ramp) { ph.ramp(...c.slice(1)); const [, x, z0, hw, len, y0, y1] = c; for (let k = 1; k < 4; k++) for (let i = 0; i < 26; i++) { const [a, b] = turn(x, z0 + (i + .5) * len / 26, k); ph.box(a, b, k > 1 ? len / 52 : hw, k > 1 ? hw : len / 52, -1, y1 + (y0 - y1) * i / 26); } }
    this._city(mats); this._later();
    this.lamps2 = d.lamps.map(([x, z]) => ({ x: x + O.x, z: z + O.z, lit: false, y: 1.36, fire: this.fire(x + O.x, 1.40, z + O.z, .16, false) }));
    // the four toranas: two levels of detail, stone colour from modern photographs
    const n = T.rock_surface_n, r = T.rock_surface_d, tm = { granite: bakedStone(r, n, { color: 0xe9edf2, scale: .8, bump: .6, stain: .6 }), statue: bakedStone(r, n, { color: 0xc3cbcd, scale: 1.4, stain: 0, bump: .35 }), trimtor: bakedStone(r, n, { color: 0xa5a8ab, uvd: T.torana_d, uvn: T.torana_n }) };
    const M = new THREE.Matrix4(); this.gates = TORANAS.map(q => { const t = { ...q, x: q.x - O.x, z: q.z - O.z };
      M.makeRotationY(t.ry).setPosition(t.x, 0, t.z); const lod = ['torana', 'torana_far'].map((k, i) => { const g = new THREE.Group(), s = this.assets.gltf[k].scene; s.updateMatrixWorld(true); s.traverse(o => { if (!o.isMesh) return; const m = new THREE.Mesh(o.geometry, tm[o.material.name]); m.applyMatrix4(o.matrixWorld); m.applyMatrix4(M); m.receiveShadow = m.castShadow = true; if (i) this.statics.push(m); g.add(m); }); root.add(g); return g; });
      for (const [x, z, hx, hz, y0, y1] of this.assets.data.torana.col) t.ry ? ph.box(t.x + z, t.z - x, hz, hx, y0, y1) : ph.box(t.x + x, t.z + z, hx, hz, y0, y1); return { ...q, lod };
    });
    // water in the moat
    const w = new THREE.Mesh(new THREE.PlaneGeometry(650, 650).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1f2c22, roughness: .10, metalness: 0, envMapIntensity: .55 })); w.position.set(0, -1.15, 0); w.receiveShadow = true; root.add(w); const lake = new THREE.Mesh(new THREE.CircleGeometry(LAKE.r + 3, 48).rotateX(-Math.PI / 2), w.material); lake.position.set(LAKE.x, -.75, LAKE.z); lake.receiveShadow = true; this.scene.add(lake);
    w.material.onBeforeCompile = s => { wetNight(s); s.uniforms.uTime = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vq;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvq = position.xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying vec2 vq;').replace('#include <normal_fragment_maps>', 'vec2 rp = vec2( sin( vq.x * 1.7 + uTime * .9 ) + sin( vq.y * 2.3 - uTime * .7 ) + sin( ( vq.x + vq.y ) * 4.1 + uTime * 1.3 ) * .5, cos( vq.y * 1.9 + uTime * .8 ) + sin( vq.x * 2.9 + uTime * .5 ) ) * .016; normal = normalize( normal + ( viewMatrix * vec4( rp.x, 0., rp.y, 0. ) ).xyz );'); };
    this._banners(d.banners.flatMap(q => q[0] < -72 ? [0, 1, 2, 3].map(k => turn(q[0], q[1], k)) : [q]).map(q => [q[0] + O.x, q[1] + O.z]));
  }
  /** quarters, corner walls, the great rock and its tank. Copies are drawn in groups and only near the camera */
  _city(mats) {
    const D = this.assets.data.city, ph = { box: (x, z, ...r) => this.physics.box(x + O.x, z + O.z, ...r) }, root = this.root, M = new THREE.Matrix4(), R = new THREE.Matrix4(); mats.tile = bakedStone(this.assets.tex.clay_plaster_d, this.assets.tex.clay_plaster_n, { color: 0x9c7054, scale: 1.3, bump: .9, stain: .6 }); mats.brass = bakedStone(this.assets.tex.clay_plaster_d, this.assets.tex.clay_plaster_n, { color: 0xd9a24a, scale: 2, bump: .1, stain: 0 });
    const part = k => { const s = this.assets.gltf['city_' + k].scene, o = []; s.updateMatrixWorld(true); s.traverse(m => { if (m.isMesh) o.push(m); }); return o; };
    const col = (k, x, z, ry) => { const c = Math.round(Math.cos(ry)), s = Math.round(Math.sin(ry)), solid = k === 'court', put = (b, o) => ph.box(x + b[0] * c + b[1] * s, z - b[0] * s + b[1] * c, s ? b[3] : b[2], s ? b[2] : b[3], b[4], b[5], o); for (const b of D[k].col) put(b, solid ? { solid: b[5] > 1.5 } : {}); for (const b of D[k].cam) put(b, { camOnly: true, solid: true }); };
    const groups = new Map(), C = 58; for (const l of LOTS) { const k = `${l.k},${Math.floor(l.x / C)},${Math.floor(l.z / C)}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(l); col(l.k, l.x, l.z, l.ry); }
    const mat = n => { const m = mats[n]; if (!m) throw new Error('no material for ' + n); return m; };
    for (const L of groups.values()) for (const o of part(L[0].k)) { const i = new THREE.InstancedMesh(o.geometry, mat(o.material.name), L.length); let x = 0, z = 0; L.forEach((l, n) => { i.setMatrixAt(n, M.makeRotationY(l.ry).setPosition(l.x, 0, l.z).multiply(o.matrixWorld)); x += l.x / L.length; z += l.z / L.length; }); i.computeBoundingSphere(); i.castShadow = i.receiveShadow = true; this.statics.push(i); root.add(i); this.far.push([i, x + O.x, z + O.z, .8]); }
    this._mat2 = mat; this._part = part;
    const single = (k, x, z, ry, f) => { M.makeRotationY(ry).setPosition(x, 0, z); for (const o of part(k)) { const m = new THREE.Mesh(o.geometry, mat(o.material.name)); m.applyMatrix4(R.multiplyMatrices(M, o.matrixWorld)); m.castShadow = m.receiveShadow = true; this.statics.push(m); root.add(m); this.far.push([m, x + O.x, z + O.z, f]); } };
    // four slanting walls close the ring
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const a = Math.atan2(sz, -sx), ax = Math.sin(a), az = Math.cos(a), ox = sx * Math.SQRT1_2, oz = sz * Math.SQRT1_2; for (let i = 0; i < 4; i++) { const s = (i - 1.5) * 38.4, x = sx * 187.5 + ax * s, z = sz * 187.5 + az * s; single('wall', x, z, a, 2.2); for (let q = -18.6; q <= 18.6; q += 2.4) for (const u of Math.abs(q) < 6.4 ? [1.4, 4.4, 7.6, 10.6, 13.6] : [1.4, 4.4]) ph.box(x + ax * q + ox * u, z + az * q + oz * u, 1.6, 1.6, -1, 7.6); for (let q = -19; q < 19; q += 1.6) { const e = Math.abs(q) < 6.5 ? 14.9 : 5.3; ph.box(x + ax * q + ox * e, z + az * q + oz * e, .7, .7, 7.5, 9.1); } } }
    single('rock', TANK.x, TANK.z, 0, 2); for (const b of D.rock.col) ph.box(TANK.x + b[0], TANK.z + b[1], b[2], b[3], b[4], b[5]);
    // kerb stones keep people out of the tank and the corner moats
    const K = []; for (let a = 0; a < 6.283; a += 1.7 / (TANK.r + 1)) { const x = TANK.x + Math.cos(a) * (TANK.r + 1), z = TANK.z + Math.sin(a) * (TANK.r + 1); if (!(Math.abs(x - TANK.x) < 2.6 && z > TANK.z)) K.push([x, z, -a]); } for (const s of [-1, 1]) for (let z = TANK.z + 16; z < TANK.z + TANK.r; z += 1.7) K.push([TANK.x + s * 2.6, z, 0]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const d of [257, 304]) { const e = (d - 240) * Math.SQRT2 + 375; for (let t = 150; t < e - 150; t += 1.25) K.push([sx * t, sz * (e - t), sx * sz * Math.PI / 4]); }
    const kg = new THREE.InstancedMesh(new THREE.BoxGeometry(.7, 1.25, 1.66), new THREE.MeshStandardMaterial({ map: this.assets.tex.rock_surface_d, normalMap: this.assets.tex.rock_surface_n, color: 0xa39d92, roughness: .95 }), K.length); K.forEach(([x, z, a], i) => { kg.setMatrixAt(i, M.makeRotationY(a).setPosition(x, .35, z)); ph.box(x, z, .62, .62, -1, 1.5); }); kg.castShadow = kg.receiveShadow = true; kg.computeBoundingSphere(); this.statics.push(kg); root.add(kg);
  }
  _props() {
    super._props();
    const A = this.assets.gltf, put = (n, x, z, s, a = 0, y = 0) => { const g = A[n].scene.clone(); g.position.set(x + O.x, y, z + O.z); g.scale.setScalar(s); g.rotation.y = a; if (LOOSE.test(n)) { this.scene.add(g); this.movables.push([g, n]); return; } g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; this.statics.push(o); } }); this.scene.add(g); };
    const goods = ['wicker_basket_01', 'planter_pot_clay', 'brass_pot_01', 'wooden_bucket_01', 'brass_vase_03', 'brass_pot_02'], X = [-90, -101, -128, -138, -166, -177, -190, -214];
    X.forEach((x, i) => { const z = i % 2 ? 5.8 : -5.8, s = i % 2 ? -1 : 1; for (let k = 0; k < 3; k++) put(goods[(i + k * 2) % 6], x - .9 + k * .8, z + s * .25, [1, 1.1, .9, .7, 1.5, .9][(i + k * 2) % 6], k, .6); put(goods[(i + 1) % 2], x + 1.9, z + s * .6, 1.5, i); });
  }
  /** Bhadrakali's shrine by her lake, and the camps of the robber bands */
  _outer() {
    const D = this.assets.data.city; this._later = () => {
      const inner = bakedStone(this.assets.tex.rock_surface_d, this.assets.tex.rock_surface_n, { color: 0x8a7458, scale: .6, stain: .5 }), T = new THREE.Matrix4(), R = new THREE.Matrix4(), set = (k, x, z, ry, y) => { T.makeRotationY(ry).setPosition(x, y, z); for (const o of this._part(k)) { const m = new THREE.Mesh(o.geometry, o.material.name === 'dark' && /shrine|bhadra/.test(k) ? inner : this._mat2(o.material.name)); m.applyMatrix4(R.multiplyMatrices(T, o.matrixWorld)); m.castShadow = m.receiveShadow = true; this.statics.push(m); this.scene.add(m); this.far.push([m, x, z, 1.4]); } const c = Math.cos(ry), s = Math.sin(ry); for (const b of D[k].col) { const h = Math.abs(c) > .7; this.physics.box(x + b[0] * c + b[1] * s, z - b[0] * s + b[1] * c, h ? b[2] : b[3], h ? b[3] : b[2], b[4] + y, b[5] + y, b[5] > 1.4 ? { solid: true } : {}); } };
      for (const [k, x, z, a] of VILLAGE) set(k, x, z, a, this.terrain.surface(x, z)); set('bhadra', BHADRA.x, BHADRA.z, 0, this.terrain.surface(BHADRA.x, BHADRA.z)); for (const [i, c] of CAMPS.entries()) { const y = this.terrain.surface(c.x, c.z); if (c.id !== 'raid') { set('camp', c.x, c.z, [0, Math.PI / 2, Math.PI, -Math.PI / 2][i % 4], y); this.fire(c.x, y + .22, c.z, .5, true); } }
      // the old shrines on their hills and along the temple road. All of these small buildings are our reconstruction
      const top = (x, z) => this.terrain.surface(x, z), [pad, , , urs] = HILLS; set('shrine', pad.x, pad.z - 2, 0, top(pad.x, pad.z - 2)); set('shrine', SIDDHA.x, SIDDHA.z - 2, 0, top(SIDDHA.x, SIDDHA.z - 2)); for (const [x, z, a] of [[-14, -7, Math.PI / 2], [-13, 9, Math.PI / 2], [13, -4, -Math.PI / 2]]) set('shrine', MATTE.x + x, MATTE.z + z, a, top(MATTE.x + x, MATTE.z + z));
      const black = bakedStone(this.assets.tex.rock_surface_d, this.assets.tex.rock_surface_n, { color: 0x4a4a4e, scale: 1.2, bump: .3, stain: 0 }), grey = bakedStone(this.assets.tex.rock_surface_d, this.assets.tex.rock_surface_n, { color: 0xb0a594, scale: .5, stain: .6 }), stand = (m, x, y, z) => { m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; this.statics.push(m); this.scene.add(m); this.far.push([m, x, z, 1.4]); };
      const block = (w, h, d) => { const g = new THREE.BoxGeometry(w, h, d); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 4).fill(1), 4)); return g; };
      { const x = pad.x + 3.4, z = pad.z + 3.6, y = top(x, z); stand(new THREE.Mesh(block(.95, .5, .95), grey), x, y + .15, z); stand(new THREE.Mesh(block(.56, 2.5, .56), black), x, y + 1.6, z); stand(new THREE.Mesh(block(.72, .2, .72), black), x, y + 2.9, z); this.physics.box(x, z, .45, .45, y - 1, y + 3); }
      { const x = urs.x - 1, z = urs.z, y = top(x, z); stand(new THREE.Mesh(block(1.5, 3.4, 6.2), grey), x, y + 1.2, z); for (const k of [-1, 0, 1]) stand(new THREE.Mesh(block(.06, 2.0, 1.75), black), x + .77, y + 1.55, z + k * 1.95); this.physics.box(x, z, .8, 3.1, y - 1, y + 2.9); }
      for (const s of [-1, 1]) for (const d of [6.4, 9.6]) this.fire(BHADRA.x + s * 2.6, this.terrain.surface(BHADRA.x, BHADRA.z) + 1.42, BHADRA.z + d, .13, true);
    };
  }
  _gods(T) {
    super._gods(T); this._smallGods(); const l = this.altars[0], F0 = this.assets.data.temple.F0; // three lingas, a common form of Kakatiya triple shrine
    this.altars2 = [{ ...l }, { ...l, x: 0, z: -12.9, a: 0, eye: [0, -8.0] }, { ...l, x: 12.9, z: 0, a: -Math.PI / 2, eye: [8.0, 0] }].map(a => { const obj = l.obj.clone(true); obj.position.set(a.x + O.x, F0 + .02, a.z + O.z); obj.rotation.y = a.a; this.scene.add(obj); for (const e of [-1.05, 1.05]) { const c = Math.cos(a.a), s = Math.sin(a.a), x = a.x + c * e + s * .75 + O.x, z = a.z - s * e + c * .75 + O.z, m = new THREE.Mesh(this._lampGeo, this._brass); m.scale.setScalar(.62); m.position.set(x, F0, z); this.scene.add(m); this.fire(x, F0 + .62, z, .07, true); } return { ...a, x: a.x + O.x, z: a.z + O.z, eye: [a.eye[0] + O.x, a.eye[1] + O.z], obj, card: 'svayambhu' }; });
  }
  /** the small shrines: a linga for Shiva, and for the goddesses the plain stone form, dressed and marked, that villages have long given her. Which image stood in each is not known */
  _smallGods() {
    const top = (x, z) => this.terrain.surface(x, z), linga = this.altars[0].obj, light = (x, y, z) => { const g = new Glow(0xffb060, 5, 5, 1.5); g.position.set(x, y, z); this.scene.add(g); };
    const lamps = (x, y, z, a, w, f, s) => { for (const e of [-w, w]) { const X = x + Math.cos(a) * e + Math.sin(a) * f, Z = z - Math.sin(a) * e + Math.cos(a) * f, m = new THREE.Mesh(this._lampGeo, this._brass); m.scale.setScalar(s); m.position.set(X, y, Z); this.scene.add(m); this.fire(X, y + s, Z, .05, true); } light(x + Math.sin(a) * (f + .25), y + 1.5 * s + .5, z + Math.cos(a) * (f + .25)); };
    const shiva = (x, y, z, a, s) => { const o = linga.clone(true); o.position.set(x, y, z); o.rotation.y = a; o.scale.setScalar(s); this.scene.add(o); this.far.push([o, x, z, .8]); };
    const M = (color, rough = .85, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }), stone = M(0x1c1b1d, .5), red = new THREE.MeshStandardMaterial({ color: 0x7a1410, roughness: .9, normalMap: this.assets.tex.cotton_jersey_n, side: THREE.DoubleSide }), gold = M(0xc9973a, .35, .85), flower = M(0xd97a14), kum = M(0xa01410), tur = M(0xd9a42a), eye = M(0xd8d4c8, .3, .5), black = M(0x0c0b0b, .3);
    const amma = (x, y, z, a, s) => {
      const g = new THREE.Group(), put = (geo, m, X, Y, Z, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(X, Y, Z); o.rotation.x = rx; o.receiveShadow = true; g.add(o); }, lathe = p => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), 28);
      put(new THREE.BoxGeometry(1.05, .20, .66), stone, 0, .10, 0); put(new THREE.BoxGeometry(.88, .10, .54), stone, 0, .25, 0); put(new THREE.SphereGeometry(1, 28, 20).scale(.30, .62, .22), stone, 0, .84, 0); // the stone
      const folds = lathe([[.36, 0], [.35, .12], [.32, .3], [.285, .46], [.27, .52]]), P = folds.attributes.position; for (let i = 0; i < P.count; i++) { const q = Math.atan2(P.getZ(i), P.getX(i)), k = 1 + Math.sin(q * 15) * .035 * (1 - P.getY(i)); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k * .8); } folds.computeVertexNormals(); put(folds, red, 0, .30, 0); put(new THREE.TorusGeometry(.355, .012, 6, 40).rotateX(Math.PI / 2).scale(1, 1, .8), gold, 0, .325, 0); put(new THREE.TorusGeometry(.275, .012, 6, 40).rotateX(Math.PI / 2).scale(1, 1, .8), gold, 0, .80, 0);
      for (const e of [-1, 1]) { put(new THREE.SphereGeometry(1, 12, 8).scale(.052, .026, .016), eye, e * .098, 1.10, .183); put(new THREE.SphereGeometry(.017, 8, 6), black, e * .098, 1.10, .197); put(new THREE.SphereGeometry(.026, 8, 6), gold, e * .262, 1.0, .06); } put(new THREE.SphereGeometry(1, 12, 8).scale(.030, .034, .012), kum, 0, 1.20, .172); for (const h of [-1, 0, 1]) put(new THREE.SphereGeometry(1, 10, 6).scale(.105, .008, .012), tur, 0, 1.265 + h * .022, .150 - h * .01); put(new THREE.SphereGeometry(1, 10, 6).scale(.012, .03, .012), gold, 0, 1.045, .205);
      for (let i = 0; i < 26; i++) { const q = i / 25 * Math.PI; put(new THREE.SphereGeometry(.034, 7, 5), i % 5 === 2 ? kum : flower, Math.cos(q) * .27, .98 - Math.sin(q) * .36, .13 + Math.sin(q) * .16); } put(lathe([[.17, 0], [.18, .05], [.14, .10], [.15, .15], [.09, .22], [.05, .30], [.02, .36], [0, .37]]), gold, 0, 1.36, 0);
      g.position.set(x, y, z); g.rotation.y = a; g.scale.setScalar(s); this.scene.add(g); this.far.push([g, x, z, .8]);
    };
    const pad = HILLS[0]; { const y = top(BHADRA.x, BHADRA.z) + 1.2; amma(BHADRA.x, y, BHADRA.z - 3.3, 0, 1.35); lamps(BHADRA.x, y, BHADRA.z - 3.3, 0, 1.05, .75, .7); } { const y = top(pad.x, pad.z - 2) + .58; amma(pad.x, y, pad.z - 2.15, 0, .92); lamps(pad.x, y, pad.z - 2.15, 0, .62, .55, .45); } { const y = top(SIDDHA.x, SIDDHA.z - 2) + .58; shiva(SIDDHA.x, y, SIDDHA.z - 2, 0, .52); lamps(SIDDHA.x, y, SIDDHA.z - 2, 0, .68, .7, .45); }
    for (const [x, z, a, k] of [[-14, -7, Math.PI / 2, 0], [-13, 9, Math.PI / 2, 1], [13, -4, -Math.PI / 2, 0]]) { const X = MATTE.x + x, Z = MATTE.z + z, y = top(X, Z) + .58; k ? amma(X - Math.sin(a) * .15, y, Z, a, .92) : shiva(X, y, Z, a, .52); lamps(X, y, Z, a, .66, .7, .45); }
  }
  lightLamp2(i, on = true) { const l = this.lamps2[i]; l.lit = on; l.fire.m.visible = on; }
  _looseThings() { super._looseThings(); this.loose([['pot', -86.4, 7.0], ['pot', -86.0, 7.3], ['pot', -86.8, 7.4], ['coconut', -87.5, 3.4], ['coconut', -87.2, 3.6], ['coconut', -87.4, 3.9], ['crate', -84.6, -6.8, undefined, .2], ['crate', -84.6, -6.8, .39, .3], ['crate', -83.8, -7.1], ['stone', -74, 8.4], ['stone', -73.6, 8.9], ['pot', -8.8, 25.4], ['pot', -9.2, 25.8], ['pot', -232.6, 6.4], ['pot', -232.2, 6.9], ['stone', -234.6, 9.4], ['stone', -234.2, 9.9], ['stone', -234.7, 10.3], ['stone', -243.4, 24, 7.64], ['stone', -243, 24.5, 7.64], ['stone', -243.5, 25, 7.64], ['crate', -200, 27.4], ['crate', -199.2, 27.6], ['pot', -148, 14], ['pot', -147.6, 14.4], ['crate', -156, -8.6]].map(q => [q[0], q[1] + O.x, q[2] + O.z, ...q.slice(3)])); }
  update(dt, focus, cam) {
    super.update(dt, focus, cam);
    if (this.temple2) { const d = Math.hypot(cam.x - O.x, cam.z - O.z) > this.q.templeNear; this.temple2.visible = !d || this.sunStatic.shadow.needsUpdate; this.temple2Lo.visible = d && !this.temple2.visible; }
    let best = null, bd = 95; for (const g of this.gates) { const d = Math.hypot(g.x - cam.x, g.z - cam.z); if (d < bd) { bd = d; best = g; } }
    for (const g of this.gates) { g.lod[0].visible = g === best; g.lod[1].visible = g !== best || this.sunStatic.shadow.needsUpdate; }
  }
}
