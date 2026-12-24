import { FaceSpec } from './face';
import { armDown, armUp, at, cap, cel, circ, dark, ell, fan, fillp, flower, folds, grad, ink, inner, light, lock, mass, mirror, mix, mlocks, neck, nid, radial, ring, shadowOf, star, stroke, TOP_F, TORSO_F, TORSO_M, tube } from './parts';
import { locks } from './draw';
import type { HairPaint, Lock } from './draw';

export interface CastArt {
  face: FaceSpec;
  paint: HairPaint;
  shadow: string;
  back?: string; // things behind everything
  hairBack: string;
  body: string;
  front?: string; // raised arm + prop
  hairFront: string;
  side?: string; // long locks in front of the body
  acc?: string; // hats, clips
  accBack?: string; // parts of the headgear behind the head
  chibi: ChibiSpec;
}
export interface ChibiSpec {
  kind: 'coat' | 'dress' | 'apron' | 'cloak' | 'jacket' | 'sari' | 'robe';
  main: string;
  sub: string;
  trim: string;
  legs: string;
  shoes: string;
  skin: string;
  prop?: string; // drawn at the chibi's hand
}

const SK = { fair: '#ffe6d8', warm: '#fbd9c2', tan: '#eebb95', brown: '#b97a52' };

// 1 ───────────────────────── Kohaku Enju, firework maker
function kohaku(): CastArt {
  const paint: HairPaint = { base: '#e2502f', tip: '#ffc24a', tipFrom: 0.5, line: '#5e1626' };
  const b = fan([22, -196], [
    [-128, 30, 30, -28], [-96, -8, 32, -22], [-52, 8, 34, -12], [-6, 26, 30, -6], [126, 24, 30, 28], [92, -12, 34, 22], [44, 2, 32, 12],
  ]);
  const skin = SK.warm;
  const back: Lock[] = [
    { r: [-70, -150], t: [-330, 210], w: 74, b: -92, b2: 40, u: 0.5 },
    { r: [-60, -120], t: [-292, 380], w: 78, b: -60, b2: 50, u: 0.6 },
    { r: [70, -150], t: [336, 180], w: 74, b: 92, b2: -40, u: 0.5 },
    { r: [60, -120], t: [300, 360], w: 78, b: 60, b2: -50, u: 0.6 },
    { r: [-50, -60], t: [-210, 520], w: 86, b: -30, b2: 44, u: 0.6 },
    { r: [50, -60], t: [214, 500], w: 86, b: 30, b2: -44, u: 0.6 },
    { r: [0, -40], t: [-70, 560], w: 90, b: 20, b2: -30, u: 0.5 },
    { r: [0, -40], t: [90, 550], w: 90, b: -20, b2: 30, u: 0.5 },
  ];
  const coat = '#2f2a5a';
  const burst = (x: number, y: number, r: number, c: string) => {
    let s = '';
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      s += stroke(`M${x + Math.cos(a) * r * 0.3} ${y + Math.sin(a) * r * 0.3}L${x + Math.cos(a) * r * 0.82} ${y + Math.sin(a) * r * 0.82}`, c, 4) + circ(x + Math.cos(a) * r, y + Math.sin(a) * r, 4, c);
    }
    return s;
  };
  const body =
    neck(skin, true) +
    cel('M-168 386C-120 344 -60 350 0 376C60 350 120 344 168 386C160 440 156 500 138 540C120 600 124 660 164 760H-164C-124 660 -120 600 -138 540C-156 500 -160 440 -168 386Z', '#fff4ea', {
      sh: ['M-170 470C-110 500 -40 470 0 400C40 470 110 500 170 470V520C110 548 40 530 0 480C-40 530 -110 548 -170 520Z', 'M70 540C104 600 108 690 120 770H180V520Z'], shc: '#e9d0da',
      in: ['M-170 420C-90 470 60 480 170 430', 'M-160 470C-60 540 60 530 160 482', 'M-150 540C-60 590 70 590 150 548', 'M-140 590C-40 646 60 640 140 600', 'M-140 646C-50 700 70 700 146 652', 'M-150 700C-50 752 70 748 156 706', 'M150 380C60 460 -60 520 -160 520'].map((p) => stroke(p, '#c99fb0', 3)).join(''),
    }) +
    cel('M-176 730C-90 760 90 760 176 730L196 980H-196Z', '#3b2436', { sh: 'M40 740C60 820 60 900 80 990H200V730Z', shc: '#271627' }) +
    // rope belt
    cel('M-178 716C-90 750 90 750 178 716L182 752C90 788 -90 788 -182 752Z', '#ffcf5c', { sh: 'M-180 750C-90 776 90 776 182 740V790H-182Z', in: Array.from({ length: 15 }, (_, i) => stroke(`M${-176 + i * 25} 790L${-158 + i * 25} 700`, '#a8641f', 3)).join('') }) +
    cel('M44 756C70 770 84 820 74 868C66 850 52 842 40 846C48 810 40 780 30 764Z', '#ffcf5c', {});
  const lapel = (m: number) => {
    const p = `M${66 * m} 212C${120 * m} 228 ${178 * m} 236 ${202 * m} 268C${216 * m} 300 ${206 * m} 380 ${200 * m} 440C${206 * m} 620 ${222 * m} 800 ${236 * m} 980H${150 * m}C${140 * m} 800 ${112 * m} 640 ${118 * m} 520C${120 * m} 420 ${96 * m} 300 ${66 * m} 212Z`;
    return cel(p, coat, {
      sh: [`M${118 * m} 520C${120 * m} 420 ${96 * m} 300 ${66 * m} 212L${92 * m} 214C${130 * m} 300 ${160 * m} 420 ${150 * m} 560C${150 * m} 700 ${180 * m} 860 ${190 * m} 990H${140 * m}Z`],
      in: burst(200 * m, 690, 70, '#ff7a3c') + burst(170 * m, 860, 44, '#ffd257') + burst(196 * m, 470, 34, '#ff5a6e'),
    }) + cel(`M${62 * m} 206C${100 * m} 300 ${124 * m} 420 ${120 * m} 530C${116 * m} 660 ${146 * m} 820 ${156 * m} 980H${130 * m}C${112 * m} 820 ${88 * m} 660 ${94 * m} 530C${98 * m} 430 ${78 * m} 310 ${40 * m} 214Z`, '#e8432e', { sw: 3 });
  };
  const goggles =
    cel('M-158 -84C-110 -150 110 -150 158 -84L154 -58C104 -120 -104 -120 -154 -58Z', '#4a3242', { sw: 3.2 }) +
    [-62, 62].map((x) => {
      const g = grad(x - 40, -160, x + 40, -70, [[0, '#ffe9a0'], [0.5, '#ff9a3c'], [1, '#c63a4a']]);
      return g.def + ell(x, -122, 58, 43, '#6b4a58', `stroke="#2d1826" stroke-width="3.6"`) + ell(x, -122, 45, 32, g.ref, `stroke="#2d1826" stroke-width="3"`) + fillp(`M${x - 34} -128C${x - 26} -146 ${x - 6} -152 ${x + 6} -150C${x - 10} -140 ${x - 20} -128 ${x - 24} -112Z`, '#fff', 'opacity=".8"');
    }).join('') + cel('M-12 -130H12V-112H-12Z', '#8d6a74', { sw: 3 });
  const spark = (() => {
    const g = radial(0, -236, 120, [[0, '#fffbe0', 1], [0.25, '#ffd76a', 0.8], [1, '#ff7a2c', 0]]);
    let s = g.def + stroke('M4 60L-2 -230', '#5a3a44', 6) + stroke('M0 -120L-2 -230', '#b9b3c2', 8) + circ(-2, -236, 120, g.ref);
    for (let i = 0; i < 26; i++) {
      const a = i * 2.399;
      const r = 40 + ((i * 37) % 60);
      s += stroke(`M${-2 + Math.cos(a) * 16} ${-236 + Math.sin(a) * 16}L${-2 + Math.cos(a) * r} ${-236 + Math.sin(a) * r}`, i % 3 ? '#ffe08a' : '#fff', 3) + star(-2 + Math.cos(a) * (r + 12), -236 + Math.sin(a) * (r + 12), 9, i % 2 ? '#fff6c8' : '#ff9a4c');
    }
    return s + circ(-2, -236, 13, '#fff');
  })();
  return {
    face: { skin, iris: ['#b3401c', '#ff9a2e', '#ffe48a'], lash: '#4a1420', brow: '#8f2a22', tilt: 7, fang: true, browW: 1.3, blush: 0.55 },
    paint, shadow: shadowOf(b, skin),
    hairBack: locks(back, paint) + inner(dark('#e2502f', 0.4)),
    body: body + armDown(-1, coat, { w: [48, 52, 58, 66, 70], skin, len: 0.72, cuff: '#e8432e' }) + lapel(-1) + lapel(1),
    front: armUp(1, coat, skin, spark, { wide: 18, cuff: '#e8432e' }),
    hairFront: cap(paint) + locks(b, paint) + ring('#ffd9a0', 0.55),
    side: locks([{ r: [-132, -100], t: [-170, 262], w: 28, b: -26, b2: 24, from: 0.36 }, { r: [132, -100], t: [168, 248], w: 28, b: 26, b2: -24, from: 0.36 }, { r: [-6, -218], t: [66, -292], w: 13, b: 26, u: 0.6, from: 0.1 }], paint),
    acc: goggles,
    chibi: { kind: 'robe', main: coat, sub: '#fff4ea', trim: '#e8432e', legs: '#3b2436', shoes: '#e8432e', skin, prop: 'sparkler' },
  };
}

