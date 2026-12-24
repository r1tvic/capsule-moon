import { CAST_BUILD, CastArt } from './cast';
import { chibiSvg } from './chibi';
import { Mood, portraitSvg } from './compose';
import { foeSvg } from './foes';
import { toySvg } from './toys';

// Turns generated SVG into bitmaps. Results are cached; work is queued so the
// main thread never decodes more than a few big drawings at once.
const cast = new Map<string, CastArt>();
export function castArt(id: string): CastArt {
  let a = cast.get(id);
  if (!a) cast.set(id, (a = CAST_BUILD[id]()));
  return a;
}

let active = 0;
const waiting: (() => void)[] = [];
async function slot<T>(fn: () => Promise<T>): Promise<T> {
  if (active >= 4) await new Promise<void>((r) => waiting.push(r));
  active++;
  try {
    return await fn();
  } finally {
    active--;
    waiting.shift()?.();
  }
}

export function rasterize(svgText: string, w: number, h: number): Promise<HTMLCanvasElement> {
  return slot(
    () =>
      new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(w));
          c.height = Math.max(1, Math.round(h));
          c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
          resolve(c);
        };
        img.onerror = () => reject(new Error('Could not decode a generated drawing'));
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText);
      }),
  );
}

const urls = new Map<string, Promise<string>>();
function url(key: string, make: () => [string, number, number]): Promise<string> {
  let p = urls.get(key);
  if (!p) {
    p = (async () => {
      const [s, w, h] = make();
      const c = await rasterize(s, w, h);
      return await new Promise<string>((res) => c.toBlob((b) => res(b ? URL.createObjectURL(b) : c.toDataURL()), 'image/webp', 0.92));
    })();
    urls.set(key, p);
  }
  return p;
}

/** Card crop: head to waist. */
export const cardUrl = (id: string, mood: Mood = 'calm') => url(`card:${id}:${mood}`, () => [portraitSvg(castArt(id), mood, 480, 680, '150 40 700 992'), 480, 680]);
export const faceUrl = (id: string, mood: Mood = 'calm') => url(`face:${id}:${mood}`, () => [portraitSvg(castArt(id), mood, 220, 220, '260 160 480 480'), 220, 220]);
export const fullUrl = (id: string, mood: Mood = 'calm') => url(`full:${id}:${mood}`, () => [portraitSvg(castArt(id), mood, 800, 1120), 800, 1120]);
export const chibiUrl = (id: string, mood: Mood = 'calm') => url(`chibi:${id}:${mood}`, () => [chibiSvg(id, castArt(id), mood, 384, 456), 384, 456]);
export const foeUrl = (id: string) => url(`foe:${id}`, () => [foeSvg(id, 0.4), id === 'longquiet' ? 400 : 240, id === 'longquiet' ? 280 : 240]);
export const toyUrl = (id: string) => url(`toy:${id}`, () => [toySvg(id, 240), 240, 240]);
