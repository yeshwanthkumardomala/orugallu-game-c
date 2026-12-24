// The hour of the day: sun and moon, sky, haze and the colour of the shade. Nine in the morning is the look the game was painted for.
import * as THREE from 'three';
import { SUN_DIR, LIGHT } from './materials.js';

const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, C = (r, g, b) => new THREE.Vector3(r, g, b), mix = (o, a, b, k) => o.copy(a).lerp(b, k);
export const MORNING = 9.04, LENGTH = 24 * 60; // one whole day lasts 24 minutes
const T1 = C(1, 1, 1), DUSK = C(1.05, .74, .56), NIGHT = C(.38, .46, .68), F1 = new THREE.Color(0xc3b29d), F2 = new THREE.Color(0xc08a63), F3 = new THREE.Color(0x0d131f), S1 = new THREE.Color(0xffdcb6), S2 = new THREE.Color(0xff9a55), S3 = new THREE.Color(0xfff0dc), MOON = new THREE.Color(0x9fb8ea);

export class Day {
  constructor(world) { this.w = world; this.h = MORNING; this.run = false; this.step = 0; this.apply(); }
  get dark() { return this.night; }
  set(h) { this.h = (h + 24) % 24; this.apply(); this.step++; }
  update(dt) { if (!this.run) return; this.h = (this.h + dt * 24 / LENGTH) % 24; this.t = (this.t ?? 0) + dt; if (this.t > .1) { this.t = 0; this.apply(); } this.s = (this.s ?? 0) + dt; if (this.s > 15) { this.s = 0; this.step++; } }
  apply() {
    const h = this.h, sun = h >= 6 && h < 18, a = (sun ? h - 6 : (h + 6) % 24) / 12 * Math.PI, e = Math.sin(a), tilt = (34.7 + 26 * Math.max(0, (e - .7145) / .2855)) * Math.PI / 180; SUN_DIR.set(Math.cos(a), Math.max(.06, e * Math.sin(tilt)), e * Math.cos(tilt)).normalize();
    const d = sun ? ss(-.02, .42, e) : 0, low = sun ? 1 - ss(.12, .62, e) : 0, W = this.w; this.night = 1 - (sun ? ss(0, .26, e) : 0);
    // shade and sky
    const t = LIGHT.tint.value; mix(t, NIGHT, DUSK, ss(0, .16, sun ? e : 0)); t.lerp(T1, d); const tw = sun ? 0 : Math.max(0, 1 - (h >= 18 ? h - 18 : 6 - h) / 1.3); t.x += .42 * tw; t.y += .25 * tw; t.z += .20 * tw; LIGHT.dusk.value = tw; LIGHT.night.value = this.night; LIGHT.glow.value = sun ? ss(0, .1, e) : .05;
    W.scene.environmentIntensity = .62 * (.50 + .50 * (sun ? ss(-.02, .4, e) : 0)); const f = W.scene.fog.color; f.copy(F3).lerp(F2, sun ? ss(0, .2, e) : 0).lerp(F1, d * (1 - low * .5)); if (h > 8.9 && h < 9.2) f.copy(F1); LIGHT.haze.value.set(f.r, f.g, f.b);
    const L = [W.sunStatic, W.sunLive], k = sun ? ss(0, .3, e) : (.35 + .65 * ss(0, .25, e)) * .30; L[0].intensity = 5.2 * k; for (const l of L) { if (sun) l.color.copy(S2).lerp(S1, ss(.08, .55, e)).lerp(S3, ss(.8, 1, e)); else l.color.copy(MOON); }
    LIGHT.off.value = .6128 - (Math.atan2(SUN_DIR.z, SUN_DIR.x) / (2 * Math.PI) + .5); this.exposure = 1 + this.night * .75;
  }
}