// 2 ───────────────────────── Sorane Mikage, star-chart seller
function sorane(): CastArt {
  const paint: HairPaint = { base: '#433078', tip: '#9a86e0', tipFrom: 0.6, line: '#1c1238' };
  const skin = SK.fair;
  // blunt princess cut
  const blunt = 'M-124 -100C-134 -50 -132 -20 -128 6C-108 12 -92 12 -78 8L-74 14C-52 18 -36 18 -22 14L-18 18C4 20 24 19 40 14L44 18C62 18 80 16 92 10L96 14C110 14 122 10 130 4C134 -20 134 -50 124 -100C60 -170 -60 -170 -124 -100Z';
  const g = grad(0, -160, 0, 20, [[0, '#433078'], [0.6, '#433078'], [1, '#6a55b4']]);
  const bangs = g.def + cel(blunt, g.ref, {
    line: '#1c1238', open: 'M-128 6C-108 12 -92 12 -78 8L-74 14C-52 18 -36 18 -22 14L-18 18C4 20 24 19 40 14L44 18C62 18 80 16 92 10L96 14C110 14 122 10 130 4',
    in: ['M-78 8C-80 -40 -70 -90 -40 -140', 'M-22 14C-28 -40 -24 -90 -10 -150', 'M40 14C40 -40 34 -90 16 -150', 'M92 10C90 -40 78 -90 46 -140', 'M-104 10C-108 -30 -100 -80 -66 -130', 'M66 16C66 -30 58 -90 32 -146', 'M10 18C8 -30 6 -90 2 -150', 'M-50 16C-54 -30 -48 -80 -24 -146'].map((p, i) => stroke(p, i % 2 ? '#7a66c8' : '#2a1c54', i % 2 ? 4 : 3, 'opacity=".7"')).join(''),
  });
  const longBack = 'M-156 -60C-190 60 -200 240 -214 420C-226 560 -236 660 -226 760C-196 744 -186 760 -170 780C-150 756 -130 770 -112 792C-80 766 -50 780 -30 800C0 770 40 780 60 798C84 768 110 772 134 788C150 758 176 752 200 766C218 740 232 660 220 420C206 240 190 60 156 -60C120 -220 -120 -220 -156 -60Z';
  const strands = [-190, -160, -130, -96, -60, -20, 20, 60, 96, 130, 160, 190].map((x) => `M${x * 0.62} -60C${x * 0.95} 160 ${x * 1.02} 440 ${x} 800`);
  const cloak = '#262044';
  const moonProp = (() => {
    const gg = radial(0, -110, 100, [[0, '#fff7d8', 0.9], [0.35, '#d9c8ff', 0.5], [1, '#8f7ae0', 0]]);
    const id = nid('m');
    return gg.def + circ(0, -110, 100, gg.ref) +
      `<clipPath id="${id}"><circle cx="0" cy="-110" r="44"/></clipPath>` + circ(0, -110, 44, '#f4ecff', 'stroke="#2a1c54" stroke-width="3.4"') + `<g clip-path="url(#${id})">` + circ(18, -98, 46, '#cbb9f5') + circ(-14, -122, 9, '#ded0fa') + circ(6, -96, 6, '#b7a2ea') + circ(-20, -98, 5, '#ded0fa') + '</g>' +
      `<ellipse cx="0" cy="-110" rx="78" ry="20" fill="none" stroke="#ffd873" stroke-width="7" transform="rotate(-18 0 -110)"/><ellipse cx="0" cy="-110" rx="66" ry="52" fill="none" stroke="#e9b94c" stroke-width="4" transform="rotate(28 0 -110)"/>` +
      circ(-73, -88, 8, '#fff2b8', 'stroke="#7a5420" stroke-width="2.6"') + star(44, -176, 16, '#fff') + star(-66, -168, 11, '#ffe9a0') + star(80, -84, 9, '#fff');
  })();
  const body =
    armDown(-1, '#f4efff', { w: [40, 42, 44, 48, 50], skin, len: 0.86 }) +
    neck(skin) +
    cel(TORSO_F, '#f4efff', { shc: '#c9bce8', sh: ['M-170 440C-110 480 -50 470 0 440C50 470 110 480 170 440L150 560C100 560 60 520 0 500C-60 520 -100 560 -150 560Z', 'M70 560C100 640 100 700 140 990H190L180 560Z'] }) +
    folds(['M-150 400C-130 420 -110 428 -84 430', 'M150 400C130 420 110 428 84 430'], '#7a6aa8') +
    // high waisted skirt
    cel('M-126 596C-60 616 60 616 126 596C140 700 190 800 214 980H-214C-190 800 -140 700 -126 596Z', '#3a2d6b', {
      sh: ['M40 606C60 740 70 860 80 990H130C120 860 100 720 84 606Z', 'M-60 610C-70 740 -90 860 -100 990H-60C-50 860 -34 740 -30 612Z', 'M150 700C170 800 190 900 200 990H230V700Z'],
      in: [[-140, 860], [-20, 780], [104, 900], [40, 940], [-70, 930], [150, 820], [-104, 740], [70, 700]].map(([x, y], i) => star(x, y, i % 2 ? 9 : 14, i % 3 ? '#ffe08a' : '#fff')).join(''),
    }) +
    cel('M-128 580C-60 602 60 602 128 580L126 628C60 648 -60 648 -126 628Z', '#ffd873', { sh: 'M-130 622C-60 640 60 636 130 604V660H-130Z' }) +
    // jabot collar
    cel('M-60 200C-30 226 30 226 60 200L70 240C30 264 -30 264 -70 240Z', '#ffffff', { shc: '#c9bce8', sh: 'M-70 236C-30 254 30 254 70 226V270H-70Z' }) +
    cel('M0 240C-40 270 -52 330 -40 380C-20 366 -14 380 0 404C14 380 20 366 40 380C52 330 40 270 0 240Z', '#ffffff', { shc: '#c9bce8', sh: 'M8 250C24 290 26 340 14 400L60 390V270Z' }) +
    folds(['M-14 270C-24 310 -26 340 -22 366', 'M12 270C20 310 22 340 18 366'], '#7a6aa8') +
    circ(0, 246, 17, '#6f55d0', 'stroke="#1c1238" stroke-width="3.4"') + circ(-5, 240, 5, '#fff');
  const cape = (m: number) => cel(`M${70 * m} 206C${130 * m} 222 ${190 * m} 236 ${216 * m} 274C${250 * m} 420 ${290 * m} 700 ${300 * m} 980H${206 * m}C${212 * m} 760 ${196 * m} 520 ${150 * m} 380C${130 * m} 310 ${100 * m} 250 ${70 * m} 206Z`, cloak, {
    sh: `M${150 * m} 380C${196 * m} 520 ${212 * m} 760 ${206 * m} 990H${240 * m}C${244 * m} 760 ${224 * m} 520 ${176 * m} 380L${100 * m} 220Z`, shc: '#171230',
    in: [[230, 420, 6], [250, 560, 9], [262, 700, 6], [244, 800, 8], [272, 880, 10], [200, 320, 5], [236, 640, 4], [280, 780, 5]].map(([x, y, r]) => star(x * m, y, r + 3, '#ffe9a0')).join('') + stroke(`M${230 * m} 420L${250 * m} 560L${236 * m} 640L${262 * m} 700L${244 * m} 800L${272 * m} 880`, '#8f7ae0', 2, 'opacity=".8"'),
  }) + stroke(`M${70 * m} 206C${100 * m} 250 ${130 * m} 310 ${150 * m} 380C${196 * m} 520 ${212 * m} 760 ${206 * m} 980`, '#ffd873', 7);
  const crown =
    stroke('M-150 -96C-110 -178 110 -178 150 -96', '#7a5420', 11) + stroke('M-150 -96C-110 -178 110 -178 150 -96', '#ffd873', 6) +
    at(0, -168, cel('M-30 -40C-46 -8 -26 26 8 26C28 26 42 12 46 -4C30 8 6 6 -6 -10C-14 -22 -14 -36 -8 -46C-18 -48 -26 -46 -30 -40Z', '#ffe9a0', { line: '#7a5420', shc: '#f0b94c', sh: 'M-20 14C0 26 30 20 46 -4V40H-20Z' }) + star(16, -30, 14, '#fff')) +
    [[-96, -140, 7], [-62, -156, 5], [62, -156, 5], [96, -140, 7]].map(([x, y, r]) => circ(x, y, r, '#fff', 'stroke="#7a5420" stroke-width="2.4"')).join('');
  return {
    face: { skin, iris: ['#4b2f9c', '#a48bf0', '#f3e4ff'], lash: '#1c1238', brow: '#352463', tilt: -5, half: 0.4, blush: 0.35, mole: [-44, 100], lip: '#d9668a' },
    paint, shadow: `<path d="${blunt}" fill="${dark(skin, 0.2)}"/>`,
    hairBack: mass(longBack, paint, -100, 800, strands),
    body: cape(-1) + body + cape(1).replace('XX', ''),
    front: at(0, 0, armUp(1, '#f4efff', skin, '', { hand: [196, 420], behind: at(6, -14, moonProp) })),
    hairFront: cap(paint) + bangs + ring('#b9a6ff', 0.6, -92, 134, 48, 5),
    side: (() => {
      const s = (m: number) => {
        const d = `M${118 * m} -90C${148 * m} -40 ${154 * m} 40 ${150 * m} 130C${149 * m} 160 ${150 * m} 176 ${148 * m} 190L${100 * m} 194C${104 * m} 150 ${116 * m} 90 ${118 * m} 40C${120 * m} 0 ${118 * m} -50 ${118 * m} -90Z`;
        const q = grad(0, 0, 0, 200, [[0, '#433078'], [1, '#8a76d6']]);
        return q.def + cel(d, q.ref, { line: '#1c1238', in: stroke(`M${134 * m} -20C${138 * m} 60 ${132 * m} 130 ${122 * m} 200`, '#2a1c54', 3) + stroke(`M${142 * m} -10C${146 * m} 60 ${142 * m} 130 ${138 * m} 200`, '#9a86e0', 4) });
      };
      return s(-1) + s(1);
    })(),
    acc: crown,
    chibi: { kind: 'cloak', main: cloak, sub: '#f4efff', trim: '#ffd873', legs: '#3a2d6b', shoes: '#1c1238', skin, prop: 'orb' },
  };
}

