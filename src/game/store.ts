import { create } from 'zustand';
import { KEEPERS, K } from './keepers';
import { CHARMS, C, floorStage, ST, STAGES } from './world';
import { LEVEL_CAP, TeamMember } from './engine';
import type { Rarity } from './types';

export interface Owned { lvl: number; xp: number; shine: number; dup: number; bond: number; bxp: number; charm: string | null; at: number; read: number; talked: string }
export interface CharmOwned { lvl: number; n: number }
export interface Pull { kind: 'keeper' | 'charm'; id: string; rarity: Rarity; fresh: boolean; extra?: string }

export const TEN = 1000;
export const ONE = 100;
export const PITY5 = 60;
export const RATES = { 5: 0.03, 4: 0.17, 3: 0.8 } as const;

interface Save {
  v: number; name: string; coins: number; moons: number; syrup: number; pearls: number;
  keepers: Record<string, Owned>; charms: Record<string, CharmOwned>; team: (string | null)[]; lead: string;
  cleared: Record<string, number>; floor: number; pity5: number; pity4: number; pulls: number; focus: string;
  seen: Record<string, boolean>; day: string; streak: number; daily: Record<string, number>; claimed: Record<string, boolean>; goals: Record<string, boolean>;
  totals: { battles: number; perfect: number; mixes: number; cracks: number; ults: number };
  history: { id: string; r: Rarity; k: 'keeper' | 'charm' }[];
  walk: { lit: string[]; jars: string[]; last: string; downed: number };
  opt: { music: number; sfx: number; quality: 'auto' | 'high' | 'low'; motion: boolean; speed: number; auto: boolean; ring: boolean; look: number; invert: boolean };
}
const fresh = (): Save => ({
  v: 1, name: 'Caretaker', coins: 1500, moons: 3000, syrup: 10, pearls: 0, keepers: {}, charms: {}, team: [null, null, null, null], lead: 'hina', cleared: {}, floor: 1, pity5: 0, pity4: 0, pulls: 0, focus: 'kohaku',
  seen: {}, day: '', streak: 0, daily: {}, claimed: {}, goals: {}, totals: { battles: 0, perfect: 0, mixes: 0, cracks: 0, ults: 0 }, history: [], walk: { lit: [], jars: [], last: 'market', downed: 0 },
  opt: { music: 0.55, sfx: 0.8, quality: 'auto', motion: true, speed: 1, auto: false, ring: true, look: 1, invert: false },
});
const KEY = 'capsule-moon-save';
function read(): Save {
  const f = fresh();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return f;
    const s = JSON.parse(raw) as Save;
    return { ...f, ...s, opt: { ...f.opt, ...s.opt }, totals: { ...f.totals, ...s.totals }, walk: { ...f.walk, ...s.walk } };
  } catch { return f; }
}

export const xpFor = (l: number) => Math.round(60 + l * 24 + l * l * 0.6);
export const SYRUP_XP = 160;
export const SYRUP_COIN = 30;
export const bondNeed = (b: number) => 60 + b * 50;
export const DAILIES = [
  { id: 'talk', name: 'Say hello to someone on the roof', need: 3, unit: 'taps', pay: { moons: 60 } },
  { id: 'battle', name: 'Win battles', need: 3, unit: 'wins', pay: { moons: 100, syrup: 4 } },
  { id: 'perfect', name: 'Land perfect hits', need: 10, unit: 'hits', pay: { moons: 80, coins: 800 } },
  { id: 'mix', name: 'Mix two flavours on a foe', need: 6, unit: 'mixes', pay: { moons: 80, syrup: 4 } },
  { id: 'crank', name: 'Turn the crank', need: 1, unit: 'turn', pay: { moons: 80 } },
];
export const GOALS: { id: string; name: string; done: (s: Save) => boolean; pay: { moons?: number; syrup?: number; coins?: number } }[] = [
  { id: 'g1', name: 'Clear the first night', done: (s) => !!s.cleared['1-1'], pay: { moons: 200 } },
  { id: 'g2', name: 'Meet 5 keepers', done: (s) => Object.keys(s.keepers).length >= 5, pay: { moons: 300 } },
  { id: 'g3', name: 'Raise a keeper to level 15', done: (s) => Object.values(s.keepers).some((k) => k.lvl >= 15), pay: { moons: 300, syrup: 10 } },
  { id: 'g4', name: 'See off the Shush', done: (s) => !!s.cleared['1-6'], pay: { moons: 800 } },
  { id: 'g5', name: 'Mix flavours 50 times', done: (s) => s.totals.mixes >= 50, pay: { moons: 300 } },
  { id: 'g6', name: 'Crack 25 shells', done: (s) => s.totals.cracks >= 25, pay: { moons: 300 } },
  { id: 'g7', name: 'Reach customer 10 in the endless queue', done: (s) => s.floor > 10, pay: { moons: 600, syrup: 15 } },
  { id: 'g8', name: 'Read a second bond episode', done: (s) => Object.values(s.keepers).some((k) => k.read >= 2), pay: { moons: 400 } },
  { id: 'g9', name: 'Raise a keeper to level 40', done: (s) => Object.values(s.keepers).some((k) => k.lvl >= 40), pay: { moons: 800 } },
  { id: 'g10', name: 'Finish chapter two', done: (s) => !!s.cleared['2-6'], pay: { moons: 1500 } },
  { id: 'w1', name: 'Relight your first roof', done: (s) => s.walk.lit.length >= 1, pay: { moons: 300, syrup: 20 } },
  { id: 'w2', name: 'Find 10 lost sounds', done: (s) => s.walk.jars.length >= 10, pay: { moons: 400 } },
  { id: 'w3', name: 'Relight all five roofs', done: (s) => ['laundry', 'arcade', 'green', 'water', 'bell'].every((r) => s.walk.lit.includes(r)), pay: { moons: 800, syrup: 60 } },
  { id: 'w4', name: 'Find every lost sound', done: (s) => s.walk.jars.length >= 24, pay: { moons: 1200 } },
  { id: 'w5', name: 'Bring the noise back to the harbour', done: (s) => s.walk.lit.includes('harbour'), pay: { moons: 2000 } },
  { id: 'g11', name: 'Meet every keeper', done: (s) => Object.keys(s.keepers).length >= KEEPERS.length, pay: { moons: 2000 } },
];
const LOGIN = [300, 200, 200, 300, 200, 200, 1000];
export const loginPay = (streak: number) => LOGIN[(streak - 1) % 7];
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

