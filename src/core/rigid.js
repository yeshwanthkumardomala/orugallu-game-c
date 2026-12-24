// Rigid-body physics (Rapier): loose things that can be lifted, stacked, thrown and broken, and bodies that fall by their own weight.
// People still walk on the lighter solver in physics.js; here they are moving capsules that push what they touch.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';

const WORLD = 1, PROP = 2, ACTOR = 4, RAG = 8, G = (m, f) => (m << 16) | f, STEP = 1 / 60;
const V = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), M = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);
export const KINDS = {
  pot: { mass: 3, breaks: 4.0, snd: 'clay' }, planter_pot_clay: { mass: 5, breaks: 4.4, snd: 'clay' }, brass_pot_01: { mass: 4, snd: 'metal' }, brass_pot_02: { mass: 4, snd: 'metal' }, brass_vase_03: { mass: 3, snd: 'metal' },
  wicker_basket_01: { mass: 2, snd: 'soft' }, wooden_bucket_01: { mass: 4, snd: 'wood' }, crate: { mass: 14, snd: 'wood' }, stone: { mass: 16, snd: 'stone' }, coconut: { mass: 1.2, snd: 'wood', round: true, bounce: .35 },
};

export class Rigid {
  static ready = RAPIER.init();
  constructor(game) {
    this.g = game; const w = this.w = new RAPIER.World({ x: 0, y: -12.5, z: 0 }); w.timestep = STEP; this.props = []; this.shards = []; this.rags = new Set(); this.actors = new Map(); this.acc = 0;
    const T = game.world.terrain, H = new Float32Array(T.w * T.h); for (let x = 0; x < T.w; x++) for (let z = 0; z < T.h; z++) H[x * T.h + z] = T.H[z * T.w + x];
    w.createCollider(RAPIER.ColliderDesc.heightfield(T.h - 1, T.w - 1, H, { x: T.w - 1, y: 1, z: T.h - 1 }).setTranslation(T.x0 + (T.w - 1) / 2, 0, T.z0 + (T.h - 1) / 2).setFriction(.9).setCollisionGroups(G(WORLD, 0xffff)));
    for (const b of game.world.physics.boxes) { if (b.camOnly) continue; const y0 = Math.max(b.y0, -3), hy = (b.y1 - y0) / 2; if (hy <= .005) continue; w.createCollider((b.round ? RAPIER.ColliderDesc.cylinder(hy, b.hx) : RAPIER.ColliderDesc.cuboid(b.hx, hy, b.hz)).setTranslation(b.x, y0 + hy, b.z).setFriction(.8).setCollisionGroups(G(WORLD, 0xffff))); }
    for (const r of game.world.physics.ramps) { const a = Math.atan2(r.y1 - r.y0, r.len), L = Math.hypot(r.len, r.y1 - r.y0); Q.setFromAxisAngle(V.set(1, 0, 0), a); W.set(0, -.15, 0).applyQuaternion(Q); w.createCollider(RAPIER.ColliderDesc.cuboid(r.hw, .15, L / 2).setTranslation(r.x + W.x, (r.y0 + r.y1) / 2 + W.y, r.z0 + r.len / 2 + W.z).setRotation(Q).setFriction(.9).setCollisionGroups(G(WORLD, 0xffff))); }
  }