// 3 ───────────────────────── Arare Yukishiro, shaved-ice maker
function arare(): CastArt {
  const paint: HairPaint = { base: '#f6f0fa', tip: '#ff7fa4', tipFrom: 0.42, line: '#7a5470' };
  const skin = SK.fair;
  const b = fan([-20, -196], [
    [-130, 36, 34, -30], [-96, -4, 34, -24], [-52, 4, 36, -14], [-4, 20, 32, 8], [128, 34, 34, 30], [90, -6, 34, 24], [42, 4, 34, 14],
  ]);
  const puff: Lock[] = [
    { r: [-80, -140], t: [-206, 150], w: 78, b: -96, b2: -60, u: 0.6 }, { r: [80, -140], t: [206, 150], w: 78, b: 96, b2: 60, u: 0.6 },
    { r: [-60, -80], t: [-176, 210], w: 80, b: -60, b2: -20, u: 0.6 }, { r: [60, -80], t: [176, 210], w: 80, b: 60, b2: 20, u: 0.6 },
    { r: [-30, -40], t: [-104, 246], w: 80, b: -30, b2: 10, u: 0.5 }, { r: [30, -40], t: [104, 246], w: 80, b: 30, b2: -10, u: 0.5 },
  ];
  const knit = '#ffe3ea';
  const ice = (() => {
    const g = grad(0, -200, 0, -60, [[0, '#ff5f8f'], [0.45, '#ff9dbb'], [1, '#ffffff']]);
    const gl = grad(-50, 0, 50, 0, [[0, '#cfe6ff'], [0.5, '#ffffff'], [1, '#b9d2f5']]);
    return g.def + gl.def +
      cel('M-64 -66C-76 -96 -60 -110 -54 -124C-54 -150 -36 -158 -26 -176C-14 -204 18 -202 28 -178C42 -160 56 -150 56 -126C66 -108 76 -94 64 -66Z', g.ref, { line: '#7a3a5a', in: stroke('M-40 -120C-20 -110 0 -124 20 -114M-50 -90C-20 -80 10 -92 50 -84M-20 -160C-6 -152 10 -160 22 -152', '#fff', 5, 'opacity=".7"') + [[-20, -100], [16, -96], [36, -110], [-36, -84], [2, -136]].map(([x, y]) => star(x, y, 7, '#fff')).join('') }) +
      circ(6, -206, 17, '#e02b4e', 'stroke="#5e1626" stroke-width="3.4"') + circ(0, -212, 5, '#ffc2cf') + stroke('M8 -222C12 -240 24 -246 34 -246', '#4f7a3a', 4) +
      cel('M-72 -70H72L52 -8C40 6 -40 6 -52 -8Z', gl.ref, { line: '#5a6a9a', in: stroke('M-44 -66L-30 0M-14 -66L-10 4M16 -66L12 4M46 -66L32 0', '#8fb0e0', 3) }) + stroke('M40 -150L84 -236', '#ff5f8f', 11) + stroke('M40 -150L84 -236', '#fff', 4, 'stroke-dasharray="10 12"');
  })();
  const body =
    cel('M-190 560C-100 590 100 590 190 560C210 700 216 840 224 980H-224C-216 840 -210 700 -190 560Z', '#ff7fa4', { sh: ['M30 570C50 720 50 860 60 990H110C104 860 100 720 80 570Z', 'M-90 570C-104 720 -110 860 -110 990H-70C-66 860 -54 720 -46 570Z'], in: stroke('M-230 900C-100 930 100 930 230 900', '#fff', 14) }) +
    armDown(-1, knit, { w: [58, 64, 72, 78, 66], len: 0.9, hand: false }) +
    cel('M-70 206C-130 224 -196 236 -222 280C-240 380 -210 520 -204 640C-120 684 120 684 204 640C210 520 240 380 222 280C196 236 130 224 70 206Z', knit, {
      shc: '#f0b9cf', sh: ['M-210 600C-100 660 100 640 210 540V700H-210Z', 'M150 300C140 400 160 520 190 640L240 620V300Z'],
      in: [-150, -100, -50, 0, 50, 100, 150].map((x) => stroke(`M${x} 300C${x * 1.05} 420 ${x * 1.04} 540 ${x} 680`, '#f6c6d6', 5, 'stroke-dasharray="16 10"')).join('') + at(0, 470, cel('M0 44C-60 6 -58 -40 -28 -42C-12 -42 -4 -32 0 -22C4 -32 12 -42 28 -42C58 -40 60 6 0 44Z', '#ff7fa4', { line: null })),
    }) +
    cel('M-206 636C-120 680 120 680 206 636L204 676C120 720 -120 720 -204 676Z', '#fff', { shc: '#f0b9cf', sh: 'M-210 670C-100 700 100 700 210 650V730H-210Z' }) +
    neck(skin) +
    // scarf
    cel('M-120 188C-80 160 80 160 120 188C146 214 138 262 96 278C40 296 -40 296 -96 278C-138 262 -146 214 -120 188Z', '#ffd84f', { sh: ['M-140 244C-60 280 60 280 140 230V300H-140Z'], in: ['M-90 176L-110 290', 'M-20 164L-30 300', 'M50 164L60 300', 'M100 176L126 290'].map((p) => stroke(p, '#fff6cf', 9)).join('') }) +
    cel('M-84 262C-110 330 -116 400 -104 470L-34 474C-36 400 -36 330 -24 280Z', '#ffd84f', { sh: 'M-50 270C-60 340 -60 410 -56 480H-20V270Z', in: stroke('M-120 350L-20 354M-120 410L-20 414', '#fff6cf', 9) }) + folds(['M-94 470V494', 'M-78 472V498', 'M-62 473V498', 'M-46 474V496'], '#b27a1c', 4, 1);
  const beret =
    cel('M-128 -128C-170 -210 -90 -282 14 -280C110 -278 166 -212 132 -130C80 -170 -70 -172 -128 -128Z', '#ff5f8f', {
      sh: ['M40 -290C110 -260 120 -190 100 -140L160 -110V-290Z'], in: ell(-60, -232, 34, 16, '#ffb3c9', 'transform="rotate(-24 -60 -232)" opacity=".9"') + 'M'.replace('M', ''),
    }) +
    cel('M-134 -120C-134 -152 -100 -166 -80 -150C-64 -170 -30 -172 -16 -156C0 -174 34 -172 44 -154C64 -170 96 -164 104 -146C130 -158 146 -136 138 -116C80 -152 -70 -154 -134 -120Z', '#fff', { shc: '#f0cfe0', sh: 'M-134 -116C-70 -146 80 -146 138 -112L138 -128C80 -156 -70 -158 -134 -130Z' }) +
    circ(30, -286, 19, '#e02b4e', 'stroke="#5e1626" stroke-width="3.4"') + circ(24, -293, 5.5, '#ffc2cf') + stroke('M32 -304C36 -322 50 -330 62 -328', '#4f7a3a', 4.5) +
    [[-70, -206, 20], [-10, -238, -14], [70, -224, 40], [96, -180, 0], [20, -200, 60], [-96, -176, 80]].map(([x, y, r], i) => `<rect x="${x}" y="${y}" width="18" height="6" rx="3" fill="${['#ffd84f', '#fff', '#9adcff'][i % 3]}" transform="rotate(${r} ${x} ${y})"/>`).join('');
  return {
    face: { skin, iris: ['#c2366a', '#ff8fb4', '#fff0c9'], lash: '#5a2444', brow: '#c98aa8', tilt: -4, eyeH: 1.06, eyeW: 1.05, blush: 0.9 },
    paint, shadow: shadowOf(b, skin),
    hairBack: locks(puff, paint) + inner('#cdb4d2'),
    body,
    front: armUp(1, knit, skin, '', { wide: 22, hand: [172, 446], behind: at(-4, -4, ice), cuff: '#fff' }),
    hairFront: cap(paint) + locks(b, paint) + ring('#ffd3e2', 0.8),
    side: locks([{ r: [-128, -96], t: [-152, 190], w: 27, b: -34, b2: -6, from: 0.36 }, { r: [128, -96], t: [152, 190], w: 27, b: 34, b2: 6, from: 0.36 }], paint),
    acc: beret,
    chibi: { kind: 'dress', main: knit, sub: '#ff7fa4', trim: '#ffd84f', legs: '#ffffff', shoes: '#ff5f8f', skin, prop: 'ice' },
  };
}

