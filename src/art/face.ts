import { at, cel, circ, dark, ell, fillp, grad, ink, light, mirror, mix, nid, radial, stroke } from './draw';

// Face space: origin between the eyes and a little above, y down.
export const FACE = 'M-137 -34C-142 26 -139 64 -119 96C-97 132 -44 163 0 168C44 163 97 132 119 96C139 64 142 26 137 -34C132 -150 74 -194 0 -194C-74 -194 -132 -150 -137 -34Z';
const FACE_M = 'M-137 -34C-140 30 -138 72 -120 106C-98 142 -46 172 0 176C46 172 98 142 120 106C138 72 140 30 137 -34C132 -150 74 -194 0 -194C-74 -194 -132 -150 -137 -34Z';

export interface FaceSpec {
  skin: string;
  iris: [string, string, string]; // top, mid, bottom glow
  lash: string;
  brow: string;
  tilt?: number; // + = outer corner up
  eyeH?: number; // vertical scale
  eyeW?: number;
  male?: boolean;
  blush?: number;
  freckles?: boolean;
  mole?: [number, number];
  bindi?: boolean;
  lip?: string;
  browW?: number;
  half?: number; // 0..1 sleepy lid
  fang?: boolean;
}

export const EX = 67;
export const EY = 40;

export function headBase(f: FaceSpec, bangsShadow: string): string {
  const s = f.skin;
  const line = ink(s);
  const sh = dark(s, 0.17);
  const face = f.male ? FACE_M : FACE;
  const chinGrad = grad(0, 40, 0, 176, [[0, sh, 0], [1, sh, 0.55]]);
  const cheek = f.blush ?? 0.5;
  const bl = radial(-80, 82, 40, [[0, '#ff5a6e', 0.55 * cheek], [1, '#ff5a6e', 0]], 24);
  const br = radial(80, 82, 40, [[0, '#ff5a6e', 0.55 * cheek], [1, '#ff5a6e', 0]], 24);
  const ear = `<g>${cel('M-126 6C-152 -10 -166 6 -160 34C-155 60 -140 78 -122 74Z', s, { line, sw: 3, sh: 'M-128 20C-142 12 -150 22 -146 38C-142 54 -134 62 -122 64Z' })}</g>`;
  const id = nid('f');
  let o = chinGrad.def + bl.def + br.def + ear + mirror(ear);
  o += `<clipPath id="${id}"><path d="${face}"/></clipPath>`;
  o += `<path d="${face}" fill="${s}"/>`;
  o += `<g clip-path="url(#${id})">`;
  o += `<rect x="-150" y="30" width="300" height="160" fill="${chinGrad.ref}"/>`;
  o += fillp('M-150 40C-128 70 -122 100 -96 132L-150 150Z M150 40C130 80 126 104 92 140L150 160Z', sh, 'opacity=".55"');
  o += `<ellipse cx="-80" cy="82" rx="40" ry="24" fill="${bl.ref}"/><ellipse cx="80" cy="82" rx="40" ry="24" fill="${br.ref}"/>`;
  if (cheek > 0.2) {
    const c = mix(s, '#f04a62', 0.55);
    for (const x of [-92, -80, -68]) o += stroke(`M${x + 4} 76L${x - 4} 90`, c, 2.6, `opacity="${0.55 * Math.min(1, cheek + 0.3)}"`);
    for (const x of [68, 80, 92]) o += stroke(`M${x + 4} 76L${x - 4} 90`, c, 2.6, `opacity="${0.55 * Math.min(1, cheek + 0.3)}"`);
  }
  if (f.freckles) for (const [x, y] of [[-60, 78], [-48, 84], [-72, 88], [-34, 80], [60, 78], [48, 84], [72, 88], [34, 80]]) o += circ(x, y, 2.4, mix(s, '#b4552d', 0.6));
  o += `<g transform="translate(5 17)">${bangsShadow}</g>`;
  o += '</g>';
  o += `<path d="${face}" fill="none" stroke="${line}" stroke-width="3.4"/>`;
  // nose
  o += fillp('M-1 88C5 90 8 94 3 97C0 98 -3 97 -4 96C1 95 1 92 -1 88Z', mix(sh, '#c0405a', 0.35));
  if (f.mole) o += circ(f.mole[0], f.mole[1], 2.8, ink(s));
  if (f.bindi) o += circ(0, -26, 6.5, '#c3183f') + circ(-1.6, -27.6, 1.8, '#ff9ab0');
  return o;
}

