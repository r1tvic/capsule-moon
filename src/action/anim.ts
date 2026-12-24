import * as THREE from 'three';
import type { Figure } from './body';
import type { Bone } from './skin';

// Poses are written in degrees. Limbs take [forward, outward, twist] and mean the
// same thing on both sides, so a pose can be flipped by swapping L and R.
type T3 = [number, number, number];
export interface P { h?: T3; hr?: T3; sp?: T3; ch?: T3; nk?: T3; hd?: T3; aL?: T3; aR?: T3; eL?: number; eR?: number; hL?: T3; hR?: T3; lL?: T3; lR?: T3; kL?: number; kR?: number; fL?: number; fR?: number; spin?: number }
const KEYS3 = ['h', 'hr', 'sp', 'ch', 'nk', 'hd', 'aL', 'aR', 'hL', 'hR', 'lL', 'lR'] as const;
const KEYS1 = ['eL', 'eR', 'kL', 'kR', 'fL', 'fR', 'spin'] as const;
export const flip = (p: P): P => ({ h: p.h && [-p.h[0], p.h[1], p.h[2]], hr: p.hr && [p.hr[0], -p.hr[1], -p.hr[2]], sp: p.sp && [p.sp[0], -p.sp[1], -p.sp[2]], ch: p.ch && [p.ch[0], -p.ch[1], -p.ch[2]], nk: p.nk, hd: p.hd && [p.hd[0], -p.hd[1], -p.hd[2]], aL: p.aR, aR: p.aL, eL: p.eR, eR: p.eL, lL: p.lR, lR: p.lL, kL: p.kR, kR: p.kL, fL: p.fR, fR: p.fL, hL: p.hR, hR: p.hL, spin: p.spin });
export function lerpP(a: P, b: P, t: number): P {
  const o: P = {};
  for (const k of KEYS3) { const x = a[k]; const y = b[k]; if (x || y) o[k] = [0, 1, 2].map((i) => (x?.[i] ?? 0) + ((y?.[i] ?? 0) - (x?.[i] ?? 0)) * t) as T3; }
  for (const k of KEYS1) { const x = a[k] ?? 0; const y = b[k] ?? 0; if (x || y) o[k] = x + (y - x) * t; }
  return o;
}

export interface Clip { d: number; loop?: boolean; k: [number, P][]; rate?: number }
const smooth = (t: number) => t * t * (3 - 2 * t);
export function sample(c: Clip, t: number): P {
  const u = c.loop ? ((t % c.d) + c.d) % c.d : Math.min(t, c.d);
  let i = 0;
  while (i < c.k.length - 2 && u >= c.k[i + 1][0]) i++;
  const [t0, a] = c.k[i]; const [t1, b] = c.k[Math.min(i + 1, c.k.length - 1)];
  return t1 > t0 ? lerpP(a, b, smooth(Math.max(0, Math.min(1, (u - t0) / (t1 - t0))))) : b;
}

// ---------- stances ----------
const READY: P = { h: [0, -0.035, 0], sp: [6, -8, 0], ch: [2, -12, 0], hd: [-6, 18, 0], aR: [18, 20, 0], eR: 46, hR: [18, 0, 0], aL: [26, 16, 0], eL: 62, lL: [16, 9, 4], kL: 24, lR: [-12, 10, -10], kR: 22, fL: 6, fR: 6 };
const LUNGE_L: P = { h: [0, -0.13, 0.05], lL: [58, 6, 0], kL: 66, lR: [-34, 8, -12], kR: 26, fL: 6, fR: -24 };
const LUNGE_R: P = { h: [0, -0.13, 0.05], lR: [58, 6, 0], kR: 66, lL: [-34, 8, -12], kL: 26, fR: 6, fL: -24 };
const on = (...ps: P[]): P => Object.assign({}, ...ps);

