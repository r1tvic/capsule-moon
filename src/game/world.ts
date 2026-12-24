import type { Charm, Foe, Stage } from './types';

export const CHARMS: Charm[] = [
  { id: 'shell', name: 'Unlit shell', rarity: 5, text: 'It hums if you hold it to your ear.', atk: 0.24, crit: 0.1 },
  { id: 'mooncake', name: 'Moon cake', rarity: 5, text: 'Nobody remembers baking it.', hp: 0.26, def: 0.14, energy: 20 },
  { id: 'lantern', name: 'Pocket lantern', rarity: 4, text: 'Stays lit in any wind.', atk: 0.16 },
  { id: 'chime', name: 'Glass chime', rarity: 4, text: 'Rings a moment before the breeze.', spd: 0.1, energy: 10 },
  { id: 'koi', name: 'Carp streamers', rarity: 4, text: 'They swim when you look away.', hp: 0.18, spd: 0.04 },
  { id: 'coin', name: 'Old market coin', rarity: 4, text: 'Still accepted by one stall.', crit: 0.12 },
  { id: 'bell', name: 'Brass bell', rarity: 3, text: 'A small, sensible sound.', hp: 0.1 },
  { id: 'crane', name: 'Paper crane', rarity: 3, text: 'Number nine hundred and ninety-nine.', def: 0.12 },
  { id: 'marble', name: 'Soda marble', rarity: 3, text: 'Hina will want it back.', crit: 0.06 },
  { id: 'top', name: 'Spinning top', rarity: 3, text: 'Has not stopped yet.', spd: 0.05 },
];
export const C = Object.fromEntries(CHARMS.map((c) => [c.id, c])) as Record<string, Charm>;

const hit = (mult: number) => [{ k: 'dmg' as const, mult, who: 'target' as const }];
export const FOES: Record<string, Foe> = {
  mumble: { id: 'mumble', art: 'mumble', name: 'Mumble', flavour: 'bitter', weak: ['salty', 'sweet'], hp: 760, atk: 82, def: 60, spd: 92, shell: 50, size: 1, moves: [{ name: 'Swallowed word', fx: hit(1) }] },
  hotmumble: { id: 'hotmumble', art: 'mumbleRed', name: 'Hot mumble', flavour: 'spicy', weak: ['sweet', 'salty'], hp: 820, atk: 96, def: 60, spd: 96, shell: 55, size: 1, moves: [{ name: 'Bitten tongue', fx: hit(1.1) }] },
  tartmumble: { id: 'tartmumble', art: 'mumbleGreen', name: 'Tart mumble', flavour: 'sour', weak: ['spicy', 'bitter'], hp: 800, atk: 88, def: 64, spd: 100, shell: 55, size: 1, moves: [{ name: 'Sour note', fx: [...hit(0.9), { k: 'mod', stat: 'atk', v: -0.15, turns: 2, who: 'target', name: 'Off key' }] }] },
  moth: { id: 'moth', art: 'mothlamp', name: 'Lamp moth', flavour: 'spicy', weak: ['sweet', 'bitter'], hp: 640, atk: 104, def: 48, spd: 124, shell: 45, size: 1.05, moves: [{ name: 'Wing dust', fx: hit(0.95) }, { name: 'Eat the light', every: 3, fx: [...hit(1.3), { k: 'dot', mult: 0.3, turns: 2, who: 'target' }] }] },
  pinkmoth: { id: 'pinkmoth', art: 'mothPink', name: 'Rose moth', flavour: 'sweet', weak: ['sour', 'salty'], hp: 700, atk: 108, def: 52, spd: 126, shell: 50, size: 1.05, moves: [{ name: 'Wing dust', fx: hit(0.95) }, { name: 'Lullaby', every: 3, fx: [{ k: 'push', v: 0.35, who: 'target' }, ...hit(1.1)] }] },
  muffle: { id: 'muffle', art: 'muffle', name: 'Muffle', flavour: 'salty', weak: ['bitter', 'spicy'], hp: 1350, atk: 92, def: 120, spd: 78, shell: 90, size: 1.25, moves: [{ name: 'Heavy lean', fx: hit(1.2) }, { name: 'Ten more minutes', every: 3, fx: [{ k: 'heal', mult: 1.4, who: 'self' }, { k: 'mod', stat: 'def', v: 0.3, turns: 2, who: 'self', name: 'Tucked in' }] }] },
  shush: { id: 'shush', art: 'shush', name: 'The Shush', flavour: 'bitter', weak: ['salty', 'spicy', 'sour'], hp: 4300, atk: 112, def: 100, spd: 104, shell: 190, size: 1.55, boss: true, moves: [{ name: 'One finger', fx: hit(1.25) }, { name: 'Lights down', every: 3, fx: [{ k: 'dmg', mult: 0.85, who: 'foes' }, { k: 'mod', stat: 'atk', v: -0.15, turns: 2, who: 'foes', name: 'Hushed' }] }] },
  longquiet: { id: 'longquiet', art: 'longquiet', name: 'The Long Quiet', flavour: 'salty', weak: ['bitter', 'spicy', 'sweet'], hp: 7200, atk: 118, def: 115, spd: 108, shell: 320, size: 2.35, boss: true, moves: [{ name: 'Undertow', fx: hit(1.3) }, { name: 'Tail wash', every: 2, fx: [{ k: 'dmg', mult: 0.8, who: 'foes' }] }, { name: 'Swallow the street', every: 5, charge: true, fx: [{ k: 'dmg', mult: 2.2, who: 'foes' }] }] },
};

