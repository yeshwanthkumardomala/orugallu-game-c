// Dust, sparks, sword trails, warning glints: one small pooled particle system.
import * as THREE from 'three';
const N = 420, V = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3();

export class Fx {
  constructor(scene) {
    this.p = new Float32Array(N * 3); this.c = new Float32Array(N * 4); this.s = new Float32Array(N); this.v = Array.from({ length: N }, () => ({ x: 0, y: 0, z: 0, t: 0, life: 0, g: 0, s0: 0, s1: 0, a: 0 })); this.i = 0;
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('col', new THREE.BufferAttribute(this.c, 4)); g.setAttribute('size', new THREE.BufferAttribute(this.s, 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: { value: 700 } }, vertexShader: 'attribute vec4 col; attribute float size; uniform float h; varying vec4 c; void main() { c = col; vec4 v = modelViewMatrix * vec4( position, 1. ); gl_PointSize = min( size * h / max( -v.z, .2 ), 260. ); gl_Position = projectionMatrix * v; }', fragmentShader: 'varying vec4 c; void main() { float d = length( gl_PointCoord - .5 ) * 2.; float a = c.a * ( 1. - smoothstep( .25, 1., d ) ); if ( a < .004 ) discard; gl_FragColor = vec4( c.rgb, a );\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    this.points = new THREE.Points(g, m); this.points.frustumCulled = false; this.points.renderOrder = 6; scene.add(this.points);
    // sword trail ribbon
    this.n = 14; const tg = this.tg = new THREE.BufferGeometry(); this.tp = new Float32Array(this.n * 6); this.ta = new Float32Array(this.n * 2); tg.setAttribute('position', new THREE.BufferAttribute(this.tp, 3)); tg.setAttribute('a', new THREE.BufferAttribute(this.ta, 1)); const ix = []; for (let i = 0; i < this.n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); tg.setIndex(ix);
    this.ribbon = new THREE.Mesh(tg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'attribute float a; varying float k; void main() { k = a; gl_Position = projectionMatrix * viewMatrix * vec4( position, 1. ); }', fragmentShader: 'varying float k; void main() { gl_FragColor = vec4( vec3( 1., .93, .8 ) * .5, k * .33 ); }' })); this.ribbon.frustumCulled = false; this.ribbon.renderOrder = 7; scene.add(this.ribbon); this.hist = [];
  }
  emit(x, y, z, vx, vy, vz, r, g, b, a, s0, s1, life, grav) { const i = this.i = (this.i + 1) % N; this.p.set([x, y, z], i * 3); this.c.set([r, g, b, a], i * 4); Object.assign(this.v[i], { x: vx, y: vy, z: vz, t: 0, life, g: grav, s0, s1, a }); }
  dust(p, n = 6) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = .2 + Math.random() * .7; this.emit(p.x + Math.cos(a) * .15, p.y + .06, p.z + Math.sin(a) * .15, Math.cos(a) * s, .2 + Math.random() * .35, Math.sin(a) * s, .52, .36, .24, .20, .12, .5, .7 + Math.random() * .5, -.1); } }
  sparks(p, n = 14) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = 1.5 + Math.random() * 3.5; this.emit(p.x, p.y, p.z, Math.cos(a) * s, Math.random() * 3.2, Math.sin(a) * s, 5, 2.6, .8, 1, .022, .006, .22 + Math.random() * .25, 8); } this.emit(p.x, p.y, p.z, 0, 0, 0, 4, 2.4, 1, .7, .3, .55, .09, 0); }
  hit(p, yaw) { for (let i = 0; i < 9; i++) { const a = yaw + (Math.random() - .5) * 1.5, s = .6 + Math.random() * 1.8; this.emit(p.x, p.y, p.z, Math.sin(a) * s, .4 + Math.random() * 1.2, Math.cos(a) * s, .30, .035, .02, .75, .035, .02, .3 + Math.random() * .25, 6); } for (let i = 0; i < 4; i++) this.emit(p.x, p.y, p.z, (Math.random() - .5) * .8, .2, (Math.random() - .5) * .8, .6, .48, .36, .22, .15, .5, .4, 0); }
  warn(f) { f.char.bone('hand_R', V); this.emit(V.x, V.y, V.z, 0, 0, 0, 6, 2.2, .7, .9, .08, .5, .32, 0); }
  glow(p) { for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28; this.emit(p.x + Math.cos(a) * .3, p.y + .2, p.z + Math.sin(a) * .3, Math.cos(a) * .2, .8, Math.sin(a) * .2, 2.6, 1.6, .5, .6, .05, .01, .9, 0); } }
  trail(f, on) { if (on) { f.char.tip(A, f.W.tip); f.char.tip(B, f.W.tip * .45); this.hist.unshift([A.clone(), B.clone()]); if (this.hist.length > this.n) this.hist.pop(); this.live = 1; } }
  update(dt, h) {
    this.points.material.uniforms.h.value = h * .95;
    for (let i = 0; i < N; i++) { const v = this.v[i]; if (v.t >= v.life) { this.s[i] = 0; continue; } v.t += dt; const k = Math.min(1, v.t / v.life); v.y -= v.g * dt; this.p[i * 3] += v.x * dt; this.p[i * 3 + 1] += v.y * dt; this.p[i * 3 + 2] += v.z * dt; this.s[i] = v.s0 + (v.s1 - v.s0) * k; this.c[i * 4 + 3] = v.a * (1 - k); }
    for (const n of ['position', 'col', 'size']) this.g.attributes[n].needsUpdate = true;
    this.live = Math.max(0, (this.live ?? 0) - dt * 6); if (this.live <= .4 && this.hist.length) this.hist.pop();
    this.ribbon.visible = this.hist.length > 1; if (this.ribbon.visible) { for (let i = 0; i < this.n; i++) { const q = this.hist[Math.min(i, this.hist.length - 1)]; this.tp.set([q[0].x, q[0].y, q[0].z, q[1].x, q[1].y, q[1].z], i * 6); const a = Math.max(0, 1 - i / this.hist.length) * this.live; this.ta[i * 2] = a; this.ta[i * 2 + 1] = a * .1; } this.tg.attributes.position.needsUpdate = this.tg.attributes.a.needsUpdate = true; }
  }
}
