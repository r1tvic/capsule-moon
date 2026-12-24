import type { Mood } from '../art/compose';

export type Flavour = 'spicy' | 'sour' | 'sweet' | 'salty' | 'bitter';
export type Role = 'Striker' | 'Breaker' | 'Mender' | 'Warden' | 'Mixer';
export type Rarity = 3 | 4 | 5;
export type Stat = 'atk' | 'def' | 'spd' | 'crit' | 'dmg';

export type Who = 'target' | 'blast' | 'foes' | 'ally' | 'allies' | 'self' | 'weakest';
export type Effect =
  | { k: 'dmg'; mult: number; who: Who; hits?: number; shell?: number }
  | { k: 'heal'; mult: number; who: Who }
  | { k: 'shield'; mult: number; who: Who; turns: number }
  | { k: 'mod'; stat: Stat; v: number; turns: number; who: Who; name: string }
  | { k: 'dot'; mult: number; turns: number; who: Who }
  | { k: 'energy'; v: number; who: Who }
  | { k: 'push'; v: number; who: Who } // + delays, - hastens, as a share of a full turn
  | { k: 'taunt'; turns: number }
  | { k: 'cleanse'; who: Who }
  | { k: 'oil'; v: number };

export interface Move {
  name: string;
  text: string;
  aim: 'foe' | 'ally' | 'none';
  fx: Effect[];
}
export interface Keeper {
  id: string;
  name: string;
  family: string;
  rarity: Rarity;
  flavour: Flavour;
  role: Role;
  age: number;
  stall: string;
  tag: string;
  bio: string;
  color: string;
  color2: string;
  base: { hp: number; atk: number; def: number; spd: number; crit: number };
  basic: Move;
  skill: Move;
  ult: Move & { shout: string };
  hello: string;
  lines: { t: string; m: Mood }[];
}
export interface Charm {
  id: string;
  name: string;
  rarity: Rarity;
  text: string;
  hp?: number; atk?: number; def?: number; spd?: number; crit?: number; energy?: number;
}
export interface Foe {
  id: string;
  art: string;
  name: string;
  flavour: Flavour;
  weak: Flavour[];
  hp: number; atk: number; def: number; spd: number; shell: number;
  size: number;
  boss?: boolean;
  moves: { name: string; fx: Effect[]; every?: number; charge?: boolean }[];
}
export interface Line { who?: string; name?: string; m?: Mood; t: string; pick?: { t: string; reply: Line[] }[] }
export interface Scene { id: string; title: string; sky?: string; lines: Line[] }
export interface Stage { id: string; ch: number; n: number; name: string; blurb: string; lvl: number; sky: string; waves: string[][]; before?: string; after?: string; coins: number; moons: number; syrup: number }
