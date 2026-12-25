// Keyboard, mouse, gamepad and touch all end up as the same named actions.
export const ACTIONS = ['light', 'heavy', 'block', 'dodge', 'jump', 'sprint', 'interact', 'swap', 'lock', 'aid', 'sneak', 'throw', 'pause', 'map', 'quest', 'bag', 'skills', 'pov', 'fly', 'lamp', 'horse', 'full', 'confirm', 'back'];
export const DEFAULT_KEYS = { light: 'Mouse0', heavy: 'KeyF', block: 'Mouse2', dodge: 'KeyC', jump: 'Space', sprint: 'ShiftLeft', interact: 'KeyE', swap: 'KeyQ', lock: 'KeyR', aid: 'KeyH', sneak: 'KeyX', throw: 'KeyG', skills: 'KeyK', pov: 'KeyV', fly: 'KeyP', lamp: 'KeyL', horse: 'KeyT', full: 'KeyB', pause: 'Escape', map: 'KeyM', quest: 'KeyJ', bag: 'KeyI', confirm: 'Enter', back: 'Backspace' };
export const DEFAULT_PAD = { light: 2, heavy: 3, block: 4, dodge: 1, jump: 0, sprint: 10, interact: 5, swap: 12, lock: 6, aid: 13, sneak: 11, throw: 15, pause: 9, map: 8, skills: 14, pov: 16, fly: 97, lamp: 96, horse: 94, full: 95, quest: 99, bag: 98, confirm: 0, back: 1, charged: 7 };
const XB = { 0: 'A', 1: 'B', 2: 'X', 3: 'Y', 4: 'LB', 5: 'RB', 6: 'LT', 7: 'RT', 8: 'View', 9: 'Menu', 10: 'L3', 11: 'R3', 12: 'D-pad ↑', 13: 'D-pad ↓', 14: 'D-pad ←', 15: 'D-pad →' };
const PS = { ...XB, 0: '✕', 1: '○', 2: '□', 3: '△', 4: 'L1', 5: 'R1', 6: 'L2', 7: 'R2', 8: 'Create', 9: 'Options' };

export class Input extends EventTarget {
  move = { x: 0, y: 0 }; look = { x: 0, y: 0 }; device = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys';
  #down = new Set(); #held = new Set(); #pressed = new Set(); #released = new Set(); #mouse = { x: 0, y: 0 }; #touchMove = { x: 0, y: 0 }; #touchLook = { x: 0, y: 0 }; #pads = new Map();

