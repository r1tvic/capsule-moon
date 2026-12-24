// Small vector-drawing toolkit. Everything the game shows as "illustration"
// is generated from these helpers, so the repo ships with zero image files.

export type Pt = [number, number];

// ---------- colour ----------
type HSL = [number, number, number];

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const f = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(f.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbToHex(r: number, g: number, b: number) {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}
function toHsl(hex: string): HSL {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn;
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  let h = 0;
  if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (mx === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h * 60, s, l];
}
function fromHsl([h, s, l]: HSL): string {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(1, s));
  l = Math.max(0, Math.min(1, l));
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgbToHex(f(0) * 255, f(8) * 255, f(4) * 255);
}
const towards = (h: number, target: number, amt: number) => {
  const d = ((target - h + 540) % 360) - 180;
  return h + d * amt;
};
/** Shadow tone: multiply towards a cool violet, so skin goes rose and white goes lilac. */
export function dark(hex: string, amt = 0.16) {
  const [r, g, b] = hexToRgb(hex);
  const [, sat] = toHsl(hex);
  const k = amt * 1.25;
  const grey = sat < 0.12 ? 0.12 : 0;
  return rgbToHex(r * (1 - k * (0.72 + grey)), g * (1 - k * 1.08), b * (1 - k * (0.72 - grey * 1.6)));
}
/** Light tone: lighter, hue pulled to yellow. */
export function light(hex: string, amt = 0.16) {
  const [h, s, l] = toHsl(hex);
  return fromHsl([towards(h, 48, amt * 0.4), s, l + (1 - l) * amt]);
}
/** Line-art tone for a fill. */
export function ink(hex: string) {
  const [h, s, l] = toHsl(hex);
  return fromHsl([towards(h, 300, 0.16), Math.min(0.62, s * 0.75 + 0.12), Math.max(0.1, l * 0.3)]);
}
export function mix(a: string, b: string, t: number) {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  return rgbToHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t);
}

// ---------- ids / defs ----------
let uid = 0;
export const nid = (p = 'i') => `${p}${(uid++).toString(36)}`;

export function grad(x1: number, y1: number, x2: number, y2: number, stops: [number, string, number?][]) {
  const id = nid('g');
  const s = stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a !== undefined ? ` stop-opacity="${a}"` : ''}/>`).join('');
  return { def: `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${s}</linearGradient>`, ref: `url(#${id})` };
}
export function radial(cx: number, cy: number, r: number, stops: [number, string, number?][], ry?: number) {
  const id = nid('r');
  const s = stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a !== undefined ? ` stop-opacity="${a}"` : ''}/>`).join('');
  const t = ry ? ` gradientTransform="translate(0 ${cy}) scale(1 ${ry / r}) translate(0 ${-cy})"` : '';
  return { def: `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r}"${t}>${s}</radialGradient>`, ref: `url(#${id})` };
}

// ---------- geometry ----------
const n1 = (v: number) => Math.round(v * 10) / 10;

/** Smooth path through points (Catmull-Rom to bezier). */
export function smooth(pts: Pt[], closed = false, move = true): string {
  const P = (i: number): Pt => (closed ? pts[(i + pts.length) % pts.length] : pts[Math.max(0, Math.min(pts.length - 1, i))]);
  let d = move ? `M${n1(pts[0][0])} ${n1(pts[0][1])}` : `L${n1(pts[0][0])} ${n1(pts[0][1])}`;
  const last = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < last; i++) {
    const a = P(i - 1);
    const b = P(i);
    const c = P(i + 1);
    const e = P(i + 2);
    d += `C${n1(b[0] + (c[0] - a[0]) / 6)} ${n1(b[1] + (c[1] - a[1]) / 6)} ${n1(c[0] - (e[0] - b[0]) / 6)} ${n1(c[1] - (e[1] - b[1]) / 6)} ${n1(c[0])} ${n1(c[1])}`;
  }
  return closed ? d + 'Z' : d;
}

const flip = (d: string) => d;
export { flip };

/** Group mirrored around x=0. */
export const mirror = (inner: string) => `<g transform="scale(-1 1)">${inner}</g>`;
export const at = (x: number, y: number, inner: string, rot = 0, sx = 1, sy = sx) =>
  `<g transform="translate(${x} ${y})${rot ? ` rotate(${rot})` : ''}${sx !== 1 || sy !== 1 ? ` scale(${sx} ${sy})` : ''}">${inner}</g>`;

