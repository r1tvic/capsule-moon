import { at, cel, circ, dark, ell, fillp, grad, ink, light, lock, lockPath, mirror, mix, mlocks, nid, radial, stroke, tube } from './draw';
import type { HairPaint, Lock, Pt } from './draw';

// ---------- hair helpers ----------
export const CAP = 'M-150 34C-172 -70 -150 -222 0 -226C150 -222 172 -70 150 34C149 14 146 0 136 -12C92 -78 -92 -78 -136 -12C-146 0 -149 14 -150 34Z';
export const DOME_BACK = 'M-160 40C-180 -70 -158 -230 0 -234C158 -230 180 -70 160 40C168 110 150 170 120 196L-120 196C-150 170 -168 110 -160 40Z';

export function cap(h: HairPaint) {
  const b = h.base;
  const g = grad(0, -226, 0, 30, [[0, light(b, 0.12)], [0.5, b], [1, b]]);
  return g.def + `<path d="${CAP}" fill="${g.ref}"/><path d="M-150 34C-172 -70 -150 -222 0 -226C150 -222 172 -70 150 34" fill="none" stroke="${h.line ?? ink(b)}" stroke-width="3.4" stroke-linecap="round"/>`;
}

/** Bangs fan out from a parting on the crown. t: [tipX, tipY, halfWidth, bend, taper?] */
export function fan(part: Pt, tips: [number, number, number, number, number?][], spread = 0.3): Lock[] {
  return tips.map(([x, y, w, b, p]) => ({ r: [part[0] + (x - part[0]) * spread, part[1] + Math.abs(x - part[0]) * 0.1], t: [x, y], w, b: -b, u: 0.35, p: p ?? 0.6, from: 0.42 }));
}
export const shadowOf = (ks: Lock[], skin: string) => ks.map((k) => `<path d="${lockPath(k)}" fill="${dark(skin, 0.2)}"/>`).join('') + `<path d="${CAP}" fill="${dark(skin, 0.2)}"/>`;

/** Classic anime "angel ring": a jagged band of light around the crown. */
export function ring(c: string, o = 0.6, y = -104, rx = 136, ry = 46, seed = 3) {
  const band = (a0: number, a1: number) => {
    const n = Math.max(4, Math.round((a1 - a0) * 13));
    const up: string[] = [];
    const dn: string[] = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      const x = a * rx;
      const yy = y + 20 - Math.sqrt(Math.max(0, 1 - a * a)) * ry;
      const e = Math.sin((i / n) * Math.PI);
      const q = Math.abs(Math.sin((i + 1) * 12.9898 * seed) * 43758.5453) % 1;
      up.push(`${(x - a * 3).toFixed(1)} ${(yy - (i % 2 ? 9 + q * 7 : 2) * e).toFixed(1)}`);
      dn.push(`${(x + a * 5).toFixed(1)} ${(yy + (i % 2 ? 2 : 12 + q * 20) * e).toFixed(1)}`);
    }
    return `M${up.join('L')}L${dn.reverse().join('L')}Z`;
  };
  return `<path d="${band(-0.92, -0.34)}${band(-0.26, 0.52)}${band(0.6, 0.93)}" fill="${c}" opacity="${o}" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`;
}
/** Dark interior of the hair behind the neck, fading out downwards. */
export function inner(c: string, y = 250) {
  const g = grad(0, y - 170, 0, y, [[0, c], [0.45, c, 0.9], [1, c, 0]]);
  return g.def + `<path d="M-156 30C-176 -80 -156 -226 0 -230C156 -226 176 -80 156 30C160 130 140 220 110 260H-110C-140 220 -160 130 -156 30Z" fill="${g.ref}"/>`;
}

/** Flowing back hair: a filled mass plus tip locks and strand lines. */
export function mass(d: string, h: HairPaint, y0: number, y1: number, strands: string[] = [], inner = true) {
  const b = h.base;
  const t = h.tip ?? b;
  const g = grad(0, y0, 0, y1, [[0, b], [h.tipFrom ?? 0.5, b], [1, t]]);
  const sh = radial(0, 60, 210, [[0, dark(b, 0.42), inner ? 1 : 0], [0.7, dark(b, 0.34), inner ? 0.85 : 0], [1, dark(b, 0.2), 0]], 260);
  const id = nid('h');
  return (
    g.def + sh.def +
    `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${g.ref}"/><g clip-path="url(#${id})"><rect x="-260" y="-260" width="520" height="620" fill="${sh.ref}"/>` +
    strands.map((s, i) => stroke(s, i % 3 === 0 ? light(mix(b, t, 0.3), 0.3) : dark(mix(b, t, 0.4), 0.28), i % 3 === 0 ? 5 : 3.4, `opacity="${i % 3 === 0 ? 0.5 : 0.75}"`)).join('') +
    `</g><path d="${d}" fill="none" stroke="${h.line ?? ink(b)}" stroke-width="3.6" stroke-linejoin="round"/>`
  );
}