export const CHAPTERS = [
  { n: 1, name: 'The moon gets stuck', text: 'A machine, a market, and something that eats noise.' },
  { n: 2, name: 'What the quiet ate', text: 'Follow the missing sounds across the rooftops.' },
];
const s = (ch: number, n: number, name: string, blurb: string, lvl: number, sky: string, waves: string[][], x: Partial<Stage> = {}): Stage => ({
  id: `${ch}-${n}`, ch, n, name, blurb, lvl, sky, waves, coins: 380 + lvl * 70, moons: 120, syrup: Math.round(12 + lvl * 2.2), ...x,
});
export const STAGES: Stage[] = [
  s(1, 1, 'First night on the job', 'Two small shapes are chewing on the string lights.', 1, 'night', [['mumble', 'mumble']], { before: 's11' }),
  s(1, 2, 'Sour notes', 'The busker next door has gone silent mid-song.', 3, 'night', [['tartmumble', 'mumble'], ['tartmumble', 'mumble', 'tartmumble']]),
  s(1, 3, 'Drawn to it', 'Moths, but the size of umbrellas.', 6, 'dusk', [['moth', 'mumble'], ['moth', 'hotmumble', 'moth']], { before: 's13' }),
  s(1, 4, 'Someone\'s pillow', 'It is very large, very soft, and in the way.', 9, 'night', [['mumble', 'hotmumble', 'mumble'], ['tartmumble', 'muffle']]),
  s(1, 5, 'The nineteenth floor', 'Jun swears the stairs were louder yesterday.', 12, 'deep', [['moth', 'moth'], ['hotmumble', 'muffle', 'tartmumble']]),
  s(1, 6, 'The Shush', 'One finger, raised. Every lantern in the lane goes out.', 15, 'red', [['mumble', 'mumble', 'mumble'], ['shush']], { before: 's16', after: 's16b', moons: 400 }),
  s(2, 1, 'Over the gap', 'The next roof is close. Hina says it is close.', 18, 'dusk', [['pinkmoth', 'tartmumble'], ['pinkmoth', 'muffle', 'pinkmoth']], { before: 's21' }),
  s(2, 2, 'Closed for the season', 'An old arcade with every speaker chewed out.', 22, 'deep', [['hotmumble', 'moth', 'hotmumble'], ['muffle', 'muffle']]),
  s(2, 3, 'Lost property', 'Laughter, doorbells, a dial tone. All in jars.', 26, 'night', [['tartmumble', 'pinkmoth', 'tartmumble'], ['moth', 'muffle', 'pinkmoth']]),
  s(2, 4, 'The second Shush', 'It has a sister.', 30, 'red', [['muffle', 'moth'], ['shush', 'pinkmoth']], { before: 's24' }),
  s(2, 5, 'The harbour stairs', 'The sea should be louder than this.', 34, 'deep', [['pinkmoth', 'moth', 'pinkmoth'], ['muffle', 'hotmumble', 'muffle']]),
  s(2, 6, 'The Long Quiet', 'It has been swallowing the city one sound at a time.', 38, 'deep', [['shush', 'muffle'], ['longquiet']], { before: 's26', after: 's26b', moons: 1000 }),
];
export const ST = Object.fromEntries(STAGES.map((x) => [x.id, x])) as Record<string, Stage>;

/** Endless queue: floors that grow for ever. */
export function floorStage(n: number): Stage {
  const pool = ['mumble', 'hotmumble', 'tartmumble', 'moth', 'pinkmoth', 'muffle'];
  const pick = (k: number) => pool[(n * 7 + k * 5 + ((n * k) % 3)) % pool.length];
  const boss = n % 10 === 0 ? 'longquiet' : n % 5 === 0 ? 'shush' : null;
  const size = Math.min(3, 2 + Math.floor(n / 4));
  const w = Array.from({ length: size }, (_, i) => pick(i));
  return { id: `q${n}`, ch: 0, n, name: `Customer ${n}`, blurb: '', lvl: 4 + n * 3, sky: ['night', 'dusk', 'deep', 'red'][n % 4], waves: boss ? [w, [boss]] : [w], coins: 300 + n * 80, moons: n % 5 === 0 ? 160 : 40, syrup: 14 + n * 5 };
}
