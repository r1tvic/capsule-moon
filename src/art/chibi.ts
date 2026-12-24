import type { CastArt } from './cast';
import { Mood, MOODS } from './compose';
import { brows, eyeWhites, headBase, irises, lashes, mouth } from './face';
import { at, cel, circ, dark, ell, flower, ink, light, mirror, star, stroke, tube, fillp } from './parts';
import { svg } from './draw';

// Chibi space: 640 x 760, feet at y=735, face origin at (320, 312).
export const CW = 640;
export const CH = 760;

function prop(kind: string | undefined): string {
  switch (kind) {
    case 'sparkler': return stroke('M0 24L0 -96', '#5a3a44', 7) + circ(0, -104, 34, '#ffd76a', 'opacity=".45"') + star(0, -104, 40, '#ffe08a', 8, 0.3) + star(0, -104, 24, '#fff', 6, 0.4);
    case 'orb': return at(0, -66, circ(0, 0, 32, '#efe4ff', 'stroke="#2a1c54" stroke-width="4"') + circ(9, 6, 9, '#cbb9f5') + circ(-12, -8, 6, '#cbb9f5') + `<ellipse rx="52" ry="15" fill="none" stroke="#ffd873" stroke-width="7" transform="rotate(-18)"/>`);
    case 'ice': return at(0, -34, cel('M-30 -6C-38 -40 -12 -64 2 -70C22 -62 40 -38 32 -6Z', '#ff8fb0', { line: '#7a3a5a' }) + cel('M-36 -8H36L24 30H-24Z', '#dff0ff', { line: '#5a6a9a' }) + circ(2, -76, 9, '#e02b4e', 'stroke="#5e1626" stroke-width="3"'));
    case 'garland': return Array.from({ length: 16 }, (_, i) => flower(Math.sin((i / 16) * 6.28) * 30, 40 - Math.cos((i / 16) * 6.28) * 52, 12, i % 5 ? '#fff' : '#ff9d2e', '#ffe9a0', 5, '#c9bcd6')).join('');
    case 'poi': return stroke('M0 30V-20', '#120f1c', 13) + stroke('M0 30V-20', '#57b6ff', 8) + circ(0, -62, 42, 'rgba(225,242,255,.55)', 'stroke="#120f1c" stroke-width="13"') + circ(0, -62, 42, 'none', 'stroke="#57b6ff" stroke-width="8"');
    case 'mug': return at(0, -14, stroke('M24 -18C46 -20 46 12 22 10', '#1c1014', 11) + stroke('M24 -18C46 -20 46 12 22 10', '#f4ece6', 6) + cel('M-28 -34H28L24 24H-24Z', '#f4ece6', {}) + ell(0, -34, 28, 7, '#5a3222', 'stroke="#1c1014" stroke-width="3"'));
    case 'apple': return stroke('M0 34V-20', '#5c3a22', 9) + at(0, -56, cel('M0 -30C18 -46 50 -34 50 0C50 34 26 50 0 46C-26 50 -50 34 -50 0C-50 -34 -18 -46 0 -30Z', '#ee2a45', { line: '#4a0a1c', sh: 'M10 50C40 40 44 0 34 -40L60 -30V60Z' }) + fillp('M-34 -8C-32 -22 -20 -26 -14 -24C-24 -16 -28 -8 -26 2Z', '#fff'));
    case 'fan': return at(0, 0, cel('M-10 -20L-70 -76A104 104 0 0 1 64 -80L10 -20Z', '#ffb845', { line: '#3a1c24', in: [-0.5, -0.2, 0.1, 0.4].map((a) => stroke(`M0 0L${Math.sin(a) * 120} ${-Math.cos(a) * 120}`, '#c9582c', 3)).join('') + flower(-24, -76, 15, '#fff7ec', '#ffd257') + flower(26, -74, 12, '#fff7ec', '#ffd257') }) + stroke('M0 14L-8 -22M0 14L8 -22', '#3a1c24', 6), 14);
    case 'pick': return stroke('M0 34V-124', '#f0d3a0', 6) + [-44, -92].map((y) => circ(0, y, 25, '#d98a3c', 'stroke="#4a2412" stroke-width="3.4"') + stroke(`M-18 ${y - 10}L-6 ${y + 2}L6 ${y - 12}L18 ${y}`, '#fff2cf', 5)).join('');
    case 'soda': return at(0, -30, cel('M-10 -70H10V-52C14 -40 24 -36 24 -18V34H-24V-18C-24 -36 -14 -40 -10 -52Z', '#a8e6ff', { line: '#1a4a78', in: '<rect x="-26" y="-14" width="52" height="24" fill="#fff"/>' }) + cel('M-13 -82H13V-68H-13Z', '#ff6a8a', { sw: 3 }));
  }
  return '';
}

