import { useGame } from '../game/store';

export type Act = 'atk' | 'dodge' | 'jump' | 'skill' | 'ult' | 's1' | 's2' | 's3' | 'use' | 'lock' | 'map' | 'pause';
const KEY: Record<string, Act> = { ShiftLeft: 'dodge', ShiftRight: 'dodge', Space: 'jump', KeyE: 'skill', KeyQ: 'ult', Digit1: 's1', Digit2: 's2', Digit3: 's3', KeyF: 'use', KeyR: 'lock', Tab: 'map', KeyM: 'map', Escape: 'pause', KeyJ: 'atk', KeyK: 'dodge' };
const PAD: Record<number, Act> = { 0: 'jump', 1: 'dodge', 2: 'atk', 3: 'skill', 5: 'use', 6: 'dodge', 7: 'ult', 9: 'pause', 8: 'map', 11: 'lock', 14: 's1', 12: 's2', 15: 's3' };

/** Keyboard, mouse, gamepad and touch, boiled down to one stick, one camera delta and named presses. */
export class Input {
  mx = 0; my = 0; lx = 0; ly = 0;
  private keys = new Set<string>(); private hit = new Set<Act>(); held = new Set<Act>();
  touch = { x: 0, y: 0 }; private padWas = new Set<number>();
  on = false; device: 'keys' | 'touch' | 'pad' = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys';
  locked = false; private drag = false;
  onDevice: () => void = () => {};
  constructor(private el: () => HTMLElement) {
    addEventListener('keydown', (e) => { if (!this.on || (e.target as HTMLElement).tagName === 'INPUT') return; const a = KEY[e.code]; if (a || e.code.startsWith('Arrow')) e.preventDefault(); if (e.repeat) return; this.dev('keys'); this.keys.add(e.code); if (a) this.press(a); });
    addEventListener('keyup', (e) => { this.keys.delete(e.code); const a = KEY[e.code]; if (a) this.held.delete(a); });
    addEventListener('blur', () => { this.keys.clear(); this.held.clear(); });
    addEventListener('pointerdown', (e) => { if (this.on) this.dev(e.pointerType === 'mouse' ? 'keys' : 'touch'); }, true);
    addEventListener('mousedown', (e) => { if (!this.on || this.device === 'touch' || (e.target as HTMLElement).closest('button,.sheet,.veil,input')) return; if (!this.locked) { this.grab(); this.drag = true; } if (e.button === 0) this.press('atk'); if (e.button === 2) this.press('dodge'); if (e.button === 1) { e.preventDefault(); this.press('lock'); } });
    addEventListener('mouseup', (e) => { this.drag = false; if (e.button === 0) this.held.delete('atk'); if (e.button === 2) this.held.delete('dodge'); });
    addEventListener('mousemove', (e) => { if (!this.on || !(this.locked || this.drag)) return; const k = 0.0024 * useGame.getState().opt.look; this.lx += Math.max(-160, Math.min(160, e.movementX)) * k; this.ly += Math.max(-160, Math.min(160, e.movementY)) * k; });
    addEventListener('contextmenu', (e) => { if (this.on) e.preventDefault(); });
    document.addEventListener('pointerlockerror', () => { if (++this.fails > 1) { this.refused = true; this.onDevice(); } });
    document.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = !!document.pointerLockElement; if (was && !this.locked && this.on && !this.quiet) this.press('pause'); this.quiet = false; });
    addEventListener('wheel', (e) => { if (this.on) this.zoom += Math.sign(e.deltaY) * 0.4; }, { passive: true });
  }
  zoom = 0; private quiet = false; private fails = 0;
  refused = false;
  /** Ask for the mouse. Some pages (an embedded preview, say) refuse, and then dragging turns the camera instead. */
  grab() { if (this.device !== 'keys' || this.locked || this.refused) return; const no = () => { this.refused = true; this.onDevice(); }; try { const r = this.el().requestPointerLock?.() as unknown as Promise<void> | undefined; r?.catch?.((e: Error) => { if (e.name !== 'AbortError') no(); }); } catch { no(); } }
  release() { if (document.pointerLockElement) { this.quiet = true; document.exitPointerLock(); } }
  private dev(d: Input['device']) { if (d !== this.device) { this.device = d; this.onDevice(); } }
  press(a: Act) { this.hit.add(a); this.held.add(a); }
  up(a: Act) { this.held.delete(a); }
  took(a: Act) { const h = this.hit.has(a); this.hit.delete(a); return h; }
  look(dx: number, dy: number) { const k = 0.0062 * useGame.getState().opt.look; this.lx += dx * k; this.ly += dy * k; this.dev('touch'); }
  poll(dt: number) {
    const k = this.keys; let x = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0); let y = (k.has('KeyW') ? 1 : 0) - (k.has('KeyS') ? 1 : 0);
    // arrow keys turn the camera, for anyone on a trackpad
    const s0 = useGame.getState().opt.look; this.lx += ((k.has('ArrowRight') ? 1 : 0) - (k.has('ArrowLeft') ? 1 : 0)) * dt * 2.4 * s0; this.ly += ((k.has('ArrowDown') ? 1 : 0) - (k.has('ArrowUp') ? 1 : 0)) * dt * 1.4 * s0;
    if (this.touch.x || this.touch.y) { x = this.touch.x; y = this.touch.y; }
    const p = navigator.getGamepads?.().find((q) => q && q.connected);
    if (p) { const dz = (v: number) => (Math.abs(v) < 0.16 ? 0 : v); const ax = dz(p.axes[0]); const ay = dz(p.axes[1]); if (ax || ay) { x = ax; y = -ay; this.dev('pad'); } const s = useGame.getState().opt.look; this.lx += dz(p.axes[2] ?? 0) * dt * 3 * s; this.ly += dz(p.axes[3] ?? 0) * dt * 2 * s; p.buttons.forEach((b, i) => { const a = PAD[i]; if (!a) return; if (b.pressed && !this.padWas.has(i)) { this.press(a); this.padWas.add(i); this.dev('pad'); } else if (!b.pressed && this.padWas.has(i)) { this.padWas.delete(i); this.held.delete(a); } }); }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    this.mx = x; this.my = y;
  }
  flush() { this.hit.clear(); this.lx = this.ly = 0; this.zoom = 0; }
}
