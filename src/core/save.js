// Settings and progress in localStorage (guarded: private windows may refuse it).
import { DEFAULT_KEYS, DEFAULT_PAD } from './input.js';
import { recommendPreset, PRESETS } from './renderer.js';
const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
export const loadSettings = () => { const s = get('orugallu.settings') ?? {}; if (s.rev !== 3) { delete s.quality; delete s.scale; delete s.fit; s.rev = 3; } // measured anew after the drawing was made lighter
  const d = { quality: s.quality ?? 'auto', scale: 1, adaptive: true, fps: false, follow: true, pov: false, master: .8, music: .6, effects: .9, sensitivity: 1, invertY: false, distance: 1, shake: true, subtitles: true, lang: 'en', voice: 'te', voices: 1, both: false, auto: true, cap: matchMedia('(pointer: coarse)').matches ? 'cap30' : 'cap60', touchSize: 1, difficulty: 'normal' }; const o = { ...d, ...s, keys: { ...DEFAULT_KEYS, ...s.keys }, pad: { ...DEFAULT_PAD, ...s.pad } }; if (!o.picked || !PRESETS[o.quality]) o.quality = new URLSearchParams(location.search).get('q') ?? recommendPreset(); return o; };
export const saveSettings = s => put('orugallu.settings', s);
export const loadGame = () => get('orugallu.save');
export const saveGame = g => put('orugallu.save', { ...g, at: Date.now() });
export const clearGame = () => { try { localStorage.removeItem('orugallu.save'); } catch { /* nothing stored */ } };
/** free play, the queen's story and each far place keep places of their own: world, queen, area.<name> */
export const loadSlot = n => get('orugallu.' + n);
export const saveSlot = (n, v) => put('orugallu.' + n, { ...v, at: Date.now() });
export const clearSlot = n => { try { localStorage.removeItem('orugallu.' + n); } catch { /* nothing stored */ } };
