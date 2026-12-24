import { CAST_BUILD } from './cast';
import { Mood, portraitSvg } from './compose';
import { chibiSvg } from './chibi';
import { FOE_ART, foeSvg } from './foes';
import { TOY_IDS, toySvg } from './toys';
export function sheet(ids: string[], moods: string[], vb?: string, scale = 0.5, mod = '') {
  if (mod === 'foes') return Object.keys(FOE_ART).map((f) => foeSvg(f, scale));
  if (mod === 'toys') return TOY_IDS.map((t) => toySvg(t, 240 * scale));
  const list = ids.length ? ids : Object.keys(CAST_BUILD);
  if (mod === 'chibi') return list.flatMap((id) => moods.map((m) => chibiSvg(id, CAST_BUILD[id](), m as Mood, 640 * scale, 760 * scale)));
  const box = (vb ?? '0 0 1000 1400').split(' ').map(Number);
  return list.flatMap((id) => moods.map((m) => portraitSvg(CAST_BUILD[id](), m as Mood, box[2] * scale, box[3] * scale, box.join(' '))));
}