export interface CelOpts {
  line?: string | null;
  sw?: number;
  sh?: string | string[]; // shadow paths, clipped to the shape
  shc?: string; // shadow colour
  hi?: string | string[]; // light paths, clipped to the shape
  hic?: string;
  in?: string; // arbitrary markup clipped to the shape
  open?: string; // use this path for the stroke instead of the fill path
}
/** One cel-shaded shape: base fill, clipped shadows and lights, line on top. */
export function cel(d: string, fill: string, o: CelOpts = {}): string {
  const base = fill.startsWith('url') ? null : fill;
  const line = o.line === null ? null : o.line ?? (base ? ink(base) : '#33222b');
  const arr = (v?: string | string[]) => (v ? (Array.isArray(v) ? v : [v]) : []);
  const sh = arr(o.sh);
  const hi = arr(o.hi);
  let out = `<path d="${d}" fill="${fill}"/>`;
  if (sh.length || hi.length || o.in) {
    const id = nid('c');
    out = `<clipPath id="${id}"><path d="${d}"/></clipPath>` + out + `<g clip-path="url(#${id})">`;
    if (o.in) out += o.in;
    out += sh.map((p) => `<path d="${p}" fill="${o.shc ?? (base ? dark(base, 0.2) : '#5a2a5a')}"${o.shc || base ? '' : ' opacity=".25"'}/>`).join('');
    out += hi.map((p) => `<path d="${p}" fill="${o.hic ?? (base ? light(base, 0.4) : '#fff')}"/>`).join('');
    out += '</g>';
  }
  if (line) out += `<path d="${o.open ?? d}" fill="none" stroke="${line}" stroke-width="${o.sw ?? 3.4}" stroke-linejoin="round" stroke-linecap="round"/>`;
  return out;
}
export const stroke = (d: string, c: string, w = 3, extra = '') =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
export const fillp = (d: string, c: string, extra = '') => `<path d="${d}" fill="${c}" ${extra}/>`;
export const circ = (x: number, y: number, r: number, c: string, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${extra}/>`;
export const ell = (x: number, y: number, rx: number, ry: number, c: string, extra = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" ${extra}/>`;

/** Limb / ribbon: a tube through points with per-point half widths. cap rounds the first end. */
export function tube(pts: Pt[], w: number[], cap = false): string {
  const L: Pt[] = [];
  const R: Pt[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    L.push([pts[i][0] - (dy / l) * w[i], pts[i][1] + (dx / l) * w[i]]);
    R.push([pts[i][0] + (dy / l) * w[i], pts[i][1] - (dx / l) * w[i]]);
  }
  if (cap) {
    const [ax, ay] = pts[0];
    const [bx, by] = pts[1];
    const l = Math.hypot(bx - ax, by - ay) || 1;
    const ux = ((ax - bx) / l) * w[0];
    const uy = ((ay - by) / l) * w[0];
    L.unshift([(L[0][0] + ax) / 2 + ux * 0.72, (L[0][1] + ay) / 2 + uy * 0.72]);
    R.unshift([(R[0][0] + ax) / 2 + ux * 0.72, (R[0][1] + ay) / 2 + uy * 0.72]);
  }
  return smooth(L) + smooth(R.reverse(), false, false) + 'Z';
}

// ---------- hair ----------
export interface Lock {
  r: Pt; // root
  t: Pt; // tip
  w: number; // root half width
  b?: number; // bend, perpendicular offset at 1/3
  b2?: number; // second bend at 2/3 (S curve when opposite sign)
  u?: number; // bulge of the belly
  p?: number; // taper power, lower = blunter
  split?: number; // 0..1 small notch near the tip
  cut?: boolean; // keep a square root (when it is hidden under other hair)
  from?: number; // start of the visible line (0 = root)
  c?: string; // override colour
  tip?: string; // override tip colour
}

export interface HairPaint {
  base: string;
  tip?: string;
  tipFrom?: number; // where the gradient to the tip colour begins
  line?: string;
}

function lockGeo(k: Lock) {
  const N = 16;
  const [x0, y0] = k.r;
  const [x1, y1] = k.t;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const b = -(k.b ?? 0);
  const b2 = -(k.b2 ?? k.b ?? 0);
  const c1: Pt = [x0 + dx * 0.33 + nx * b, y0 + dy * 0.33 + ny * b];
  const c2: Pt = [x0 + dx * 0.67 + nx * b2, y0 + dy * 0.67 + ny * b2];
  const u = k.u ?? 0.25;
  const pw = k.p ?? 0.75;
  const C: Pt[] = [];
  const Nn: Pt[] = [];
  const W: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const s = 1 - t;
    const px = s * s * s * x0 + 3 * s * s * t * c1[0] + 3 * s * t * t * c2[0] + t * t * t * x1;
    const py = s * s * s * y0 + 3 * s * s * t * c1[1] + 3 * s * t * t * c2[1] + t * t * t * y1;
    const tx = 3 * s * s * (c1[0] - x0) + 6 * s * t * (c2[0] - c1[0]) + 3 * t * t * (x1 - c2[0]);
    const ty = 3 * s * s * (c1[1] - y0) + 6 * s * t * (c2[1] - c1[1]) + 3 * t * t * (y1 - c2[1]);
    const tl = Math.hypot(tx, ty) || 1;
    C.push([px, py]);
    Nn.push([-ty / tl, tx / tl]);
    const root = k.cut ? 1 : Math.sqrt(Math.min(1, 0.02 + t / 0.2));
    W.push(k.w * root * Math.pow(s, pw) * (1 + u * Math.sin(Math.PI * Math.min(1, t * 1.15))));
  }
  const off = (i: number, f: number): Pt => [C[i][0] + Nn[i][0] * W[i] * f, C[i][1] + Nn[i][1] * W[i] * f];
  return { N, off };
}

