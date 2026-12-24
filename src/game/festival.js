// The evening of lamps: rows of small oil lamps on every ledge after dark, and women circling a mound of flowers, as in the Bathukamma of today.
import { Glow } from '../world/lamps.js';
import * as THREE from 'three';
import { Npc } from './npc.js';
import { t } from './content.js';
import { O } from '../world/plan.js';
import { time } from '../world/materials.js';

const FLOWERS = [0xe8942a, 0xf0c83a, 0xd6447a, 0xf4ead2, 0xc03a24, 0xe8942a, 0xf0c83a], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const WEAR = [[0x8c1d18, 0xc08a2a], [0x2c5a5c, 0xc08a2a], [0x9a4418, 0x3a2a1a], [0x6a1a4a, 0xd8b45a], [0x2a4a7a, 0xc0502a], [0xc08a2a, 0x6a1a20], [0x3a6a2c, 0xd8a03a], [0x8a2a4a, 0x2c5a5c]];
export const FW = { on: { en: 'The festival of lamps', te: 'దీపాల పండుగ' }, sub: { en: 'Women circle the flowers until late evening', te: 'రాత్రి పొద్దుపోయే వరకు పూల చుట్టూ ఆటపాటలు' }, join: { en: 'Join the circle', te: 'ఆటలో కలువు' } };

export class Festival {
  constructor(m) { this.m = m; this.g = m.g; this.near = null; this.lamps(); this.glow = new Glow(0xff9a48, 0, 13, 1.5); this.g.world.scene.add(this.glow); }
  get time() { const h = this.g.world.day.h; return h > 18.2 && h < 23.4; }