interface Actions {
  set(p: Partial<Save>): void;
  opts(p: Partial<Save['opt']>): void;
  see(id: string): void;
  rollDay(): number;
  bump(id: string, n?: number): void;
  claim(id: string): void;
  claimGoal(id: string): void;
  pull(n: 1 | 10): Pull[] | null;
  feed(id: string, n: number): number;
  shineUp(id: string): boolean;
  charmUp(id: string): boolean;
  equip(id: string, charm: string | null): void;
  talk(id: string): boolean;
  bondUp(id: string, v: number): boolean;
  setTeam(i: number, id: string | null): void;
  buy(what: 'syrup' | 'keeper', id?: string): boolean;
  win(stage: string, stars: number): { coins: number; moons: number; syrup: number; first: boolean };
  reset(): void;
  load(text: string): boolean;
}
export type Game = Save & Actions;

const RARE_COST = (sh: number) => sh + 1;
export const shineCost = RARE_COST;

export const useGame = create<Game>((setS, get) => {
  const s0 = read();
  return {
    ...s0,
    set: (p) => setS(p),
    opts: (p) => setS((s) => ({ opt: { ...s.opt, ...p } })),
    see: (id) => setS((s) => ({ seen: { ...s.seen, [id]: true } })),
    rollDay: () => {
      const s = get();
      const d = today();
      if (s.day === d) return 0;
      const y = new Date(Date.now() - 864e5);
      const yd = `${y.getFullYear()}-${y.getMonth() + 1}-${y.getDate()}`;
      const streak = s.day === yd ? s.streak + 1 : 1;
      setS({ day: d, streak, daily: {}, claimed: {}, moons: s.moons + loginPay(streak) });
      return streak;
    },
    bump: (id, n = 1) => setS((s) => ({ daily: { ...s.daily, [id]: (s.daily[id] ?? 0) + n } })),
    claim: (id) => {
      const s = get();
      const d = DAILIES.find((x) => x.id === id)!;
      if (s.claimed[id] || (s.daily[id] ?? 0) < d.need) return;
      setS({ claimed: { ...s.claimed, [id]: true }, moons: s.moons + (d.pay.moons ?? 0), coins: s.coins + (d.pay.coins ?? 0), syrup: s.syrup + (d.pay.syrup ?? 0) });
    },
    claimGoal: (id) => {
      const s = get();
      const g = GOALS.find((x) => x.id === id)!;
      if (s.goals[id] || !g.done(s)) return;
      setS({ goals: { ...s.goals, [id]: true }, moons: s.moons + (g.pay.moons ?? 0), coins: s.coins + (g.pay.coins ?? 0), syrup: s.syrup + (g.pay.syrup ?? 0) });
    },
    pull: (n) => {
      const s = get();
      const cost = n === 10 ? TEN : ONE;
      if (s.moons < cost) return null;
      let { pity5, pity4 } = s;
      const keepers = { ...s.keepers };
      const charms = { ...s.charms };
      const team = [...s.team];
      let pearls = s.pearls;
      const out: Pull[] = [];
      const welcome = s.pulls === 0 && n === 10;
      for (let i = 0; i < n; i++) {
        pity5++;
        pity4++;
        const soft = pity5 > 45 ? (pity5 - 45) * 0.06 : 0;
        let r: Rarity = Math.random() < RATES[5] + soft ? 5 : Math.random() < RATES[4] / (1 - RATES[5]) ? 4 : 3;
        if (pity5 >= PITY5) r = 5;
        else if (pity4 >= 10 && r < 4) r = 4;
        // The very first ten: someone to hit, someone to stand in front, and a five-star at the end.
        let forced: string | null = null;
        if (welcome) { if (i === 1) { r = 3; forced = 'hina'; } else if (i === 4) { r = 3; forced = 'toma'; } else if (i === 7) { r = 4; forced = KEEPERS.filter((k) => k.rarity === 4)[Math.floor(Math.random() * 4)].id; } else if (i === 9) r = 5; else if (r === 5) r = 3; }
        if (r === 5) pity5 = 0;
        if (r >= 4) pity4 = 0;
        const kp = KEEPERS.filter((k) => k.rarity === r);
        const cp = CHARMS.filter((c) => c.rarity === r);
        const keeperChance = r === 5 ? 0.86 : r === 4 ? 0.62 : 0.34;
        let id: string;
        let kind: 'keeper' | 'charm';
        if (forced) { id = forced; kind = 'keeper'; }
        else if (Math.random() < keeperChance || (welcome && r === 5)) { kind = 'keeper'; id = r === 5 && Math.random() < 0.5 ? s.focus : kp[Math.floor(Math.random() * kp.length)].id; }
        else { kind = 'charm'; id = cp[Math.floor(Math.random() * cp.length)].id; }
        if (kind === 'keeper') {
          const had = keepers[id];
          if (had) { keepers[id] = { ...had, dup: had.dup + 1 }; pearls += r === 5 ? 20 : r === 4 ? 8 : 3; out.push({ kind, id, rarity: r, fresh: false, extra: 'Spare part' }); }
          else {
            keepers[id] = { lvl: 1, xp: 0, shine: 0, dup: 0, bond: 1, bxp: 0, charm: null, at: Date.now() + i, read: 0, talked: '' };
            const slot = team.indexOf(null);
            if (slot >= 0) team[slot] = id;
            out.push({ kind, id, rarity: r, fresh: true });
          }
        } else {
          const had = charms[id];
          charms[id] = had ? { ...had, n: had.n + 1 } : { lvl: 1, n: 1 };
          pearls += r === 5 ? 15 : r === 4 ? 4 : 1;
          out.push({ kind, id, rarity: r, fresh: !had });
        }
      }
      const history = [...out.map((o) => ({ id: o.id, r: o.rarity, k: o.kind })).reverse(), ...s.history].slice(0, 100);
      const lead = welcome ? out[9].id : s.lead;
      setS({ keepers, charms, team, pity5, pity4, pulls: s.pulls + n, moons: s.moons - cost, pearls, history, lead });
      get().bump('crank', 1);
      return out;
    },
    feed: (id, n) => {
      const s = get();
      const k = s.keepers[id];
      const use = Math.min(n, s.syrup, Math.floor(s.coins / SYRUP_COIN));
      if (!k || use <= 0 || k.lvl >= LEVEL_CAP) return 0;
      let { lvl, xp } = k;
      let used = 0;
      while (used < use && lvl < LEVEL_CAP) { xp += SYRUP_XP; used++; while (lvl < LEVEL_CAP && xp >= xpFor(lvl)) { xp -= xpFor(lvl); lvl++; } }
      if (lvl >= LEVEL_CAP) xp = 0;
      setS({ keepers: { ...s.keepers, [id]: { ...k, lvl, xp } }, syrup: s.syrup - used, coins: s.coins - used * SYRUP_COIN });
      return lvl - k.lvl;
    },
    shineUp: (id) => {
      const s = get();
      const k = s.keepers[id];
      if (!k || k.shine >= 5 || k.dup < 1) return false;
      setS({ keepers: { ...s.keepers, [id]: { ...k, shine: k.shine + 1, dup: k.dup - 1 } } });
      return true;
    },
    charmUp: (id) => {
      const s = get();
      const c = s.charms[id];
      if (!c || c.n < 2 || c.lvl >= 10) return false;
      setS({ charms: { ...s.charms, [id]: { lvl: c.lvl + 1, n: c.n - 1 } } });
      return true;
    },
    equip: (id, charm) => setS((s) => {
      const ks = { ...s.keepers };
      if (charm) for (const q of Object.keys(ks)) if (ks[q].charm === charm) ks[q] = { ...ks[q], charm: null };
      ks[id] = { ...ks[id], charm };
      return { keepers: ks };
    }),
    talk: (id) => {
      const s = get();
      s.bump('talk');
      const k = s.keepers[id];
      if (!k) return false;
      const d = today();
      if (k.talked.startsWith(d) && k.talked.length > d.length + 4) return false;
      const talked = (k.talked.startsWith(d) ? k.talked : d) + '+';
      setS((q) => ({ keepers: { ...q.keepers, [id]: { ...q.keepers[id], talked } } }));
      get().bondUp(id, 6);
      return true;
    },
    bondUp: (id, v) => {
      const k = get().keepers[id];
      if (!k || k.bond >= 10) return false;
      let { bond, bxp } = k;
      bxp += v;
      const was = bond;
      while (bond < 10 && bxp >= bondNeed(bond)) { bxp -= bondNeed(bond); bond++; }
      setS((s) => ({ keepers: { ...s.keepers, [id]: { ...s.keepers[id], bond, bxp } } }));
      return bond > was;
    },
    setTeam: (i, id) => setS((s) => {
      const t = [...s.team];
      const j = id ? t.indexOf(id) : -1;
      if (j >= 0) t[j] = t[i];
      t[i] = id;
      return { team: t };
    }),
    buy: (what, id) => {
      const s = get();
      if (what === 'syrup') { if (s.pearls < 5) return false; setS({ pearls: s.pearls - 5, syrup: s.syrup + 5 }); return true; }
      const k = K[id!];
      const cost = k.rarity === 5 ? 240 : k.rarity === 4 ? 90 : 30;
      if (s.pearls < cost) return false;
      const had = s.keepers[id!];
      setS({ pearls: s.pearls - cost, keepers: { ...s.keepers, [id!]: had ? { ...had, dup: had.dup + 1 } : { lvl: 1, xp: 0, shine: 0, dup: 0, bond: 1, bxp: 0, charm: null, at: Date.now(), read: 0, talked: '' } } });
      return true;
    },
    win: (stage, stars) => {
      const s = get();
      const st = stage.startsWith('q') ? floorStage(+stage.slice(1)) : ST[stage];
      const first = stage.startsWith('q') ? +stage.slice(1) >= s.floor : !s.cleared[stage];
      const r = { coins: st.coins, moons: first ? st.moons : 10, syrup: st.syrup, first };
      const keepers = { ...s.keepers };
      setS({ coins: s.coins + r.coins, moons: s.moons + r.moons, syrup: s.syrup + r.syrup, keepers, cleared: { ...s.cleared, [stage]: Math.max(s.cleared[stage] ?? 0, stars) }, floor: stage.startsWith('q') && first ? s.floor + 1 : s.floor, totals: { ...s.totals, battles: s.totals.battles + 1 } });
      get().bump('battle');
      for (const id of s.team) if (id) get().bondUp(id, 14);
      return r;
    },
    reset: () => setS({ ...fresh() }),
    load: (text) => {
      try { const p = JSON.parse(atob(text.trim())) as Save; if (!p.keepers || typeof p.moons !== 'number') return false; setS({ ...fresh(), ...p }); return true; } catch { return false; }
    },
  };
});
const plain = (s: Game) => Object.fromEntries(Object.entries(s).filter(([, v]) => typeof v !== 'function'));
export const exportSave = () => btoa(JSON.stringify(plain(useGame.getState())));
let t: ReturnType<typeof setTimeout> | undefined;
useGame.subscribe((s) => {
  clearTimeout(t);
  t = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(plain(s))); } catch { /* private mode: play on without saving */ } }, 150);
});

export const member = (s: Save, id: string): TeamMember => { const k = s.keepers[id]; return { id, lvl: k.lvl, shine: k.shine, charm: k.charm ? { id: k.charm, lvl: s.charms[k.charm]?.lvl ?? 1 } : undefined }; };
export const nextStage = (s: Save) => STAGES.find((x) => !s.cleared[x.id]) ?? null;
export const unlocked = (s: Save, id: string) => { const i = STAGES.findIndex((x) => x.id === id); return i === 0 || !!s.cleared[STAGES[i - 1].id]; };
export const badge = (s: Save) => DAILIES.filter((d) => !s.claimed[d.id] && (s.daily[d.id] ?? 0) >= d.need).length + GOALS.filter((g) => !s.goals[g.id] && g.done(s)).length;
export { C, K };
