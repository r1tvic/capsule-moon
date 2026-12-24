import type { ClipName } from './anim';

export interface Atk { clip: ClipName; hit: number[]; end: number; m: number; r: number; arc: number; fx: 'slash' | 'spin' | 'thrust' | 'slam' | 'shot' | 'burst'; tilt?: number; rev?: boolean; sh?: number; heavy?: boolean; n?: number; up?: boolean }
const A: Record<string, Atk> = {
  sw1: { clip: 'sw1', hit: [0.19], end: 0.33, m: 0.62, r: 2.3, arc: 170, fx: 'slash', tilt: 0.16 }, sw2: { clip: 'sw2', hit: [0.16], end: 0.31, m: 0.66, r: 2.3, arc: 170, fx: 'slash', tilt: -0.2, rev: true },
  sw3: { clip: 'sw3', hit: [0.28], end: 0.46, m: 1.3, r: 2.7, arc: 120, fx: 'slam', sh: 1.6, heavy: true }, rise: { clip: 'rise', hit: [0.2], end: 0.36, m: 0.8, r: 2.4, arc: 120, fx: 'slash', tilt: 1.35, up: true },
  spin: { clip: 'spin', hit: [0.22, 0.38], end: 0.54, m: 0.55, r: 2.5, arc: 360, fx: 'spin' }, thrust: { clip: 'thrust', hit: [0.14], end: 0.26, m: 0.58, r: 3.1, arc: 60, fx: 'thrust' },
  finish: { clip: 'thrust', hit: [0.15], end: 0.36, m: 1.35, r: 3.6, arc: 70, fx: 'thrust', sh: 1.8, heavy: true }, kick: { clip: 'kick', hit: [0.19], end: 0.34, m: 0.62, r: 2.1, arc: 110, fx: 'slash', tilt: 0.5 },
  hv1: { clip: 'hv1', hit: [0.38], end: 0.6, m: 1.15, r: 2.7, arc: 190, fx: 'slash', tilt: 0.1, sh: 1.4, heavy: true }, hv2: { clip: 'hv2', hit: [0.45], end: 0.7, m: 1.75, r: 3, arc: 360, fx: 'slam', sh: 2, heavy: true },
  ca1: { clip: 'ca1', hit: [0.11], end: 0.3, m: 0.52, r: 13, arc: 0, fx: 'shot', n: 1 }, ca2: { clip: 'ca2', hit: [0.22], end: 0.46, m: 0.5, r: 13, arc: 0, fx: 'burst', n: 3 },
};
export interface Kit { combo: Atk[]; skill: { cd: number; name: string; short: string }; ult: { shape: number } }
export const KITS: Record<string, Kit> = {
  kohaku: { combo: [A.sw1, A.sw2, A.rise, A.spin, A.sw3], skill: { cd: 8, name: 'Triple fuse', short: 'Three rockets, then a burn' }, ult: { shape: 1 } },
  sorane: { combo: [A.ca1, A.ca1, A.ca2, A.ca1, A.ca2], skill: { cd: 14, name: 'Redraw the chart', short: 'Stars circle the team and hit for you' }, ult: { shape: 1 } },
  arare: { combo: [A.hv1, A.hv2, A.spin, A.hv2], skill: { cd: 13, name: 'Extra syrup', short: 'Heals the team and slows foes' }, ult: { shape: 1 } },
  malli: { combo: [A.sw1, A.sw2, A.spin, A.sw1, A.sw3], skill: { cd: 14, name: 'Woven tight', short: 'A shield that stings anyone close' }, ult: { shape: 2 } },
  rin: { combo: [A.sw2, A.sw1, A.rise, A.spin, A.finish], skill: { cd: 7, name: 'Clean scoop', short: 'Dash through, tearing the shell' }, ult: { shape: 3 } },
  jun: { combo: [A.sw1, A.hv1, A.sw2, A.sw3], skill: { cd: 9, name: 'Over-extracted', short: 'Scalding wave that lowers defence' }, ult: { shape: 0 } },
  suzu: { combo: [A.hv1, A.sw2, A.hv2, A.spin, A.hv2], skill: { cd: 9, name: 'Hard sell', short: 'Leap and slam' }, ult: { shape: 2 } },
  kaede: { combo: [A.ca1, A.ca1, A.spin, A.ca2], skill: { cd: 11, name: 'Suspiciously good luck', short: 'Pulls foes together, raises crit' }, ult: { shape: 1 } },
  toma: { combo: [A.thrust, A.thrust, A.sw1, A.spin, A.finish], skill: { cd: 11, name: 'Behind the griddle', short: 'Shield up, ring of hot hits' }, ult: { shape: 0 } },
  hina: { combo: [A.kick, A.sw1, A.kick, A.spin, A.sw3], skill: { cd: 6.5, name: 'Shaken, not sorry', short: 'Rocket forward in a spray of fizz' }, ult: { shape: 3 } },
};