const WHITE = 'M-34 6C-31 -28 -8 -45 12 -45C32 -44 43 -22 43 2C43 27 28 45 6 46C-14 46 -31 30 -34 6Z';

function eyeXf(f: FaceSpec, right: boolean, inner: string) {
  const sy = f.eyeH ?? (f.male ? 0.74 : 1);
  const sx = f.eyeW ?? (f.male ? 0.94 : 1);
  const r = -(f.tilt ?? 0);
  const g = at(EX, EY, inner, r, sx, sy);
  return right ? g : mirror(g);
}

export function eyeWhites(f: FaceSpec): string {
  const one = () => {
    const g = grad(0, -44, 0, 30, [[0, '#b9a6cf'], [0.42, '#eee6f4'], [0.6, '#ffffff']]);
    return g.def + `<path d="${WHITE}" fill="${g.ref}"/>`;
  };
  return eyeXf(f, true, one()) + eyeXf(f, false, one());
}

export function irises(f: FaceSpec, clip = true): string {
  const [a, b, c] = f.iris;
  const one = (flipHi: boolean) => {
    const id = nid('n');
    const g = grad(0, -42, 0, 42, [[0, dark(a, 0.3)], [0.28, a], [0.62, b], [1, c]]);
    const glow = radial(2, 26, 26, [[0, light(c, 0.55), 0.95], [1, c, 0]], 17);
    const s = flipHi ? -1 : 1;
    return (
      g.def + glow.def +
      `<clipPath id="${id}"><ellipse cx="4" cy="-1" rx="31" ry="43"/></clipPath><clipPath id="${id}w"><path d="${clip ? WHITE : 'M-90 -90H90V90H-90Z'}"/></clipPath><g clip-path="url(#${id}w)">` +
      `<ellipse cx="4" cy="-1" rx="31" ry="43" fill="${g.ref}"/><g clip-path="url(#${id})">` +
      `<ellipse cx="2" cy="26" rx="26" ry="17" fill="${glow.ref}"/>` +
      stroke('M-16 22L-10 30M-6 27L-2 34M8 28L6 35M20 21L15 29', light(c, 0.7), 2.4, 'opacity=".8"') +
      `<path d="M-30 -40H36V-14C20 -24 -14 -24 -30 -10Z" fill="${dark(a, 0.6)}" opacity=".55"/>` +
      '</g>' +
      ell(4, 0, 12.5, 18, dark(a, 0.6)) +
      ell(4, 7, 6.5, 8, dark(a, 0.38), 'opacity=".8"') +
      `<ellipse cx="4" cy="-1" rx="31" ry="43" fill="none" stroke="${dark(a, 0.6)}" stroke-width="4"/>` +
      ell(4 - 12 * s, -14, 10.5, 12.5, '#fff', `transform="rotate(${-12 * s} ${4 - 12 * s} -14)"`) +
      circ(4 + 13 * s, 18, 5.4, '#fff', 'opacity=".95"') +
      circ(4 - 15 * s, 8, 2.8, '#fff', 'opacity=".8"') + '</g>'
    );
  };
  return eyeXf(f, true, one(false)) + eyeXf(f, false, one(true));
}

export type EyeState = 'open' | 'closed' | 'happy' | 'half' | 'wide' | 'hurt';

