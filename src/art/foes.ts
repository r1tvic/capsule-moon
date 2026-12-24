import { at, cel, circ, dark, ell, fillp, grad, light, mirror, nid, radial, star, stroke, tube } from './parts';
import { svg } from './draw';

// "The Hush": quiet things that eat sound and lamplight. 600 x 600, feet near y=560.
const INK = '#17121f';
const glowEye = (x: number, y: number, rx: number, ry: number, c: string) => {
  const g = radial(x, y, Math.max(rx, ry) * 2.6, [[0, c, 0.8], [1, c, 0]]);
  return g.def + circ(x, y, Math.max(rx, ry) * 2.6, g.ref) + ell(x, y, rx, ry, c) + ell(x, y + ry * 0.2, rx * 0.5, ry * 0.55, '#fff');
};
const bodyGrad = (a: string, b: string, y0 = 120, y1 = 560) => grad(0, y0, 0, y1, [[0, a], [0.6, b], [1, b, 0.55]]);

function mumble(tint = '#6a5a8c', eye = '#ffe9a0') {
  const g = bodyGrad(light(tint, 0.12), dark(tint, 0.42), 170, 540);
  const d = 'M300 150C360 150 372 196 410 240C470 306 486 400 470 470C462 512 440 540 416 516C396 496 384 540 356 548C330 554 322 516 300 516C278 516 270 554 244 548C216 540 204 496 184 516C160 540 138 512 130 470C114 400 130 306 190 240C228 196 240 150 300 150Z';
  return g.def + cel(d, g.ref, { line: INK, sw: 5, in: fillp('M420 230C480 330 480 450 440 560H560V200Z', INK, 'opacity=".28"') + ell(230, 270, 30, 46, light(tint, 0.5), 'opacity=".5" transform="rotate(24 230 270)"') }) +
    glowEye(244, 356, 19, 27, eye) + glowEye(356, 356, 19, 27, eye) +
    stroke('M232 424C266 446 334 446 368 424', INK, 15) + stroke('M232 424C266 446 334 446 368 424', '#d8cfe6', 8, 'stroke-dasharray="3 10"') + cel('M362 414L384 420L378 452L358 446Z', '#ffcf5c', { sw: 3.4, line: INK }) +
    cel('M292 152C286 116 300 96 326 92C318 110 322 130 314 152Z', dark(tint, 0.2), { line: INK, sw: 4.4 });
}
function mothlamp(tint = '#c9774a') {
  const wing = (m: number) => {
    const w = `M300 300C${300 + 60 * m} 180 ${300 + 190 * m} 110 ${300 + 250 * m} 150C${300 + 286 * m} 200 ${300 + 240 * m} 300 ${300 + 180 * m} 330C${300 + 230 * m} 360 ${300 + 220 * m} 440 ${300 + 170 * m} 460C${300 + 110 * m} 470 ${300 + 50 * m} 400 300 340Z`;
    const g = radial(300 + 170 * m, 230, 220, [[0, light(tint, 0.35)], [0.6, tint], [1, dark(tint, 0.4)]]);
    return g.def + cel(w, g.ref, { line: INK, sw: 5, in: circ(300 + 176 * m, 224, 50, INK) + circ(300 + 176 * m, 224, 37, '#ffe08a') + circ(300 + 176 * m, 224, 19, '#e0523a') + circ(300 + 166 * m, 212, 8, '#fff') + circ(300 + 150 * m, 402, 24, INK) + circ(300 + 150 * m, 402, 15, '#ffe08a') + [0, 1, 2, 3].map((i) => stroke(`M300 320L${300 + (90 + i * 50) * m} ${130 + i * 90}`, dark(tint, 0.35), 3)).join('') });
  };
  const g = radial(300, 400, 80, [[0, '#fff7c8'], [0.6, '#ffc24a'], [1, '#c4622a']]);
  const gl = radial(300, 400, 150, [[0, '#ffd76a', 0.6], [1, '#ffd76a', 0]]);
  return wing(-1) + wing(1) + gl.def + circ(300, 400, 150, gl.ref) + g.def +
    stroke('M282 226C270 176 236 160 214 166M318 226C330 176 364 160 386 166', INK, 6) + circ(212, 167, 8, INK) + circ(388, 167, 8, INK) +
    cel('M252 268C252 220 348 220 348 268C356 300 344 330 300 334C256 330 244 300 252 268Z', '#efe3da', { line: INK, sw: 5, shc: '#cdb5b8', sh: 'M320 226C340 260 330 310 300 336H360V226Z' }) + ell(276, 280, 13, 19, INK) + ell(324, 280, 13, 19, INK) + circ(272, 273, 4.5, '#fff') + circ(320, 273, 4.5, '#fff') +
    cel('M262 336H338L350 356H250Z', '#4a3444', { line: INK, sw: 4.4 }) + cel('M254 356H346C364 400 350 450 330 462H270C250 450 236 400 254 356Z', g.ref, { line: INK, sw: 5, in: stroke('M300 350V470M270 350C262 390 266 430 280 466M330 350C338 390 334 430 320 466', '#8a4a24', 4) }) + cel('M266 460H334L322 482H278Z', '#4a3444', { line: INK, sw: 4.4 });
}
function muffle(tint = '#8f6f86') {
  const g = bodyGrad(light(tint, 0.2), dark(tint, 0.36), 130, 540);
  const d = 'M300 130C420 126 500 200 508 320C514 420 500 500 456 540H144C100 500 86 420 92 320C100 200 180 126 300 130Z';
  const arm = (m: number) => cel(tube([[300 + 200 * m, 330], [300 + 246 * m, 400], [300 + 232 * m, 480]], [40, 44, 46], true), dark(tint, 0.16), { line: INK, sw: 5 });
  return arm(-1) + arm(1) + g.def + cel(d, g.ref, { line: INK, sw: 5, in: fillp('M430 150C500 260 500 440 440 560H560V120Z', INK, 'opacity=".25"') + ell(300, 440, 120, 90, light(tint, 0.34), 'opacity=".45"') + [[-70, 420], [0, 450], [70, 420], [-34, 490], [40, 492]].map(([x, y]) => stroke(`M${300 + x - 10} ${y}L${300 + x + 10} ${y + 6}`, dark(tint, 0.3), 5)).join('') }) +
    stroke('M118 268C130 60 470 60 482 268', INK, 24) + stroke('M118 268C130 60 470 60 482 268', '#e25a5a', 15) +
    [-1, 1].map((m) => cel(`M${300 + 158 * m} 214C${300 + 214 * m} 200 ${300 + 240 * m} 250 ${300 + 234 * m} 300C${300 + 228 * m} 350 ${300 + 190 * m} 366 ${300 + 160 * m} 350Z`, '#f2d9c8', { line: INK, sw: 5, shc: '#cfa9a8', sh: `M${300 + 200 * m} 200V370H${300 + 260 * m}V200Z` })).join('') +
    stroke('M206 292C220 306 244 306 258 292M342 292C356 306 380 306 394 292', INK, 9) + ell(300, 336, 13, 10, INK) + stroke('M300 346V366C286 376 270 372 262 362M300 366C314 376 330 372 338 362', INK, 6) + `<text x="452" y="150" font-family="Arial Black, sans-serif" font-size="46" font-weight="900" fill="#dfe8f5" stroke="${INK}" stroke-width="7" paint-order="stroke">z</text><text x="492" y="112" font-family="Arial Black, sans-serif" font-size="32" font-weight="900" fill="#dfe8f5" stroke="${INK}" stroke-width="6" paint-order="stroke">z</text>`;
}
function shush(tint = '#7a2f52') {
  const g = bodyGrad(light(tint, 0.06), dark(tint, 0.5), 60, 570);
  const cloak = 'M300 40C376 44 410 110 414 184C470 240 492 400 510 560C480 548 470 576 440 560C410 546 400 576 368 562C340 548 326 578 300 562C274 578 260 548 232 562C200 576 190 546 160 560C130 576 120 548 90 560C108 400 130 240 186 184C190 110 224 44 300 40Z';
  return g.def + cel(cloak, g.ref, { line: INK, sw: 5, in: fillp('M380 190C430 320 440 460 430 580H540V160Z', INK, 'opacity=".32"') + stroke('M220 240C200 360 190 460 186 580M300 330V580M380 240C400 360 410 460 414 580', INK, 4, 'opacity=".6"') }) +
    // a night librarian: silver bun, lace collar, half-moon spectacles
    cel('M300 -2C340 -4 356 30 344 58C330 78 270 78 256 58C244 30 260 -4 300 -2Z', '#b9aecb', { line: INK, sw: 5, sh: 'M316 -6C350 10 350 60 320 80H380V-10Z', in: stroke('M266 26C284 10 316 10 334 26M270 48C286 36 314 36 330 48', '#7d7396', 4) }) + stroke('M250 20L352 52', '#ffcf5c', 6) +
    cel('M300 54C372 54 396 112 388 172C380 240 344 284 300 286C256 284 220 240 212 172C204 112 228 54 300 54Z', '#b9aecb', { line: INK, sw: 5, in: stroke('M232 100C256 74 344 74 368 100M222 140C240 100 260 90 290 84M378 140C360 100 340 90 310 84', '#7d7396', 4) }) +
    cel('M300 112C346 112 366 146 360 188C352 240 328 272 300 274C272 272 248 240 240 188C234 146 254 112 300 112Z', '#e6d3da', { line: INK, sw: 4.4, shc: '#bf9fb2', sh: 'M322 104C350 146 344 224 308 280H372V100Z' }) +
    stroke('M254 168C264 176 278 176 288 168M312 168C322 176 336 176 346 168', INK, 6) + stroke('M252 146L286 152M348 146L314 152', INK, 5) +
    stroke('M248 188H290C290 214 250 214 248 188ZM310 188H352C350 214 310 214 310 188ZM290 190C296 186 304 186 310 190', '#ffcf5c', 5) + stroke('M248 190C228 206 226 260 236 300M352 190C372 206 374 260 364 300', '#ffcf5c', 3) + stroke('M284 246H316', INK, 5) +
    cel('M214 290C240 274 360 274 386 290C400 306 396 326 380 330C366 344 350 330 338 340C322 352 312 336 300 344C288 336 278 352 262 340C250 330 234 344 220 330C204 326 200 306 214 290Z', '#f3e9ee', { line: INK, sw: 4.4, shc: '#c7aebc', sh: 'M330 280L400 340V280Z' }) +
    cel(tube([[452, 400], [400, 360], [340, 330]], [30, 26, 20], true), dark(tint, 0.24), { line: INK, sw: 5 }) +
    cel('M352 344C330 350 306 340 298 322L294 214C294 200 310 200 311 214L314 296C330 296 350 312 356 326Z', '#f3e9ee', { line: INK, sw: 4.4 }) + stroke('M316 312L334 318M314 326L330 332', INK, 3.4) +
    [[150, 300, 9], [120, 420, 6], [470, 330, 7], [206, 120, 5]].map(([x, y, r]) => star(x, y, r * 2, '#ff9ab8')).join('');
}
function longquiet() {
  // Boss, 1000 x 700
  const g = grad(0, 60, 0, 660, [[0, '#5a4a86'], [0.45, '#2f2650'], [1, '#171128']]);
  const d = 'M96 380C90 220 250 110 470 104C690 98 830 200 872 330C900 300 940 250 984 236C986 290 960 330 936 356C968 380 988 420 980 470C930 460 890 430 868 400C820 540 660 620 470 616C250 612 104 530 96 380Z';
  const id = nid('w');
  const lights: [number, number, number, string][] = [[360, 470, 20, '#ffcf6a'], [440, 510, 14, '#ff8a6a'], [520, 460, 24, '#ffe9a0'], [600, 510, 16, '#ff9ad0'], [680, 450, 18, '#ffcf6a'], [300, 430, 12, '#9ad8ff'], [560, 556, 12, '#fff2c0'], [470, 420, 10, '#fff']];
  let l = '';
  for (const [x, y, r, c] of lights) { const q = radial(x, y, r * 3.4, [[0, c, 0.75], [1, c, 0]]); l += q.def + circ(x, y, r * 3.4, q.ref) + circ(x, y, r, c) + circ(x - r * 0.3, y - r * 0.3, r * 0.36, '#fff'); }
  const lg = radial(120, 60, 110, [[0, '#fff3b8', 0.95], [0.3, '#ffcf5c', 0.6], [1, '#ff9a3c', 0]]);
  const stitches = Array.from({ length: 13 }, (_, i) => { const x = 108 + i * 31; const y = 424 + Math.sin(i / 3.6) * 34 + i * 3; return stroke(`M${x} ${y - 15}L${x + 7} ${y + 17}`, '#d8cfe6', 6); }).join('');
  return svgDefs(id, d) + stroke('M330 124C300 30 200 -4 130 32', INK, 18) + stroke('M330 124C300 30 200 -4 130 32', '#5a4a86', 10) + lg.def + circ(120, 60, 110, lg.ref) + cel('M92 40H148L158 92C150 112 90 112 82 92Z', '#ffd873', { line: INK, sw: 5, in: stroke('M108 40L104 108M132 40L136 108', '#b8662c', 4) }) + cel('M98 26H142V42H98Z', '#4a3444', { line: INK, sw: 4 }) +
    g.def + cel(d, g.ref, { line: INK, sw: 6, in: fillp('M90 430C200 520 500 560 880 380V680H90Z', '#0f0a1c', 'opacity=".45"') + [[250, 220, 60], [420, 170, 44], [610, 190, 56], [740, 260, 34]].map(([x, y, r]) => ell(x, y, r, r * 0.42, '#8a78b8', 'opacity=".38"')).join('') }) +
    `<ellipse cx="500" cy="480" rx="270" ry="112" fill="#0d0818" opacity=".55"/>` + l +
    cel('M560 560C600 640 690 690 760 676C740 630 700 570 660 540Z', '#2f2650', { line: INK, sw: 5 }) + cel('M400 596C410 660 460 696 520 690C520 650 500 610 480 590Z', '#231b40', { line: INK, sw: 5 }) +
    stroke('M100 420C180 470 260 430 330 440C400 452 450 440 490 470', INK, 20) + stitches +
    circ(262, 330, 46, INK) + ell(262, 330, 36, 38, '#f3ecff') + circ(252, 336, 21, '#4a2f8a') + circ(250, 334, 12, INK) + circ(244, 324, 7, '#fff') + stroke('M206 296C236 270 292 270 322 304', INK, 14);
}
const svgDefs = (_: string, __: string) => '';

export const FOE_ART: Record<string, { w: number; h: number; draw: () => string }> = {
  mumble: { w: 600, h: 600, draw: () => mumble() },
  mumbleRed: { w: 600, h: 600, draw: () => mumble('#a8485a', '#fff0b8') },
  mumbleGreen: { w: 600, h: 600, draw: () => mumble('#5a8a62', '#f0ffb0') },
  mothlamp: { w: 600, h: 600, draw: () => mothlamp() },
  mothPink: { w: 600, h: 600, draw: () => mothlamp('#b84a86') },
  muffle: { w: 600, h: 600, draw: () => muffle() },
  shush: { w: 600, h: 600, draw: () => shush() },
  longquiet: { w: 1000, h: 700, draw: () => longquiet() },
};
export const foeSvg = (id: string, k = 1) => { const f = FOE_ART[id]; return svg(f.w * k, f.h * k, f.draw(), `0 0 ${f.w} ${f.h}`); };
export { at, mirror };