// ---------- bodies ----------
export const NECK = 'M-38 110C-37 160 -40 196 -62 214C-90 230 -60 262 0 268C60 262 90 230 62 214C40 196 37 160 38 110Z';
export function neck(skin: string, deep = false) {
  const s = dark(skin, 0.2);
  const d = deep
    ? 'M-38 110C-37 160 -40 192 -66 210C-120 232 -168 242 -196 262L-150 420L0 470L150 420L196 262C168 242 120 232 66 210C40 192 37 160 38 110Z'
    : NECK;
  return (
    cel(d, skin, { sh: ['M-60 100H60V150C40 176 24 196 -4 200C-22 190 -36 172 -44 160Z'], sw: 3.2 }) +
    (deep ? stroke('M-20 246C-50 238 -92 244 -120 250M20 246C50 238 92 244 120 250', s, 3) + stroke('M-9 236C-6 246 -4 250 0 254C4 250 6 246 9 236', s, 2.6) : '')
  );
}

export const TORSO_F = 'M-66 212C-120 228 -176 236 -200 268C-214 300 -190 350 -166 392C-160 430 -160 470 -140 520C-122 566 -114 604 -118 640C-134 700 -170 760 -176 830L-180 980H180L176 830C170 760 134 700 118 640C114 604 122 566 140 520C160 470 160 430 166 392C190 350 214 300 200 268C176 236 120 228 66 212C40 240 -40 240 -66 212Z';
export const TOP_F = 'M-66 212C-120 228 -176 236 -200 268C-214 300 -190 350 -166 392C-160 430 -160 470 -140 520C-122 566 -114 604 -118 640L-124 700H124L118 640C114 604 122 566 140 520C160 470 160 430 166 392C190 350 214 300 200 268C176 236 120 228 66 212C40 240 -40 240 -66 212Z';
export const TORSO_M = 'M-70 210C-130 226 -200 234 -230 268C-246 300 -222 360 -196 410C-184 470 -176 540 -164 610C-158 680 -164 760 -168 830L-172 980H172L168 830C164 760 158 680 164 610C176 540 184 470 196 410C222 360 246 300 230 268C200 234 130 226 70 210C40 238 -40 238 -70 210Z';

/** Arm hanging down. side: -1 screen-left, 1 screen-right. */
export function armDown(side: number, fill: string, o: { w?: number[]; x?: number; skin?: string; cuff?: string; len?: number; male?: boolean; hand?: boolean; extra?: string } = {}) {
  const k = o.male ? 1.13 : 1;
  const w = o.w ?? [46, 44, 42, 46, 44];
  const len = o.len ?? 1;
  const pts: Pt[] = [[184 * k, 284], [208 * k, 390], [222 * k, 520], [226 * k, 520 + 150 * len], [216 * k, 520 + 262 * len]];
  const d = tube(pts, w, true);
  const end = pts[4];
  let s = '';
  if (o.hand !== false && o.skin) {
    s += cel(tube([[216 * k, 700], [212 * k, 800], [206 * k, 838], [198 * k, 880]], [24, 21, 27, 15]), o.skin, { sh: 'M190 790H250V830L200 836Z', sw: 3 });
  }
  s += cel(d, fill, {
    sh: [`M${230 * k} 280C${262 * k} 420 ${276 * k} 560 ${280 * k} ${800}L${238 * k} ${800}C${246 * k} 660 ${238 * k} 520 ${220 * k} 400Z`, `M${180 * k} 520C${200 * k} 530 ${220 * k} 528 ${240 * k} 512C${226 * k} 548 ${200 * k} 556 ${180 * k} 552Z`],
    in: o.extra,
  });
  s += stroke(`M${186 * k} 548C${200 * k} 540 ${214 * k} 540 ${226 * k} 530`, ink(fill), 2.6, 'opacity=".6"');
  if (o.cuff) s += cel(tube([[end[0] + 1, end[1] - 26], [end[0], end[1] + 4]], [w[4] + 3, w[4] + 3]), o.cuff, { sw: 3 });
  return side > 0 ? s : mirror(s);
}

