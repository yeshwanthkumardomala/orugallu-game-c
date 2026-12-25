// A person on screen: skinned model, detail levels, blended animation, and things held in the hands.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { person } from '../world/materials.js';

const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), MB = new THREE.Matrix4(), QA = new THREE.Quaternion(), QB = new THREE.Quaternion(), QC = new THREE.Quaternion();
const HOME = new WeakMap(); // where each held thing sits in the hand, kept off the object so that it can still be cloned
const HIP = [[.185, .055, .10], [.06, -.66, -.75], [1, .1, .05]];
/** turn a bone by a rotation given in world space */
function turnWorld(b, r) { b.parent.getWorldQuaternion(QB); b.quaternion.premultiply(QC.copy(QB).invert().multiply(r).multiply(QB)); b.updateMatrixWorld(true); }
const UP = new THREE.Vector3(0, 1, 0), MASK = /spine|chest|neck|head|clav|uarm|farm|hand|fing|thumb/;

export class Character {
  /** @param opts {model, tint:{material:colour}, height, weapon, shield, always} */
  constructor(world, assets, opts) {
    this.world = world; this.assets = assets; this.opts = opts; this.amb = { value: 1 }; this.pov = { value: 0 }; this.root = new THREE.Group(); this.root.scale.setScalar(opts.height ?? 1);
    const far = assets.gltf[opts.model + '_1'];
    this.lods = [assets.gltf[opts.model], far].filter(Boolean).map((g, i) => {
      const o = SkeletonUtils.clone(g.scene); o.visible = i === 0;
      o.traverse(m => {
        if (!m.isMesh) return; const name = m.material.name || m.name;
        m.material = person(m.material, name, assets.tex, this.amb, opts.tint?.[name], this.pov, ['head', 'neck'].map(n => m.skeleton ? m.skeleton.bones.findIndex(b => b.name === n) : 99), opts.model); m.material.userData.part = name; if (name === 'skin' && opts.model === 'hero') { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; m.material.userData.fit = { value: new THREE.Vector4((b.min.x + b.max.x) / 2, b.min.y, (b.min.z + b.max.z) / 2, 1.80 / (b.max.y - b.min.y)) }; } m.castShadow = !(name === 'eye'); m.receiveShadow = true; m.frustumCulled = false;
        if (opts.hide?.includes(name)) m.visible = false;
      });
      this.root.add(o); return o;
    });
    this.faces = this.lods.map(l => { const f = []; l.traverse(m => { if (m.morphTargetInfluences) f.push(m); }); return f; }); this.expr = { open: 0, wide: 0, round: 0, blink: 0, frown: 0, brows: 0 }; this.mood = {}; this.blinkT = Math.random() * 4;
    this.level = 0; this.bones = this.lods.map(l => { const b = {}; l.traverse(o => { if (o.isBone) b[o.name] = o; }); return b; });
    this.mixers = this.lods.map(l => new THREE.AnimationMixer(l));
    this.clips = assets.clips ??= Object.fromEntries(assets.gltf.anims.animations.map(c => [c.name, c]));
    // every clip is split at the waist so the legs can walk while the arms guard
    this.parts = assets.partClips ??= Object.fromEntries(Object.entries(this.clips).map(([k, c]) => [k, { up: new THREE.AnimationClip(k + '_up', c.duration, c.tracks.filter(t => MASK.test(t.name))), lo: new THREE.AnimationClip(k + '_lo', c.duration, c.tracks.filter(t => !MASK.test(t.name))) }]));
    this.meta = assets.data.anims; this.actions = [{}, {}]; this.now = { lo: null, up: null }; this.held = {}; this.undo = [];
    world.scene.add(this.root);
    this.play('idle', 0);
  }

  get current() { return this.now.lo; }