  constructor(canvas, settings) {
    super(); this.canvas = canvas; this.s = settings; this.enabled = true;
    addEventListener('keydown', e => { if (this.capture) { this.capture(e.code); e.preventDefault(); return; } if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; this.#dev('keys'); if (!e.repeat) this.#set(e.code, true); if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code) && this.locked) e.preventDefault(); if (e.ctrlKey && this.locked) e.preventDefault(); });
    addEventListener('keyup', e => this.#set(e.code, false));
    addEventListener('mousedown', e => { if (this.capture) { this.capture('Mouse' + e.button); return; } if (e.target === canvas || this.locked) { this.#dev('keys'); if (this.wantLock && !this.locked && !this.noLock) this.lock(); if (this.locked || this.noLock || !this.wantLock) this.#set('Mouse' + e.button, true); } });
    addEventListener('mouseup', e => this.#set('Mouse' + e.button, false));
    addEventListener('mousemove', e => { if (this.locked) { this.#mouse.x += e.movementX; this.#mouse.y += e.movementY; } else if (this.wantLock) { // no capture (previews, some embeds): the bare cursor turns the camera, and keeps turning at the window's edge
        const x = e.clientX, y = e.clientY; if (this.cx !== undefined) { this.#mouse.x += (x - this.cx) * 1.5; this.#mouse.y += (y - this.cy) * 1.5; } if (x > innerWidth * .12 && x < innerWidth * .88) this.roamed = true; this.movedAt = performance.now(); this.cx = x; this.cy = y;
      } else this.cx = undefined; });
    addEventListener('mouseleave', () => { this.cx = undefined; }); document.addEventListener('mouseleave', () => { this.cx = undefined; });
    document.addEventListener('pointerlockerror', () => { this.noLock = true; });
    addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('blur', () => this.clear());
    // only a release the player asked for (Esc) pauses the game; our own releases clear `had` first
    document.addEventListener('pointerlockchange', () => { if (this.locked) { this.had = true; if (!this.wantLock) this.unlock(); return; } if (this.had && this.wantLock) { this.had = false; this.clear(); this.dispatchEvent(new Event('unlock')); } });
    addEventListener('gamepadconnected', e => { this.dispatchEvent(new CustomEvent('pad', { detail: { on: true, id: e.gamepad.id } })); });
    addEventListener('gamepaddisconnected', e => { this.#pads.delete(e.gamepad.index); this.clear(); this.device = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches ? 'touch' : 'keys'; this.dispatchEvent(new CustomEvent('pad', { detail: { on: false, id: e.gamepad.id } })); });
  }
  get locked() { return document.pointerLockElement === this.canvas; }
  async lock() { // works out quickly whether this window allows mouse capture; if not, everything still works without it
    if (this.noLock || this.device === 'touch') return; setTimeout(() => { if (this.wantLock && !this.locked) this.noLock = true; }, 700);
    try { await this.canvas.requestPointerLock?.(); } catch { this.noLock = true; }
  }
  unlock() { this.had = false; if (this.locked) document.exitPointerLock(); }
  clear() { this.#down.clear(); this.#held.clear(); this.#touchMove = { x: 0, y: 0 }; }
  #dev(d) { if (this.device !== d) { this.device = d; if (d === 'touch') { this.wantLock = false; if (this.locked) document.exitPointerLock(); } this.dispatchEvent(new Event('device')); } }
  #set(code, on) { if (on) this.#down.add(code); else this.#down.delete(code); for (const a of ACTIONS) if (this.s.keys[a] === code) this.press(a, on, 'k'); }
  press(a, on, src = 't') { const k = a + src; if (on) { if (!this.#held.has(k)) this.#pressed.add(a); this.#held.add(k); } else { if (this.#held.has(k)) this.#released.add(a); this.#held.delete(k); } }
  touch(kind, x, y) { this.#dev('touch'); if (kind === 'move') this.#touchMove = { x, y }; else { this.#touchLook.x += x; this.#touchLook.y += y; } }

  poll(dt) {
    const d = this.#down; let x = (d.has('KeyD') ? 1 : 0) - (d.has('KeyA') ? 1 : 0), y = (d.has('KeyW') || d.has('ArrowUp') ? 1 : 0) - (d.has('KeyS') || d.has('ArrowDown') ? 1 : 0);
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    if (this.#touchMove.x || this.#touchMove.y) { x = this.#touchMove.x; y = this.#touchMove.y; }
    const sens = this.s.sensitivity, inv = this.s.invertY ? -1 : 1; let lx = this.#mouse.x * .0022 * sens + this.#touchLook.x * .0052 * sens, ly = (this.#mouse.y * .0022 * sens + this.#touchLook.y * .0042 * sens) * inv;
    lx += ((d.has('ArrowRight') ? 1 : 0) - (d.has('ArrowLeft') ? 1 : 0)) * 1.9 * dt; // arrow keys: up and down walk, left and right turn
    if (this.wantLock && !this.locked && this.roamed && performance.now() - this.movedAt < 5000 && this.cx !== undefined && this.device === 'keys') { const w = innerWidth, e = w * .09; if (this.cx < e) lx -= (1 - this.cx / e) * 2.2 * dt; else if (this.cx > w - e) lx += (1 - (w - this.cx) / e) * 2.2 * dt; }
    this.#mouse.x = this.#mouse.y = this.#touchLook.x = this.#touchLook.y = 0;
    for (const g of navigator.getGamepads?.() ?? []) {
      if (!g || !g.connected) continue;
      const dz = v => Math.abs(v) < .16 ? 0 : Math.sign(v) * ((Math.abs(v) - .16) / .84), gx = dz(g.axes[0] ?? 0), gy = -dz(g.axes[1] ?? 0), rx = dz(g.axes[2] ?? 0), ry = dz(g.axes[3] ?? 0);
      if (gx || gy || rx || ry) { this.#dev(/054c|playstation|dualsense|dualshock|wireless controller/i.test(g.id) ? 'ps' : 'xbox'); }
      if (gx || gy) { x = gx; y = gy; } lx += rx * Math.abs(rx) * 2.9 * dt * sens; ly += ry * Math.abs(ry) * 1.9 * dt * sens * inv;
      const was = this.#pads.get(g.index) ?? [], now = g.buttons.map(b => b.pressed || b.value > .4);
      now.forEach((on, i) => { if (on !== !!was[i]) { if (on) this.#dev(/054c|playstation|dualsense|dualshock|wireless controller/i.test(g.id) ? 'ps' : 'xbox'); if (this.capturePad && on) { this.capturePad(i); return; } for (const a of [...ACTIONS, 'charged']) if (this.s.pad[a] === i) this.press(a === 'charged' ? 'heavy' : a, on, 'p' + i); } });
      this.#pads.set(g.index, now);
    }
    this.move.x = x; this.move.y = y; this.look.x = lx; this.look.y = ly;
  }
  held(a) { for (const k of this.#held) if (k.startsWith(a) && k.length <= a.length + 3) return true; return false; }
  hit(a) { return this.#pressed.has(a); }
  up(a) { return this.#released.has(a); }
  eat(a) { this.#pressed.delete(a); }
  end() { this.#pressed.clear(); this.#released.clear(); }
  rumble(strong, ms) { for (const g of navigator.getGamepads?.() ?? []) g?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: strong * .6 }).catch(() => { /* not every pad has motors */ }); if (this.device === 'touch') navigator.vibrate?.(ms * strong | 0); }

  /** what to print in prompts for the device in the player's hands */
  label(a) {
    if (this.device === 'xbox') return XB[this.s.pad[a]] ?? '?'; if (this.device === 'ps') return PS[this.s.pad[a]] ?? '?';
    if (this.device === 'touch') return '';
    return keyName(this.s.keys[a]);
  }
}
export function keyName(c) { const te = document.documentElement.lang === 'te' && { Mouse0: 'ఎడమ క్లిక్', Mouse1: 'మధ్య క్లిక్', Mouse2: 'కుడి క్లిక్' }[c]; return (te || { Mouse0: 'Left click', Mouse1: 'Middle click', Mouse2: 'Right click', ControlLeft: 'Ctrl', ShiftLeft: 'Shift', AltLeft: 'Alt', Space: 'Space', Escape: 'Esc', Backspace: 'Backspace', Enter: 'Enter' }[c]) ?? c.replace(/^Key|^Digit/, ''); }
