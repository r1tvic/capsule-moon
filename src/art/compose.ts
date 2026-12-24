import { CastArt } from './cast';
import { brows, BrowState, eyeWhites, EyeState, headBase, irises, lashes, mouth, MouthState } from './face';
import { at, svg } from './draw';

export const PW = 1000;
export const PH = 1400;
export const HX = 500; // face origin in portrait space
export const HY = 430;

export type Mood = 'calm' | 'happy' | 'joy' | 'angry' | 'sad' | 'shock' | 'shy' | 'sly' | 'hurt';
export const MOODS: Record<Mood, { eye: EyeState; brow: BrowState; mouth: MouthState }> = {
  calm: { eye: 'open', brow: 'calm', mouth: 'smile' },
  happy: { eye: 'open', brow: 'up', mouth: 'open' },
  joy: { eye: 'happy', brow: 'up', mouth: 'open' },
  angry: { eye: 'open', brow: 'angry', mouth: 'frown' },
  sad: { eye: 'half', brow: 'sad', mouth: 'frown' },
  shock: { eye: 'open', brow: 'up', mouth: 'o' },
  shy: { eye: 'open', brow: 'sad', mouth: 'pout' },
  sly: { eye: 'half', brow: 'calm', mouth: 'grin' },
  hurt: { eye: 'hurt', brow: 'sad', mouth: 'frown' },
};

export function portraitBody(a: CastArt, mood: Mood = 'calm'): string {
  const m = MOODS[mood];
  const h = (s?: string) => (s ? at(HX, HY, s) : '');
  const open = m.eye === 'open' || m.eye === 'half' || m.eye === 'wide';
  return (
    h(a.back) + h(a.accBack) + h(a.hairBack) + h(a.body) +
    h(headBase(a.face, a.shadow)) +
    (open ? h(eyeWhites(a.face)) + h(irises(a.face)) : '') + h(lashes(a.face, m.eye)) + h(mouth(a.face, m.mouth)) +
    h(a.hairFront) + h(`<g opacity=".9">${brows(a.face, m.brow)}</g>`) + h(a.acc) + h(a.side) + h(a.front)
  );
}
export const portraitSvg = (a: CastArt, mood: Mood = 'calm', w = PW, h = PH, vb = `0 0 ${PW} ${PH}`) => svg(w, h, portraitBody(a, mood), vb);