export function lashes(f: FaceSpec, st: EyeState): string {
  const c = f.lash;
  const warm = mix(c, '#c2413a', 0.5);
  const g = () => grad(-44, 0, 56, 0, [[0, warm], [0.3, c], [0.75, c], [1, warm]]);
  const thin = f.male ? 0.72 : 1;
  const one = () => {
    const q = g();
    const skinLine = ink(f.skin);
    if (st === 'closed')
      return q.def + fillp(`M-40 16C-24 32 24 36 50 10C30 ${24 + 4 * thin} -20 ${24 * thin} -40 16Z`, q.ref) + stroke('M-40 16C-22 31 24 34 46 14', c, 5.5 * thin) + (f.male ? '' : stroke('M40 20L52 26M30 27L38 36', c, 3.4)) + stroke('M-26 -8C-6 -16 20 -15 36 -6', skinLine, 2, 'opacity=".45"');
    if (st === 'happy')
      return q.def + stroke('M-38 20C-24 -18 26 -20 44 18', c, 8 * thin) + (f.male ? '' : stroke('M42 12L54 8M38 3L49 -4', c, 3.6)) + stroke('M-24 -26C-6 -34 18 -33 34 -24', skinLine, 2, 'opacity=".45"');
    if (st === 'hurt')
      return stroke('M-30 -18L30 8L-30 32', c, 8);
    const lid = st === 'half' ? 24 : 0;
    const up = `M-39 ${-3 + lid * 0.6}C-31 ${-34 + lid} -10 ${-52 + lid} 13 ${-52 + lid}C36 ${-51 + lid} 49 ${-30 + lid * 0.8} 60 ${-11 + lid * 0.3}C54 ${-10 + lid * 0.3} 49 ${-8 + lid * 0.3} 46 ${-2 + lid * 0.3}C43 ${-22 + lid * 0.8} 31 ${-52 + lid + 15 * thin} 12 ${-52 + lid + 14 * thin}C-8 ${-52 + lid + 14 * thin} -25 ${-30 + lid} -39 ${-3 + lid * 0.6}Z`;
    let o = q.def;
    if (st === 'half') o += fillp('M-42 10C-37 -30 -10 -47 13 -46C33 -45 46 -24 46 0C40 -8 34 -18 12 -18C-10 -18 -28 -4 -36 10Z', f.skin);
    if (st === 'half') o += fillp('M-40 6C-30 -18 -8 -20 12 -20C32 -20 42 -10 46 -2L44 -12C34 -28 -20 -34 -38 -4Z', dark(f.skin, 0.12), 'opacity=".6"');
    o += fillp(up, q.ref);
    if (!f.male) {
      o += fillp(`M42 ${-20 + lid * 0.6}C50 ${-26 + lid * 0.6} 58 ${-27 + lid * 0.6} 64 ${-26 + lid * 0.6}C58 ${-20 + lid * 0.6} 54 ${-16 + lid * 0.6} 50 ${-10 + lid * 0.5}Z`, q.ref);
      o += fillp(`M30 ${-38 + lid * 0.8}C38 ${-46 + lid * 0.8} 47 ${-48 + lid * 0.8} 53 ${-47 + lid * 0.8}C47 ${-40 + lid * 0.8} 44 ${-34 + lid * 0.8} 41 ${-26 + lid * 0.8}Z`, q.ref);
    }
    o += stroke('M10 48C27 46 39 33 42 17', mix(c, f.skin, 0.25), 3.4 * thin);
    if (!f.male) o += stroke('M37 34L43 40', mix(c, f.skin, 0.25), 2.6);
    if (st !== 'half') o += stroke('M-24 -56C-6 -67 24 -67 44 -51', skinLine, 2.4, 'opacity=".55"');
    return o;
  };
  return eyeXf(f, true, one()) + eyeXf(f, false, one());
}

