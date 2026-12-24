// Warangal Fort: the temple centre with its four toranas, the market street, the west wall, gate and moat.
import * as THREE from 'three';
import { World, LOOSE } from './world.js';
import { ring, TURNS, turn, TANK, LOTS } from './plan.js';
import { bakedStone, time } from './materials.js';

/** the gates stand 150 m apart north to south and 132 m east to west */
export const TORANAS = [{ id: 't_n', x: 0, z: -75, ry: 0 }, { id: 't_e', x: 66, z: 0, ry: Math.PI / 2 }, { id: 't_s', x: 0, z: 75, ry: 0 }, { id: 't_w', x: -66, z: 0, ry: Math.PI / 2 }];

/** cut one long mesh into blocks so that only what the camera sees is drawn */
function blocks(mesh, size) {
  const g = mesh.geometry, p = g.attributes.position, I = g.index.array, m = mesh.matrixWorld, cells = new Map(), v = new THREE.Vector3();
  for (let i = 0; i < I.length; i += 3) { v.fromBufferAttribute(p, I[i]).applyMatrix4(m); const k = Math.floor(v.x / size) + ',' + Math.floor(v.z / size); let c = cells.get(k); if (!c) cells.set(k, c = []); c.push(I[i], I[i + 1], I[i + 2]); }
  return [...cells.values()].map(ix => { const o = new THREE.BufferGeometry(); for (const n in g.attributes) o.setAttribute(n, g.attributes[n]); o.setIndex(ix); const b = new THREE.Box3(); for (const i of ix) b.expandByPoint(v.fromBufferAttribute(p, i)); o.boundingBox = b; o.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); return o; });
}