export const CLIPS = {
  idle: { d: 3.4, loop: true, k: [[0, { h: [0.012, -0.004, 0], hr: [0, 0, -1.5], sp: [1, 0, 1.5], ch: [-2, 0, 1], hd: [1, 0, -1], aL: [2, 9, 0], eL: 12, aR: [1, 9, 0], eR: 12, lL: [1, 2, 6], lR: [-2, 5, -8], kL: 2, kR: 5 }], [1.7, { h: [0.012, -0.01, 0], hr: [0, 0, -1.5], sp: [2.5, 0, 1.5], ch: [1, 0, 1], hd: [-1, 3, -1], aL: [3, 11, 0], eL: 15, aR: [2, 11, 0], eR: 15, lL: [2, 2, 6], lR: [-2, 5, -8], kL: 4, kR: 7 }], [3.4, { h: [0.012, -0.004, 0], hr: [0, 0, -1.5], sp: [1, 0, 1.5], ch: [-2, 0, 1], hd: [1, 0, -1], aL: [2, 9, 0], eL: 12, aR: [1, 9, 0], eR: 12, lL: [1, 2, 6], lR: [-2, 5, -8], kL: 2, kR: 5 }]] },
  ready: { d: 1.8, loop: true, k: [[0, READY], [0.9, on(READY, { h: [0, -0.05, 0], ch: [4, -12, 0], eR: 50, eL: 66, kL: 28, kR: 26 })], [1.8, READY]] },
  jump: { d: 0.5, k: [[0, { h: [0, -0.1, 0], sp: [18, 0, 0], aL: [-40, 14, 0], aR: [-40, 14, 0], eL: 20, eR: 20, lL: [44, 4, 0], lR: [44, 4, 0], kL: 74, kR: 74 }], [0.12, { sp: [-6, 0, 0], ch: [-6, 0, 0], aL: [120, 34, 0], aR: [100, 40, 0], eL: 30, eR: 30, lL: [40, 6, 0], kL: 70, lR: [-14, 6, 0], kR: 20, fR: 30, fL: 24 }], [0.5, { sp: [2, 0, 0], aL: [60, 58, 0], aR: [50, 62, 0], eL: 34, eR: 34, lL: [46, 6, 0], kL: 78, lR: [-8, 8, 0], kR: 40, fR: 26, fL: 20 }]] },
  fall: { d: 0.8, loop: true, k: [[0, { sp: [8, 0, 0], hd: [10, 0, 0], aL: [40, 84, 0], aR: [40, 84, 0], eL: 26, eR: 26, lL: [30, 8, 0], kL: 48, lR: [-4, 10, 0], kR: 30, fL: 24, fR: 24 }], [0.4, { sp: [8, 0, 0], hd: [10, 0, 0], aL: [40, 98, 0], aR: [40, 92, 0], eL: 20, eR: 20, lL: [26, 8, 0], kL: 42, lR: [0, 10, 0], kR: 36, fL: 24, fR: 24 }], [0.8, { sp: [8, 0, 0], hd: [10, 0, 0], aL: [40, 84, 0], aR: [40, 84, 0], eL: 26, eR: 26, lL: [30, 8, 0], kL: 48, lR: [-4, 10, 0], kR: 30, fL: 24, fR: 24 }]] },
  land: { d: 0.26, k: [[0, { h: [0, -0.2, 0], sp: [26, 0, 0], ch: [10, 0, 0], hd: [-16, 0, 0], aL: [10, 40, 0], aR: [10, 40, 0], eL: 40, eR: 40, lL: [62, 10, 0], kL: 96, lR: [40, 12, 0], kR: 92 }], [0.26, { sp: [4, 0, 0], aL: [4, 12, 0], aR: [4, 12, 0], eL: 16, eR: 16, lL: [6, 4, 0], kL: 10, lR: [2, 5, 0], kR: 8 }]] },
  glide: { d: 2, loop: true, k: [[0, { hr: [16, 0, 0], sp: [4, 0, 0], hd: [-14, 0, 0], aR: [176, 10, 0], eR: 6, hR: [0, 0, 0], aL: [18, 40, 0], eL: 26, lL: [-10, 5, 0], kL: 32, lR: [-22, 6, 0], kR: 46, fL: 34, fR: 34 }], [1, { hr: [20, 0, 3], sp: [4, 0, 0], hd: [-14, 0, 0], aR: [176, 14, 0], eR: 6, aL: [14, 50, 0], eL: 20, lL: [-16, 6, 0], kL: 40, lR: [-14, 6, 0], kR: 34, fL: 34, fR: 34 }], [2, { hr: [16, 0, 0], sp: [4, 0, 0], hd: [-14, 0, 0], aR: [176, 10, 0], eR: 6, aL: [18, 40, 0], eL: 26, lL: [-10, 5, 0], kL: 32, lR: [-22, 6, 0], kR: 46, fL: 34, fR: 34 }]] },
  ride: { d: 1.6, loop: true, k: [[0, { hr: [-6, 40, 0], sp: [-4, 0, 0], hd: [0, -24, 0], aR: [178, 4, 0], eR: 10, aL: [30, 60, 0], eL: 40, lL: [34, 6, 0], kL: 60, lR: [10, 6, 0], kR: 30, fL: 20, fR: 20 }], [0.8, { hr: [4, 40, 0], sp: [-4, 0, 0], hd: [0, -24, 0], aR: [178, 4, 0], eR: 6, aL: [30, 74, 0], eL: 30, lL: [26, 6, 0], kL: 50, lR: [2, 6, 0], kR: 20, fL: 20, fR: 20 }], [1.6, { hr: [-6, 40, 0], sp: [-4, 0, 0], hd: [0, -24, 0], aR: [178, 4, 0], eR: 10, aL: [30, 60, 0], eL: 40, lL: [34, 6, 0], kL: 60, lR: [10, 6, 0], kR: 30, fL: 20, fR: 20 }]] },
  dodge: { d: 0.42, rate: 34, k: [[0, on(LUNGE_R, { sp: [30, 0, 0], ch: [14, 0, 0], hd: [-30, 0, 0], aL: [-60, 20, 0], aR: [-60, 20, 0], eL: 20, eR: 20 })], [0.24, on(LUNGE_R, { h: [0, -0.22, 0.1], sp: [38, 0, 0], ch: [14, 0, 0], hd: [-36, 0, 0], aL: [-70, 24, 0], aR: [-70, 24, 0], eL: 14, eR: 14 })], [0.42, READY]] },
  back: { d: 0.4, rate: 34, k: [[0, { h: [0, -0.06, -0.05], sp: [-14, 0, 0], ch: [-6, 0, 0], hd: [12, 0, 0], aL: [60, 40, 0], aR: [60, 40, 0], eL: 40, eR: 40, lL: [50, 6, 0], kL: 50, lR: [30, 6, 0], kR: 40 }], [0.4, READY]] },
  hurt: { d: 0.4, rate: 34, k: [[0, { h: [0, -0.05, -0.05], sp: [-22, 12, 0], ch: [-12, 8, 0], hd: [24, 0, 10], aL: [40, 50, 0], aR: [30, 60, 0], eL: 50, eR: 40, lL: [24, 8, 0], kL: 30, lR: [-14, 10, 0], kR: 24 }], [0.4, READY]] },
  down: { d: 0.7, k: [[0, { h: [0, -0.2, 0], sp: [30, 0, 0], aL: [20, 20, 0], aR: [20, 20, 0], lL: [60, 8, 0], kL: 100, lR: [40, 8, 0], kR: 100 }], [0.7, { h: [0, -0.52, 0], sp: [38, 0, 8], ch: [20, 0, 0], hd: [30, 0, 0], aL: [30, 14, 0], aR: [26, 14, 0], eL: 20, eR: 20, lL: [84, 10, 0], kL: 148, lR: [30, 12, 0], kR: 128, fR: 40 }]] },
  cheer: { d: 1.2, loop: true, k: [[0, { h: [0, -0.06, 0], sp: [6, 0, 0], aL: [150, 26, 0], aR: [160, 24, 0], eL: 60, eR: 50, lL: [20, 6, 0], kL: 40, lR: [18, 6, 0], kR: 36 }], [0.35, { h: [0, 0.14, 0], sp: [-6, 0, 0], aL: [174, 24, 0], aR: [176, 22, 0], eL: 10, eR: 10, lL: [30, 6, 0], kL: 66, lR: [-10, 6, 0], kR: 50 }], [1.2, { h: [0, -0.06, 0], sp: [6, 0, 0], aL: [150, 26, 0], aR: [160, 24, 0], eL: 60, eR: 50, lL: [20, 6, 0], kL: 40, lR: [18, 6, 0], kR: 36 }]] },
  wave: { d: 1, loop: true, k: [[0, { h: [0.012, 0, 0], ch: [0, -4, 0], hd: [0, 0, 6], aR: [150, 40, 0], eR: 40, hR: [0, 0, -18], aL: [2, 10, 0], eL: 14, lR: [0, 4, 0] }], [0.5, { h: [0.012, 0, 0], ch: [0, -4, 0], hd: [0, 0, 6], aR: [150, 58, 0], eR: 30, hR: [0, 0, 18], aL: [2, 10, 0], eL: 14, lR: [0, 4, 0] }], [1, { h: [0.012, 0, 0], ch: [0, -4, 0], hd: [0, 0, 6], aR: [150, 40, 0], eR: 40, hR: [0, 0, -18], aL: [2, 10, 0], eL: 14, lR: [0, 4, 0] }]] },
  // ---- one-handed swings
  sw1: { d: 0.46, rate: 30, k: [[0, on(LUNGE_R, { h: [0, -0.06, 0], sp: [4, -26, 0], ch: [0, -34, 0], hd: [0, 46, 0], aR: [86, 100, 0], eR: 46, hR: [40, 0, 0], aL: [60, 10, 0], eL: 60 })], [0.13, on(LUNGE_R, { sp: [8, -24, 0], ch: [0, -36, 0], hd: [0, 46, 0], aR: [92, 118, 0], eR: 40, hR: [60, 0, 0], aL: [60, 10, 0], eL: 60 })], [0.25, on(LUNGE_L, { sp: [12, 26, 0], ch: [6, 34, 0], hd: [-4, -36, 0], aR: [84, -30, 0], eR: 8, hR: [86, 0, 0], aL: [-34, 30, 0], eL: 40 })], [0.46, on(LUNGE_L, { h: [0, -0.1, 0.02], sp: [10, 32, 0], ch: [6, 38, 0], hd: [-4, -44, 0], aR: [70, -52, 0], eR: 26, hR: [86, 0, 0], aL: [-40, 26, 0], eL: 40 })]] },
  sw2: { d: 0.44, rate: 30, k: [[0, on(LUNGE_L, { sp: [8, 32, 0], ch: [4, 40, 0], hd: [0, -48, 0], aR: [96, -60, 0], eR: 60, hR: [70, 0, 0], aL: [-30, 26, 0], eL: 50 })], [0.1, on(LUNGE_L, { sp: [8, 34, 0], ch: [4, 40, 0], hd: [0, -48, 0], aR: [104, -66, 0], eR: 64, hR: [70, 0, 0], aL: [-30, 26, 0], eL: 50 })], [0.22, on(LUNGE_R, { sp: [4, -26, 0], ch: [-4, -34, 0], hd: [0, 44, 0], aR: [104, 82, 0], eR: 4, hR: [86, 0, 0], aL: [50, 30, 0], eL: 50 })], [0.44, on(LUNGE_R, { h: [0, -0.1, 0.02], sp: [2, -32, 0], ch: [-4, -38, 0], hd: [0, 50, 0], aR: [112, 104, 0], eR: 16, hR: [80, 0, 0], aL: [46, 26, 0], eL: 56 })]] },
  sw3: { d: 0.6, rate: 30, k: [[0, { h: [0, 0.02, 0], sp: [-12, 0, 0], ch: [-14, 0, 0], hd: [10, 0, 0], aR: [186, 12, 0], eR: 60, hR: [30, 0, 0], aL: [170, 20, 0], eL: 70, lL: [36, 6, 0], kL: 60, lR: [-10, 6, 0], kR: 14, fR: 24 }], [0.19, { h: [0, 0.05, 0], sp: [-16, 0, 0], ch: [-18, 0, 0], hd: [14, 0, 0], aR: [194, 10, 0], eR: 74, hR: [24, 0, 0], aL: [176, 18, 0], eL: 80, lL: [54, 6, 0], kL: 80, lR: [-14, 6, 0], kR: 12, fR: 30 }], [0.3, on(LUNGE_L, { h: [0, -0.22, 0.08], sp: [34, 0, 0], ch: [22, 0, 0], hd: [-34, 0, 0], aR: [58, 2, 0], eR: 6, hR: [84, 0, 0], aL: [40, 14, 0], eL: 30, kL: 90 })], [0.6, on(LUNGE_L, { h: [0, -0.2, 0.07], sp: [30, 0, 0], ch: [20, 0, 0], hd: [-30, 0, 0], aR: [48, 4, 0], eR: 14, hR: [80, 0, 0], aL: [34, 16, 0], eL: 36, kL: 86 })]] },
  spin: { d: 0.66, rate: 34, k: [[0, on(LUNGE_R, { sp: [6, -30, 0], ch: [0, -30, 0], aR: [90, 100, 0], eR: 30, hR: [70, 0, 0], aL: [70, 40, 0], eL: 30, spin: 0 })], [0.14, on(LUNGE_R, { h: [0, -0.14, 0], sp: [8, -34, 0], ch: [0, -30, 0], aR: [90, 108, 0], eR: 26, hR: [80, 0, 0], aL: [70, 60, 0], eL: 30, spin: -10 })], [0.44, { h: [0, -0.08, 0], sp: [6, 14, 0], ch: [0, 14, 0], aR: [90, 86, 0], eR: 2, hR: [88, 0, 0], aL: [86, 86, 0], eL: 6, lL: [26, 14, 0], kL: 40, lR: [-10, 14, 0], kR: 20, spin: 350 }], [0.66, on(LUNGE_L, { sp: [12, 20, 0], ch: [6, 24, 0], hd: [0, -30, 0], aR: [76, 20, 0], eR: 14, hR: [84, 0, 0], aL: [10, 60, 0], eL: 30, spin: 360 })]] },
  thrust: { d: 0.36, rate: 34, k: [[0, on(LUNGE_R, { h: [0, -0.06, -0.02], sp: [4, -40, 0], ch: [0, -30, 0], hd: [0, 56, 0], aR: [10, 22, 0], eR: 118, hR: [10, 0, 0], aL: [84, 6, 0], eL: 20 })], [0.09, on(LUNGE_R, { sp: [6, -42, 0], ch: [0, -32, 0], hd: [0, 58, 0], aR: [2, 24, 0], eR: 124, hR: [10, 0, 0], aL: [86, 6, 0], eL: 16 })], [0.17, on(LUNGE_L, { h: [0, -0.16, 0.12], sp: [16, 24, 0], ch: [8, 26, 0], hd: [-12, -36, 0], aR: [94, 4, 0], eR: 2, hR: [88, 0, 0], aL: [-40, 20, 0], eL: 60 })], [0.36, on(LUNGE_L, { sp: [12, 20, 0], ch: [6, 22, 0], hd: [-10, -32, 0], aR: [84, 8, 0], eR: 26, hR: [80, 0, 0], aL: [-34, 20, 0], eL: 60 })]] },
  rise: { d: 0.5, rate: 32, k: [[0, on(LUNGE_R, { h: [0, -0.24, 0], sp: [26, -30, 0], ch: [12, -26, 0], hd: [-26, 40, 0], aR: [-10, 40, 0], eR: 16, hR: [84, 0, 0], aL: [40, 30, 0], eL: 60, kR: 90 })], [0.12, on(LUNGE_R, { h: [0, -0.26, 0], sp: [30, -34, 0], ch: [12, -26, 0], hd: [-26, 40, 0], aR: [-24, 40, 0], eR: 16, hR: [84, 0, 0], aL: [40, 30, 0], eL: 60, kR: 92 })], [0.25, { h: [0, 0.06, 0.04], sp: [-14, 20, 0], ch: [-14, 18, 0], hd: [6, -20, 0], aR: [168, -6, 0], eR: 4, hR: [84, 0, 0], aL: [-40, 40, 0], eL: 30, lL: [50, 6, 0], kL: 70, lR: [-16, 6, 0], kR: 8, fR: 30 }], [0.5, { h: [0, 0, 0.02], sp: [-10, 24, 0], ch: [-10, 18, 0], aR: [176, 6, 0], eR: 26, hR: [70, 0, 0], aL: [-30, 40, 0], eL: 30, lL: [30, 6, 0], kL: 44, lR: [-12, 6, 0], kR: 10 }]] },
  // ---- two-handed
  hv1: { d: 0.72, rate: 24, k: [[0, on(LUNGE_R, { h: [0, -0.1, -0.04], sp: [6, -40, 0], ch: [0, -40, 0], hd: [0, 60, 0], aR: [70, 90, 0], eR: 30, hR: [70, 0, 0], aL: [86, -40, 0], eL: 40 })], [0.27, on(LUNGE_R, { h: [0, -0.16, -0.06], sp: [8, -48, 0], ch: [0, -46, 0], hd: [0, 66, 0], aR: [66, 104, 0], eR: 30, hR: [76, 0, 0], aL: [88, -46, 0], eL: 40 })], [0.42, on(LUNGE_L, { h: [0, -0.18, 0.08], sp: [16, 40, 0], ch: [8, 46, 0], hd: [-8, -50, 0], aR: [76, -34, 0], eR: 6, hR: [88, 0, 0], aL: [74, 40, 0], eL: 20 })], [0.72, on(LUNGE_L, { sp: [12, 46, 0], ch: [8, 50, 0], hd: [-8, -56, 0], aR: [64, -54, 0], eR: 20, hR: [88, 0, 0], aL: [60, 50, 0], eL: 30 })]] },
  hv2: { d: 0.86, rate: 24, k: [[0, { h: [0, 0, 0], sp: [-10, 0, 0], ch: [-12, 0, 0], aR: [170, 6, 0], eR: 50, hR: [30, 0, 0], aL: [168, 2, 0], eL: 56, lL: [20, 8, 0], kL: 30, lR: [-10, 8, 0], kR: 16 }], [0.32, { h: [0, 0.16, 0], sp: [-20, 0, 0], ch: [-20, 0, 0], hd: [18, 0, 0], aR: [200, 6, 0], eR: 76, hR: [10, 0, 0], aL: [198, 2, 0], eL: 80, lL: [44, 8, 0], kL: 80, lR: [30, 8, 0], kR: 86, fL: 30, fR: 30 }], [0.46, { h: [0, -0.3, 0.06], sp: [40, 0, 0], ch: [26, 0, 0], hd: [-42, 0, 0], aR: [52, 2, 0], eR: 6, hR: [84, 0, 0], aL: [52, 2, 0], eL: 14, lL: [74, 14, 0], kL: 106, lR: [40, 16, 0], kR: 106 }], [0.86, { h: [0, -0.26, 0.05], sp: [36, 0, 0], ch: [22, 0, 0], hd: [-36, 0, 0], aR: [44, 4, 0], eR: 16, hR: [80, 0, 0], aL: [44, 4, 0], eL: 20, lL: [66, 14, 0], kL: 96, lR: [36, 16, 0], kR: 96 }]] },
  // ---- casting
  ca1: { d: 0.4, rate: 28, k: [[0, { h: [0, -0.04, 0], sp: [2, -26, 0], ch: [0, -20, 0], hd: [0, 40, 0], aR: [60, 60, 0], eR: 90, aL: [30, 24, 0], eL: 60, lL: [16, 6, 0], kL: 24, lR: [-16, 8, 0], kR: 14 }], [0.12, { h: [0, -0.04, 0.05], sp: [6, 22, 0], ch: [4, 20, 0], hd: [0, -34, 0], aR: [96, 4, 0], eR: 4, hR: [-60, 0, 0], aL: [-10, 34, 0], eL: 50, lL: [26, 6, 0], kL: 34, lR: [-22, 8, 0], kR: 10 }], [0.4, { h: [0, -0.03, 0.03], sp: [4, 14, 0], ch: [2, 14, 0], hd: [0, -24, 0], aR: [88, 14, 0], eR: 26, hR: [-40, 0, 0], aL: [0, 30, 0], eL: 50, lL: [20, 6, 0], kL: 28, lR: [-18, 8, 0], kR: 10 }]] },
  ca2: { d: 0.62, rate: 24, k: [[0, { h: [0, -0.02, 0], sp: [8, 0, 0], ch: [8, 0, 0], hd: [6, 0, 0], aR: [70, -20, 0], eR: 80, aL: [70, -20, 0], eL: 80, lL: [4, 5, 0], lR: [-4, 5, 0], kL: 14, kR: 14 }], [0.22, { h: [0, 0.03, 0], sp: [-10, 0, 0], ch: [-14, 0, 0], hd: [-8, 0, 0], aR: [150, 50, 0], eR: 14, hR: [-40, 0, 0], aL: [150, 50, 0], eL: 14, hL: [-40, 0, 0], lL: [10, 5, 0], lR: [-10, 5, 0], kL: 20, kR: 10, fL: 20, fR: 26 }], [0.62, { h: [0, 0, 0], sp: [-6, 0, 0], ch: [-8, 0, 0], aR: [130, 60, 0], eR: 24, hR: [-40, 0, 0], aL: [130, 60, 0], eL: 24, hL: [-40, 0, 0], lL: [6, 5, 0], lR: [-6, 5, 0], kL: 14, kR: 10 }]] },
  kick: { d: 0.46, rate: 32, k: [[0, on(LUNGE_R, { sp: [4, -20, 0], ch: [0, -20, 0], aL: [40, 40, 0], aR: [30, 50, 0], eL: 60, eR: 50, spin: 0 })], [0.22, { h: [0, 0.05, 0.02], sp: [-26, 10, 12], ch: [-10, 10, 0], hd: [14, 0, 0], aL: [-20, 70, 0], aR: [30, 80, 0], eL: 30, eR: 40, lR: [104, 6, 0], kR: 4, fR: 30, lL: [-10, 6, 0], kL: 12, fL: 20, spin: 40 }], [0.46, { h: [0, -0.04, 0.02], sp: [-8, 10, 0], ch: [0, 10, 0], aL: [0, 50, 0], aR: [30, 60, 0], eL: 40, eR: 50, lR: [40, 6, 0], kR: 50, lL: [-6, 6, 0], kL: 20, spin: 0 }]] },
} satisfies Record<string, Clip>;
export type ClipName = keyof typeof CLIPS;