export function lockPath(k: Lock) {
  const { N, off } = lockGeo(k);
  const L: Pt[] = [];
  const R: Pt[] = [];
  for (let i = 0; i <= N; i++) {
    L.push(off(i, 1));
    R.push(off(i, -1));
  }
  return smooth(L) + smooth(R.reverse(), false, false) + 'Z';
}

/** A single strand: gradient fill, one shadow facet, one light sliver, open line. */
export function lock(k: Lock, h: HairPaint): string {
  const { N, off } = lockGeo(k);
  const base = k.c ?? h.base;
  const tip = k.tip ?? h.tip ?? light(base, 0.1);
  const line = h.line ?? ink(base);
  const L: Pt[] = [];
  const R: Pt[] = [];
  const S: Pt[] = [];
  const S2: Pt[] = [];
  const H: Pt[] = [];
  const H2: Pt[] = [];
  const from = Math.round((k.from ?? 0.3) * N);
  for (let i = 0; i <= N; i++) {
    L.push(off(i, 1));
    R.push(off(i, -1));
    const t = i / N;
    S.push(off(i, 1));
    const q = Math.min(1, Math.max(0, (t - 0.12) / 0.34));
    const f = 0.28 + 0.5 * (1 - t) - 0.25 * Math.sin(t * 5);
    S2.push(off(i, 1 - (1 - f) * q * q * (3 - 2 * q)));
  }
  const h0 = Math.round(N * 0.34);
  const h1 = Math.round(N * 0.74);
  for (let i = h0; i <= h1; i++) {
    const q = Math.sin(((i - h0) / (h1 - h0)) * Math.PI);
    H.push(off(i, -0.42 - 0.1 * q));
    H2.push(off(i, -0.42 + 0.17 * q));
  }
  const g = grad(k.r[0], k.r[1], k.t[0], k.t[1], [
    [0, base],
    [h.tipFrom ?? 0.45, base],
    [1, tip],
  ]);
  const gs = grad(k.r[0], k.r[1], k.t[0], k.t[1], [
    [0, dark(base, 0.24)],
    [h.tipFrom ?? 0.45, dark(base, 0.22)],
    [1, dark(tip, 0.2)],
  ]);
  const d = smooth(L) + smooth([...R].reverse(), false, false) + 'Z';
  const sd = smooth(S) + smooth([...S2].reverse(), false, false) + 'Z';
  const hd = smooth(H) + smooth([...H2].reverse(), false, false) + 'Z';
  const open = smooth(L.slice(from)) + smooth(R.slice(from));
  return (
    g.def +
    gs.def +
    `<path d="${d}" fill="${g.ref}"/><path d="${sd}" fill="${gs.ref}"/>` +
    `<path d="${hd}" fill="${light(mix(base, tip, 0.4), 0.38)}" opacity=".75"/>` +
    `<path d="${open}" fill="none" stroke="${line}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`
  );
}
export const locks = (ks: Lock[], h: HairPaint) => ks.map((k) => lock(k, h)).join('');
/** mirror a set of locks across x=0 */
export const mlocks = (ks: Lock[]): Lock[] =>
  ks.map((k) => ({ ...k, r: [-k.r[0], k.r[1]], t: [-k.t[0], k.t[1]], b: k.b === undefined ? undefined : -k.b, b2: k.b2 === undefined ? undefined : -k.b2 }));

export const svg = (w: number, h: number, body: string, vb?: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb ?? `0 0 ${w} ${h}`}">${body}</svg>`;