// 4 ───────────────────────── Malli Arul, jasmine-garland seller
function malli(): CastArt {
  const paint: HairPaint = { base: '#33222e', tip: '#4b2f3c', line: '#150c14' };
  const skin = SK.brown;
  const b = fan([0, -200], [
    [-134, 22, 34, -46], [-112, -30, 36, -44], [-66, -62, 36, -34], [134, 22, 34, 46], [112, -30, 36, 44], [66, -62, 36, 34],
  ], 0.1);
  const braid = (() => {
    const c: [number, number][] = [[140, 156], [150, 212], [154, 272], [148, 336], [138, 400], [130, 464], [126, 526], [126, 584]];
    let s = '';
    c.forEach(([x, y], i) => {
      const r = 44 - i * 2.6;
      const p = `M${x - r} ${y - 22}C${x - r * 0.6} ${y - 46} ${x + r * 0.4} ${y - 40} ${x + r * 0.2} ${y + 6}C${x} ${y + 34} ${x - r * 0.9} ${y + 26} ${x - r} ${y - 22}Z`;
      const q = `M${x + r} ${y - 22}C${x + r * 0.6} ${y - 46} ${x - r * 0.4} ${y - 40} ${x - r * 0.2} ${y + 6}C${x} ${y + 34} ${x + r * 0.9} ${y + 26} ${x + r} ${y - 22}Z`;
      const h = (m: number) => `M${x + m * r * 0.7} ${y - 26}C${x + m * r * 0.4} ${y - 34} ${x + m * r * 0.1} ${y - 20} ${x + m * r * 0.1} ${y - 4}C${x + m * r * 0.3} ${y - 14} ${x + m * r * 0.5} ${y - 20} ${x + m * r * 0.7} ${y - 26}Z`;
      s += cel(i % 2 ? p : q, '#3a2632', { line: '#150c14', hi: h(i % 2 ? -1 : 1), hic: '#7a5262' }) + cel(i % 2 ? q : p, '#33222e', { line: '#150c14', hi: h(i % 2 ? 1 : -1), hic: '#6a4656' });
    });
    s += locks([{ r: [120, 590], t: [96, 690], w: 20, b: 10 }, { r: [128, 590], t: [130, 706], w: 22, b: 6 }, { r: [134, 590], t: [160, 690], w: 20, b: -8 }], paint) + cel('M100 582H152V604H100Z', '#e8b23a', {});
    c.forEach(([x, y], i) => { s += flower(x - 24 + (i % 2) * 44, y - 6, 17, '#ffffff', '#ffe9a0', 5, '#c9bcd6') + flower(x + 4 - (i % 2) * 6, y + 18, 13, '#fff', '#ffe9a0', 5, '#c9bcd6'); });
    return s;
  })();
  const sari = '#c2185f';
  const gold = '#ffcb4d';
  const body =
    armDown(-1, skin, { w: [38, 37, 33, 31, 22], len: 0.94, hand: true, skin }) +
    [650, 668, 686, 704].map((y, i) => cel(tube([[-226, y], [-226, y + 11]], [38 - i, 38 - i]), i % 2 ? gold : sari, { sw: 2.4 })).join('') +
    neck(skin, true) +
    cel('M-196 262C-216 290 -214 350 -196 392C-170 404 -160 400 -152 392C-160 440 -156 480 -146 510H146C156 480 160 440 152 392C168 400 190 404 204 392C214 350 214 290 196 262C170 246 140 238 118 236C90 330 -90 330 -118 236C-140 238 -170 246 -196 262Z', '#2f8a5b', {
      sh: ['M-160 450C-110 490 -40 470 0 440C50 470 110 490 170 440V520H-160Z'],
      in: stroke('M-118 236C-90 330 90 330 118 236', gold, 16) + stroke('M-214 386C-190 404 -164 402 -150 392', gold, 14) + stroke('M-150 500H150', gold, 12),
    }) +
    cel('M-146 510C-126 560 -118 600 -122 640C-134 690 -146 720 -156 750H156C146 720 134 690 122 640C118 600 126 560 146 510Z', sari, { sh: 'M-20 510C40 600 60 690 70 760H170V510Z' }) +
    cel('M-166 730C-80 756 80 756 166 730L200 980H-200Z', sari, {
      sh: ['M-20 750C-10 830 -16 910 -24 990H16C22 910 20 830 14 750Z', 'M50 750C70 830 76 910 78 990H116C112 910 100 830 82 746Z', 'M-90 748C-104 830 -112 910 -118 990H-80C-74 910 -66 830 -56 750Z'],
      in: stroke('M-206 944C-80 966 80 966 206 944', gold, 26) + stroke('M-206 912C-80 934 80 934 206 912', gold, 5) + [[-140, 820], [-40, 860], [40, 800], [140, 850], [-90, 780], [100, 790]].map(([x, y]) => flower(x, y, 10, gold, '#fff')).join(''),
    }) +
    cel('M-168 716C-80 742 80 742 168 716L172 748C80 774 -80 774 -172 748Z', gold, { sh: 'M-172 742C-80 766 80 766 172 736V780H-172Z', in: Array.from({ length: 16 }, (_, i) => circ(-160 + i * 21.5, 742 + Math.sin((i / 15) * Math.PI) * 12, 4, '#c2185f')).join('') }) +
    // drape across the chest
    cel('M206 254C150 230 118 236 96 252C40 360 -60 480 -160 600C-168 660 -172 700 -172 748C-60 700 100 560 210 372C222 330 220 280 206 254Z', '#e0327a', {
      sh: ['M190 270C120 420 -20 580 -170 690L-172 760C-60 700 110 560 214 372Z'],
      in: stroke('M96 252C40 360 -60 480 -160 600', gold, 26) + stroke('M124 252C70 370 -40 500 -164 630', gold, 4) + stroke('M160 256C100 400 -20 540 -168 676M186 280C130 420 20 560 -120 680', '#a01452', 3, 'opacity=".7"') + [[60, 400], [-30, 520], [120, 380], [40, 490], [-90, 610], [150, 310]].map(([x, y]) => flower(x, y, 11, gold, '#fff')).join(''),
    }) +
    // necklace
    stroke('M-58 218C-40 276 40 276 58 218', gold, 7) + [[-34, 256], [-12, 266], [12, 266], [34, 256]].map(([x, y]) => circ(x, y, 7, '#e0327a', `stroke="#7a4a12" stroke-width="2"`)).join('') + at(0, 278, cel('M-12 -8H12L0 18Z', gold, { sw: 2.6 }));
  const garland = (() => {
    let s = '';
    const pts: [number, number][] = [];
    for (let i = 0; i <= 26; i++) {
      const t = i / 26;
      pts.push([-10 + Math.sin(t * Math.PI) * 74 * (t < 0.5 ? 1 : 1), -10 + t * 250]);
    }
    for (let i = 0; i <= 26; i++) pts.push([-10 - Math.sin((i / 26) * Math.PI) * 54, 240 - (i / 26) * 250]);
    pts.forEach(([x, y], i) => { s += flower(x, y, 17, i % 9 === 4 ? '#ff9d2e' : '#ffffff', i % 9 === 4 ? '#ffd257' : '#ffe9a0', 5, i % 9 === 4 ? '#a8541f' : '#c9bcd6'); });
    return s;
  })();
  const jhumka = cel('M-6 0A6 6 0 1 0 6 0A6 6 0 1 0 -6 0Z', gold, { sw: 2.2 }) + cel('M-15 26C-14 10 14 10 15 26L18 32H-18Z', gold, { sw: 2.4 }) + [-12, 0, 12].map((x) => circ(x, 38, 4, '#fff', 'stroke="#7a4a12" stroke-width="1.6"')).join('');
  return {
    face: { skin, iris: ['#5a2f1a', '#a8642c', '#ffd28a'], lash: '#1c0e14', brow: '#2a1820', tilt: -3, blush: 0.6, bindi: true, lip: '#c2185f' },
    paint, shadow: shadowOf(b, skin),
    hairBack: inner('#1f131c') + locks([{ r: [-60, -100], t: [-150, 200], w: 74, b: 6, u: 0.4 }, { r: [60, -100], t: [150, 210], w: 78, b: -6, u: 0.4 }], paint),
    body,
    front: armUp(1, skin, skin, '', { bare: true, hand: [214, 420], behind: garland }) + [0, 1, 2].map((i) => at(222 + i * 4, 466 + i * 15, cel('M-28 -5H28V7H-28Z', i % 2 ? sari : gold, { sw: 2.4 }), 20)).join(''),
    hairFront: cap(paint) + locks(b, paint) + ring('#a06a86', 0.6, -110),
    side: braid,
    acc: stroke('M0 -222V-92', '#7a4a12', 7) + stroke('M0 -222V-92', gold, 4) + at(0, -82, cel('M-13 -10C-13 6 -6 16 0 20C6 16 13 6 13 -10C6 -16 -6 -16 -13 -10Z', gold, { sw: 2.4 }) + circ(0, -2, 6, '#e0327a')) + at(-146, 86, jhumka) + at(146, 86, jhumka) +
      Array.from({ length: 7 }, (_, i) => flower(112 + Math.sin(i * 0.5) * 26, -150 + i * 20, 19, '#fff', '#ffe9a0', 5, '#c9bcd6')).join(''),
    chibi: { kind: 'sari', main: sari, sub: '#2f8a5b', trim: gold, legs: skin, shoes: gold, skin, prop: 'garland' },
  };
}

// 5 ───────────────────────── Rin Takigawa, goldfish-scoop champion
const goldfish = (c = '#ff5a36') =>
  cel('M34 -4C62 -34 84 -28 88 -14C78 -8 72 -2 72 4C80 10 84 22 78 34C62 34 46 18 34 8Z', light(c, 0.4), { line: '#6b1a1a', sw: 3 }) +
  cel('M-52 2C-44 -28 -6 -34 40 -2C10 32 -40 30 -52 2Z', c, { line: '#6b1a1a', sw: 3, sh: 'M-52 8C-30 26 10 26 40 0V40H-52Z', in: fillp('M-30 -26C-10 -20 0 -4 -4 18L20 24V-30Z', '#fff', 'opacity=".9"') }) +
  cel('M-4 -24C4 -48 26 -44 30 -34C22 -28 18 -22 18 -16Z', light(c, 0.3), { line: '#6b1a1a', sw: 2.6 }) + circ(-34, -4, 6, '#2a1218') + circ(-36, -6, 2, '#fff');