function chibiBody(a: CastArt): [string, string] {
  const c = a.chibi;
  const s = c.skin;
  const leg = (m: number) => {
    const x = 30 * m;
    const bare = c.kind === 'jacket' && c.legs !== c.skin && a.face.freckles;
    return cel(`M${x - 23} 150H${x + 23}L${x + 19} 266H${x - 19}Z`, bare ? s : c.legs, { sh: `M${x + 6} 150H${x + 30}V270H${x + 2}Z` }) + cel(`M${x - 25} 252H${x + 25}C${x + 32} 270 ${x + 32 + m * 6} 288 ${x + 26 + m * 6} 292H${x - 26 + m * 6}C${x - 32 + m * 6} 288 ${x - 32} 270 ${x - 25} 252Z`, c.shoes, { sh: `M${x - 34} 278H${x + 40}V296H${x - 34}Z` });
  };
  let t = leg(-1) + leg(1);
  const torso = 'M-44 6C-66 14 -74 40 -70 76C-66 112 -62 140 -62 168H62C62 140 66 112 70 76C74 40 66 14 44 6Z';
  const shR = 'M34 0C52 60 48 120 40 210H90V0Z';
  if (c.kind === 'coat' || c.kind === 'robe') {
    t += cel(torso, c.sub, { sh: 'M-70 70C-30 90 30 90 70 70V90C30 108 -30 108 -70 90Z' }) + cel('M-64 118H64V142H-64Z', '#ffcf5c', {});
    for (const m of [-1, 1]) t += cel(`M${30 * m} 0C${66 * m} 8 ${78 * m} 40 ${78 * m} 90L${92 * m} 222H${38 * m}C${40 * m} 150 ${36 * m} 70 ${30 * m} 0Z`, c.main, { sh: `M${30 * m} 0C${40 * m} 70 ${42 * m} 150 ${38 * m} 230H${56 * m}C${58 * m} 150 ${54 * m} 70 ${44 * m} 0Z` }) + stroke(`M${28 * m} 2C${36 * m} 70 ${40 * m} 150 ${38 * m} 220`, c.trim, 9);
  } else if (c.kind === 'cloak') {
    t += cel('M-46 4C-70 60 -90 150 -96 214H96C90 150 70 60 46 4Z', c.legs, { sh: shR, in: [[-50, 180], [20, 150], [56, 196], [-10, 200]].map(([x, y]) => star(x, y, 9, '#ffe08a')).join('') }) + cel('M-44 6C-60 40 -58 90 -54 112H54C58 90 60 40 44 6Z', c.sub, { sh: 'M-60 90C-20 106 20 106 60 90V120H-60Z' }) + cel('M-56 104H56V122H-56Z', c.trim, {});
    for (const m of [-1, 1]) t += cel(`M${34 * m} 0C${78 * m} 14 ${104 * m} 110 ${112 * m} 226H${74 * m}C${74 * m} 140 ${62 * m} 60 ${34 * m} 0Z`, c.main, {}) + stroke(`M${34 * m} 0C${62 * m} 60 ${74 * m} 140 ${74 * m} 226`, c.trim, 6);
    t += circ(0, 14, 11, '#6f55d0', 'stroke="#1c1238" stroke-width="3"');
  } else if (c.kind === 'dress') {
    t += cel('M-44 6C-72 20 -70 80 -66 96C-86 140 -98 180 -104 214H104C98 180 86 140 66 96C70 80 72 20 44 6Z', c.main, { sh: shR, in: stroke('M-110 196H110', c.sub, 12) }) + cel('M-34 60H34L46 200C20 214 -20 214 -46 200Z', c.sub === '#ff7fa4' ? '#ffffff' : c.sub, { line: ink(c.main) }) + cel('M-66 90H66V108H-66Z', c.trim, {});
  } else if (c.kind === 'sari') {
    t += cel('M-46 6C-72 20 -66 70 -62 96H62C66 70 72 20 46 6Z', c.sub, {}) + cel('M-62 92C-78 140 -84 200 -88 250H88C84 200 78 140 62 92Z', c.main, { sh: shR, in: stroke('M-90 236H90', c.trim, 18) }) + cel('M20 2C54 6 72 20 70 60L-62 150V104Z', light(c.main, 0.12), { in: stroke('M20 2L-62 104', c.trim, 14) }) + cel('M-64 92H64V108H-64Z', c.trim, {});
  } else if (c.kind === 'apron') {
    t += cel(torso, c.main, { sh: shR }) + cel('M-38 50H38L60 210H-60Z', c.sub, { sh: 'M10 50H40L64 214H22Z' }) + stroke('M-38 50L-30 6M38 50L30 6', c.sub, 9) + stroke('M-58 112H58', c.trim, 8);
  } else {
    t += cel(torso, c.sub, {}) + cel('M-62 120C-20 130 20 130 62 120L74 196H8L0 176L-8 196H-74Z', c.legs, { sh: 'M20 120H80V200H30Z' });
    for (const m of [-1, 1]) t += cel(`M${24 * m} 2C${68 * m} 8 ${80 * m} 50 ${78 * m} 132C${60 * m} 142 ${40 * m} 142 ${26 * m} 136C${32 * m} 90 ${30 * m} 40 ${24 * m} 2Z`, c.main, { sh: `M${24 * m} 2C${34 * m} 50 ${36 * m} 90 ${28 * m} 140H${40 * m}C${46 * m} 90 ${44 * m} 40 ${34 * m} 0Z` }) + stroke(`M${26 * m} 130C${40 * m} 136 ${60 * m} 136 ${78 * m} 126`, c.trim, 9);
  }
  const sleeve = c.kind === 'sari' ? s : c.kind === 'cloak' ? c.sub : c.kind === 'jacket' && !a.face.freckles ? c.trim : c.main;
  const wide = c.kind === 'robe' ? 12 : 0;
  // left arm hangs, right arm is raised with the prop
  const armL = cel(circle(-94, 112, 17), s, {}) + cel(tube([[-52, 22], [-74, 60], [-90, 98]], [21, 24, 25 + wide], true), sleeve, { sh: 'M-60 10L-60 110H-40V10Z' });
  const armR = at(104, 62, prop(c.prop)) + cel(circle(104, 64, 18), s, {}) + cel(tube([[50, 26], [80, 62], [98, 84]], [21, 25, 24 + wide], true), sleeve, { sh: 'M50 70L110 120V60Z' });
  return [t + armL, armR];
}
const circle = (x: number, y: number, r: number) => `M${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}Z`;

