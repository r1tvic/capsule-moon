import { useGame } from '../game/store';

// Everything you hear is synthesised here: a small step sequencer with four
// original loops, plus one-shot sound effects.
let ac: AudioContext | null = null;
let master: GainNode;
let mus: GainNode;
let sfx: GainNode;
let rev: ConvolverNode;
let noise: AudioBuffer;
let duck: GainNode;

const f = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export function wake() {
  if (ac) { if (ac.state === 'suspended') void ac.resume(); return; }
  const A = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!A) return;
  ac = new A();
  master = ac.createGain();
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 4;
  master.connect(comp).connect(ac.destination);
  mus = ac.createGain();
  duck = ac.createGain();
  sfx = ac.createGain();
  rev = ac.createConvolver();
  const len = ac.sampleRate * 1.9;
  const ir = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8); }
  rev.buffer = ir;
  const rg = ac.createGain();
  rg.gain.value = 0.3;
  rev.connect(rg).connect(master);
  mus.connect(duck).connect(master);
  sfx.connect(master);
  const sr = ac.createGain(); sr.gain.value = 0.35; sfx.connect(sr).connect(rev);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  volumes();
  useGame.subscribe(volumes);
  setInterval(tick, 40);
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) void ac.suspend(); else void ac.resume(); });
}
function volumes() {
  if (!ac) return;
  const o = useGame.getState().opt;
  mus.gain.setTargetAtTime(o.music * 0.6, ac.currentTime, 0.1);
  sfx.gain.setTargetAtTime(o.sfx * 0.8, ac.currentTime, 0.05);
}