  #actions(name, part) {
    return this.mixers.map((m, i) => this.actions[i][name + part] ??= (() => { const c = this.parts[name]; if (!c) throw new Error('no animation ' + name); return m.clipAction(c[part]); })());
  }
  #channel(part, name, fade, speed, restart, at) {
    const was = this.now[part], next = this.#actions(name, part), prev = was ? this.#actions(was, part) : [];
    if (was === name && !restart) { next.forEach(a => { a.timeScale = speed; }); return; }
    const M = this.meta[name], W = this.meta[was];
    next.forEach((a, i) => {
      const t = prev[i]?.time ?? 0, len = prev[i]?.getClip().duration ?? 1;
      a.reset(); a.setLoop(M?.loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); a.clampWhenFinished = true; a.enabled = true; a.setEffectiveTimeScale(speed); a.setEffectiveWeight(1); a.time = at;
      if (M?.loop && W?.loop && M.speed && W.speed) a.time = t / len * a.getClip().duration; // keep the feet in step
      a.play();
      if (prev[i] && prev[i] !== a) { if (fade > 0) { a.fadeIn(fade); prev[i].fadeOut(fade); } else prev[i].stop(); }
    });
    this.now[part] = name;
  }
  /** cross-fade the whole body to a clip; one-shots hold their last frame until something else is played */
  play(name, fade = .18, { speed = 1, restart = false, at = 0 } = {}) { this.#channel('lo', name, fade, speed, restart, at); this.#channel('up', name, fade, speed, restart, at); }
  playUp(name, fade = .14, { speed = 1, restart = false, at = 0 } = {}) { this.#channel('up', name, fade, speed, restart, at); }
  playLow(name, fade = .18, { speed = 1, restart = false, at = 0 } = {}) { this.#channel('lo', name, fade, speed, restart, at); }

  /** hang something on a bone, as modelled for a standing figure (instruments, scabbard) */
  wear(item, bone) { const src = this.assets.gltf.weapons.scene.getObjectByName(item); return this.bones.map(b => { const o = src.clone(); o.position.set(0, 0, 0); o.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; } }); b[bone].add(o); return o; }); }
  /** a carrying strap: the top moves with the shoulders, the ends with the drum it holds */
  strap(item, bone) {
    const src = this.assets.gltf.weapons.scene.getObjectByName(item); if (!src) return; for (const b of this.bones) {
      const off = new THREE.Vector3(); for (let o = b.chest; o && o !== b[bone]; o = o.parent) off.add(o.position);
      src.traverse(m => {
        if (!m.isMesh) return; const g = m.geometry.clone(), P = g.attributes.position, n = P.count, W = new Float32Array(n * 4), I = new Uint16Array(n * 4), v = new THREE.Vector3(), Q = new Float32Array(n * 3); src.updateWorldMatrix(true, true); const M = new THREE.Matrix4().copy(src.matrixWorld).invert().multiply(m.matrixWorld); let top = -9; for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); v.toArray(Q, i * 3); top = Math.max(top, v.y); }
        g.setAttribute('position', new THREE.BufferAttribute(Q, 3)); for (let i = 0; i < n; i++) { const w = bone === 'chest' ? 0 : Math.max(0, Math.min(1, (top - .09 - Q[i * 3 + 1]) / .24)); I[i * 4 + 1] = 1; W[i * 4] = 1 - w; W[i * 4 + 1] = w; } g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); g.deleteAttribute('normal'); g.computeVertexNormals();
        const s = new THREE.SkinnedMesh(g, this.assets.leather ??= new THREE.MeshStandardMaterial({ color: 0x6b4224, roughness: .72, side: THREE.DoubleSide })); s.frustumCulled = false; s.castShadow = true; b[bone].add(s); s.bind(new THREE.Skeleton([b.chest, b[bone]], [new THREE.Matrix4().makeTranslation(-off.x, -off.y, -off.z), new THREE.Matrix4()]), new THREE.Matrix4());
      });
    }
  }
  /** put the weapon away (hip and back) or take it out again */
  stow(on) {
    if (this.stowed === on) return; this.stowed = on; const at = (o, b, p, y, z) => { if (!HOME.has(o)) HOME.set(o, [o.parent, o.position.clone(), o.quaternion.clone()]); Y.set(...y).normalize(); X.crossVectors(Y, Z.set(...z)).normalize(); Z.crossVectors(X, Y); b.add(o); o.position.set(...p); o.quaternion.setFromRotationMatrix(MB.makeBasis(X, Y, Z)); };
    for (const s of ['right', 'left']) this.held[s]?.forEach((o, i) => { const b = this.bones[i]; if (!on) { const h = HOME.get(o); if (h) { h[0].add(o); o.position.copy(h[1]); o.quaternion.copy(h[2]); } } else if (o.name === 'sword' || o.name === 'curved') at(o, b.hips, ...HIP); else if (o.name === 'bow') at(o, b.chest, [.02, .0, -.17], [.5, 1, 0], [0, 0, 1]); else if (o.name === 'spear') at(o, b.chest, [.0, -.05, -.17], [.42, 1, 0], [0, 0, -1]); else at(o, b.chest, [0, .04, -.155], [0, 1, .1], [0, 0, -1]); });
  }
  /** show the empty sheath on the hip */
  sheath() { if (!this.scab) { this.scab = this.wear('scabbard', 'hips'); this.spare = this.scab.map(o => { const s = this.assets.gltf.weapons.scene.getObjectByName('sword').clone(); s.position.set(0, 0, 0); s.visible = false; o.add(s); return s; }); } for (const o of this.scab) { Y.set(...HIP[1]).normalize(); X.crossVectors(Y, Z.set(...HIP[2])).normalize(); Z.crossVectors(X, Y); o.position.set(...HIP[0]); o.quaternion.setFromRotationMatrix(MB.makeBasis(X, Y, Z)); } }

  /** remember a bone before bending it by hand: the mixer does not rewrite bones whose clip value has not changed */
  #touch(b) { if (!this.undo.some(u => u[0] === b)) this.undo.push([b, b.quaternion.clone(), b.position.clone()]); }
  #restore() { for (const [b, q, p] of this.undo) { b.quaternion.copy(q); b.position.copy(p); } this.undo.length = 0; }

  /** astride: thighs forward and apart, shins hanging back */
  sit(k = 1) { const B = this.bones[this.level]; for (const [s, x] of [['L', 1], ['R', -1]]) for (const [n, e] of [['thigh_', [-1.12, 0, .52 * x]], ['shin_', [1.02, 0, -.30 * x]], ['foot_', [.12, 0, 0]]]) { const b = B[n + s]; if (!b) continue; this.#touch(b); b.quaternion.slerp(SQ.setFromEuler(SE.set(...e)), k); } const h = B.hips; this.#touch(h); h.quaternion.slerp(SQ.identity(), k); }
  /** set the feet on uneven ground: ground(x, z) gives the height there */
  plant(ground, dt) {
    const B = this.bones[this.level], ry = this.root.position.y, F = {}, off = {}; this.root.updateWorldMatrix(true, false); B.hips.updateWorldMatrix(true, true); this.hipY ??= 0; this.footY ??= { L: 0, R: 0 }; let low = 0;
    for (const s of ['L', 'R']) { F[s] = B['foot_' + s].getWorldPosition(new THREE.Vector3()); const g = Math.max(-.40, Math.min(.40, ground(F[s].x + Math.sin(this.root.rotation.y) * .06, F[s].z + Math.cos(this.root.rotation.y) * .06) - ry)); this.footY[s] += (g - this.footY[s]) * Math.min(1, dt * 14); off[s] = this.footY[s]; low = Math.min(low, off[s]); }
    this.hipY += (low - this.hipY) * Math.min(1, dt * 12); if (Math.abs(off.L) + Math.abs(off.R) + Math.abs(this.hipY) < .02) return;
    this.#touch(B.hips); B.hips.position.y += this.hipY / this.root.scale.y; B.hips.updateMatrixWorld(true);
    for (const s of ['L', 'R']) {
      const th = B['thigh_' + s], sh = B['shin_' + s], ft = B['foot_' + s], T = F[s].clone(); T.y += off[s]; const H = th.getWorldPosition(new THREE.Vector3()), K = sh.getWorldPosition(new THREE.Vector3()), A = ft.getWorldPosition(new THREE.Vector3()), l1 = H.distanceTo(K), l2 = K.distanceTo(A), d = Math.min(l1 + l2 - .004, Math.max(.25, H.distanceTo(T))), fq = ft.getWorldQuaternion(new THREE.Quaternion());
      this.#touch(th); this.#touch(sh); this.#touch(ft); const a = K.clone().sub(H), b = A.clone().sub(K), ax = a.clone().cross(b); if (ax.length() < 1e-4) ax.set(Math.cos(this.root.rotation.y), 0, -Math.sin(this.root.rotation.y)); ax.normalize(); const now = Math.PI - a.angleTo(b), want = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2)))); turnWorld(sh, QA.setFromAxisAngle(ax, now - want));
      ft.getWorldPosition(A); turnWorld(th, QA.setFromUnitVectors(A.sub(H).normalize(), T.clone().sub(H).normalize())); ft.parent.getWorldQuaternion(QB); ft.quaternion.copy(QB.invert().multiply(fq)); ft.updateMatrixWorld(true);
    }
  }

  /** a limb brought to a point in the world, the joint bending toward `pole` */
  #limb(a, b, c, T, pole) {
    this.#touch(a); this.#touch(b); this.#touch(c); const H = a.getWorldPosition(new THREE.Vector3()), K = b.getWorldPosition(new THREE.Vector3()), A = c.getWorldPosition(new THREE.Vector3()), l1 = H.distanceTo(K), l2 = K.distanceTo(A), to = T.clone().sub(H), d = Math.max(Math.abs(l1 - l2) + .01, Math.min(l1 + l2 - .004, to.length())); to.normalize();
    const u = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), side = pole.clone().addScaledVector(to, -pole.dot(to)).normalize(), E = H.clone().addScaledVector(to, l1 * u).addScaledVector(side, l1 * Math.sqrt(Math.max(0, 1 - u * u))), G = H.clone().addScaledVector(to, d);
    turnWorld(a, new THREE.Quaternion().setFromUnitVectors(K.sub(H).normalize(), E.clone().sub(H).normalize())); a.updateMatrixWorld(true); b.getWorldPosition(K); c.getWorldPosition(A); turnWorld(b, new THREE.Quaternion().setFromUnitVectors(A.sub(K).normalize(), G.sub(K).normalize())); b.updateMatrixWorld(true);
  }
  /** the right hand to the mouth while standing */
  taste(w) { if (this.rag) return; const B = this.bones[this.level], R = this.root, dir = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(R.quaternion).normalize(); R.updateMatrixWorld(true); const m = B.head.getWorldPosition(new THREE.Vector3()).add(dir(-.02, 0, 1).multiplyScalar(.15)); m.y -= .015; this.#limb(B.uarm_R, B.farm_R, B.hand_R, B.hand_R.getWorldPosition(new THREE.Vector3()).lerp(m, w), dir(-1, -.55, -.1)); }
  /** both hands on a pole that passes through two points in the world */
  grip(l, r) { if (this.rag) return; const B = this.bones[this.level], R = this.root, dir = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(R.quaternion).normalize(); R.updateMatrixWorld(true); this.#limb(B.uarm_L, B.farm_L, B.hand_L, l, dir(1, -.7, -.2)); this.#limb(B.uarm_R, B.farm_R, B.hand_R, r, dir(-1, -.7, -.2)); }
  /** cross-legged on the ground (k: 0 standing, 1 seated), the right hand between plate (h: 0) and mouth (h: 1) */
  feast(k, h) {
    if (this.rag) return; const B = this.bones[this.level], R = this.root, at = (x, y, z) => R.localToWorld(new THREE.Vector3(x, y, z)), dir = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(R.quaternion).normalize(); R.updateMatrixWorld(true); this.#touch(B.hips); const p = B.hips.getWorldPosition(new THREE.Vector3()), feet = ['L', 'R'].map(s => B['foot_' + s].getWorldPosition(new THREE.Vector3())), seat = at(0, .15, -.02); p.lerp(seat, k); B.hips.position.copy(B.hips.parent.worldToLocal(p)); B.hips.updateMatrixWorld(true);
    ['L', 'R'].forEach((s, i) => { const q = s === 'L' ? 1 : -1, T = feet[i].lerp(at(-.15 * q, .075, s === 'L' ? .30 : .21), k), P = dir(.1 * q + .9 * k * q, .1 * k, 1 - .55 * k); this.#limb(B['thigh_' + s], B['shin_' + s], B['foot_' + s], T, P); });
    if (k < .3) return; const w = (k - .3) / .7, head = B.head.getWorldPosition(new THREE.Vector3()), mouth = head.add(dir(-.02, 0, 1).multiplyScalar(.15)).add(new THREE.Vector3(0, -.015, 0)), hr = B.hand_R.getWorldPosition(new THREE.Vector3()), hl = B.hand_L.getWorldPosition(new THREE.Vector3()), plate = at(-.05, .16, .36), T = plate.lerp(mouth, h); T.y += Math.sin(h * Math.PI) * .03;
    this.#limb(B.uarm_R, B.farm_R, B.hand_R, hr.lerp(T, w), dir(-1, -.55, -.1)); this.#limb(B.uarm_L, B.farm_L, B.hand_L, hl.lerp(at(.33, .27, .20), w), dir(.9, -.3, -.5));
  }

  /** hide what would block a first-person view */
  head(on) { this.pov.value = on ? 0 : 1; }

  /** turn the torso relative to the legs (used when circling an opponent) */
  twist(a) {
    if (this.rag || Math.abs(a) < .01) return; const q = this._tq ??= new THREE.Quaternion(); q.setFromAxisAngle(UP, a / 3);
    for (const n of ['spine1', 'spine2', 'chest']) { const b = this.bones[this.level][n]; this.#touch(b); b.quaternion.premultiply(q); }
  }

  /** blinking, speech and mood; the mouth moves in syllables while `speaking` is true */
  #face(dt) {
    const e = this.expr, m = this.mood, go = (k, v, r) => { e[k] += (v - e[k]) * Math.min(1, dt * r); };
    this.blinkT -= dt; if (this.blinkT < -.13) this.blinkT = this.dead ? 1e9 : 1.6 + Math.random() * 3.6;
    go('blink', this.dead ? .85 : this.blinkT < 0 ? 1 : m.blink ?? 0, 34);
    if (this.speaking) { this.syl = (this.syl ?? 0) - dt; if (this.syl <= 0) { this.syl = .075 + Math.random() * .11; const r = Math.random(); this.vis = r < .22 ? [.05, .1, 0] : r < .55 ? [.26 + Math.random() * .3, .15, 0] : r < .78 ? [.2, 0, .8] : [.25, .7, 0]; if (Math.random() < .1) this.lift = .7; } this.lift = Math.max(0, (this.lift ?? 0) - dt * 1.4); }
    const v = this.speaking ? this.vis : [m.open ?? 0, m.wide ?? 0, 0]; go('open', v[0], 17); go('wide', v[1], 15); go('round', v[2], 15); go('frown', m.frown ?? 0, 7); go('brows', Math.max(m.brows ?? 0, this.speaking ? this.lift : 0), 8);
    for (const f of this.faces[this.level]) for (const k in e) { const i = f.morphTargetDictionary?.[k]; if (i !== undefined) f.morphTargetInfluences[i] = e[k]; }
  }

  hold(slot, item) {
    if (this.stowed) this.stow(false);
    if (this.held[slot]) { this.held[slot].forEach(o => o.removeFromParent()); this.held[slot] = null; }
    if (!item) return;
    const src = this.assets.gltf.weapons.scene.getObjectByName(item); if (!src) throw new Error('no item ' + item);
    this.held[slot] = this.bones.map(b => {
      const o = src.clone(); o.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; } });
      const s = slot === 'right' ? 'R' : 'L', local = n => b[n + '_' + s].position;
      const f = local('fing2').clone().normalize(), t = local('thumb').clone(); t.addScaledVector(f, -t.dot(f)).normalize();
      const n = new THREE.Vector3().crossVectors(t, f), m = new THREE.Matrix4();
      if (item === 'shield' || item === 'tall') { // strapped along the forearm, face outward
        const along = local('hand').clone().normalize(), out = new THREE.Vector3(1, .25, .1); out.addScaledVector(along, -out.dot(along)).normalize();
        m.makeBasis(along, new THREE.Vector3().crossVectors(out, along), out); o.quaternion.setFromRotationMatrix(m); o.position.copy(along).multiplyScalar(.15).addScaledVector(out, .062); if (item === 'tall') o.rotateZ(-Math.PI / 2); b['farm_' + s].add(o);
      } else { m.makeBasis(f, t, new THREE.Vector3().crossVectors(f, t)); o.quaternion.setFromRotationMatrix(m); o.position.copy(local('fing1')).multiplyScalar(.93).addScaledVector(n, (s === 'R' ? 1 : -1) * .030); b['hand_' + s].add(o); }
      return o;
    });
  }

  /** world position part-way along the held blade, for hits and trails */
  tip(out, y = .8) { const h = this.held.right?.[this.level]; if (!h) return out.copy(this.root.position).setY(this.root.position.y + 1); return h.localToWorld(out.set(0, y, 0)); }
  bone(name, out) { return this.bones[this.level][name].getWorldPosition(out); }

  update(dt, camPos) {
    const c = this.world.camDir; if (c && !this.opts.always) { // skip people who are far away or behind the camera
      const r = this.root.position, dx = r.x - camPos.x, dz = r.z - camPos.z, l = Math.hypot(dx, dz); this.root.visible = l < 9 || l < this.world.q.people && (dx * c.x + dz * c.z) / l > .25; if (!this.root.visible) return;
    }
    if (this.rag) { this.#face(dt); this.amb.value = 1 - this.world.indoor(this.root.position) * .55; return; }
    this.#restore();
    const d = this.root.position.distanceTo(camPos), want = this.lods[1] && !this.opts.always && d > this.world.q.lod ? 1 : 0;
    if (want !== this.level) { this.lods[this.level].visible = false; this.level = want; this.lods[want].visible = true; }
    if ((d < 19) !== this.casts) { this.casts = d < 19; this.root.traverse(m => { if (m.isMesh) m.castShadow = this.casts; }); } // the live shadow reaches only as far as this
    const far = d > 45, skip = far && ((this.frame = (this.frame ?? 0) + 1) & 3);
    this.acc = (this.acc ?? 0) + dt; if (!skip) { this.mixers[0].update(this.acc); this.mixers[1]?.update(this.acc); this.acc = 0; }
    if (d < 16) this.#face(dt);
    if (d < 16 && /pray|namaste/.test(this.now.up)) this.#palms();
    this.amb.value = 1 - this.world.indoor(this.root.position) * .55;

  }

  /** bring the palms together: arms differ from body to body, so the shared clip only gets them close */
  #palms() {
    const B = this.bones[this.level]; this.root.updateMatrixWorld(true); const L = B.hand_L.getWorldPosition(new THREE.Vector3()), R = B.hand_R.getWorldPosition(new THREE.Vector3()), D = L.clone().sub(R), gap = D.length(), w = Math.max(0, Math.min(1, (.26 - gap) / .10)); if (!w || gap < .012) return; const M = L.clone().add(R).multiplyScalar(.5); D.normalize();
    for (const [s, k, H] of [['L', 1, L], ['R', -1, R]]) { const f = B['farm_' + s], h = B['hand_' + s], E = f.getWorldPosition(new THREE.Vector3()), T = M.clone().addScaledVector(D, k * .014), q = h.getWorldQuaternion(new THREE.Quaternion()); this.#touch(f); this.#touch(h); turnWorld(f, new THREE.Quaternion().slerp(QA.setFromUnitVectors(H.clone().sub(E).normalize(), T.sub(E).normalize()), w)); h.parent.getWorldQuaternion(QB); h.quaternion.copy(QB.invert().multiply(q)); h.updateMatrixWorld(true); const A = h.getWorldPosition(new THREE.Vector3()), F = B['fing2_' + s].getWorldPosition(new THREE.Vector3()).sub(A).normalize(), G = F.clone().addScaledVector(D, -F.dot(D) - k * .10).normalize(); turnWorld(h, new THREE.Quaternion().slerp(QA.setFromUnitVectors(F, G), w)); }
  }
  /** turn the head toward a point after the animation has posed the body */
  look(target, weight = .6) {
    const h = this.bones[this.level].head; if (!h || this.rag) return; this.#touch(h);
    const p = this._v ??= new THREE.Vector3(); h.getWorldPosition(p); const dir = target.clone().sub(p), yaw = Math.atan2(dir.x, dir.z) - this.root.rotation.y, y = Math.atan2(Math.sin(yaw), Math.cos(yaw)); this.lookYaw = (this.lookYaw ?? 0) + ((Math.abs(y) < 1.5 ? Math.max(-.95, Math.min(.95, y)) * weight : 0) - (this.lookYaw ?? 0)) * .08;
    h.quaternion.multiply(this._q2 = (this._q2 ?? new THREE.Quaternion()).setFromAxisAngle(UP, this.lookYaw));
  }
  dispose() { if (this.rag) this.endRag?.(); this.root.removeFromParent(); this.mixers.forEach(m => m.stopAllAction()); }
}
const SQ = new THREE.Quaternion(), SE = new THREE.Euler();