export type BrowState = 'calm' | 'up' | 'angry' | 'sad';
export function brows(f: FaceSpec, st: BrowState): string {
  const w = f.browW ?? (f.male ? 1.5 : 1);
  const one = () => {
    const d = `M-32 4C-14 ${-9 - w * 3} 14 ${-12 - w * 3} 38 0C16 ${-4 - 0 * w} -10 ${-3 + w * 3} -31 ${6 + w * 3}Z`;
    return fillp(d, f.brow);
  };
  const cfg = { calm: [-40, 0, 66], up: [-52, -3, 66], angry: [-30, 17, 62], sad: [-42, -15, 64] }[st];
  const base = f.male ? 6 : 0;
  const r = cfg[1] - (f.tilt ?? 0) * 0.5;
  const g = at(cfg[2], cfg[0] + base, one(), st === 'angry' ? cfg[1] * -1 + 0 : r === 0 ? 0 : -r * (st === 'sad' ? -1 : 1));
  // angry: inner end down; sad: inner end up
  const inner = st === 'angry' ? at(cfg[2], cfg[0] + base, one(), -13) : st === 'sad' ? at(cfg[2], cfg[0] + base, one(), 14) : g;
  return inner + mirror(inner);
}

export type MouthState = 'smile' | 'open' | 'grin' | 'flat' | 'pout' | 'o' | 'cat' | 'frown' | 'talk';
export function mouth(f: FaceSpec, st: MouthState): string {
  const l = mix(ink(f.skin), '#8c2338', 0.35);
  const y = f.male ? 124 : 120;
  const lip = f.lip ? fillp('M-9 10C-3 14 4 14 10 10C4 18 -3 18 -9 10Z', f.lip, 'opacity=".55"') : fillp('M-7 12C-2 15 3 15 8 12', 'none');
  const fang = f.fang ? fillp('M9 1L17 0L14 9Z', '#fff') : '';
  let o = '';
  switch (st) {
    case 'smile': o = stroke('M-21 -3C-11 8 11 8 21 -3', l, 3.6) + lip + (f.fang ? fillp('M10 3L17 0L15 9Z', '#fff', `stroke="${l}" stroke-width="1.6"`) : ''); break;
    case 'grin': {
      const id = nid('m');
      const d = 'M-29 -6C-12 1 12 1 29 -6C26 16 13 25 0 25C-13 25 -26 16 -29 -6Z';
      o = `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="#8f2338"/><g clip-path="url(#${id})"><path d="M-30 -8H30V6C12 11 -12 11 -30 6Z" fill="#fff"/>${ell(0, 27, 15, 9, '#f2718a')}</g>${stroke(d, l, 3.4)}`; break;
    }
    case 'open': {
      const id = nid('m');
      const d = 'M-21 -5C-9 0 9 0 21 -5C22 17 12 30 0 30C-12 30 -22 17 -21 -5Z';
      o = `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="#8f2338"/><g clip-path="url(#${id})"><path d="M-22 -8H22V2C10 5 -10 5 -22 2Z" fill="#fff"/>${ell(0, 29, 15, 12, '#f2718a')}${fang}</g>${stroke(d, l, 3.4)}`; break;
    }
    case 'talk': o = `<path d="M-14 -2C-6 -5 6 -5 14 -2C13 11 7 16 0 16C-7 16 -13 11 -14 -2Z" fill="#8f2338" stroke="${l}" stroke-width="3.2"/>${ell(0, 12, 8, 4, '#f2718a')}`; break;
    case 'o': o = `<ellipse cx="0" cy="6" rx="9" ry="12" fill="#8f2338" stroke="${l}" stroke-width="3.2"/>${ell(0, 12, 5, 4, '#f2718a')}`; break;
    case 'flat': o = stroke('M-15 2C-5 0 6 0 15 1', l, 3.6) + lip; break;
    case 'pout': o = stroke('M-11 6C-5 -1 6 -1 12 6', l, 3.6); break;
    case 'frown': o = stroke('M-17 8C-7 -2 8 -2 17 7', l, 3.6); break;
    case 'cat': o = stroke('M-20 -2C-16 8 -3 8 0 0C3 8 16 8 20 -2', l, 3.6); break;
  }
  return at(0, y, o);
}
