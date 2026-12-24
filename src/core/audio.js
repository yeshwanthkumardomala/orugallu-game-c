// Effects are synthesised here as they happen; the music is our own, rendered beforehand by tools/build_music.py. Nothing is licensed from anyone.
import { bytes } from './assets.js';
/** steer a dial only when it really has to move: sixty orders a second for the same value pile up in memory */
const aim = (dial, v, t, k) => { if (Math.abs((dial.want ?? 1e9) - v) < .004) return; dial.want = v; dial.setTargetAtTime(v, t, k); };
export class Audio {
  constructor(settings) { this.s = settings; this.mode = 'calm'; }
  start() {
    if (this.x) { this.x.resume(); return; }
    const C = globalThis.AudioContext ?? globalThis.webkitAudioContext; if (!C) return; const x = this.x = new C();
    const comp = x.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.connect(x.destination);
    this.master = x.createGain(); this.master.connect(comp); this.sfx = x.createGain(); this.mus = x.createGain(); this.amb = x.createGain(); this.vox = x.createGain(); for (const g of [this.sfx, this.mus, this.amb, this.vox]) g.connect(this.master);
    // small stone-hall reverb made from shaped noise
    const n = x.sampleRate * 1.8, ir = x.createBuffer(2, n, x.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; } this.rev = x.createConvolver(); this.rev.buffer = ir; this.revGain = x.createGain(); this.revGain.gain.value = .2; this.rev.connect(this.revGain).connect(this.master);
    this.sfx.connect(this.rev); this.mus.connect(this.rev);
    const nb = this.noise = x.createBuffer(1, x.sampleRate * 2, x.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.volumes(); this.#ambience(); this.buf = {}; this.live = {}; this.used = []; this.#music();
  }
  /** speak a line; settles with its length in seconds, or 0 when voices are off or missing */
  async say(l, pos) {
    const id = l?.v, lang = this.s.voice ?? 'te'; if (!this.x || !id || lang === 'off') return 0; const f = `v/${lang}${id}.mp3`; this.said ??= new Map();
    try { let d = this.said.get(f); if (!d) { const b = await bytes(f, () => {}); d = await new OfflineAudioContext(1, 1, 24000).decodeAudioData(b); this.said.set(f, d); if (this.said.size > 14) this.said.delete(this.said.keys().next().value); } if (this.x.state !== 'running') return 0;
      const s = this.x.createBufferSource(), g = this.x.createGain(); s.buffer = d; g.gain.value = 1; if (pos) { const o = this.#out(pos, 1.5); o.gain.value = Math.min(1, o.gain.value * 1.3); s.connect(o); } else { s.connect(g).connect(this.vox); this.now = s; } s.start(); this.talkUntil = this.x.currentTime + d.duration; return d.duration; } catch { return 0; }
  }
  hush() { try { this.now?.stop(); } catch { /* already over */ } this.now = null; }
  volumes() { if (!this.x) return; const t = this.x.currentTime; this.master.gain.setTargetAtTime(this.s.master, t, .05); this.sfx.gain.setTargetAtTime(this.s.effects, t, .05); this.mus.gain.setTargetAtTime(this.s.music * .8, t, .05); this.vox.gain.setTargetAtTime((this.s.voices ?? 1) * 1.25, t, .05); this.amb.gain.setTargetAtTime(this.s.effects * .7, t, .05); }
  listener(p, yaw, indoor) { this.at = p; this.yaw = yaw; if (this.x) aim(this.revGain.gain, .10 + indoor * .75, this.x.currentTime, .3); }
  #out(pos, vol) {
    const g = this.x.createGain(); g.gain.value = vol; if (!pos || !this.at) { g.connect(this.sfx); return g; }
    const dx = pos.x - this.at.x, dz = pos.z - this.at.z, d = Math.hypot(dx, dz), p = this.x.createStereoPanner(), a = Math.atan2(dx, dz) - this.yaw; p.pan.value = Math.max(-.85, Math.min(.85, Math.sin(a) * Math.min(1, d / 4))); g.gain.value = vol / (1 + (d / 5) ** 1.6); g.connect(p).connect(this.sfx); return g;
  }
  #nz(out, t, dur, type, f0, f1, q, vol, att = .002) { const x = this.x, s = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain(); s.buffer = this.noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + dur + .02); }
  #tone(out, t, dur, f0, f1, vol, type = 'sine', att = .003) { const x = this.x, o = x.createOscillator(), g = x.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0006, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + .02); }
  step(p, surf, speed) { if (!this.x) return; const t = this.x.currentTime, o = this.#out(p, .16 + Math.min(.2, speed * .035)), r = .9 + Math.random() * .2; if (surf === 'stone') { this.#nz(o, t, .06, 'bandpass', 1700 * r, 700, 1.4, .9); this.#tone(o, t, .05, 170 * r, 90, .5); } else if (surf === 'wood') { this.#tone(o, t, .09, 190 * r, 110, .8); this.#nz(o, t, .05, 'bandpass', 900, 400, 1, .5); } else { this.#nz(o, t, .11, 'lowpass', 900 * r, 260, .7, 1.1, .008); this.#nz(o, t + .02, .09, 'highpass', 3200, 5200, .5, .16, .01); } }
  whoosh(p, r, delay = 0) { if (!this.x) return; this.#nz(this.#out(p, .5), this.x.currentTime + delay, .22, 'bandpass', 500 * r, 2100 * r, 1.6, .55, .07); }
  twang(p) { if (!this.x) return; const t = this.x.currentTime, o = this.#out(p, .5); this.#tone(o, t, .22, 190, 96, .8, 'triangle', .001); this.#tone(o, t, .10, 430, 300, .35, 'triangle', .001); this.#nz(o, t, .16, 'bandpass', 2600, 900, 1.2, .5, .004); }
  clang(p, r = 1) { if (!this.x) return; const t = this.x.currentTime, o = this.#out(p, .42); for (const [f, v, d] of [[1870, .3, .5], [2930, .22, .38], [4410, .16, .28], [5630, .10, .2], [812, .2, .16]]) this.#tone(o, t, d, f * r * (.98 + Math.random() * .04), f * r * .995, v, 'triangle', .001); this.#nz(o, t, .05, 'highpass', 3000, 6000, .7, .8); }
  thud(p, r = 1) { if (!this.x) return; const t = this.x.currentTime, o = this.#out(p, .85); this.#tone(o, t, .16, 150 * r, 48, .9); this.#nz(o, t, .09, 'lowpass', 1500 * r, 300, .8, .9); }
  /** something set down or bumped: s is what it is made of, v how hard */
  knock(p, s, v = .5) { if (!this.x) return; const t = this.x.currentTime, o = this.#out(p, .15 + v * .55), r = .9 + Math.random() * .2; if (s === 'metal') for (const [f, a, d] of [[610, .4, .9], [1430, .3, .7], [2250, .2, .45], [3360, .12, .3]]) this.#tone(o, t, d * (.5 + v * .5), f * r, f * r * .998, a * .7, 'sine', .001); else if (s === 'wood') { this.#tone(o, t, .10, 240 * r, 150, .9, 'triangle', .001); this.#tone(o, t, .05, 520 * r, 460, .4, 'triangle', .001); this.#nz(o, t, .05, 'bandpass', 1200, 500, 1, .6); } else if (s === 'stone') { this.#nz(o, t, .06, 'bandpass', 2100 * r, 900, 1.6, 1); this.#tone(o, t, .08, 180 * r, 90, .8); } else if (s === 'clay') { this.#tone(o, t, .13, 680 * r, 640 * r, .5, 'sine', .001); this.#tone(o, t, .07, 1520 * r, 1450 * r, .25, 'sine', .001); this.#nz(o, t, .03, 'bandpass', 2600, 1800, 1.5, .4); } else this.#nz(o, t, .12, 'lowpass', 900 * r, 300, .7, .8); }
  /** a clay pot breaking: one crack, then pieces settling */
  crash(p) { if (!this.x) return; const t = this.x.currentTime, o = this.#out(p, .8); this.#nz(o, t, .12, 'bandpass', 3200, 1200, .8, 1.2); this.#tone(o, t, .09, 420, 210, .7, 'triangle', .001); for (let i = 0; i < 12; i++) { const d = .03 + Math.random() ** 1.6 * .55, f = 1100 + Math.random() * 2600; this.#tone(o, t + d, .05 + Math.random() * .07, f, f * .97, .28 * (1 - d), 'sine', .001); this.#nz(o, t + d, .025, 'bandpass', f * 1.3, f, 3, .3 * (1 - d)); } }
  fall(p) { if (!this.x) return; const t = this.x.currentTime + .75, o = this.#out(p, .8); this.#tone(o, t, .22, 95, 38, .9); this.#nz(o, t, .2, 'lowpass', 700, 180, .7, .8); }
  roll(p) { if (this.x) this.#nz(this.#out(p, .5), this.x.currentTime, .42, 'lowpass', 1100, 260, .6, .8, .09); }
  draw(p) { if (!this.x) return; const t = this.x.currentTime, o = this.#out(p, .35); this.#nz(o, t, .28, 'bandpass', 2300, 5200, 5, .7, .06); this.#tone(o, t + .16, .5, 3150, 3120, .1, 'triangle'); }
  bark(p) { if (!this.x) return; const x = this.x, t = x.currentTime; for (const d of [0, .19]) { const o = this.#out(p, .5); this.#tone(o, t + d, .11, 520, 240, .55, 'sawtooth', .004); this.#nz(o, t + d, .09, 'bandpass', 1100, 700, 1.6, .7); } }
  trumpet(p) { if (!this.x) return; const t = this.x.currentTime, o = this.#out(p, .55); this.#tone(o, t, .9, 310, 520, .28, 'sawtooth', .08); this.#tone(o, t + .1, .8, 620, 990, .16, 'square', .1); this.#nz(o, t, .9, 'bandpass', 900, 1500, 2, .3, .1); }
  flutter(p) { if (!this.x) return; const t = this.x.currentTime, o = this.#out(p, .4); for (let i = 0; i < 12; i++) this.#nz(o, t + i * .055 + Math.random() * .02, .04, 'bandpass', 900 + Math.random() * 600, 500, 1.2, .5); for (let i = 0; i < 4; i++) this.#tone(o, t + .1 + i * .13, .07, 2600 + Math.random() * 900, 1900, .10, 'triangle', .004); }
  whistle() { if (!this.x) return; const t = this.x.currentTime, o = this.#out(null, .3); this.#tone(o, t, .22, 1500, 2300, .35, 'sine', .02); this.#tone(o, t + .25, .32, 2300, 1700, .35, 'sine', .02); }
  /** water struck by a pole, a brick or a sluice let go */
  splash(p) { if (!this.x) return; const t = this.x.currentTime, o = this.#out(p, .55); this.#nz(o, t, .34, 'bandpass', 900, 380, .8, .7, .01); for (let i = 0; i < 4; i++) this.#tone(o, t + .06 + i * .07 + Math.random() * .03, .06, 520 + Math.random() * 500, 900 + Math.random() * 500, .05, 'sine', .004); }
  hiss(p) { if (!this.x) return; this.#nz(this.#out(p, .6), this.x.currentTime, 1.1, 'highpass', 2600, 900, .7, .8, .02); }
  shout(p) { if (!this.x) return; const t = this.x.currentTime, x = this.x, o = this.#out(p, .5), f = 130 + Math.random() * 40, os = x.createOscillator(), g = x.createGain(); os.type = 'sawtooth'; os.frequency.setValueAtTime(f, t); os.frequency.linearRampToValueAtTime(f * 1.5, t + .09); os.frequency.linearRampToValueAtTime(f * 1.05, t + .34); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t + .04); g.gain.exponentialRampToValueAtTime(.001, t + .36); for (const [q, v] of [[720, 1], [1150, .6], [2500, .18]]) { const b = x.createBiquadFilter(), h = x.createGain(); b.type = 'bandpass'; b.frequency.value = q; b.Q.value = 7; h.gain.value = v; os.connect(b).connect(h).connect(g); } g.connect(o); os.start(t); os.stop(t + .4); }
  /** effort and pain: a short voiced breath through three mouth resonances */
  grunt(p, r = 1, hard = false) { if (!this.x || Math.random() < .3) return; const x = this.x, t = x.currentTime + .02, o = this.#out(p, hard ? .42 : .28), d = hard ? .26 : .15, os = x.createOscillator(), n = x.createBufferSource(), ng = x.createGain(), g = x.createGain(); os.type = 'sawtooth'; os.frequency.setValueAtTime(135 * r, t); os.frequency.exponentialRampToValueAtTime(88 * r, t + d); n.buffer = this.noise; ng.gain.value = .35; n.connect(ng); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.7, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + d); for (const [f, v, q] of [[560, 1, 6], [980, .5, 7], [2400, .14, 8]]) { const b = x.createBiquadFilter(), h = x.createGain(); b.type = 'bandpass'; b.frequency.value = f * r; b.Q.value = q; h.gain.value = v; os.connect(b); ng.connect(b); b.connect(h).connect(g); } g.connect(o); os.start(t); n.start(t, Math.random()); os.stop(t + d + .05); n.stop(t + d + .05); }
  horn(p) { if (!this.x) return; const x = this.x, t = x.currentTime, o = this.#out(p, 1.6); for (const [f, v] of [[174, .5], [175.4, .4], [348, .16], [522, .06]]) { const s = x.createOscillator(), g = x.createGain(), l = x.createBiquadFilter(); s.type = 'sawtooth'; l.type = 'lowpass'; l.frequency.setValueAtTime(300, t); l.frequency.linearRampToValueAtTime(1300, t + .5); s.frequency.setValueAtTime(f * .9, t); s.frequency.linearRampToValueAtTime(f, t + .25); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .25); g.gain.setValueAtTime(v, t + 1.7); g.gain.linearRampToValueAtTime(0, t + 2.1); s.connect(l).connect(g).connect(o); s.start(t); s.stop(t + 2.2); } }
  heal() { if (!this.x) return; const t = this.x.currentTime, o = this.#out(null, .16); [523, 659, 784].forEach((f, i) => this.#tone(o, t + i * .09, .5, f, f, .5)); }
  ui(k = 'move') { if (!this.x) return; const t = this.x.currentTime, o = this.#out(null, .13); if (k === 'move') this.#tone(o, t, .06, 880, 820, .4, 'triangle'); else if (k === 'ok') { this.#tone(o, t, .12, 620, 620, .6, 'triangle'); this.#tone(o, t + .06, .2, 930, 930, .5, 'triangle'); } else this.#tone(o, t, .14, 520, 390, .5, 'triangle'); }
  bell(p, r = 1, v = .3) { if (!this.x) return; const t = this.x.currentTime, o = this.#out(p, v); for (const [f, a, d] of [[523, .5, 4], [1046, .35, 3], [1318, .22, 2.4], [1790, .16, 1.6], [2730, .1, 1]]) this.#tone(o, t, d, f * r, f * r * .999, a); }
  quest() { if (!this.x) return; this.bell(null, .75, .2); const t = this.x.currentTime; [0, .22, .44].forEach((d, i) => this.#pluck(t + d, [146.8, 220, 293.7][i], .28, this.sfx)); }
  chisel(p) { if (!this.x) return; const t = this.x.currentTime, o = this.#out(p, .2); this.#tone(o, t, .07, 3300 + Math.random() * 500, 2900, .5, 'triangle', .001); this.#nz(o, t, .03, 'highpass', 4000, 6000, .7, .7); }

  #ambience() {
    const x = this.x, s = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain(), l = x.createOscillator(), lg = x.createGain(); s.buffer = this.noise; s.loop = true; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = .045; l.frequency.value = .09; lg.gain.value = .022; l.connect(lg).connect(g.gain); s.connect(f).connect(g).connect(this.amb); s.start(); l.start();
    const c = x.createBufferSource(), cf = x.createBiquadFilter(), cg = x.createGain(), cl = x.createOscillator(), clg = x.createGain(); c.buffer = this.noise; c.loop = true; cf.type = 'bandpass'; cf.frequency.value = 5200; cf.Q.value = 14; cg.gain.value = .012; cl.type = 'square'; cl.frequency.value = 17; clg.gain.value = .009; cl.connect(clg).connect(cg.gain); c.connect(cf).connect(cg).connect(this.amb); c.start(); cl.start();
  }
  #bird() { const t = this.x.currentTime, g = this.x.createGain(), p = this.x.createStereoPanner(), k = Math.random() * 4 | 0; p.pan.value = Math.random() * 1.8 - .9; g.gain.value = .03 + Math.random() * .04; g.connect(p).connect(this.amb); if (k === 0) for (let i = 0; i < 6; i++) this.#tone(g, t + i * .34, .24, 880 + i * 42, 1180 + i * 55, .8, 'sine', .05); /* koel, rising */ else if (k === 1) for (let i = 0; i < 9; i++) this.#tone(g, t + i * .11, .07, 3800 + Math.random() * 700, 3100, .6); else if (k === 2) for (let i = 0; i < 3; i++) this.#tone(g, t + i * .28, .18, 2300, 2900, .5, 'sine', .03); else for (let i = 0; i < 2; i++) this.#tone(g, t + i * .5, .34, 620, 480, .5, 'sawtooth', .04); }

  #pluck(t, f, v, out = this.mus) { // string: soft triangle body with a bright, quickly fading edge
    const x = this.x, g = x.createGain(), lp = x.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 9, t); lp.frequency.exponentialRampToValueAtTime(f * 2, t + .5); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0008, t + 1.9); for (const [h, a, ty] of [[1, 1, 'sawtooth'], [1.003, .5, 'triangle'], [2, .25, 'triangle']]) { const o = x.createOscillator(), q = x.createGain(); o.type = ty; o.frequency.setValueAtTime(f * h * 1.03, t); o.frequency.exponentialRampToValueAtTime(f * h, t + .05); q.gain.value = a; o.connect(q).connect(lp); o.start(t); o.stop(t + 2); } lp.connect(g).connect(out); }
  /** music: six pieces, each a seamless loop, decoded when first needed and dropped again when memory is better spent elsewhere */
  async #music() { try { this.len = JSON.parse(new TextDecoder().decode(await bytes('a/music.json', () => {}))); for (const n of ['calm', 'fight']) await this.#need(n); } catch (e) { console.error('music', e); } }
  #need(n) {
    this.used = [n, ...this.used.filter(q => q !== n)]; const old = this.used.filter(q => q !== n && !this.live[q] && this.buf[q]).slice(1); for (const q of old) delete this.buf[q];
    return this.buf[n] ??= { p: bytes(`a/${n}.mp3`, () => {}).then(b => new OfflineAudioContext(2, 1, 24000).decodeAudioData(b)).then(d => { if (this.buf[n]) this.buf[n].d = d; }) }, this.buf[n].p;
  }
  /** hold one piece at a level; it starts from its first bar whenever it comes in from silence */
  #level(key, name, want, pan, up) {
    const x = this.x, t = x.currentTime; let v = this.live[key];
    if (v && v.name !== name) { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, .22); v.s.stop(t + 1.6); delete this.live[key]; v = null; }
    if (want < .004) { if (v) { aim(v.g.gain, 0, t, .5); v.off = (v.off ?? 0) + 1; if (v.off > 240) { v.s.stop(); delete this.live[key]; } } return; }
    if (!v) { const B = this.buf[name]?.d; if (!B) { if (this.len && !this.buf[name]) this.#need(name).catch(e => console.error('music', e)); return; } const s = x.createBufferSource(), g = x.createGain(), p = x.createStereoPanner(); s.buffer = B; s.loop = true; s.loopStart = .25; s.loopEnd = .25 + this.len[name]; g.gain.value = 0; s.connect(g).connect(p).connect(this.mus); s.start(t, .25); this.#need(name); v = this.live[key] = { name, s, g, p, t0: t }; }
    v.off = 0; aim(v.g.gain, want, t, up); aim(v.p.pan, pan, t, .1);
  }
  /** seconds since the band struck up, for hands and sticks to follow; null while it is silent */
  get beatTime() { const v = this.live?.band; return v && this.x.state === 'running' ? this.x.currentTime - v.t0 - (this.x.outputLatency || 0) : null; }

  /** mode is calm, danger, fight or triumph; band is { x, z, tune, on } when musicians stand somewhere in the world */
  update(dt) {
    if (!this.x || this.x.state !== 'running') return;
    const low = this.x.currentTime < (this.talkUntil ?? 0) ? .42 : 1; if (low !== this.low) { this.low = low; this.mus.gain.setTargetAtTime(this.s.music * .8 * low, this.x.currentTime, .25); }
    this.bt = (this.bt ?? 4) - dt; if (this.bt <= 0) { this.bt = 2.5 + Math.random() * 7; if (this.mode !== 'fight') this.#bird(); }
    const b = this.band; let near = 0; if (b && this.at) { const dx = b.x - this.at.x, dz = b.z - this.at.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz) - this.yaw; near = b.on ? Math.max(0, Math.min(1, 1.25 / (1 + (d / 9) ** 1.7) - .07)) : 0; this.#level('band', b.tune, near, Math.max(-.7, Math.min(.7, -Math.sin(a) * Math.min(1, d / 6))), .25); }
    if (this.mode === 'danger') this.#need('fight').catch(() => {});
    this.#level('score', this.mode, this.mode === 'fight' ? 1 : Math.max(0, 1 - near * 1.6), 0, this.mode === 'fight' ? .12 : .8);
  }
}