/** A closed hand holding something vertical-ish. Drawn at origin, holding along y. */
export function fist(skin: string) {
  const l = ink(skin);
  return (
    cel('M-24 -20C-30 -4 -30 20 -20 32C-6 42 18 40 26 28C32 12 31 -8 24 -22C10 -32 -12 -32 -24 -20Z', skin, { sw: 3, sh: 'M8 44C20 30 24 4 14 -30L40 -30V44Z' }) +
    stroke('M-26 -6C-14 -10 2 -10 10 -5M-28 8C-14 4 2 4 10 9M-25 21C-14 17 0 17 8 22', l, 2.6) +
    cel('M22 -22C10 -30 -8 -26 -12 -18C-14 -10 -4 -8 6 -10C14 -10 22 -6 24 0Z', skin, { sw: 2.8 })
  );
}

/** Raised arm: elbow out low, hand up near the shoulder. Returns [sleeve, hand position]. */
export function armUp(side: number, fill: string, skin: string, prop: string, o: { wide?: number; male?: boolean; hand?: Pt; bare?: boolean; cuff?: string; behind?: string; extra?: string; mid?: string } = {}) {
  const k = o.male ? 1.1 : 1;
  const h: Pt = o.hand ?? [214, 372];
  const W = o.wide ?? 0;
  const upper = tube([[186 * k, 288], [226 * k, 400], [250 * k, 500], [250 * k, 566]], [44, 44, 43 + W * 0.3, 34 + W * 0.4], true);
  const ex = 250 * k;
  const ax = (h[0] + ex) / 2 + 16;
  const fore: Pt[] = [[ex - 2, 590], [ax + 8, 520], [ax, 466], [h[0] + 6, h[1] + 46]];
  let s = '';
  s += cel(upper, fill, { sh: `M${246 * k} 280C${270 * k} 400 ${300 * k} 480 ${300 * k} 620L${262 * k} 620C${270 * k} 520 ${244 * k} 420 ${226 * k} 330Z` });
  if (o.mid) s += o.mid;
  const f = tube(fore, o.bare ? [36, 32, 27, 21] : [44 + W * 0.7, 44 + W, 40 + W, 34 + W * 0.9], true);
  if (!o.bare) s += cel(tube([[h[0] + 10, h[1] + 96], [h[0] + 6, h[1] + 46], [h[0] + 1, h[1] + 14]], [22, 20, 19]), skin, { sw: 3 });
  s += o.behind ? at(h[0], h[1], o.behind) : '';
  s += cel(f, o.bare ? skin : fill, { sh: [`M${ex + 80} 640L${ax + 20 + W} 440L${ax + 80 + W} 400L${ex + 120} 600Z`], in: o.extra });
  if (o.cuff) s += cel(tube([fore[2], fore[3]].map(([x, y], i) => [x + (i ? 0 : -1), y + (i ? 0 : -4)] as Pt), [36 + W, 37 + W * 0.9]), o.cuff, { sw: 3 });
  s += at(h[0], h[1], prop);
  s += at(h[0], h[1], fist(skin), 6);
  return side > 0 ? s : mirror(s);
}

export const folds = (paths: string[], c: string, w = 2.8, o = 0.65) => paths.map((p) => stroke(p, c, w, `opacity="${o}"`)).join('');

export function star(x: number, y: number, r: number, c: string, n = 4, inner = 0.32, rot = 0) {
  let d = '';
  for (let i = 0; i < n * 2; i++) {
    const a = (i * Math.PI) / n + rot;
    const q = i % 2 ? r * inner : r;
    d += `${i ? 'L' : 'M'}${(x + Math.sin(a) * q).toFixed(1)} ${(y - Math.cos(a) * q).toFixed(1)}`;
  }
  return fillp(d + 'Z', c);
}
export function flower(x: number, y: number, r: number, c: string, core: string, n = 5, line?: string) {
  let s = '';
  for (let i = 0; i < n; i++) s += `<ellipse cx="0" cy="${-r * 0.62}" rx="${r * 0.36}" ry="${r * 0.58}" fill="${c}"${line ? ` stroke="${line}" stroke-width="2"` : ''} transform="rotate(${(360 / n) * i})"/>`;
  return at(x, y, s + circ(0, 0, r * 0.2, core));
}
export { at, cel, circ, dark, ell, fillp, grad, ink, light, lock, mirror, mix, mlocks, nid, radial, stroke, tube };