  /** make a mesh a loose object; its origin may be anywhere, the body sits at the centre of its bounds */
  add(mesh, kind) {
    const k = KINDS[kind]; mesh.updateWorldMatrix(true, true); const b = new THREE.Box3().setFromObject(mesh), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
    const body = this.w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(c.x, c.y + .01, c.z).setLinearDamping(.12).setAngularDamping(k.round ? .5 : 1.1).setCcdEnabled(true));
    const r = Math.max(s.x, s.z) / 2, d = k.round ? RAPIER.ColliderDesc.ball(r) : kind === 'crate' || kind === 'stone' ? RAPIER.ColliderDesc.roundCuboid(s.x / 2 - .02, s.y / 2 - .02, s.z / 2 - .02, .02) : RAPIER.ColliderDesc.cylinder(s.y / 2, r * .92);
    const col = this.w.createCollider(d.setMass(k.mass).setFriction(.75).setRestitution(k.bounce ?? .08).setCollisionGroups(G(PROP, WORLD | PROP | ACTOR | RAG)), body);
    const off = new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z).multiply(mesh.matrixWorld); if (mesh.parent !== this.g.world.scene) this.g.world.scene.add(mesh); mesh.matrixAutoUpdate = false; mesh.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    const p = { mesh, kind, k, body, col, off, r, hy: s.y / 2, size: s, v: new THREE.Vector3(), pos: c.clone() }; this.props.push(p); this.#pose(p); return p;
  }
  #pose(p) { const t = p.body.translation(), q = p.body.rotation(); p.pos.set(t.x, t.y, t.z); M.compose(p.pos, Q.set(q.x, q.y, q.z, q.w), V.set(1, 1, 1)); p.mesh.matrix.multiplyMatrices(M, p.off); p.mesh.matrixWorldNeedsUpdate = true; }

  /** the best thing within arm's reach, in front of someone */
  reach(pos, yaw) {
    let best = null, bs = 1e9; for (const p of this.props) { if (p.held || p.r > .42) continue; const dx = p.pos.x - pos.x, dz = p.pos.z - pos.z, d = Math.hypot(dx, dz), dy = p.pos.y - pos.y; if (d > 1.25 + p.r || dy < -.6 || dy > 1.7) continue; const c = (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / (d || 1); if (c < .2 && d > .5) continue; const s = d - c * .5; if (s < bs) { bs = s; best = p; } }
    return best;
  }
  hold(p) { p.held = true; p.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true); p.col.setCollisionGroups(G(PROP, 0)); const q = p.body.rotation(); p.yaw0 = Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y * q.y + q.x * q.x)); }
  carry(p, at, yaw) { Q.setFromAxisAngle(UP, yaw); p.body.setTranslation(at, true); p.body.setRotation(Q, true); p.v.set(0, 0, 0); this.#pose(p); }
  release(p, v) { p.held = false; p.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true); p.col.setCollisionGroups(G(PROP, WORLD | PROP | ACTOR | RAG)); p.body.setLinvel(v ?? { x: 0, y: 0, z: 0 }, true); p.body.setAngvel(v ? { x: v.z * .35, y: 0, z: -v.x * .35 } : { x: 0, y: 0, z: 0 }, true); p.v.set(v?.x ?? 0, v?.y ?? 0, v?.z ?? 0); p.thrown = v ? 1.6 : 0; p.grace = v ? .12 : .3; }
  /** height of whatever lies under a point: ground, step, table or another object */
  top(x, z, from, not) { const h = this.w.castRay(new RAPIER.Ray({ x, y: from, z }, { x: 0, y: -1, z: 0 }), from + 6, true, undefined, G(0xffff, WORLD | PROP), not?.col); return h ? from - (h.timeOfImpact ?? h.toi) : null; }
  /** a weapon or foot meets loose things */
  strike(pos, yaw, reach, force = 5) { let n = 0; for (const p of [...this.props]) { if (p.held) continue; const dx = p.pos.x - pos.x, dz = p.pos.z - pos.z, d = Math.hypot(dx, dz); if (d > reach + p.r || Math.abs(p.pos.y - pos.y - .8) > 1.3 || (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / (d || 1) < .45) continue; n++; if (p.k.breaks) this.shatter(p, { x: dx / d * 3, y: 1.5, z: dz / d * 3 }); else { const m = p.k.mass; p.body.applyImpulse({ x: dx / d * force * Math.min(m, 6), y: 2.2 * Math.min(m, 6), z: dz / d * force * Math.min(m, 6) }, true); this.g.audio.knock(p.pos, p.k.snd, 1); } } return n; }

  shatter(p, push) {
    const i = this.props.indexOf(p); if (i < 0) return; this.props.splice(i, 1); let mat; p.mesh.traverse(o => { if (o.isMesh) mat ??= o.material; }); p.mesh.removeFromParent(); const v = p.body.linvel(); this.w.removeRigidBody(p.body); p.gone = true; if (this.g.player?.carrying === p) this.g.player.carrying = null; this.g.audio.crash(p.pos); this.g.fx.dust(p.pos, 6);
    const sm = this._shardMat ??= new Map(); if (!sm.has(mat)) { const c = new THREE.MeshStandardMaterial({ map: mat?.map ?? null, color: mat?.color?.clone() ?? 0xa05a34, roughness: .9, side: THREE.DoubleSide }); sm.set(mat, c); }
    for (let n = 0; n < 11; n++) {
      const a = n / 11 * 6.283, u = (n % 3 - 1) * .55, g = this.#shard(n, p.r, p.hy), m = new THREE.Mesh(g, sm.get(mat)); m.castShadow = true; m.receiveShadow = true; this.g.world.scene.add(m); const x = Math.cos(a) * p.r * .8, z = Math.sin(a) * p.r * .8, y = u * p.hy;
      const b = this.w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.pos.x + x, p.pos.y + y + .03, p.pos.z + z).setLinvel(v.x * .35 + (push?.x ?? 0) * .5 + Math.cos(a) * 1.3, Math.abs(v.y) * .2 + (push?.y ?? .8) + Math.random(), v.z * .35 + (push?.z ?? 0) * .5 + Math.sin(a) * 1.3).setAngvel({ x: Math.random() * 14 - 7, y: Math.random() * 14 - 7, z: Math.random() * 14 - 7 }).setLinearDamping(.3).setAngularDamping(1.5));
      this.w.createCollider(RAPIER.ColliderDesc.cuboid(p.r * .26, .008, p.r * .26).setMass(.15).setFriction(.9).setRestitution(.15).setCollisionGroups(G(PROP, WORLD)), b); this.shards.push({ m, b, life: 16 + Math.random() * 4 });
    }
  }
  #shard(n, r, hy) { const k = (n * 7 % 5) + 3, P = [], I = [], c = 1 / (r * 1.1); for (let i = 0; i <= k; i++) { const a = i / k * 6.283, q = i === k ? 0 : a, e = r * (.26 + .16 * Math.sin(n * 3.1 + q * 2.3)), x = Math.cos(q) * e, z = Math.sin(q) * e; P.push(x, -(x * x + z * z) * c * .5, z); } P.push(0, .004, 0); for (let i = 0; i < k; i++) I.push(k + 1, i + 1, i); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(P.filter((_, i) => i % 3 !== 1).map(v => v * 3 + .4), 2)); g.setIndex(I); g.computeVertexNormals(); return g; }

  // ---------------------------------------------------------------- bodies
  /** hand a character over to gravity: one body for hips, trunk and each limb part, joined at the skeleton's own joints */
  ragdoll(ch, vel, spin = 0) {
    const B = ch.bones[ch.level], parts = {}, link = []; ch.root.updateWorldMatrix(true, true); const wp = n => B[n].getWorldPosition(new THREE.Vector3()), wq = n => B[n].getWorldQuaternion(new THREE.Quaternion());
    const mk = (n, to, rad, mass, box) => { const a = wp(n), b = typeof to === 'string' ? wp(to) : a.clone().add(to), q = wq(n), inv = q.clone().invert(), mid = a.clone().add(b).multiplyScalar(.5), L = a.distanceTo(b), bd = this.w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(a.x, a.y, a.z).setRotation(q).setLinvel(vel.x * (.75 + Math.random() * .2), vel.y, vel.z * (.75 + Math.random() * .2)).setAngvel({ x: 0, y: spin, z: 0 }).setLinearDamping(.25).setAngularDamping(3.2).setCcdEnabled(true));
      const lo = mid.clone().sub(a).applyQuaternion(inv), dir = b.clone().sub(a).applyQuaternion(inv).normalize(), rot = new THREE.Quaternion().setFromUnitVectors(UP, dir), c = box ? RAPIER.ColliderDesc.roundCuboid(box[0], box[1], box[2], .03) : RAPIER.ColliderDesc.capsule(Math.max(.02, L / 2 - rad * .5), rad); this.w.createCollider(c.setTranslation(lo.x, lo.y, lo.z).setRotation(rot).setMass(mass).setFriction(.95).setRestitution(0).setCollisionGroups(G(RAG, WORLD | PROP)), bd); parts[n] = { b: bd, n, q }; return bd; };
    const s = ch.root.scale.y; mk('hips', 'spine2', 0, 13, [.12 * s, .07 * s, .075 * s]); mk('chest', new THREE.Vector3(0, .24 * s, 0).applyQuaternion(wq('chest')), 0, 17, [.13 * s, .10 * s, .08 * s]); mk('head', new THREE.Vector3(0, .17 * s, 0).applyQuaternion(wq('head')), .085 * s, 5);
    for (const k of ['L', 'R']) { mk('uarm_' + k, 'farm_' + k, .042, 2.4); mk('farm_' + k, 'fing1_' + k, .034, 1.8); mk('thigh_' + k, 'shin_' + k, .068, 7.5); mk('shin_' + k, 'foot_' + k, .048, 4.2); }
    const J = (p, c, at, axis, lim) => { const a = wp(at), pa = parts[p], pc = parts[c], l1 = a.clone().sub(V.copy(pa.b.translation())).applyQuaternion(pa.q.clone().invert()), l2 = a.clone().sub(V.copy(pc.b.translation())).applyQuaternion(pc.q.clone().invert()); let d; if (axis) { d = RAPIER.JointData.revolute(l1, l2, axis); d.limitsEnabled = true; d.limits = lim; } else d = RAPIER.JointData.spherical(l1, l2); link.push(this.w.createImpulseJoint(d, pa.b, pc.b, true)); };
    J('hips', 'chest', 'spine2'); J('chest', 'head', 'neck'); for (const [k, x] of [['L', 1], ['R', -1]]) { J('chest', 'uarm_' + k, 'uarm_' + k); J('uarm_' + k, 'farm_' + k, 'farm_' + k, new THREE.Vector3(-.72, -.69 * x, 0).normalize(), [0, 2.3]); J('hips', 'thigh_' + k, 'thigh_' + k); J('thigh_' + k, 'shin_' + k, 'shin_' + k, { x: 1, y: 0, z: 0 }, [0, 2.2]); }
    const r = { ch, B, parts, t: 0 }; this.rags.add(r); ch.rag = r; ch.endRag = () => this.endRag(ch); return r;
  }
  endRag(ch) { const r = ch.rag; if (!r) return; for (const p of Object.values(r.parts)) this.w.removeRigidBody(p.b); this.rags.delete(r); ch.rag = null; }
  #poseRag(r) {
    const { B, parts } = r, set = (n, q) => { const o = B[n]; o.parent.getWorldQuaternion(Q2); o.quaternion.copy(Q2.invert().multiply(q)); o.updateMatrixWorld(true); }, wq = n => { const q = parts[n].b.rotation(); return new THREE.Quaternion(q.x, q.y, q.z, q.w); };
    const h = parts.hips.b.translation(); B.hips.position.copy(B.hips.parent.worldToLocal(V.set(h.x, h.y, h.z))); const a = wq('hips'), c = wq('chest'); set('hips', a); set('spine1', a.clone().slerp(c, .3)); set('spine2', a.clone().slerp(c, .65)); set('chest', c); set('neck', c.clone().slerp(wq('head'), .5)); set('head', wq('head')); for (const k of ['L', 'R']) for (const n of ['uarm_', 'farm_', 'thigh_', 'shin_']) set(n + k, wq(n + k));
  }

  // ---------------------------------------------------------------- every frame
  #actor(o, on) { let a = this.actors.get(o); if (!on) { if (a) { this.w.removeRigidBody(a); this.actors.delete(o); } return; } if (!a) { a = this.w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(o.pos.x, o.pos.y + .85, o.pos.z)); this.w.createCollider(RAPIER.ColliderDesc.capsule(.52, .30).setFriction(.2).setCollisionGroups(G(ACTOR, PROP)), a); this.actors.set(o, a); } const t = a.translation(); if (Math.hypot(t.x - o.pos.x, t.z - o.pos.z) > 1.5) a.setTranslation({ x: o.pos.x, y: o.pos.y + .85, z: o.pos.z }, true); else a.setNextKinematicTranslation({ x: o.pos.x, y: o.pos.y + .85, z: o.pos.z }); }
  update(dt) {
    const g = this.g; this.#actor(g.player, g.player.alive); for (const e of g.enemies) this.#actor(e, e.alive && !e.gone); for (const o of this.actors.keys()) if (o !== g.player && !g.enemies.includes(o)) this.#actor(o, false);
    this.acc = Math.min(this.acc + dt, STEP * 4); let n = 0; while (this.acc >= STEP) { this.acc -= STEP; for (const p of this.props) { const v = p.body.linvel(); p.v.set(v.x, v.y, v.z); } this.w.step(); n++; this.#impacts(); }
    if (!n) return; for (const p of this.props) if (!p.held && !p.body.isSleeping()) { this.#pose(p); if (p.pos.y < -12) { p.body.setTranslation({ x: g.player.pos.x, y: g.player.pos.y + 2, z: g.player.pos.z }, true); p.body.setLinvel({ x: 0, y: 0, z: 0 }, true); } }
    for (const s of this.shards) { s.life -= dt; const t = s.b.translation(), q = s.b.rotation(); s.m.position.set(t.x, t.y, t.z); s.m.quaternion.set(q.x, q.y, q.z, q.w); if (s.life < 1) s.m.scale.setScalar(Math.max(.01, s.life)); } if (this.shards.some(s => s.life <= 0)) this.shards = this.shards.filter(s => { if (s.life <= 0) { s.m.removeFromParent(); s.m.geometry.dispose(); this.w.removeRigidBody(s.b); } return s.life > 0; });
    const T = this.g.world.terrain; for (const r of this.rags) { r.t += dt; for (const p of Object.values(r.parts)) { const t = p.b.translation(), y = T.surface(t.x, t.z) + .035; if (t.y < y) { p.b.setTranslation({ x: t.x, y, z: t.z }, true); const v = p.b.linvel(); if (v.y < 0) p.b.setLinvel({ x: v.x * .6, y: 0, z: v.z * .6 }, true); } } this.#poseRag(r); }
  }
  #impacts() {
    for (const p of [...this.props]) {
      if (p.held || p.body.isSleeping()) continue; p.grace = Math.max(0, (p.grace ?? 0) - STEP); const v = p.body.linvel(), dv = Math.hypot(v.x - p.v.x, v.y - p.v.y, v.z - p.v.z), sp = p.v.length();
      if (p.thrown > 0) { p.thrown -= STEP; if (sp > 3) for (const e of this.g.enemies) { if (!e.alive || e.ally || e.state === 'yield') continue; if (Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < .42 + p.r && p.pos.y > e.pos.y - .1 && p.pos.y < e.pos.y + 1.9) { p.thrown = 0; const yaw = Math.atan2(p.v.x, p.v.z), pl = this.g.player, was = pl.yaw; pl.yaw = yaw; e.receive(pl, { kind: p.k.mass > 8 ? 'heavy' : 'light', dmg: 8 + p.k.mass * 1.4, knock: p.k.mass > 8 }); pl.yaw = was; if (p.k.breaks) this.shatter(p, p.v); else p.body.setLinvel({ x: v.x * -.15, y: .6, z: v.z * -.15 }, true); break; } } if (p.gone) continue; }
      if (dv > 1.1 && !p.grace) { if (p.k.breaks && dv > p.k.breaks) { this.shatter(p); this.#noise(p.pos); continue; } if ((p.hush ?? 0) <= 0) { this.g.audio.knock(p.pos, p.k.snd, Math.min(1, dv / 6)); p.hush = .09; if (dv > 3) this.#noise(p.pos); } } p.hush = (p.hush ?? 0) - STEP;
    }
  }
  /** a clatter that enemies can hear */
  #noise(q) { for (const e of this.g.enemies) if (e.alive && !e.ally && !e.fighting && e.dist(q) < 12) { e.last = { x: q.x, z: q.z }; e.notice = Math.max(e.notice ?? 0, .5); e.ai = 'investigate'; e.wait = 0; e.path = null; } }
}
