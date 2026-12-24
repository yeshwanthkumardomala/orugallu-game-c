// Lamps and fires. Any number may burn, but only the few that matter most where the player stands light the scene.
// The number of real lights never changes, because every change of it makes the browser rebuild every material (the game used to freeze at the temple door).
import * as THREE from 'three';
const V = new THREE.Vector3();
export class Glow extends THREE.Object3D { constructor(color, intensity = 0, distance = 13, decay = 1.6) { super(); Object.assign(this, { color: new THREE.Color(color), intensity, distance, decay }); all.add(this); } }
const all = new Set();
export class Lamps {
  constructor(scene, n) { this.slots = Array.from({ length: n }, () => { const l = new THREE.PointLight(0xffffff, 0, 13, 1.6); scene.add(l); return { l, k: 0, of: null }; }); }
  update(dt, focus) {
    const best = []; for (const g of all) { if (!g.visible || g.intensity <= 0) continue; if (!g.parent) continue; g.getWorldPosition(V); const d = Math.max(.6, Math.hypot(V.x - focus.x, V.y - focus.y - 1, V.z - focus.z)); if (d < g.distance + 9) best.push([g.intensity / d ** 1.5, g]); }
    best.sort((a, b) => b[0] - a[0]); const want = best.slice(0, this.slots.length).map(b => b[1]);
    for (const s of this.slots) if (s.of && !want.includes(s.of)) { s.k -= dt * 5; if (s.k <= 0) { s.k = 0; s.of = null; } }
    for (const g of want) if (!this.slots.some(s => s.of === g)) { const s = this.slots.find(s => !s.of); if (s) { s.of = g; s.k = 0; } }
    for (const { l, of: g, k } of this.slots) { if (!g) { l.intensity = 0; continue; } g.getWorldPosition(l.position); l.color.copy(g.color); l.distance = g.distance; l.decay = g.decay; l.intensity = g.visible ? g.intensity * k : 0; }
    for (const s of this.slots) if (s.of && want.includes(s.of)) s.k = Math.min(1, s.k + dt * 5);
  }
}