interface V { type?: OscillatorType; a?: number; d?: number; g?: number; cut?: number; q?: number; det?: number; send?: number; pan?: number; to?: AudioNode; slide?: number; vib?: number }
function note(m: number, t: number, len: number, v: V = {}) {
  if (!ac) return;
  const g = ac.createGain();
  const peak = v.g ?? 0.1;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + (v.a ?? 0.008));
  g.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * 0.4), t + (v.a ?? 0.008) + len * 0.5);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len + (v.d ?? 0.08));
  const lp = ac.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(v.cut ?? 6000, t);
  if (v.q) { lp.Q.value = v.q; lp.frequency.exponentialRampToValueAtTime(Math.max(120, (v.cut ?? 6000) * 0.3), t + len); }
  let out: AudioNode = lp;
  if (v.pan) { const p = ac.createStereoPanner(); p.pan.value = v.pan; lp.connect(p); out = p; }
  out.connect(g);
  g.connect(v.to ?? mus);
  if (v.send) { const s = ac.createGain(); s.gain.value = v.send; g.connect(s).connect(rev); }
  for (const d of v.det ? [-v.det, v.det] : [0]) {
    const o = ac.createOscillator();
    o.type = v.type ?? 'triangle';
    o.frequency.setValueAtTime(f(m), t);
    if (v.slide) o.frequency.exponentialRampToValueAtTime(f(m + v.slide), t + len);
    if (v.vib) { const l = ac.createOscillator(); const lg = ac.createGain(); l.frequency.value = 5.4; lg.gain.value = f(m) * 0.006 * v.vib; l.connect(lg).connect(o.frequency); l.start(t + 0.12); l.stop(t + len + 0.2); }
    o.detune.value = d;
    o.connect(lp);
    o.start(t);
    o.stop(t + len + (v.d ?? 0.08) + 0.05);
  }
}
function hiss(t: number, len: number, g0: number, type: BiquadFilterType, fr: number, o: { to?: AudioNode; q?: number; sweep?: number; send?: number } = {}) {
  if (!ac) return;
  const s = ac.createBufferSource();
  s.buffer = noise;
  s.loop = true;
  const b = ac.createBiquadFilter();
  b.type = type;
  b.frequency.setValueAtTime(fr, t);
  if (o.sweep) b.frequency.exponentialRampToValueAtTime(o.sweep, t + len);
  b.Q.value = o.q ?? 0.7;
  const g = ac.createGain();
  g.gain.setValueAtTime(g0, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(b).connect(g).connect(o.to ?? mus);
  if (o.send) { const q = ac.createGain(); q.gain.value = o.send; g.connect(q).connect(rev); }
  s.start(t, Math.random() * 0.5);
  s.stop(t + len + 0.02);
}
function kick(t: number, g = 0.5, to?: AudioNode) {
  if (!ac) return;
  const o = ac.createOscillator();
  const q = ac.createGain();
  o.frequency.setValueAtTime(140, t);
  o.frequency.exponentialRampToValueAtTime(44, t + 0.12);
  q.gain.setValueAtTime(g, t);
  q.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
  o.connect(q).connect(to ?? mus);
  o.start(t);
  o.stop(t + 0.26);
}

// ---------- songs ----------
interface Song { bpm: number; swing: number; chords: number[][]; bass: number[]; lead: (number | null)[]; drums: { k: string; s: string; h: string }; mood: 'soft' | 'drive' | 'tense' }
const _ = null;
const SONGS: Record<string, Song> = {
  // Warm, late, a little sleepy: Fmaj9 Em7 Dm9 Cmaj7 / Bbmaj7 Am7 Gm9 C13
  market: { bpm: 86, swing: 0.14, mood: 'soft',
    chords: [[53, 60, 64, 67, 69], [52, 59, 62, 67], [50, 57, 60, 64, 65], [48, 59, 64, 67], [46, 57, 62, 65], [45, 55, 60, 64], [43, 58, 62, 65, 69], [48, 58, 64, 69]],
    bass: [41, 40, 38, 36, 34, 33, 31, 36],
    lead: [72, _, _, 76, _, 74, _, 72, 71, _, _, 67, _, _, _, _, 69, _, 72, _, 77, _, 76, _, 74, _, _, _, 71, _, 67, _, 65, _, 69, _, 74, _, 72, _, 72, _, _, 69, _, 67, _, _, 70, _, 74, _, 77, _, 81, 79, _, _, 76, _, 74, _, _, _],
    drums: { k: 'x......x..x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.xxx.' } },
  // Open air, a bit of a skip: Am9 Fmaj7 C G / Am9 Fmaj7 Dm9 E7
  roofs: { bpm: 112, swing: 0.1, mood: 'soft',
    chords: [[57, 64, 67, 71, 72], [53, 60, 64, 69], [48, 60, 64, 67, 71], [55, 59, 62, 69], [57, 64, 67, 71, 72], [53, 60, 64, 69], [50, 60, 65, 69, 76], [52, 59, 62, 68]],
    bass: [33, 29, 36, 31, 33, 29, 38, 28],
    lead: [76, _, _, 79, _, 76, _, 74, 72, _, _, _, 69, _, 72, _, 74, _, 76, _, 67, _, _, _, 71, _, 74, _, _, 71, _, _, 76, _, _, 79, _, 81, _, 83, 84, _, _, 81, _, 79, _, 76, 77, _, 76, _, 74, _, 72, _, 71, _, _, 74, _, 76, _, _],
    drums: { k: 'x.....x.x.......', s: '....x.......x..x', h: 'x.xxx.x.x.xxx.x.' } },
  // Bright and running: Dm Bb F C / Dm Bb Gm A
  battle: { bpm: 152, swing: 0, mood: 'drive',
    chords: [[62, 65, 69], [58, 62, 65], [57, 60, 65], [60, 64, 67], [62, 65, 69], [58, 62, 65], [58, 62, 67], [57, 61, 64]],
    bass: [38, 34, 41, 36, 38, 34, 31, 33],
    lead: [74, _, 77, _, 81, _, 79, 77, 74, _, _, 70, _, 72, 74, _, 72, _, 69, _, 77, _, 76, 77, 79, _, _, 76, _, 72, _, _, 74, _, 77, _, 82, _, 81, 79, 77, _, 74, _, 70, _, 74, _, 79, _, 77, _, 74, _, 70, 74, 76, _, 73, _, 69, _, 73, 76],
    drums: { k: 'x...x...x...x.x.', s: '....x.......x..x', h: 'x.xxx.xxx.xxx.xx' } },
  // Heavy steps: Cm Ab Fm G
  boss: { bpm: 136, swing: 0, mood: 'drive',
    chords: [[60, 63, 67], [60, 63, 68], [60, 65, 68], [59, 62, 67], [60, 63, 67], [58, 62, 65], [56, 60, 63], [55, 59, 65]],
    bass: [36, 32, 29, 31, 36, 34, 32, 31],
    lead: [72, _, _, 75, _, _, 79, _, 80, _, 79, _, 75, _, _, _, 77, _, _, 80, _, _, 84, _, 83, _, 79, _, 74, _, _, _, 72, 75, 79, _, 84, _, 82, _, 82, _, 80, _, 77, _, 74, _, 75, _, 80, _, 79, _, 75, _, 74, _, 77, _, 79, 83, _, _],
    drums: { k: 'x..x..x.x..x..x.', s: '....x.......x...', h: '..x...x...x...xx' } },
  // Held breath, for the machine
  crank: { bpm: 100, swing: 0, mood: 'tense', chords: [[57, 64, 69, 71], [53, 60, 67, 69], [50, 57, 64, 65], [52, 59, 64, 68]], bass: [33, 29, 26, 28], lead: [81, _, 76, _, 83, _, 76, _, 84, _, 76, _, 83, _, 76, _], drums: { k: 'x.......x.......', s: '................', h: '....x.......x...' } },
};
let cur: string | null = null;
let step = 0;
let nextT = 0;
export function music(id: string | null) {
  if (cur === id) return;
  cur = id;
  step = 0;
  if (ac) { nextT = ac.currentTime + 0.12; duck.gain.cancelScheduledValues(ac.currentTime); duck.gain.setValueAtTime(0.0001, ac.currentTime); duck.gain.linearRampToValueAtTime(1, ac.currentTime + 1.2); }
}
function tick() {
  if (!ac || !cur || ac.state !== 'running') return;
  const s = SONGS[cur];
  const six = 60 / s.bpm / 4;
  if (nextT < ac.currentTime - 0.3) nextT = ac.currentTime + 0.05;
  while (nextT < ac.currentTime + 0.16) {
    const t = nextT + (step % 2 ? six * s.swing : 0);
    const bar = Math.floor(step / 16) % s.chords.length;
    const p = step % 16;
    const ch = s.chords[bar];
    const loop = Math.floor(step / (16 * s.chords.length));
    const thin = loop % 4 === 3;
    if (s.mood === 'soft') {
      if (p === 0 || p === 10) ch.forEach((m, i) => note(m, t + i * 0.014, six * (p ? 4 : 8), { type: 'sine', g: 0.052, a: 0.012, d: 0.5, send: 0.5 }));
      if (p === 0 || p === 10) ch.slice(1).forEach((m) => note(m + 12, t, six * 3, { type: 'triangle', g: 0.012, cut: 2200, send: 0.7 }));
      if (p === 0) note(s.bass[bar], t, six * 6, { type: 'triangle', g: 0.22, cut: 480 });
      if (p === 7) note(s.bass[bar] + 7, t, six * 2, { type: 'triangle', g: 0.13, cut: 480 });
      if (p === 10) note(s.bass[bar] + 12, t, six * 3, { type: 'triangle', g: 0.14, cut: 480 });
      if (!thin) { const l = s.lead[step % s.lead.length]; if (l && loop > 0 || (l && bar > 3)) note(l, t, six * 2.6, { type: 'triangle', g: 0.055, a: 0.02, d: 0.35, cut: 2600, send: 0.8, vib: 1, pan: 0.15 }); }
    } else if (s.mood === 'drive') {
      if (p % 2 === 0) note(s.bass[bar] + (p % 8 === 6 ? 12 : 0), t, six * 1.4, { type: 'sawtooth', g: 0.12, cut: 900, q: 5 });
      if ([0, 3, 6, 10, 12].includes(p)) ch.forEach((m, i) => note(m, t, six * 1.6, { type: 'sawtooth', g: 0.022, cut: 2600, det: 8, send: 0.3, pan: (i - 1) * 0.4 }));
      note(ch[p % 3] + 12 + (p % 6 > 2 ? 12 : 0), t, six * 0.8, { type: 'square', g: 0.011, cut: 3400, send: 0.4, pan: p % 2 ? 0.5 : -0.5 });
      const l = s.lead[step % s.lead.length];
      if (l && !thin) note(l, t, six * 2.2, { type: 'square', g: 0.036, cut: 3200, det: 5, a: 0.01, d: 0.16, send: 0.5, vib: 1.2 });
    } else {
      if (p === 0) { ch.forEach((m) => note(m, t, six * 15, { type: 'sawtooth', g: 0.018, a: 0.5, cut: 900, det: 10, send: 0.8 })); note(s.bass[bar], t, six * 14, { type: 'triangle', g: 0.2, cut: 300 }); }
      const l = s.lead[step % s.lead.length];
      if (l) note(l + (bar % 2 ? -2 : 0), t, six * 1.4, { type: 'sine', g: 0.035, send: 1 });
    }
    if (s.drums.k[p] === 'x') kick(t, s.mood === 'drive' ? 0.42 : 0.3);
    if (s.drums.s[p] === 'x') { hiss(t, 0.14, s.mood === 'drive' ? 0.17 : 0.07, 'bandpass', 1900, { q: 0.6, send: 0.3 }); if (s.mood === 'drive') note(50, t, 0.05, { type: 'triangle', g: 0.14, slide: -8 }); }
    if (s.drums.h[p] === 'x') hiss(t, p % 4 === 2 ? 0.07 : 0.03, s.mood === 'drive' ? 0.045 : 0.026, 'highpass', 7600);
    step++;
    nextT += six;
  }
}

// ---------- one-shots ----------
const S = (m: number, dt: number, len: number, v: V = {}) => ac && note(m, ac.currentTime + dt, len, { to: sfx, ...v });
const N = (dt: number, len: number, g: number, type: BiquadFilterType, fr: number, o: Parameters<typeof hiss>[5] = {}) => ac && hiss(ac.currentTime + dt, len, g, type, fr, { to: sfx, ...o });
export const sound = {
  tap: () => { S(84, 0, 0.04, { type: 'sine', g: 0.16 }); S(91, 0.03, 0.05, { type: 'sine', g: 0.1 }); },
  back: () => { S(79, 0, 0.05, { type: 'sine', g: 0.14 }); S(72, 0.04, 0.06, { type: 'sine', g: 0.1 }); },
  open: () => { [72, 79, 84].forEach((m, i) => S(m, i * 0.035, 0.09, { type: 'triangle', g: 0.1, send: 0.4 })); },
  no: () => { S(56, 0, 0.09, { type: 'square', g: 0.05, cut: 900 }); S(53, 0.09, 0.12, { type: 'square', g: 0.05, cut: 900 }); },
  tick: (p = 0) => { N(0, 0.03, 0.4, 'bandpass', 2400 + p * 1800, { q: 4 }); S(58 + p * 14, 0, 0.03, { type: 'square', g: 0.06, cut: 2000 }); },
  clunk: () => { if (ac) kick(ac.currentTime, 0.9, sfx); N(0, 0.16, 0.5, 'bandpass', 700, { q: 1.4 }); S(45, 0.02, 0.16, { type: 'square', g: 0.1, cut: 600 }); },
  bounce: (k = 1) => { S(62, 0, 0.06, { type: 'sine', g: 0.3 * k, slide: 8 }); N(0, 0.04, 0.26 * k, 'bandpass', 1700, { q: 2 }); },
  charge: (r: number) => { const b = r === 5 ? 69 : r === 4 ? 64 : 60; [0, 4, 7, 11, 14, 16, 19, 24].slice(0, r + 3).forEach((d, i) => S(b + d, i * 0.09, 0.5, { type: 'triangle', g: 0.07, send: 0.9 })); N(0, 1.1, 0.12, 'bandpass', 400, { sweep: 7000, q: 1.5, send: 0.6 }); },
  burst: (r: number) => { if (ac) kick(ac.currentTime, 1, sfx); N(0, 0.9, 0.5, 'lowpass', 9000, { sweep: 300, send: 0.8 }); (r === 5 ? [69, 73, 76, 81, 85, 88] : r === 4 ? [64, 68, 71, 76] : [60, 64, 67]).forEach((m, i) => S(m, i * 0.03, 1.1, { type: 'sawtooth', g: 0.05, cut: 5000, det: 9, d: 0.7, send: 1 })); },
  star: (i: number) => S(76 + [0, 3, 7, 10, 14][i], 0, 0.18, { type: 'triangle', g: 0.16, send: 0.8, d: 0.3 }),
  swing: () => N(0, 0.16, 0.34, 'bandpass', 900, { sweep: 4200, q: 1.2 }),
  hit: (heavy = false) => { if (ac) kick(ac.currentTime, heavy ? 0.95 : 0.6, sfx); N(0, heavy ? 0.22 : 0.11, heavy ? 0.55 : 0.36, 'lowpass', heavy ? 5200 : 3800, { sweep: 300 }); },
  crit: () => { sound.hit(true); S(88, 0.01, 0.14, { type: 'square', g: 0.07, cut: 5000, send: 0.5 }); },
  heal: () => [76, 81, 85, 88].forEach((m, i) => S(m, i * 0.06, 0.24, { type: 'sine', g: 0.1, send: 0.9 })),
  shield: () => { [64, 71, 76].forEach((m) => S(m, 0, 0.32, { type: 'triangle', g: 0.09, send: 0.7 })); N(0, 0.3, 0.12, 'highpass', 3000, { send: 0.6 }); },
  crack: () => { [0, 0.03, 0.07].forEach((d) => N(d, 0.2, 0.55, 'highpass', 2600, { send: 0.6 })); [93, 88, 96, 86].forEach((m, i) => S(m, i * 0.03, 0.18, { type: 'triangle', g: 0.09, send: 0.9 })); },
  mix: () => [72, 76, 79, 84, 88].forEach((m, i) => S(m, i * 0.04, 0.16, { type: 'square', g: 0.045, cut: 3500, send: 0.6 })),
  perfect: () => { S(88, 0, 0.1, { type: 'triangle', g: 0.17, send: 0.6 }); S(95, 0.06, 0.24, { type: 'triangle', g: 0.17, send: 0.9 }); },
  good: () => S(83, 0, 0.12, { type: 'triangle', g: 0.13, send: 0.4 }),
  ult: () => { if (ac) kick(ac.currentTime, 1, sfx); N(0, 0.8, 0.4, 'bandpass', 300, { sweep: 6000, q: 0.8, send: 0.7 }); [57, 64, 69, 73, 76].forEach((m, i) => S(m, i * 0.035, 0.8, { type: 'sawtooth', g: 0.05, det: 11, cut: 4600, d: 0.4, send: 0.8 })); },
  down: () => { S(64, 0, 0.5, { type: 'triangle', g: 0.14, slide: -22 }); N(0, 0.5, 0.26, 'lowpass', 2400, { sweep: 120, send: 0.6 }); },
  win: () => [69, 73, 76, 81, 76, 81, 85].forEach((m, i) => S(m, i * 0.11, i === 6 ? 1.2 : 0.2, { type: 'sawtooth', g: 0.075, det: 6, cut: 4200, send: 0.8, d: 0.4 })),
  lose: () => [64, 62, 59, 55].forEach((m, i) => S(m, i * 0.24, 0.5, { type: 'triangle', g: 0.13, send: 0.9 })),
  level: () => [72, 76, 79, 84, 91].forEach((m, i) => S(m, i * 0.055, 0.22, { type: 'triangle', g: 0.13, send: 0.7 })),
  coin: () => { S(88, 0, 0.06, { type: 'square', g: 0.06 }); S(93, 0.06, 0.24, { type: 'square', g: 0.06, d: 0.2, send: 0.5 }); },
  blip: (i = 0) => S(70 + (i % 5) * 2, 0, 0.022, { type: 'triangle', g: 0.05 }),
  step: () => N(0, 0.05, 0.07, 'bandpass', 900 + Math.random() * 500, { q: 1 }),
  hop: (i: number) => S(62 + i * 5, 0, 0.12, { type: 'triangle', g: 0.09, slide: 7 }),
  thud: (k = 1) => { if (ac) kick(ac.currentTime, 0.5 * k, sfx); N(0, 0.09, 0.2 * k, 'lowpass', 1400, { sweep: 200 }); },
  dash: () => N(0, 0.24, 0.3, 'bandpass', 500, { sweep: 3400, q: 0.9 }),
  heave: () => N(0, 0.3, 0.34, 'bandpass', 420, { sweep: 1700, q: 0.9 }),
  zap: () => { S(86, 0, 0.12, { type: 'triangle', g: 0.09, slide: -14, send: 0.4 }); },
  warn: () => S(69, 0, 0.09, { type: 'square', g: 0.035, cut: 1800, slide: 4 }),
  held: () => { S(88, 0, 0.5, { type: 'sine', g: 0.14, send: 1 }); S(76, 0.02, 0.9, { type: 'sine', g: 0.1, slide: -12, send: 1 }); N(0, 0.7, 0.16, 'bandpass', 5200, { sweep: 300, send: 0.8 }); },
  jar: (n: number) => [0, 4, 7, 12].forEach((d, i) => S(72 + n + d, i * 0.08, 0.5, { type: 'triangle', g: 0.13, send: 1, d: 0.4 })),
  boom: () => { N(0, 1.3, 0.26, 'lowpass', 900, { sweep: 90, send: 0.9 }); N(0.12, 0.8, 0.05, 'highpass', 5200, { send: 0.9 }); },
};