export class Fort extends World {
  _site(T) {
    const d = this.assets.data.fort, ph = this.physics; this.info = d; this.far = [];
    const mats = { ...this._stone(T), granite: bakedStone(T.rock_surface_d, T.rock_surface_n, { color: 0xd9d6d0, scale: .42, stain: .8 }), mud: bakedStone(T.clay_plaster_d, T.clay_plaster_n, { color: 0xc99a72, scale: .5, stain: .5 }), cloth: bakedStone(T.cotton_jersey_d, T.cotton_jersey_n, { color: 0xb5742a, scale: 2.4, bump: .3, stain: 0, side: THREE.DoubleSide }), cloth2: bakedStone(T.cotton_jersey_d, T.cotton_jersey_n, { color: 0x8e2f22, scale: 2.4, bump: .3, stain: 0, side: THREE.DoubleSide }) };
    const src = this.assets.gltf.fort.scene; src.updateMatrixWorld(true);
    // the west road, its houses, gate, wall and moat stand once in the file and are set down four times; the geometry is shared, so three more cost almost no memory
    src.traverse(o => { if (!o.isMesh) return; const mat = mats[o.material.name]; if (!mat) throw new Error('no material for ' + o.material.name); for (const g of blocks(o, 44)) { const c = g.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(o.matrixWorld), arm = c.x < -80; for (let k = 0; k < (arm ? 4 : 1); k++) { const m = new THREE.Mesh(g, mat); m.applyMatrix4(o.matrixWorld); if (k) m.applyMatrix4(new THREE.Matrix4().makeRotationY(TURNS[k])); m.receiveShadow = true; m.castShadow = true; const [x, z] = turn(c.x, c.z, k); this.far.push([m, x, z, ring(x, z) > 225 ? 2.2 : 1]); if (o.material.name !== 'trim') this.statics.push(m); this.scene.add(m); } } });
    for (const c of d.col) for (let k = 0; k < (c[0] < -72 ? 4 : 1); k++) { const [x, z] = turn(c[0], c[1], k); ph.box(x, z, k > 1 ? c[3] : c[2], k > 1 ? c[2] : c[3], c[4], c[5]); }
    for (const c of d.ramp) { ph.ramp(...c.slice(1)); const [, x, z0, hw, len, y0, y1] = c; for (let k = 1; k < 4; k++) for (let i = 0; i < 26; i++) { const [a, b] = turn(x, z0 + (i + .5) * len / 26, k); ph.box(a, b, k > 1 ? len / 52 : hw, k > 1 ? hw : len / 52, -1, y1 + (y0 - y1) * i / 26); } }
    this._city(mats);
    for (const [x, z] of d.lamps) this.lamps.push({ x, z, lit: false, y: 1.36, fire: this.fire(x, 1.40, z, .16, false) });
    // the four toranas: two levels of detail, stone colour from modern photographs
    const n = T.rock_surface_n, r = T.rock_surface_d, tm = { granite: bakedStone(r, n, { color: 0xe9edf2, scale: .8, bump: .6, stain: .6 }), statue: bakedStone(r, n, { color: 0xc3cbcd, scale: 1.4, stain: 0, bump: .35 }), trimtor: bakedStone(r, n, { color: 0xa5a8ab, uvd: T.torana_d, uvn: T.torana_n }) };
    const M = new THREE.Matrix4(); this.gates = TORANAS.map(t => {
      M.makeRotationY(t.ry).setPosition(t.x, 0, t.z); const lod = ['torana', 'torana_lo'].map((k, i) => { const g = new THREE.Group(), s = this.assets.gltf[k].scene; s.updateMatrixWorld(true); s.traverse(o => { if (!o.isMesh) return; const m = new THREE.Mesh(o.geometry, tm[o.material.name]); m.applyMatrix4(o.matrixWorld); m.applyMatrix4(M); m.receiveShadow = m.castShadow = true; if (i) this.statics.push(m); g.add(m); }); this.scene.add(g); return g; });
      for (const [x, z, hx, hz, y0, y1] of this.assets.data.torana.col) t.ry ? ph.box(t.x + z, t.z - x, hz, hx, y0, y1) : ph.box(t.x + x, t.z + z, hx, hz, y0, y1); return { ...t, lod };
    });
    // water in the moat
    const w = new THREE.Mesh(new THREE.PlaneGeometry(650, 650).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1f2c22, roughness: .10, metalness: 0, envMapIntensity: .55 })); w.position.set(0, -1.15, 0); w.receiveShadow = true; this.scene.add(w);
    w.material.onBeforeCompile = s => { s.uniforms.uTime = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vq;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvq = position.xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying vec2 vq;').replace('#include <normal_fragment_maps>', 'vec2 rp = vec2( sin( vq.x * 1.7 + uTime * .9 ) + sin( vq.y * 2.3 - uTime * .7 ) + sin( ( vq.x + vq.y ) * 4.1 + uTime * 1.3 ) * .5, cos( vq.y * 1.9 + uTime * .8 ) + sin( vq.x * 2.9 + uTime * .5 ) ) * .016; normal = normalize( normal + ( viewMatrix * vec4( rp.x, 0., rp.y, 0. ) ).xyz );'); };
    this._banners(d.banners.flatMap(q => q[0] < -72 ? [0, 1, 2, 3].map(k => turn(q[0], q[1], k)) : [q]));
  }
  /** quarters, corner walls, the great rock and its tank. Copies are drawn in groups and only near the camera */
  _city(mats) {
    const D = this.assets.data.city, ph = this.physics, M = new THREE.Matrix4(), R = new THREE.Matrix4(); mats.tile = bakedStone(this.assets.tex.clay_plaster_d, this.assets.tex.clay_plaster_n, { color: 0x9c7054, scale: 1.3, bump: .9, stain: .6 }); mats.brass = bakedStone(this.assets.tex.clay_plaster_d, this.assets.tex.clay_plaster_n, { color: 0xd9a24a, scale: 2, bump: .1, stain: 0 });
    const part = k => { const s = this.assets.gltf['city_' + k].scene, o = []; s.updateMatrixWorld(true); s.traverse(m => { if (m.isMesh) o.push(m); }); return o; };
    const col = (k, x, z, ry) => { const c = Math.round(Math.cos(ry)), s = Math.round(Math.sin(ry)), solid = k === 'court', put = (b, o) => ph.box(x + b[0] * c + b[1] * s, z - b[0] * s + b[1] * c, s ? b[3] : b[2], s ? b[2] : b[3], b[4], b[5], o); for (const b of D[k].col) put(b, solid ? { solid: b[5] > 1.5 } : {}); for (const b of D[k].cam) put(b, { camOnly: true, solid: true }); };
    const groups = new Map(), C = 58; for (const l of LOTS) { const k = `${l.k},${Math.floor(l.x / C)},${Math.floor(l.z / C)}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(l); col(l.k, l.x, l.z, l.ry); }
    const mat = n => { const m = mats[n]; if (!m) throw new Error('no material for ' + n); return m; };
    for (const L of groups.values()) for (const o of part(L[0].k)) { const i = new THREE.InstancedMesh(o.geometry, mat(o.material.name), L.length); let x = 0, z = 0; L.forEach((l, n) => { i.setMatrixAt(n, M.makeRotationY(l.ry).setPosition(l.x, 0, l.z).multiply(o.matrixWorld)); x += l.x / L.length; z += l.z / L.length; }); i.computeBoundingSphere(); i.castShadow = i.receiveShadow = true; this.statics.push(i); this.scene.add(i); this.far.push([i, x, z, .8]); }
    const single = (k, x, z, ry, f) => { M.makeRotationY(ry).setPosition(x, 0, z); for (const o of part(k)) { const m = new THREE.Mesh(o.geometry, mat(o.material.name)); m.applyMatrix4(R.multiplyMatrices(M, o.matrixWorld)); m.castShadow = m.receiveShadow = true; this.statics.push(m); this.scene.add(m); this.far.push([m, x, z, f]); } };
    // four slanting walls close the ring
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const a = Math.atan2(sz, -sx), ax = Math.sin(a), az = Math.cos(a), ox = sx * Math.SQRT1_2, oz = sz * Math.SQRT1_2; for (let i = 0; i < 4; i++) { const s = (i - 1.5) * 38.4, x = sx * 187.5 + ax * s, z = sz * 187.5 + az * s; single('wall', x, z, a, 2.2); for (let q = -18.6; q <= 18.6; q += 2.4) for (const u of Math.abs(q) < 6.4 ? [1.4, 4.4, 7.6, 10.6, 13.6] : [1.4, 4.4]) ph.box(x + ax * q + ox * u, z + az * q + oz * u, 1.6, 1.6, -1, 7.6); for (let q = -19; q < 19; q += 1.6) { const e = Math.abs(q) < 6.5 ? 14.9 : 5.3; ph.box(x + ax * q + ox * e, z + az * q + oz * e, .7, .7, 7.5, 9.1); } } }
    single('rock', TANK.x, TANK.z, 0, 2); for (const b of D.rock.col) ph.box(TANK.x + b[0], TANK.z + b[1], b[2], b[3], b[4], b[5]);
    // kerb stones keep people out of the tank and the corner moats
    const K = []; for (let a = 0; a < 6.283; a += 1.7 / (TANK.r + 1)) { const x = TANK.x + Math.cos(a) * (TANK.r + 1), z = TANK.z + Math.sin(a) * (TANK.r + 1); if (!(Math.abs(x - TANK.x) < 2.6 && z > TANK.z)) K.push([x, z, -a]); } for (const s of [-1, 1]) for (let z = TANK.z + 16; z < TANK.z + TANK.r; z += 1.7) K.push([TANK.x + s * 2.6, z, 0]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const d of [257, 304]) { const e = (d - 240) * Math.SQRT2 + 375; for (let t = 150; t < e - 150; t += 1.25) K.push([sx * t, sz * (e - t), sx * sz * Math.PI / 4]); }
    const kg = new THREE.InstancedMesh(new THREE.BoxGeometry(.7, 1.25, 1.66), new THREE.MeshStandardMaterial({ map: this.assets.tex.rock_surface_d, normalMap: this.assets.tex.rock_surface_n, color: 0xa39d92, roughness: .95 }), K.length); K.forEach(([x, z, a], i) => { kg.setMatrixAt(i, M.makeRotationY(a).setPosition(x, .35, z)); ph.box(x, z, .62, .62, -1, 1.5); }); kg.castShadow = kg.receiveShadow = true; kg.computeBoundingSphere(); this.statics.push(kg); this.scene.add(kg);
  }
  _props() {
    super._props();
    const A = this.assets.gltf, put = (n, x, z, s, a = 0, y = 0) => { const g = A[n].scene.clone(); g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.y = a; if (LOOSE.test(n)) { this.scene.add(g); this.movables.push([g, n]); return; } g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; this.statics.push(o); } }); this.scene.add(g); };
    const goods = ['wicker_basket_01', 'planter_pot_clay', 'brass_pot_01', 'wooden_bucket_01', 'brass_vase_03', 'brass_pot_02'], X = [-90, -101, -128, -138, -166, -177, -190, -214];
    X.forEach((x, i) => { const z = i % 2 ? 5.8 : -5.8, s = i % 2 ? -1 : 1; for (let k = 0; k < 3; k++) put(goods[(i + k * 2) % 6], x - .9 + k * .8, z + s * .25, [1, 1.1, .9, .7, 1.5, .9][(i + k * 2) % 6], k, .6); put(goods[(i + 1) % 2], x + 1.9, z + s * .6, 1.5, i); });
  }
  _looseThings() { this.loose([['pot', -86.4, 7.0], ['pot', -86.0, 7.3], ['pot', -86.8, 7.4], ['coconut', -87.5, 3.4], ['coconut', -87.2, 3.6], ['coconut', -87.4, 3.9], ['crate', -84.6, -6.8, undefined, .2], ['crate', -84.6, -6.8, .39, .3], ['crate', -83.8, -7.1], ['stone', -74, 8.4], ['stone', -73.6, 8.9], ['pot', -8.8, 25.4], ['pot', -9.2, 25.8], ['pot', -232.6, 6.4], ['pot', -232.2, 6.9], ['stone', -234.6, 9.4], ['stone', -234.2, 9.9], ['stone', -234.7, 10.3], ['stone', -243.4, 24, 7.64], ['stone', -243, 24.5, 7.64], ['stone', -243.5, 25, 7.64], ['crate', -200, 27.4], ['crate', -199.2, 27.6], ['pot', -148, 14], ['pot', -147.6, 14.4], ['crate', -156, -8.6]]); }
  update(dt, focus, cam) {
    super.update(dt, focus, cam);
    if (!this.farAt || Math.hypot(cam.x - this.farAt.x, cam.z - this.farAt.z) > 5) { this.farAt = { x: cam.x, z: cam.z }; const R = this.q.view ?? 170; for (const f of this.far) f[0].visible = Math.hypot(cam.x - f[1], cam.z - f[2]) < R * f[3]; }
    let best = null, bd = this.q.temple === 'lo' ? 26 : 60; for (const g of this.gates) { const d = Math.hypot(g.x - cam.x, g.z - cam.z); if (d < bd) { bd = d; best = g; } }
    for (const g of this.gates) { g.lod[0].visible = g === best; g.lod[1].visible = g !== best || this.sunStatic.shadow.needsUpdate; }
  }
}
