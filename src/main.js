import '@fontsource/tiro-telugu/telugu-400.css';
import '@fontsource/tiro-telugu/latin-400.css';
import '@fontsource/ramaraja/telugu-400.css';
import './ui/style.css';
import { Assets } from './core/assets.js';
import { Renderer, PRESETS, MACHINE } from './core/renderer.js';
import { Input } from './core/input.js';
import { Audio } from './core/audio.js';
import { loadSettings } from './core/save.js';
import { installSunShadows } from './world/materials.js';
import { Ui } from './ui/ui.js';
import { Game } from './game/game.js';
import { Rigid } from './core/rigid.js';
import { STEPS, t } from './game/content.js';

const settings = loadSettings(), q = new URLSearchParams(location.search);
if (q.get('q')) settings.quality = q.get('q');
installSunShadows(PRESETS[settings.quality].taps, !PRESETS[settings.quality].post);
let ui;
if (q.has('test')) globalThis.CFG = settings; if (q.has('manual')) settings.adaptive = false; // tests drive the clock themselves
try {
  const renderer = new Renderer(document.getElementById('app'), settings), input = new Input(renderer.r.domElement, settings), audio = new Audio(settings);
  ui = new Ui(document.getElementById('ui'), settings, input, audio); ui.steps = STEPS; ui.loading(0);
  await document.fonts.load('38px "Tiro Telugu"', 'శ్రీ').catch(() => { /* a system Telugu face will do */ });
  const assets = await new Assets(renderer.q).load(k => ui.loading(k * .92));
  await Rigid.ready;
  const game = new Game({ assets, settings, input, audio, ui, renderer }); ui.game = game;
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => audio.start(), { passive: true });
  input.addEventListener('unlock', () => { if (game.mode === 'play' && !game.paused && !game.inScene) game.pause(true); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { game.save(true); game.pause(true); } }); addEventListener('pagehide', () => game.save(true));
  game.title(); ui.loading(.94); await renderer.warm(); game.frame(1 / 60); ui.loading(1); ui.open('main');
  if (sessionStorage.getItem('orugallu.go')) { const go = sessionStorage.getItem('orugallu.go'); sessionStorage.removeItem('orugallu.go'); ui.go(go); }
  if (q.has('test')) globalThis.G = game; // used by tests/play.py
  let last = performance.now();
  if (!q.has('manual')) renderer.r.setAnimationLoop(now => { const cap = game.paused || ui.menuOpen ? 30 : +settings.cap.slice(3); if (cap && now - last < 1000 / cap - 3) return; const dt = Math.max(.001, (now - last) / 1000); last = now; game.frame(dt); });
  globalThis.READY = true; if (MACHINE.software) ui.toast(t('noGpu'), t('noGpuSub'), 15000);
} catch (e) { console.error(e); ui?.fail(e); throw e; }