export function runPose(ph: number, k: number): P {
  // k: 0 walk, 1 run, 2 sprint
  const s = Math.sin(ph); const c = Math.cos(ph); const L = (a: number, b: number, d: number) => (k < 1 ? a + (b - a) * k : b + (d - b) * (k - 1));
  const A = L(24, 46, 58); const kn = L(8, 14, 18); const ks = L(38, 78, 96); const arm = L(18, 42, 56);
  return {
    h: [0, L(-0.012, -0.045, -0.07) + Math.abs(s) * L(0.012, 0.045, 0.055), 0], hr: [L(2, 7, 13), -6 * s * Math.min(1, k + 0.4), 0], sp: [L(2, 6, 10), 9 * s, 0], ch: [L(0, 3, 5), 9 * s, 0], hd: [L(0, -8, -16), -10 * s, 0],
    lL: [A * s + L(0, 8, 12), 3, 0], kL: kn + ks * Math.max(0, c), fL: 14 * Math.max(0, -s) + 4, lR: [-A * s + L(0, 8, 12), 3, 0], kR: kn + ks * Math.max(0, -c), fR: 14 * Math.max(0, s) + 4,
    aL: [-arm * s, L(8, 14, 18), 0], eL: L(18, 78, 88) + 12 * -s, aR: [arm * s, L(8, 14, 18), 0], eR: L(18, 78, 88) + 12 * s,
  };
}