  /** little clay lamps, drawn in two calls */
  lamps() {
    const w = this.g.world, L = [], F0 = w.assets.data.temple.P0 ?? 1.15, step = 1.35, line = (x0, z0, x1, z1, y) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(l / step); for (let i = 0; i <= n; i++) L.push([x0 + (x1 - x0) * i / n, y ?? null, z0 + (z1 - z0) * i / n]); };
    for (const [ox, oz] of [[0, 0], [O.x, O.z]]) { for (const s of [-1, 1]) { line(ox - 13, oz + s * 17.2, ox + 13, oz + s * 17.2, F0); line(ox + s * 17.2, oz - 13, ox + s * 17.2, oz + 13, F0); } }
    for (const s of [-1, 1]) { line(s * 3.2, 22, s * 3.2, 32.5); line(O.x - 224, O.z + s * 8.2, O.x - 78, O.z + s * 8.2); line(O.x - 58, O.z + s * 2.9, O.x - 20, O.z + s * 2.9); line(O.x + s * 2.9, O.z + 20, O.x + s * 2.9, O.z + 70); }
    const bowl = new THREE.LatheGeometry([[0, 0], [.035, 0], [.062, .022], [.066, .034], [.05, .028], [0, .02]].map(p => new THREE.Vector2(...p)), 9), a = new THREE.InstancedMesh(bowl, new THREE.MeshStandardMaterial({ color: 0x8a4526, roughness: .9 }), L.length), fl = new THREE.SphereGeometry(.027, 7, 6); fl.scale(1, 2.1, 1); fl.translate(0, .062, 0);
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(5.5, 2.5, .65) }); mat.onBeforeCompile = s => { s.uniforms.uTime = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\n { float r = instanceMatrix[ 3 ].x * 7.1 + instanceMatrix[ 3 ].z * 3.3; float k = 1. + .22 * sin( uTime * 9. + r ) * sin( uTime * 5.3 + r * 2. ); transformed.y = .05 + ( transformed.y - .05 ) * k; transformed.x += ( transformed.y - .05 ) * .35 * sin( uTime * 3. + r ); }'); };
    const b = new THREE.InstancedMesh(fl, mat, L.length); L.forEach(([x, y, z], i) => { M.makeTranslation(x, y ?? w.physics.support(x, z, 3, .1, 0) + .005, z); a.setMatrixAt(i, M); b.setMatrixAt(i, M); }); a.computeBoundingSphere(); b.computeBoundingSphere(); w.scene.add(a, b); this.set = [a, b]; a.visible = b.visible = false; this.halo(L);
  }
  /** soft pools of light under some of the lamps, so that the ground seems lit without real lights */
  halo(L) {
    const w = this.g.world, c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,170,80,1)'); r.addColorStop(.35, 'rgba(255,130,45,.42)'); r.addColorStop(1, 'rgba(255,110,30,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    const geo = new THREE.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .5, polygonOffset: true, polygonOffsetFactor: -3 }), L.length); L.forEach(([x, y, z], i) => { M.makeTranslation(x, (y ?? w.physics.support(x, z, 3, .1, 0)) + .02, z); m.setMatrixAt(i, M); }); m.computeBoundingSphere(); m.visible = false; m.renderOrder = 1; w.scene.add(m); this.set.push(m);
  }

  /** a stepped cone of flower heads on a brass tray */
  mound(h) {
    const G = new THREE.Group(), n = 7, pos = []; for (let k = 0; k < n; k++) { const r = h * .42 * (1 - k / n * .86), c = Math.round(r * 6.283 / .058); for (let i = 0; i < c; i++) for (let j = 0; j < 2; j++) { const a = (i + j * .5) / c * 6.283; pos.push([Math.cos(a) * r, .05 + (k + j * .5) / n * h, Math.sin(a) * r, FLOWERS[k]]); } }
    const g = new THREE.SphereGeometry(.036, 7, 5); g.scale(1, .72, 1); const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: .85 }), pos.length), C = new THREE.Color(); pos.forEach(([x, y, z, c], i) => { m.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, i), S.setScalar(.85 + (i * 37 % 10) * .03))); m.setColorAt(i, C.set(c).multiplyScalar(.75 + (i * 53 % 10) * .04)); }); m.castShadow = true; m.computeBoundingSphere();
    const tray = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [.44 * h, 0], [.52 * h, .05], [.50 * h, .05], [.43 * h, .02], [0, .02]].map(p => new THREE.Vector2(...p)), 28), new THREE.MeshStandardMaterial({ color: 0xb98b3e, metalness: 1, roughness: .35, side: THREE.DoubleSide })), core = new THREE.Mesh(new THREE.ConeGeometry(h * .39, h * .98, 20).translate(0, h * .5, 0), new THREE.MeshStandardMaterial({ color: 0x3f5a24, roughness: 1 }));
    G.add(m, tray, core); return G;
  }
  #start(at) {
    const g = this.g, w = g.world, s = this.now = { at, women: [], group: new THREE.Group(), a: 0 }, y = w.terrain.surface(at.x, at.z); s.group.position.set(at.x, y, at.z); [[0, 0, 1.15], [.72, .35, .78], [-.66, .42, .70], [.05, -.78, .62]].forEach(([x, z, h]) => { const m = this.mound(h); m.position.set(x, 0, z); s.group.add(m); const f = w.fire(at.x + x, y + h + .10, at.z + z, .10, true); (s.fires ??= []).push(f); }); w.scene.add(s.group);
    s.body = w.physics.post(at.x, at.z, 1.1, y - 1, y + 1.2); const n = { 5: 5, 6: 6, 9: 8, 12: 10 }[w.q.crowd] ?? 8; for (let i = 0; i < n; i++) { const [a, b] = WEAR[i % WEAR.length], q = new Npc(g, 'fest' + i, { model: ['woman3', 'woman2', 'woman'][i % 3], tint: { dhoti: a, pallu: a, blouse: b } }, at.x + 2.6, at.z, 0, 'dance'); q.body.on = false; q.turns = false; q.vo = i % 2 ? 'f1' : 'f2'; s.women.push(q); }
    g.ui.toast(t(FW.on), t(FW.sub), 4200); g.audio.quest(); this.m.learn('festival');
  }
  #stop() { const s = this.now, w = this.g.world; this.now = null; s.women.forEach(q => q.remove()); s.group.removeFromParent(); for (const f of s.fires) { f.m.removeFromParent(); w.fires.splice(w.fires.indexOf(f), 1); } s.body.on = false; }
  update(dt) {
    const g = this.g, w = g.world, lit = w.day.night > .45; for (const m of this.set) m.visible = lit; if (this.set[2].visible) this.set[2].material.opacity = .62 * w.day.night;
    if (!this.m.open) return; const p = g.player.pos, spot = SPOTS.find(q => Math.hypot(q.x - p.x, q.z - p.z) < 75);
    if (this.now && (!this.time || Math.hypot(this.now.at.x - p.x, this.now.at.z - p.z) > 110)) this.#stop(); if (!this.now && this.time && spot && !g.inCombat && !g.talking && !g.inScene) this.#start(spot);
    const s = this.now; this.glow.intensity = s ? 26 + Math.sin(g.clock * 9) * Math.sin(g.clock * 5.7) * 3 : 0; if (!s) return; this.glow.position.set(s.at.x, w.terrain.surface(s.at.x, s.at.z) + 1.7, s.at.z); s.a += dt * .34; const n = s.women.length;
    s.women.forEach((q, i) => { const a = s.a + i / n * 6.283, r = 2.75 + .18 * Math.sin(g.clock * 3.1 + i * Math.PI), x = s.at.x + Math.cos(a) * r, z = s.at.z + Math.sin(a) * r; q.pos.set(x, w.terrain.surface(x, z), z); q.yaw = q.want = Math.atan2(s.at.x - x, s.at.z - z) - .55; q.char.root.rotation.y = q.yaw; q.char.play('dance', .3); q.char.update(dt, g.view.camera.position); });
  }
}
export const SPOTS = [{ x: 24, z: 20 }, { x: O.x - 48, z: O.z + 30 }];