function rin(): CastArt {
  const paint: HairPaint = { base: '#2e2a3c', tip: '#ff5038', tipFrom: 0.62, line: '#120f1c' };
  const skin = SK.warm;
  const b = fan([-60, -190], [
    [-134, 34, 32, -26], [-104, 0, 34, -22], [-66, 8, 34, -8], [-22, 0, 34, 12], [22, 16, 34, 22], [68, 2, 36, 32], [128, 52, 38, 44],
  ], 0.22);
  const bob: Lock[] = [
    { r: [-70, -130], t: [-150, 176], w: 86, b: -10, b2: -34, u: 0.5, p: 0.4 }, { r: [70, -130], t: [176, 236], w: 92, b: 12, b2: 36, u: 0.5, p: 0.4 },
    { r: [-40, -60], t: [-90, 190], w: 70, b: -20, p: 0.45 }, { r: [40, -60], t: [104, 246], w: 76, b: 20, p: 0.45 },
  ];
  const j = '#f7f2f4';
  const red = '#e23a35';
  const front = (m: number) => cel(`M${66 * m} 212C${120 * m} 226 ${184 * m} 236 ${210 * m} 272C${220 * m} 340 ${206 * m} 400 ${198 * m} 470C${200 * m} 560 ${206 * m} 620 ${208 * m} 690C${170 * m} 706 ${120 * m} 706 ${92 * m} 700C${88 * m} 560 ${84 * m} 380 ${66 * m} 212Z`, j, {
    shc: '#cdbdd0', sh: [`M${66 * m} 212C${84 * m} 380 ${88 * m} 560 ${92 * m} 710H${116 * m}C${116 * m} 560 ${112 * m} 380 ${90 * m} 220Z`, `M${160 * m} 480C${180 * m} 560 ${180 * m} 640 ${176 * m} 710H${220 * m}V420Z`],
    in: m > 0 ? '' : at(-146, 540, goldfish(red), 24, 0.82) + stroke('M-190 620C-170 606 -150 634 -130 620C-112 608 -104 626 -90 618', '#5b8fd6', 5) + stroke('M-190 640C-170 626 -150 654 -130 640C-112 628 -104 646 -90 638', '#8fb8ea', 4),
  }) + cel(`M${92 * m} 676C${130 * m} 684 ${170 * m} 684 ${210 * m} 666L${212 * m} 716C${170 * m} 732 ${130 * m} 732 ${90 * m} 726Z`, red, { in: stroke(`M${80 * m} 704C${130 * m} 712 ${170 * m} 710 ${220 * m} 694`, '#fff', 6) }) + stroke(`M${66 * m} 212C${84 * m} 380 ${88 * m} 560 ${92 * m} 720`, '#c9a13a', 7);
  const poi = (() => {
    const g = radial(0, -120, 74, [[0, '#ffffff', 0.55], [0.8, '#dff0ff', 0.35], [1, '#9cc8ff', 0.7]]);
    return g.def + stroke('M2 60L0 -46', '#120f1c', 17) + stroke('M2 60L0 -46', '#57b6ff', 11) + circ(0, -122, 76, g.ref, 'stroke="#120f1c" stroke-width="19"') + circ(0, -122, 76, 'none', 'stroke="#57b6ff" stroke-width="12"') + stroke('M-60 -150A66 66 0 0 1 -10 -190', '#d7efff', 5) + at(-4, -128, goldfish('#ff7a2e'), -24, 0.95) + [[62, -206, 9], [84, -176, 6], [-74, -200, 7]].map(([x, y, r]) => circ(x, y, r, '#cfeaff', 'stroke="#4a7ab8" stroke-width="2.4"')).join('');
  })();
  const body =
    neck(skin) +
    cel(TORSO_F, '#3a3448', { sh: ['M-170 440C-110 484 -50 474 0 444C50 474 110 484 170 440L156 560C100 540 -100 540 -156 560Z'] }) +
    cel('M-124 640C-60 660 60 660 124 640C150 720 174 800 184 980H-184C-174 800 -150 720 -124 640Z', '#d9433a', { sh: ['M30 654C50 760 60 860 62 990H100C98 860 90 760 72 650Z', 'M-60 652C-78 760 -88 860 -92 990H-54C-48 860 -36 760 -24 656Z'], in: stroke('M-200 930C-80 950 80 950 200 930', '#fff', 10) }) +
    cel('M-46 196C-24 214 24 214 46 196L50 232C24 246 -24 246 -50 232Z', '#3a3448', {}) + at(0, 330, `<text x="0" y="0" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-weight="900" font-size="46" fill="#ff7a5c">99</text>`) + stroke('M-46 350H46', '#ff7a5c', 6);
  return {
    face: { skin, iris: ['#1f5fa8', '#57b0ff', '#e0fbff'], lash: '#17121f', brow: '#2a2436', tilt: 9, eyeH: 0.94, blush: 0.3, browW: 1.1 },
    paint, shadow: shadowOf(b, skin),
    hairBack: inner('#191524', 200) + locks(bob, { ...paint, tipFrom: 0.5 }),
    body: body + armDown(-1, red, { w: [48, 50, 50, 54, 40], skin, len: 0.92, cuff: '#fff' }) + front(-1) + front(1) + cel('M-72 206C-100 214 -96 250 -70 262C-60 240 -56 226 -44 214Z', red, {}) + cel('M72 206C100 214 96 250 70 262C60 240 56 226 44 214Z', red, {}),
    front: armUp(1, red, skin, poi, { wide: 6, cuff: '#fff', hand: [216, 392] }),
    hairFront: cap(paint) + locks(b, paint) + ring('#8a86b8', 0.6, -106, 134, 46, 7),
    side: locks([{ r: [-134, -86], t: [-142, 142], w: 26, b: -20, from: 0.36 }, { r: [136, -86], t: [172, 216], w: 32, b: 24, from: 0.36 }], paint),
    acc: at(-116, -104, goldfish(), -34, 0.72) + circ(-92, -66, 7, '#fff', 'stroke="#6b1a1a" stroke-width="2.4"'),
    chibi: { kind: 'jacket', main: j, sub: '#3a3448', trim: red, legs: '#d9433a', shoes: '#ffffff', skin, prop: 'poi' },
  };
}

// 6 ───────────────────────── Jun Kurose, midnight coffee cart
function jun(): CastArt {
  const paint: HairPaint = { base: '#4a352f', tip: '#7a5a48', line: '#1c1014' };
  const skin = SK.fair;
  const b = fan([46, -200], [
    [-138, 30, 34, -44], [-108, -8, 36, -40], [-66, 14, 38, -36], [-22, 2, 36, -24], [20, 18, 32, -12], [136, 22, 34, 34], [104, -18, 36, 30], [66, -4, 34, 14],
  ], 0.2);
  const tuft: Lock[] = [
    { r: [-90, -150], t: [-186, 30], w: 58, b: -12, b2: -10, u: 0.5 }, { r: [90, -150], t: [188, 20], w: 58, b: 12, b2: 10, u: 0.5 },
    { r: [-90, -60], t: [-164, 104], w: 56, b: -30, u: 0.5 }, { r: [90, -60], t: [166, 100], w: 56, b: 30, u: 0.5 },
    { r: [-40, -20], t: [-78, 190], w: 54, b: 0 }, { r: [40, -20], t: [80, 190], w: 54, b: 0 },
  ];
  const knit = '#3d3a46';
  const apron = '#7a4a34';
  const mug = (() => {
    let s = stroke('M-12 -96C-30 -120 6 -136 -12 -166M16 -96C0 -124 34 -140 18 -176', '#fff', 7, 'opacity=".7"');
    s += stroke('M40 -56C76 -60 76 -8 38 -12', '#1c1014', 17) + stroke('M40 -56C76 -60 76 -8 38 -12', '#f4ece6', 10);
    s += cel('M-44 -78H44L40 4C38 20 -38 20 -40 4Z', '#f4ece6', { sh: 'M14 -80C18 -40 16 0 8 24H50V-80Z', shc: '#cbb8c0', in: at(-6, -30, star(0, 0, 16, '#e0a03a')) }) + ell(0, -78, 44, 11, '#fff', 'stroke="#1c1014" stroke-width="3.2"') + ell(0, -77, 36, 7.5, '#5a3222');
    return s;
  })();
  const body =
    armDown(-1, knit, { w: [52, 54, 50, 48, 38], skin, male: true, len: 0.94 }) + neck(skin) +
    cel(TORSO_M, knit, { sh: ['M80 400C120 520 130 760 120 990H200V400Z'], in: [-150, -110, -70, -30, 10, 50, 90, 130].map((x) => stroke(`M${x} 260C${x * 0.96} 480 ${x * 0.94} 700 ${x} 990`, '#322f3a', 3)).join('') }) +
    cel('M-64 156C-40 178 40 178 64 156L74 236C40 262 -40 262 -74 236Z', knit, { sh: 'M-74 210C-40 236 40 236 74 200V270H-74Z', in: [-50, -30, -10, 10, 30, 50].map((x) => stroke(`M${x} 160L${x * 1.1} 260`, '#322f3a', 3)).join('') }) +
    stroke('M-120 420C-110 330 -90 262 -64 226M120 420C110 330 90 262 64 226', ink(apron), 22) + stroke('M-120 420C-110 330 -90 262 -64 226M120 420C110 330 90 262 64 226', '#a06a4a', 15) +
    cel('M-126 404C-60 420 60 420 126 404L136 560C160 580 172 600 176 620L186 980H-186L-176 620C-172 600 -160 580 -136 560Z', apron, {
      sh: ['M60 410C90 600 100 800 96 990H200V400Z', 'M-186 640C-60 670 60 670 186 640V664C60 694 -60 694 -186 664Z'],
      in: stroke('M-120 416C-60 432 60 432 120 416', '#e0b48a', 3, 'stroke-dasharray="10 8"') + cel('M-70 720H70L64 850C40 866 -40 866 -64 850Z', '#8c5840', { in: stroke('M-62 736H62', '#e0b48a', 3, 'stroke-dasharray="10 8"') }) + stroke('M34 700V760', '#d8d3dc', 7) + stroke('M20 696V756', '#ffd257', 6) + at(-66, 486, cel('M-26 -18H26V18H-26Z', '#f4ece6', { sw: 2.6 }) + stroke('M-16 -4H16M-16 7H6', '#7a4a34', 4)),
    }) + circ(-120, 420, 10, '#e0b24a', 'stroke="#1c1014" stroke-width="3"') + circ(120, 420, 10, '#e0b24a', 'stroke="#1c1014" stroke-width="3"');
  const lens = (x: number) => ell(x, 44, 60, 52, '#dff0ff', 'fill-opacity=".16"') + ell(x, 44, 60, 52, 'none', 'stroke="#2a1c22" stroke-width="7"') + ell(x, 44, 60, 52, 'none', 'stroke="#c9963e" stroke-width="3.4"') + stroke(`M${x - 40} 24L${x - 22} 6M${x - 34} 38L${x - 6} 10`, '#fff', 4, 'opacity=".55"');
  return {
    face: { skin, iris: ['#3f5a4a', '#8fb08a', '#eef7c8'], lash: '#22151a', brow: '#33221f', male: true, tilt: -4, half: 1, eyeH: 0.8, blush: 0.15, mole: [70, 104] },
    paint, shadow: shadowOf(b, skin),
    hairBack: inner('#2c1d1c', 170) + locks(tuft, paint), body,
    front: armUp(1, knit, skin, '', { male: true, wide: 2, hand: [150, 440], behind: at(-6, -2, mug) }),
    hairFront: cap(paint) + locks(b, paint) + locks([{ r: [20, -216], t: [-40, -262], w: 13, b: -18, from: 0.1 }, { r: [40, -218], t: [90, -258], w: 13, b: 16, from: 0.1 }], paint) + ring('#c79a80', 0.5, -112, 134, 44, 9),
    acc: lens(-70) + lens(70) + stroke('M-12 40C-6 32 6 32 12 40', '#2a1c22', 7) + stroke('M-12 40C-6 32 6 32 12 40', '#c9963e', 3.4) + stroke('M-130 36L-148 30M130 36L148 30', '#2a1c22', 6),
    side: locks([{ r: [-138, -80], t: [-150, 84], w: 22, b: -16, from: 0.36 }, { r: [138, -80], t: [150, 78], w: 22, b: 16, from: 0.36 }], paint),
    chibi: { kind: 'apron', main: knit, sub: apron, trim: '#e0b24a', legs: '#2a2630', shoes: '#5a3a2c', skin, prop: 'mug' },
  };
}