const D = Math.PI / 180;
const E = new THREE.Euler();
const Q = new THREE.Quaternion();
const LIMB = 'XZY' as const;
interface Spring { x: number; z: number; vx: number; vz: number }

export class Puppet {
  clip: Clip | null = null; clipName = ''; t = 0; speed = 1;
  phase = 0;
  inner: THREE.Group; // takes the spin and leaning
  private springs = new Map<Bone, Spring>();
  private lv = new THREE.Vector3(); private lyaw = 0; private turn = 0;
  lookY = 0; lookX = 0; private ly = 0; private lx = 0;
  lean = 0; private leanNow = 0;
  private spin = 0;
  constructor(public f: Figure) {
    this.inner = new THREE.Group();
    f.root.add(this.inner); this.inner.add(f.bones.hips);
    for (const b of ['hairB1', 'hairB2', 'hairL1', 'hairL2', 'hairR1', 'hairR2', 'skF', 'skB', 'skL', 'skR'] as Bone[]) this.springs.set(b, { x: 0, z: 0, vx: 0, vz: 0 });
  }
  play(n: ClipName, speed = 1) { this.clip = CLIPS[n]; this.clipName = n; this.t = 0; this.speed = speed; }
  stop() { this.clip = null; this.clipName = ''; }
  get done() { return !this.clip || (!this.clip.loop && this.t >= this.clip.d); }
  private set(b: Bone, x: number, y: number, z: number, k: number, order: THREE.EulerOrder = 'YXZ') { E.set(x * D, y * D, z * D, order); Q.setFromEuler(E); this.f.bones[b].quaternion.slerp(Q, k); }
  apply(p: P, dt: number, rate = 16) {
    const k = 1 - Math.exp(-dt * rate); const B = this.f.bones;
    const h = p.h ?? [0, 0, 0];
    B.hips.position.lerp(new THREE.Vector3(h[0], 0.86 + h[1], h[2]), k);
    const v = (a?: T3) => a ?? [0, 0, 0];
    const [hr, sp, ch, nk, hd] = [v(p.hr), v(p.sp), v(p.ch), v(p.nk), v(p.hd)];
    this.ly += (this.lookY - this.ly) * Math.min(1, dt * 7); this.lx += (this.lookX - this.lx) * Math.min(1, dt * 7);
    this.set('hips', hr[0], hr[1], hr[2], k); this.set('spine', sp[0], sp[1], sp[2], k); this.set('chest', ch[0], ch[1] + this.ly * 0.2, ch[2], k);
    this.set('neck', nk[0] + this.lx * 0.3, nk[1] + this.ly * 0.3, nk[2], k); this.set('head', hd[0] + this.lx * 0.7, hd[1] + this.ly * 0.5, hd[2], k);
    const limb = (b: Bone, a: T3, m: number) => this.set(b, -a[0], a[2] * m, a[1] * m, k, LIMB);
    limb('armL', v(p.aL), 1); limb('armR', v(p.aR), -1); limb('legL', v(p.lL), 1); limb('legR', v(p.lR), -1);
    this.set('foreL', -(p.eL ?? 0), 0, 0, k); this.set('foreR', -(p.eR ?? 0), 0, 0, k); this.set('shinL', p.kL ?? 0, 0, 0, k); this.set('shinR', p.kR ?? 0, 0, 0, k);
    this.set('footL', (p.fL ?? 0) + Math.min(0, -(p.kL ?? 0) * 0.12), 0, 0, k); this.set('footR', (p.fR ?? 0) + Math.min(0, -(p.kR ?? 0) * 0.12), 0, 0, k);
    const [hl, hR] = [v(p.hL), v(p.hR)]; this.set('handL', hl[0], hl[1], hl[2], k); this.set('handR', hR[0], hR[1], hR[2], k);
    this.spin = p.spin ?? 0; this.inner.rotation.y = this.spin * D;
    this.leanNow += (this.lean - this.leanNow) * Math.min(1, dt * 8); this.inner.rotation.z = this.leanNow;
    this.legs = [v(p.lL)[0], v(p.lR)[0]];
  }
  private legs = [0, 0];
  /** Hair and cloth react to speed, turning and the body's own pitch. */
  secondary(dt: number, vel: THREE.Vector3, yaw: number) {
    if (dt <= 0) return;
    const c = Math.cos(-yaw); const s = Math.sin(-yaw);
    const x = vel.x * c + vel.z * s; const z = -vel.x * s + vel.z * c;
    this.lv.lerp(new THREE.Vector3(x, vel.y, z), Math.min(1, dt * 12));
    let dy = yaw + this.spin * D - this.lyaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.lyaw = yaw + this.spin * D;
    this.turn += (THREE.MathUtils.clamp(dy / dt, -12, 12) - this.turn) * Math.min(1, dt * 14);
    const v = this.lv; const pitch = this.pitch(); const up = THREE.MathUtils.clamp(-v.y * 0.05, -0.35, 0.9);
    const lift = Math.max(this.legs[0], this.legs[1]); const drop = Math.min(this.legs[0], this.legs[1]);
    const wob = Math.sin(performance.now() * 0.0016) * 0.03;
    const go = (b: Bone, tx: number, tz: number, st: number, dm: number) => {
      const q = this.springs.get(b)!; const n = Math.max(1, Math.ceil(dt / 0.012)); const h = dt / n;
      for (let i = 0; i < n; i++) { q.vx += ((tx - q.x) * st - q.vx * dm) * h; q.vz += ((tz - q.z) * st - q.vz * dm) * h; q.x += q.vx * h; q.z += q.vz * h; }
      this.f.bones[b].rotation.set(q.x, 0, q.z);
    };
    const back = THREE.MathUtils.clamp(v.z * 0.075, -0.4, 0.75) + up * 0.7;
    const sideT = THREE.MathUtils.clamp(-v.x * 0.06 + this.turn * 0.05, -0.6, 0.6);
    go('hairB1', back * 0.8 - pitch * 0.55 + wob, sideT * 0.7, 70, 7); go('hairB2', back * 0.7 - pitch * 0.2 + wob, sideT, 46, 5.5);
    for (const [a, b, m] of [['hairL1', 'hairL2', 1], ['hairR1', 'hairR2', -1]] as const) { go(a, back * 0.9 - pitch * 0.5 + wob, sideT + m * (up * 0.7 + 0.02), 74, 7); go(b, back * 0.8 + wob * 1.5, sideT * 1.1 + m * up * 0.5, 46, 5.2); }
    const sk = THREE.MathUtils.clamp(v.z * 0.03, -0.1, 0.24);
    go('skF', -Math.max(0, lift) * D * 0.98 + sk * 0.2 - up * 0.6, sideT * 0.3, 160, 14); go('skB', Math.max(0, -drop) * D * 0.7 + sk * 1.3 + up * 0.9, sideT * 0.3, 110, 9);
    const flare = Math.min(0.5, Math.abs(this.turn) * 0.045) + up * 0.5; go('skL', sk * 0.6, flare + sideT * 0.4, 110, 9); go('skR', sk * 0.6, -flare + sideT * 0.4, 110, 9);
  }
  private pitch() { const b = this.f.bones; return b.hips.rotation.x + b.spine.rotation.x + b.chest.rotation.x + b.neck.rotation.x + b.head.rotation.x; }
  advance(dt: number) { this.t += dt * this.speed; }
}