const LONG: Record<string, number> = { kohaku: 0.72, sorane: 0.56, malli: 0.6, kaede: 0.72, suzu: 0.86 };

export function chibiParts(id: string, a: CastArt, mood: Mood = 'calm') {
  const m = MOODS[mood];
  const k = LONG[id] ?? 1;
  const S = 1.02;
  const H = (s?: string, sy = 1) => (s ? at(320, 312, s, 0, S, S * sy) : '');
  // long hair keeps its head height but is shortened below the ears
  const open = m.eye === 'open' || m.eye === 'half';
  const [body, arm] = chibiBody(a);
  return {
    back: H(a.accBack) + H(a.hairBack, k),
    body: at(320, 456, body, 0, 0.98),
    head: H(headBase(a.face, a.shadow)) + (open ? H(eyeWhites(a.face)) + H(irises(a.face)) : '') + H(lashes(a.face, m.eye)) + H(mouth(a.face, m.mouth)) + H(a.hairFront) + H(`<g opacity=".9">${brows(a.face, m.brow)}</g>`) + H(a.acc) + H(a.side, k === 1 ? 1 : Math.max(0.62, k * 0.86)),
    arm: at(320, 456, arm, 0, 0.98),
  };
}
export function chibiSvg(id: string, a: CastArt, mood: Mood = 'calm', w = CW, h = CH) {
  const p = chibiParts(id, a, mood);
  return svg(w, h, p.back + p.body + p.head + p.arm, `0 0 ${CW} ${CH}`);
}
export { mirror, dark };