// 7 ───────────────────────── Suzu Himori, candy-apple seller
function suzu(): CastArt {
  const paint: HairPaint = { base: '#d9486e', tip: '#ff9db0', tipFrom: 0.5, line: '#5c1230' };
  const skin = SK.fair;
  const b = fan([0, -200], [
    [-130, 30, 32, -34], [-98, 0, 32, -30], [-58, 18, 32, -18], [130, 30, 32, 34], [98, 0, 32, 30], [58, 18, 32, 18], [-18, 6, 26, -4], [20, 10, 26, 6],
  ], 0.22);
  const bun = (m: number) => {
    const x = 134 * m;
    const g = radial(x - 20, -226, 90, [[0, '#ff8fa8'], [0.55, '#d9486e'], [1, '#a82c52']]);
    return g.def + cel(`M${x - 74} -190C${x - 78} -262 ${x - 20} -286 ${x + 16} -276C${x + 72} -266 ${x + 90} -206 ${x + 66} -160C${x + 40} -116 ${x - 60} -124 ${x - 74} -190Z`, g.ref, { line: '#5c1230', in: stroke(`M${x - 50} -176C${x - 40} -236 ${x + 10} -262 ${x + 44} -232C${x + 60} -196 ${x + 20} -160 ${x - 8} -180C${x - 20} -200 ${x + 4} -218 ${x + 18} -206`, '#8f2046', 4) + stroke(`M${x - 44} -214C${x - 30} -250 ${x} -262 ${x + 22} -260`, '#ffd3dc', 7, 'opacity=".8"') });
  };
  const loop = (m: number) => locks([{ r: [152 * m, -140], t: [214 * m, 340], w: 30, b: 56 * m, b2: -20 * m, u: 0.7 }, { r: [150 * m, -130], t: [176 * m, 262], w: 22, b: 40 * m, b2: -16 * m, u: 0.5 }], paint);
  const bow = (x: number, y: number, r: number, c: string, s = 1) => at(x, y, cel('M0 0C-20 -34 -62 -36 -66 -14C-68 10 -40 26 0 4Z', c, { sh: 'M-60 6C-40 14 -20 8 0 0V30H-60Z' }) + cel('M0 0C20 -34 62 -36 66 -14C68 10 40 26 0 4Z', c, { sh: 'M60 6C40 14 20 8 0 0V30H60Z' }) + cel('M-12 -11H12V13H-12Z', light(c, 0.2), { sw: 3 }), r, s);
  const red = '#d8213f';
  const apple = (() => {
    const g = radial(-20, -150, 100, [[0, '#ff8a8a'], [0.35, '#f0243f'], [1, '#8f0f2c']]);
    return g.def + stroke('M2 60L0 -60', '#5c3a22', 14) + stroke('M2 60L0 -60', '#f0d3a0', 8) +
      cel('M0 -190C26 -214 76 -198 76 -140C76 -92 40 -58 0 -62C-40 -58 -76 -92 -76 -140C-76 -198 -26 -214 0 -190Z', g.ref, { line: '#4a0a1c' }) + cel('M-50 -80C-30 -60 -16 -40 -10 -34C-4 -44 4 -30 10 -44C20 -52 34 -62 50 -80C20 -62 -20 -62 -50 -80Z', '#b81634', { line: '#4a0a1c', sw: 2.8 }) +
      fillp('M-56 -150C-54 -178 -34 -190 -20 -186C-36 -174 -44 -156 -44 -136C-50 -136 -56 -142 -56 -150Z', '#fff', 'opacity=".92"') + ell(-38, -118, 5, 8, '#fff', 'opacity=".8"') + stroke('M0 -190C0 -208 8 -220 18 -226', '#5c3a22', 7) + cel('M8 -210C20 -232 46 -230 52 -218C40 -206 22 -202 8 -210Z', '#5fae4a', { sw: 2.6 }) + star(58, -188, 13, '#fff');
  })();
  const body =
    neck(skin) +
    cel(TORSO_F, red, { sh: ['M-170 440C-110 484 -50 474 0 444C50 474 110 484 170 440L140 560H-140Z', 'M80 560C120 700 140 860 140 990H190V560Z'] }) +
    cel('M-122 610C-60 632 60 632 122 610C160 720 210 840 236 980H-236C-210 840 -160 720 -122 610Z', red, { sh: ['M130 640C170 760 190 880 196 990H240V640Z', 'M-150 700C-176 800 -196 900 -204 990H-176C-166 900 -150 800 -132 690Z'], in: stroke('M-250 930C-80 966 80 966 250 930', '#ffd3dc', 12) }) +
    // apron
    cel('M-88 330C-40 350 40 350 88 330C96 420 100 520 104 600C130 700 158 800 172 900C150 926 130 904 110 926C88 946 66 922 44 940C20 956 -4 932 -28 944C-52 954 -72 926 -96 934C-122 940 -146 914 -172 900C-158 800 -130 700 -104 600C-100 520 -96 420 -88 330Z', '#fff7f5', { shc: '#e6c6d4', sh: ['M40 640C60 740 72 840 74 950H120C112 840 100 740 82 630Z', 'M-40 640C-60 740 -70 840 -74 950H-40C-34 840 -24 740 -14 640Z'], in: at(0, 470, apple0()) }) +
    cel('M-124 590C-60 612 60 612 124 590L126 632C60 654 -60 654 -126 632Z', '#8f0f2c', {}) +
    cel('M-104 340C-150 300 -170 260 -160 236C-130 232 -100 270 -84 336Z', '#fff7f5', { shc: '#e6c6d4', sh: 'M-140 240C-120 270 -100 310 -96 340H-80L-90 280Z' }) + cel('M104 340C150 300 170 260 160 236C130 232 100 270 84 336Z', '#fff7f5', { shc: '#e6c6d4', sh: 'M120 240C110 280 96 310 92 340H110L150 280Z' }) +
    cel('M-60 200C-30 224 30 224 60 200L82 250C40 276 -40 276 -82 250Z', '#fff7f5', { shc: '#e6c6d4', sh: 'M-80 246C-40 266 40 266 80 236V280H-80Z' }) + bow(0, 262, 0, '#8f0f2c', 0.78);
  const puffS = (m: number) => cel(`M${150 * m} 246C${200 * m} 226 ${262 * m} 268 ${264 * m} 330C${264 * m} 380 ${226 * m} 396 ${196 * m} 392C${160 * m} 388 ${146 * m} 330 ${150 * m} 246Z`, red, { sh: `M${230 * m} 260C${240 * m} 320 ${220 * m} 370 ${180 * m} 400H${280 * m}V260Z`, in: stroke(`M${180 * m} 256C${190 * m} 300 ${190 * m} 340 ${186 * m} 390M${214 * m} 256C${228 * m} 300 ${224 * m} 350 ${210 * m} 392`, '#8f0f2c', 3) }) + cel(tube([[206 * m, 380], [204 * m, 402]], [42, 40]), '#fff7f5', { sw: 3 });
  return {
    face: { skin, iris: ['#8f1436', '#f04a68', '#ffd0b8'], lash: '#3f0f24', brow: '#a83a58', tilt: 4, blush: 0.8, eyeH: 1.03 },
    paint, shadow: shadowOf(b, skin),
    accBack: bun(-1) + bun(1),
    hairBack: inner('#94294a'),
    body: armDown(-1, skin, { w: [36, 34, 31, 28, 21], skin, len: 0.94 }) + body + puffS(-1),
    front: armUp(1, skin, skin, apple, { bare: true, hand: [214, 404], mid: puffS(1) }),
    hairFront: cap(paint) + locks(b, paint) + ring('#ffc4d0', 0.7, -106, 136, 46, 4),
    side: loop(-1) + loop(1) + locks([{ r: [-126, -90], t: [-134, 156], w: 19, b: -20, from: 0.36 }, { r: [126, -90], t: [134, 156], w: 19, b: 20, from: 0.36 }], paint),
    acc: bow(-122, -148, -24, '#fff7f5', 0.74) + bow(122, -148, 24, '#fff7f5', 0.74),
    chibi: { kind: 'dress', main: red, sub: '#fff7f5', trim: '#8f0f2c', legs: '#ffffff', shoes: '#8f0f2c', skin, prop: 'apple' },
  };
}
function apple0() {
  return cel('M0 -26C14 -38 40 -30 40 0C40 28 20 44 0 40C-20 44 -40 28 -40 0C-40 -30 -14 -38 0 -26Z', '#e8324e', { line: null }) + fillp('M-28 -6C-26 -18 -18 -22 -12 -20C-20 -12 -22 -4 -22 4Z', '#fff', 'opacity=".9"') + stroke('M0 -26C0 -36 6 -42 12 -44', '#5c3a22', 5);
}

// 8 ───────────────────────── Kaede Tsumugi, masks and paper fortunes
function kaede(): CastArt {
  const paint: HairPaint = { base: '#5d7a4c', tip: '#c9d67a', tipFrom: 0.5, line: '#1e2a1e' };
  const skin = SK.fair;
  const b = fan([-10, -200], [
    [-140, 66, 28, -30], [-112, 18, 32, -28], [-74, -2, 32, -20], [-34, 26, 32, -10], [138, 70, 28, 30], [108, 14, 32, 28], [66, 0, 32, 20], [20, 40, 30, 6],
  ], 0.22);
  const back: Lock[] = [
    { r: [-80, -140], t: [-216, 190], w: 68, b: -10, b2: 34, u: 0.4 }, { r: [80, -140], t: [216, 180], w: 68, b: 10, b2: -34, u: 0.4 },
    { r: [-70, -40], t: [-186, 290], w: 60, b: -30, b2: 26, u: 0.4 }, { r: [70, -40], t: [180, 280], w: 60, b: 30, b2: -26, u: 0.4 },
    { r: [-20, 0], t: [-250, 560], w: 56, b: 20, b2: 60, u: 0.7 },
  ];
  const kimono = '#4b3a63';
  const under = '#2b2433';
  const mask = at(116, -150,
    cel('M-62 -34C-76 -92 -52 -104 -30 -66C-10 -76 18 -76 36 -66C58 -104 80 -92 66 -34C74 4 46 52 4 78C-38 52 -68 4 -62 -34Z', '#fffaf2', { line: '#3a1c24', shc: '#e2cdd2', sh: 'M20 -80C50 -40 50 20 0 84H80V-100Z' }) +
    fillp('M-52 -62C-50 -74 -42 -72 -36 -60C-42 -56 -48 -54 -52 -50Z M56 -62C54 -74 46 -72 40 -60C46 -56 52 -54 56 -50Z', '#d83a3a') +
    stroke('M-40 -14C-28 -26 -14 -20 -10 -8M44 -14C32 -26 18 -20 14 -8', '#3a1c24', 6) + stroke('M-46 -22C-34 -36 -18 -34 -8 -24M50 -22C38 -36 22 -34 12 -24', '#d83a3a', 5) +
    fillp('M-4 40C0 36 8 36 12 40C10 48 6 50 4 50C2 50 -2 48 -4 40Z', '#3a1c24') + stroke('M4 50V58C-4 64 -12 62 -16 56M4 58C12 64 20 62 24 56', '#3a1c24', 3.4) + stroke('M-48 18L-26 22M-46 30L-26 30M56 18L34 22M54 30L34 30', '#d83a3a', 4) + ell(4, -50, 7, 11, '#d83a3a'), 24, 0.95);
  const fan0 = (() => {
    let s = '';
    const N = 9;
    const R = 176;
    const P = (a: number, r: number) => `${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}`;
    const A0 = -1.15;
    const A1 = 1.05;
    let arc = `M${P(A0, 62)}L${P(A0, R)}`;
    arc += `A${R} ${R} 0 0 1 ${P(A1, R)}L${P(A1, 62)}A62 62 0 0 0 ${P(A0, 62)}Z`;
    const g = radial(0, 0, R, [[0.3, '#f6e7b0'], [0.62, '#ffd257'], [1, '#e8742e']]);
    for (let i = 0; i <= N; i++) s += stroke(`M0 0L${P(A0 + ((A1 - A0) * i) / N, 70)}`, '#3a1c24', 7);
    let inS = '';
    for (let i = 0; i < N; i++) inS += fillp(`M0 0L${P(A0 + ((A1 - A0) * i) / N, 200)}L${P(A0 + ((A1 - A0) * (i + 0.5)) / N, 200)}Z`, '#7a2440', 'opacity=".16"');
    inS += flower(-60, -118, 30, '#fff7ec', '#ffd257') + flower(36, -136, 24, '#fff7ec', '#ffd257') + flower(96, -86, 20, '#fff7ec', '#ffd257');
    return g.def + s + cel(arc, g.ref, { line: '#3a1c24', in: inS });
  })();
  const body =
    neck(skin) + cel('M-50 150C-30 172 30 172 50 150L66 236C30 262 -30 262 -66 236Z', under, {}) +
    cel(TORSO_M, kimono, { sh: ['M90 560C120 700 130 860 124 990H200V560Z'], in: Array.from({ length: 34 }, (_, i) => { const x = -180 + (i % 6) * 72 + (Math.floor(i / 6) % 2) * 36; const y = 300 + Math.floor(i / 6) * 128; return at(x, y, stroke('M0 -18L16 0L0 18L-16 0Z', '#6d5890', 4)); }).join('') }) +
    cel('M-74 206C-40 320 20 430 96 560L-40 560C-100 430 -140 330 -150 232Z', kimono, { sh: 'M-74 206C-40 320 20 430 96 560H40C-20 430 -80 320 -104 214Z' }) +
    cel('M74 206C50 300 0 400 -60 560L70 560C120 420 144 330 150 232Z', kimono, { sh: 'M74 206C50 300 0 400 -60 560H-20C30 420 80 310 104 212Z' }) +
    stroke('M-70 206C-36 320 24 430 98 556', '#1e1426', 18) + stroke('M-70 206C-36 320 24 430 98 556', '#d6df8a', 12) + stroke('M70 206C46 300 -4 400 -62 556', '#1e1426', 18) + stroke('M70 206C46 300 -4 400 -62 556', '#d6df8a', 12) +
    cel('M-160 540C-80 566 80 566 160 540L164 640C80 668 -80 668 -164 640Z', '#d8743a', { sh: 'M-164 620C-80 648 80 648 164 612V680H-164Z', in: stroke('M-170 566C-80 592 80 592 170 566M-170 612C-80 640 80 640 170 612', '#ffd257', 5) }) +
    [[-96, 676, -8], [-64, 690, 6], [110, 682, 4]].map(([x, y, r]) => at(x, y, cel('M-13 -40H13V52H-13Z', '#fffaf2', { sw: 2.8, shc: '#e2cdd2', sh: 'M4 -40H13V52H4Z' }) + stroke('M-5 -20H5M-5 -8H5M-5 4H3M-5 16H5', '#d83a3a', 3), r)).join('');
  return {
    face: { skin, iris: ['#8a8a1e', '#dbe04a', '#fdffd0'], lash: '#1e2018', brow: '#3e5236', male: true, tilt: 12, eyeH: 0.72, eyeW: 1, blush: 0.2, browW: 1.1 },
    paint, shadow: shadowOf(b, skin),
    hairBack: locks(back, paint) + inner('#33462c'),
    body: armDown(-1, kimono, { w: [52, 60, 74, 92, 100], male: true, len: 0.7, skin }) + body,
    front: armUp(1, kimono, skin, '', { male: true, wide: 30, hand: [190, 400], behind: at(0, -10, fan0, 16) }),
    hairFront: cap(paint) + locks(b, paint) + ring('#d3e0a0', 0.6, -108, 134, 46, 6),
    side: locks([{ r: [-136, -80], t: [-160, 236], w: 24, b: -20, b2: 20, from: 0.36 }, { r: [136, -80], t: [160, 226], w: 24, b: 20, b2: -20, from: 0.36 }], paint),
    acc: stroke('M-150 -80C-60 -130 60 -150 130 -160', '#1e1426', 9) + stroke('M-150 -80C-60 -130 60 -150 130 -160', '#d83a3a', 5) + mask,
    chibi: { kind: 'robe', main: kimono, sub: under, trim: '#d6df8a', legs: under, shoes: '#d8743a', skin, prop: 'fan' },
  };
}

// 9 ───────────────────────── Toma Ishida, griddle cook
function toma(): CastArt {
  const paint: HairPaint = { base: '#7c4030', tip: '#d98f56', tipFrom: 0.45, line: '#2e1418' };
  const skin = SK.tan;
  const spikes: Lock[] = [
    { r: [-90, -110], t: [-186, 24], w: 54, b: -30, u: 0.3 }, { r: [90, -110], t: [186, 20], w: 54, b: 30, u: 0.3 },
    { r: [-90, -60], t: [-160, 96], w: 46, b: -14, u: 0.3 }, { r: [90, -60], t: [160, 92], w: 46, b: 14, u: 0.3 },
    { r: [-70, -160], t: [150, -286], w: 62, b: 60, b2: 40, u: 0.3 }, { r: [0, -160], t: [210, -226], w: 60, b: 40, b2: 24, u: 0.3 }, { r: [60, -150], t: [222, -150], w: 48, b: 24, u: 0.3 },
  ];
  const b = fan([-40, -170], [[-126, -6, 28, -26], [-92, -40, 30, -20], [126, 8, 30, 34], [92, -34, 32, 30], [-48, -30, 30, -8], [50, -42, 32, 20], [4, -22, 30, 10]], 0.3);
  const tee = '#f0b23c';
  const takoyaki = (x: number, y: number) => cel(`M${x - 34} ${y}A34 34 0 1 1 ${x + 34} ${y}A34 34 0 1 1 ${x - 34} ${y}Z`, '#d98a3c', { line: '#4a2412', sh: `M${x - 34} ${y + 8}C${x} ${y + 24} ${x + 20} ${y + 10} ${x + 34} ${y - 10}V${y + 40}H${x - 34}Z`, in: stroke(`M${x - 30} ${y - 12}C${x - 10} ${y - 2} ${x + 8} ${y - 22} ${x + 30} ${y - 10}`, '#5a2a14', 11) + stroke(`M${x - 24} ${y - 22}L${x - 8} ${y - 6}L${x + 4} ${y - 24}L${x + 18} ${y - 6}`, '#fff2cf', 4.5) + [[-12, 8], [6, 14], [16, 2]].map(([a, c]) => circ(x + a, y + c, 3, '#6aa84a')).join('') });
  const pick = stroke('M4 50L-4 -210', '#4a2412', 9) + stroke('M4 50L-4 -210', '#f0d3a0', 5) + takoyaki(-1, -88) + takoyaki(-3, -154) + stroke('M-46 -196C-60 -214 -34 -226 -46 -246M42 -200C30 -218 54 -230 42 -252', '#fff', 6, 'opacity=".65"');
  const body =
    armDown(-1, skin, { w: [44, 42, 38, 36, 25], skin, male: true, len: 0.96 }) + neck(skin) +
    cel(TORSO_M, tee, { sh: ['M90 400C130 520 140 760 130 990H200V400Z', 'M-190 440C-120 480 -40 470 0 440C-60 520 -130 530 -180 520Z'] }) +
    cel('M-70 206C-40 256 40 256 70 206L92 214C50 286 -50 286 -92 214Z', '#fff', { sw: 3 }) +
    cel('M-178 600C-80 626 80 626 178 600L186 980H-186Z', '#2c3a5c', { sh: ['M60 612C80 740 84 860 80 990H200V600Z'], in: at(0, 780, cel('M-58 0C-58 -46 58 -46 58 0C58 26 46 34 40 52C34 30 26 34 22 54C16 32 8 34 2 56C-4 34 -12 32 -18 54C-24 34 -32 30 -38 52C-46 34 -58 26 -58 0Z', '#fff2cf', { line: null }) + circ(-20, -4, 7, '#2c3a5c') + circ(20, -4, 7, '#2c3a5c') + ell(0, 14, 8, 6, '#e8482e')) + stroke('M-190 930H190', '#fff2cf', 8) }) +
    cel('M-178 580C-80 606 80 606 178 580L180 622C80 648 -80 648 -180 622Z', '#fff2cf', { sh: 'M-180 612C-80 636 80 636 180 600V660H-180Z' }) + cel('M-100 604C-140 640 -146 690 -132 726L-104 716C-108 680 -96 650 -76 624Z', '#fff2cf', {}) +
    at(84, 380, takoyaki(0, 0));
  const slv = (m: number) => cel(`M${168 * m} 240C${222 * m} 236 ${268 * m} 280 ${280 * m} 340C${284 * m} 380 ${280 * m} 410 ${274 * m} 426C${240 * m} 446 ${206 * m} 446 ${186 * m} 436C${176 * m} 370 ${166 * m} 300 ${168 * m} 240Z`, tee, { sh: `M${240 * m} 260C${256 * m} 330 ${252 * m} 400 ${236 * m} 450H${300 * m}V260Z`, in: stroke(`M${186 * m} 414C${220 * m} 424 ${250 * m} 420 ${284 * m} 402`, '#fff', 8) });
  const band = cel('M-160 -86C-110 -136 110 -136 160 -86L156 -44C104 -92 -104 -92 -156 -44Z', '#34508c', { sh: 'M-160 -56C-104 -104 104 -104 160 -56V-30H-160Z', in: [[-132, -84], [-108, -66], [-96, -100], [-70, -84], [-52, -110], [-26, -92], [0, -114], [26, -92], [52, -110], [70, -84], [96, -100], [108, -66], [132, -84]].map(([x, y]) => circ(x, y, 5, '#e9f0ff')).join('') }) + cel('M142 -72C176 -96 208 -92 224 -76C206 -66 184 -58 154 -56Z', '#34508c', { sw: 3 }) + cel('M146 -62C176 -54 200 -34 206 -8C184 -20 164 -36 146 -46Z', '#34508c', { sw: 3 });
  return {
    face: { skin, iris: ['#8a3a1a', '#d9782e', '#ffe08a'], lash: '#331a14', brow: '#5a2a20', male: true, tilt: 5, eyeH: 0.84, eyeW: 1, blush: 0.4, browW: 2, fang: true },
    paint, shadow: shadowOf(b, skin),
    hairBack: locks(spikes, paint) + inner('#4a221e', 130), body: body + slv(-1),
    front: armUp(1, skin, skin, pick, { male: true, bare: true, hand: [222, 390], mid: slv(1) }),
    hairFront: cap(paint) + locks(b, paint) + locks([{ r: [-110, -170], t: [70, -276], w: 40, b: 46, b2: 34 }, { r: [-30, -196], t: [150, -250], w: 36, b: 30, b2: 24 }], paint) + ring('#ffc890', 0.55, -126, 122, 40, 8),
    side: locks([{ r: [-140, -60], t: [-146, 84], w: 18, b: -12, from: 0.3 }, { r: [140, -60], t: [146, 84], w: 18, b: 12, from: 0.3 }], paint),
    acc: band,
    chibi: { kind: 'apron', main: tee, sub: '#2c3a5c', trim: '#fff2cf', legs: '#3a3440', shoes: '#fff', skin, prop: 'pick' },
  };
}

// 10 ──────────────────────── Hina Yamabuki, marble-soda courier
function hina(): CastArt {
  const paint: HairPaint = { base: '#f5cf4a', tip: '#fff2a8', tipFrom: 0.45, line: '#6b431a' };
  const skin = SK.warm;
  const b = fan([36, -190], [
    [-130, 30, 30, -30], [-100, -4, 32, -26], [-60, 10, 34, -20], [-18, 0, 32, -10], [132, 30, 30, 30], [100, -6, 32, 26], [62, 12, 30, 14],
  ], 0.24);
  const bob: Lock[] = [
    { r: [-80, -120], t: [-206, 128], w: 78, b: -10, b2: 34, u: 0.5 }, { r: [80, -120], t: [206, 120], w: 78, b: 10, b2: -34, u: 0.5 },
    { r: [-60, -50], t: [-168, 186], w: 66, b: -30, b2: 24 }, { r: [60, -50], t: [168, 180], w: 66, b: 30, b2: -24 }, { r: [0, -20], t: [-40, 210], w: 74, b: 0 }, { r: [0, -20], t: [50, 206], w: 74, b: 0 },
  ];
  const jk = '#3fae74';
  const bottle = (() => {
    const g = grad(-34, 0, 34, 0, [[0, '#8fdcff'], [0.35, '#e8fbff'], [1, '#4aa8e0']]);
    return g.def + cel('M-16 -218H16V-190C18 -170 36 -160 36 -130V-6C36 12 -36 12 -36 -6V-130C-36 -160 -18 -170 -16 -190Z', g.ref, { line: '#1a4a78', in: fillp('M-40 -110H40V20H-40Z', '#bff0ff', 'opacity=".6"') + `<rect x="-40" y="-90" width="80" height="56" fill="#fff"/>` + at(0, -62, star(0, 0, 20, '#ff6a8a', 5, 0.5)) + stroke('M-22 -150V-110', '#fff', 8, 'opacity=".9"') }) + circ(0, -176, 12, '#ff9ad0', 'stroke="#1a4a78" stroke-width="3"') + circ(-4, -180, 3.4, '#fff') + cel('M-20 -236H20V-214H-20Z', '#ff6a8a', { sw: 3 }) + [[-54, -196, 8], [50, -214, 6], [60, -172, 9], [-60, -150, 5]].map(([x, y, r]) => circ(x, y, r, '#dff7ff', 'stroke="#4aa8e0" stroke-width="2.4"')).join('');
  })();
  const body =
    armDown(-1, jk, { w: [52, 56, 56, 58, 46], skin, len: 0.86, cuff: '#fff' }) + neck(skin) +
    cel(TOP_F, '#ffffff', { shc: '#d6c8d8', sh: 'M-170 440C-110 484 -50 474 0 444C50 474 110 484 170 440L140 560H-140Z', in: at(0, 400, star(0, 0, 44, '#f5cf4a', 12, 0.72) + circ(0, 0, 26, '#fff6cf') + [0, 60, 120, 180, 240, 300].map((r) => fillp('M-7 -6L0 -24L7 -6Z', '#f5cf4a', `transform="rotate(${r})"`)).join('')) }) +
    cel('M-124 640C-60 660 60 660 124 640C150 700 172 780 178 880L20 890L0 800L-20 890L-178 880C-172 780 -150 700 -124 640Z', '#4a5a8a', { sh: ['M60 650C80 740 84 820 78 890H190V640Z'], in: stroke('M-190 862H190', '#8fa3d8', 8) }) + cel('M-164 884C-166 920 -168 950 -168 980H-34C-30 950 -28 920 -26 890Z', skin, { sh: 'M-80 880C-76 920 -78 950 -80 990H-20V880Z' }) + cel('M164 884C166 920 168 950 168 980H34C30 950 28 920 26 890Z', skin, { sh: 'M110 880C114 920 112 950 110 990H180V880Z' }) +
    cel('M-124 624C-60 646 60 646 124 624L128 660C60 680 -60 680 -128 660Z', '#6b431a', {}) ;
  const side = (m: number) => cel(`M${64 * m} 214C${120 * m} 226 ${190 * m} 236 ${216 * m} 276C${226 * m} 350 ${212 * m} 420 ${206 * m} 500C${210 * m} 600 ${220 * m} 680 ${222 * m} 740C${180 * m} 760 ${120 * m} 760 ${88 * m} 746C${96 * m} 560 ${100 * m} 380 ${64 * m} 214Z`, jk, {
    sh: [`M${64 * m} 214C${100 * m} 380 ${96 * m} 560 ${88 * m} 756H${116 * m}C${126 * m} 560 ${124 * m} 380 ${92 * m} 220Z`, `M${170 * m} 500C${190 * m} 600 ${190 * m} 690 ${184 * m} 760H${230 * m}V440Z`],
    in: fillp(`M${40 * m} 330L${240 * m} 300V348L${40 * m} 378Z`, '#fff') + fillp(`M${40 * m} 392L${240 * m} 362V378L${40 * m} 408Z`, '#ffd84f') + stroke(`M${120 * m} 600L${180 * m} 590`, '#1f6a44', 6),
  }) + stroke(`M${64 * m} 214C${100 * m} 380 ${96 * m} 560 ${88 * m} 746`, '#ffffff', 6, 'stroke-dasharray="7 6"');
  const hood = cel('M-70 200C-130 196 -170 226 -150 262C-120 290 -90 262 -56 250C-20 270 20 270 56 250C90 262 120 290 150 262C170 226 130 196 70 200C40 236 -40 236 -70 200Z', jk, { sh: 'M-150 250C-120 266 -90 244 -56 236C-20 254 20 254 56 236C90 244 120 266 150 244V300H-150Z' }) + stroke('M-40 254V330M40 254V322', '#fff', 7) + circ(-40, 336, 7, '#ffd84f', 'stroke="#1c3a2a" stroke-width="2.6"') + circ(40, 328, 7, '#ffd84f', 'stroke="#1c3a2a" stroke-width="2.6"');
  const capHat =
    cel('M-156 -92C-172 -220 -80 -276 6 -276C100 -276 170 -214 156 -92C104 -140 -104 -140 -156 -92Z', '#ff6a8a', { sh: ['M50 -280C120 -240 130 -160 110 -110L170 -80V-280Z'], in: stroke('M0 -280V-120M-84 -262C-110 -210 -110 -160 -96 -116M84 -262C110 -210 110 -160 96 -116', '#b83a5c', 4) + fillp('M-60 -210C-40 -240 40 -240 60 -210C70 -170 40 -140 0 -138C-40 -140 -70 -170 -60 -210Z', '#fff') + at(0, -190, star(0, 0, 36, '#f5cf4a', 12, 0.72) + circ(0, 0, 20, '#fff6cf')) }) +
    cel('M-160 -100C-110 -146 110 -146 160 -100C186 -84 180 -62 160 -60C100 -108 -100 -108 -160 -60C-180 -62 -186 -84 -160 -100Z', '#d8436a', { hi: 'M-150 -98C-100 -136 100 -136 150 -98C100 -122 -100 -122 -150 -98Z', hic: '#ff9db4' }) + circ(6, -276, 11, '#fff', 'stroke="#5c1230" stroke-width="3"');
  return {
    face: { skin, iris: ['#1f7a4a', '#52d08a', '#eaffb0'], lash: '#4a2a14', brow: '#b88424', tilt: 0, blush: 0.6, freckles: true, eyeH: 1.02, browW: 1.2 },
    paint, shadow: shadowOf(b, skin),
    hairBack: locks(bob, paint) + inner('#b98a2c', 210),
    body: body + side(-1) + side(1) + hood,
    front: armUp(1, jk, skin, '', { wide: 10, cuff: '#fff', hand: [206, 396], behind: at(0, 30, bottle, 8) }),
    hairFront: cap(paint) + locks(b, paint) + ring('#fffbe0', 0.7, -84, 136, 46, 5),
    side: locks([{ r: [-132, -80], t: [-160, 150], w: 26, b: -26, b2: 14, from: 0.36 }, { r: [132, -80], t: [160, 144], w: 26, b: 26, b2: -14, from: 0.36 }], paint),
    acc: capHat,
    chibi: { kind: 'jacket', main: jk, sub: '#ffffff', trim: '#ffd84f', legs: '#4a5a8a', shoes: '#ff6a8a', skin, prop: 'soda' },
  };
}

export const CAST_BUILD: Record<string, () => CastArt> = { kohaku, sorane, arare, malli, rin, jun, suzu, kaede, toma, hina };
