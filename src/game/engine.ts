import { C, FOES } from './world';
import { edge, K, MIXES, mixKey } from './keepers';
import type { Effect, Flavour, Move, Stat, Who } from './types';

// Pure battle rules. Nothing here touches the screen: every action returns a
// list of events that the 3D view plays back.

export interface Status { stat?: Stat; v: number; turns: number; name: string; dot?: number; kind: 'mod' | 'dot' | 'shield' | 'taunt' }
export interface Unit {
  uid: string; key: string; name: string; side: 'ally' | 'foe'; slot: number; flavour: Flavour; weak: Flavour[]; lvl: number;
  hp: number; max: number; atk: number; def: number; spd: number; crit: number; critDmg: number;
  energy: number; av: number; shield: number; shell: number; shellMax: number; broken: number; taste: Flavour | null;
  st: Status[]; boss: boolean; turns: number; charging: boolean; size: number; art: string; regen: number;
}
export type Ev =
  | { e: 'turn'; uid: string }
  | { e: 'act'; uid: string; kind: 'basic' | 'skill' | 'ult' | 'foe'; name: string; targets: string[]; flavour: Flavour }
  | { e: 'hit'; uid: string; from: string; n: number; crit: boolean; edge: number; flavour: Flavour; hp: number; shield: number; shell: number; last: boolean }
  | { e: 'dot'; uid: string; n: number; hp: number }
  | { e: 'heal'; uid: string; n: number; hp: number }
  | { e: 'shield'; uid: string; n: number; shield: number }
  | { e: 'status'; uid: string; name: string; good: boolean }
  | { e: 'crack'; uid: string }
  | { e: 'mix'; uid: string; name: string }
  | { e: 'energy'; uid: string; v: number }
  | { e: 'oil'; v: number }
  | { e: 'charge'; uid: string; name: string }
  | { e: 'down'; uid: string }
  | { e: 'skip'; uid: string }
  | { e: 'wave'; n: number }
  | { e: 'end'; win: boolean };

export interface TeamMember { id: string; lvl: number; shine: number; charm?: { id: string; lvl: number } }

export const LEVEL_CAP = 60;
const grow = (l: number) => 1 + (l - 1) * 0.085 + Math.pow((l - 1) / 28, 2) * 0.55;
export function stats(m: TeamMember) {
  const k = K[m.id];
  const g = grow(m.lvl) * (1 + m.shine * 0.07);
  const c = m.charm ? C[m.charm.id] : undefined;
  const ck = m.charm ? 1 + (m.charm.lvl - 1) * 0.12 : 1;
  return {
    hp: Math.round(k.base.hp * g * (1 + (c?.hp ?? 0) * ck)), atk: Math.round(k.base.atk * g * (1 + (c?.atk ?? 0) * ck)), def: Math.round(k.base.def * (1 + (g - 1) * 0.72) * (1 + (c?.def ?? 0) * ck)),
    spd: Math.round(k.base.spd * (1 + (c?.spd ?? 0) * ck)), crit: k.base.crit + (c?.crit ?? 0) * ck, energy: 20 + (c?.energy ?? 0),
  };
}
export const power = (m: TeamMember) => { const s = stats(m); return Math.round(s.hp * 0.32 + s.atk * 2.6 + s.def * 1.5 + s.spd * 2 + s.crit * 500); };

export class Battle {
  units: Unit[] = [];
  oil = 3;
  oilMax = 5;
  wave = 0;
  over: null | 'win' | 'lose' = null;
  log: Ev[] = [];
  round = 0;
  current: Unit | null = null;
  constructor(team: TeamMember[], private waves: string[][], private lvl: number, private rnd: () => number = Math.random) {
    team.forEach((m, i) => {
      const k = K[m.id];
      const s = stats(m);
      this.units.push({ uid: `a${i}`, key: m.id, name: k.name, side: 'ally', slot: i, flavour: k.flavour, weak: [], lvl: m.lvl, hp: s.hp, max: s.hp, atk: s.atk, def: s.def, spd: s.spd, crit: s.crit, critDmg: 1.6, energy: Math.min(100, s.energy + 20), av: 10000 / s.spd, shield: 0, shell: 0, shellMax: 0, broken: 0, taste: null, st: [], boss: false, turns: 0, charging: false, size: 1, art: m.id, regen: 1 });
    });
    this.spawn();
    this.log = [];
  }
  get allies() { return this.units.filter((u) => u.side === 'ally' && u.hp > 0); }
  get foes() { return this.units.filter((u) => u.side === 'foe' && u.hp > 0); }
  get waveCount() { return this.waves.length; }
  by(uid: string) { return this.units.find((u) => u.uid === uid)!; }

  private spawn() {
    this.units = this.units.filter((u) => u.side === 'ally');
    const g = 0.46 + this.lvl * 0.062 + Math.pow(this.lvl / 32, 2) * 0.62;
    this.waves[this.wave].forEach((key, i) => {
      const f = FOES[key];
      const hp = Math.round(f.hp * g * (f.boss ? 1.15 : 1.3));
      this.units.push({ uid: `f${this.wave}${i}`, key, name: f.name, side: 'foe', slot: i, flavour: f.flavour, weak: f.weak, lvl: this.lvl, hp, max: hp, atk: Math.round(f.atk * g * (4.6 + this.lvl * 0.045)), def: Math.round(f.def * (0.7 + this.lvl * 0.03)), spd: f.spd, crit: 0.04, critDmg: 1.4, energy: 0, av: 10000 / f.spd + 14 + i * 6, shield: 0, shell: f.shell, shellMax: f.shell, broken: 0, taste: null, st: [], boss: !!f.boss, turns: 0, charging: false, size: f.size, art: f.art, regen: 1 });
    });
  }
  private mod(u: Unit, s: Stat) { return u.st.reduce((a, x) => a + (x.kind === 'mod' && x.stat === s ? x.v : 0), 0); }
  speed(u: Unit) { return Math.max(30, u.spd * (1 + this.mod(u, 'spd'))); }
  /** Upcoming turns for the queue strip. */
  queue(n = 7): Unit[] {
    const sim = this.units.filter((u) => u.hp > 0 && u !== this.current).map((u) => ({ u, av: u.av }));
    if (this.current && this.current.hp > 0) sim.push({ u: this.current, av: 10000 / this.speed(this.current) });
    const out: Unit[] = this.current ? [this.current] : [];
    while (out.length < n && sim.length) {
      sim.sort((a, b) => a.av - b.av);
      const x = sim[0];
      const d = x.av;
      sim.forEach((y) => (y.av -= d));
      out.push(x.u);
      x.av = 10000 / this.speed(x.u);
    }
    return out;
  }
  /** Advance to the next unit. Returns events for start-of-turn effects. */
  next(): { unit: Unit | null; ev: Ev[] } {
    this.log = [];
    if (this.over) return { unit: null, ev: [] };
    const live = this.units.filter((u) => u.hp > 0);
    live.sort((a, b) => a.av - b.av);
    const u = live[0];
    const d = Math.max(0, u.av);
    live.forEach((x) => (x.av -= d));
    this.current = u;
    u.turns++;
    this.round++;
    this.log.push({ e: 'turn', uid: u.uid });
    for (const s of u.st) if (s.kind === 'dot' && u.hp > 0) {
      const n = Math.max(1, Math.round(s.dot!));
      u.hp = Math.max(0, u.hp - n);
      this.log.push({ e: 'dot', uid: u.uid, n, hp: u.hp });
    }
    if (u.hp <= 0) { this.fall(u); u.av = 1e9; const ev = this.log; this.check(); return { unit: null, ev }; }
    if (u.side === 'foe' && u.broken > 0) {
      u.broken = 0;
      u.shell = u.shellMax;
      u.charging = false;
      this.log.push({ e: 'skip', uid: u.uid });
      this.finish(u);
      return { unit: null, ev: this.log };
    }
    return { unit: u, ev: this.log };
  }
  private finish(u: Unit) {
    u.st.forEach((s) => s.turns--);
    if (u.st.some((s) => s.kind === 'shield' && s.turns <= 0)) u.shield = 0;
    u.st = u.st.filter((s) => s.turns > 0);
    u.av = 10000 / this.speed(u);
    this.current = null;
    this.check();
  }
  private check() {
    if (this.over) return;
    if (!this.allies.length) { this.over = 'lose'; this.log.push({ e: 'end', win: false }); return; }
    if (!this.foes.length) {
      if (this.wave < this.waves.length - 1) {
        this.wave++;
        this.spawn();
        this.units.forEach((x) => { if (x.side === 'ally' && x.hp > 0) x.energy = Math.min(100, x.energy + 10); });
        this.log.push({ e: 'wave', n: this.wave });
      } else { this.over = 'win'; this.log.push({ e: 'end', win: true }); }
    }
  }
  private fall(u: Unit) { u.hp = 0; u.st = []; u.shield = 0; this.log.push({ e: 'down', uid: u.uid }); }

  can(u: Unit, kind: 'basic' | 'skill' | 'ult') { return kind === 'basic' || (kind === 'skill' ? this.oil > 0 : u.energy >= 100); }
  /** timing: 0 miss, 1 good, 2 perfect */
  act(uid: string, kind: 'basic' | 'skill' | 'ult', targetUid?: string, timing = 1): Ev[] {
    this.log = [];
    const u = this.by(uid);
    const m: Move = K[u.key][kind];
    if (kind === 'basic') this.setOil(1);
    if (kind === 'skill') this.setOil(-1);
    const main = targetUid ? this.by(targetUid) : m.aim === 'ally' ? u : this.foes[0];
    const t = [0.92, 1.1, 1.3][timing];
    const targets = [...new Set(m.fx.flatMap((f) => ('who' in f ? this.pick(u, f.who, main) : [])).map((x) => x.uid))];
    this.log.push({ e: 'act', uid, kind, name: m.name, targets, flavour: u.flavour });
    this.run(u, m.fx, main, t);
    if (kind === 'ult') u.energy = 5; else this.gain(u, (kind === 'basic' ? 22 : 30) + (timing === 2 ? 8 : 0));
    this.finish(u);
    return this.log;
  }
  /** Ultimates may also be used out of turn. */
  interrupt(uid: string, targetUid?: string, timing = 1): Ev[] {
    this.log = [];
    const u = this.by(uid);
    const m = K[u.key].ult;
    const main = targetUid ? this.by(targetUid) : m.aim === 'ally' ? u : this.foes[0];
    const targets = [...new Set(m.fx.flatMap((f) => ('who' in f ? this.pick(u, f.who, main) : [])).map((x) => x.uid))];
    this.log.push({ e: 'act', uid, kind: 'ult', name: m.name, targets, flavour: u.flavour });
    u.energy = 5;
    this.run(u, m.fx, main, [0.92, 1.1, 1.3][timing]);
    this.check();
    return this.log;
  }
  foeAct(u: Unit): Ev[] {
    this.log = [];
    const f = FOES[u.key];
    let mv = f.moves[0];
    if (u.charging) { mv = f.moves.find((x) => x.charge)!; u.charging = false; }
    else {
      for (const x of f.moves) if (x.every && u.turns % x.every === 0) mv = x;
      if (mv.charge) {
        u.charging = true;
        this.log.push({ e: 'charge', uid: u.uid, name: mv.name });
        this.finish(u);
        return this.log;
      }
    }
    const taunt = this.allies.filter((a) => a.st.some((s) => s.kind === 'taunt'));
    const pool = taunt.length ? taunt : this.allies;
    const main = pool[Math.floor(this.rnd() * pool.length)];
    const targets = [...new Set(mv.fx.flatMap((x) => ('who' in x ? this.pick(u, x.who, main) : [])).map((x) => x.uid))];
    this.log.push({ e: 'act', uid: u.uid, kind: 'foe', name: mv.name, targets, flavour: u.flavour });
    this.run(u, mv.fx, main, 1);
    this.finish(u);
    return this.log;
  }
  private setOil(d: number) { this.oil = Math.max(0, Math.min(this.oilMax, this.oil + d)); this.log.push({ e: 'oil', v: this.oil }); }
  private gain(u: Unit, v: number) { if (u.side !== 'ally' || u.hp <= 0) return; u.energy = Math.min(100, u.energy + v); this.log.push({ e: 'energy', uid: u.uid, v: u.energy }); }

  private pick(u: Unit, who: Who, main?: Unit): Unit[] {
    const mine = u.side === 'ally' ? this.allies : this.foes;
    const other = u.side === 'ally' ? this.foes : this.allies;
    switch (who) {
      case 'self': return [u];
      case 'allies': return mine;
      case 'foes': return other;
      case 'ally': return main && main.side === u.side && main.hp > 0 ? [main] : [u];
      case 'weakest': return [...mine].sort((a, b) => a.hp / a.max - b.hp / b.max).slice(0, 1);
      case 'target': return main && main.hp > 0 && main.side !== u.side ? [main] : other.slice(0, 1);
      case 'blast': { const t = main && main.hp > 0 && main.side !== u.side ? main : other[0]; if (!t) return []; return [t, ...other.filter((x) => x !== t && Math.abs(x.slot - t.slot) === 1)]; }
    }
  }
  private run(u: Unit, fx: Effect[], main: Unit | undefined, timing: number) {
    for (const f of fx) {
      if (f.k === 'taunt') { u.st = u.st.filter((s) => s.kind !== 'taunt'); u.st.push({ kind: 'taunt', v: 0, turns: f.turns + 1, name: 'Taunting' }); this.log.push({ e: 'status', uid: u.uid, name: 'Taunting', good: true }); continue; }
      if (f.k === 'oil') { this.setOil(f.v); continue; }
      const ts = this.pick(u, f.who, main);
      const a = u.atk * (1 + this.mod(u, 'atk'));
      if (f.k === 'dmg') {
        const hits = f.hits ?? 1;
        for (let h = 0; h < hits; h++) for (const [i, t] of ts.entries()) if (t.hp > 0) this.strike(u, t, f.mult * (f.who === 'blast' && i > 0 ? 0.5 : 1) * timing, (f.shell ?? 1) * (f.who === 'blast' && i > 0 ? 0.5 : 1) / Math.sqrt(hits), h === hits - 1);
        continue;
      }
      for (const t of ts) {
        if (t.hp <= 0) continue;
        switch (f.k) {
          case 'heal': this.heal(t, Math.round((a * f.mult + t.max * 0.03) * (u.side === 'ally' ? timing : 1))); break;
          case 'shield': { const n = Math.round((u.def * f.mult + u.max * 0.05 * f.mult) * timing); t.shield = Math.max(t.shield, n); t.st = t.st.filter((s) => s.kind !== 'shield'); t.st.push({ kind: 'shield', v: n, turns: f.turns + 1, name: 'Shield' }); this.log.push({ e: 'shield', uid: t.uid, n, shield: t.shield }); break; }
          case 'mod': this.status(t, { kind: 'mod', stat: f.stat, v: f.v, turns: f.turns + (t === u ? 1 : 0), name: f.name }); break;
          case 'dot': t.st = t.st.filter((s) => !(s.kind === 'dot' && s.name === 'Smouldering')); t.st.push({ kind: 'dot', v: 0, dot: a * f.mult, turns: f.turns, name: 'Smouldering' }); this.log.push({ e: 'status', uid: t.uid, name: 'Smouldering', good: false }); break;
          case 'energy': this.gain(t, f.v); break;
          case 'push': if (t.boss && f.v > 0) t.av += (10000 / this.speed(t)) * f.v * 0.5; else t.av = Math.max(0, t.av + (10000 / this.speed(t)) * f.v); if (t !== u) this.log.push({ e: 'status', uid: t.uid, name: f.v > 0 ? 'Slowed' : 'Hurried', good: f.v < 0 }); break;
          case 'cleanse': t.st = t.st.filter((s) => s.kind === 'shield' || s.kind === 'taunt' || (s.kind === 'mod' && s.v > 0)); break;
        }
      }
    }
  }
  private status(t: Unit, s: Status) { t.st = t.st.filter((x) => x.name !== s.name); t.st.push(s); this.log.push({ e: 'status', uid: t.uid, name: s.name, good: s.v > 0 }); }
  private heal(t: Unit, n: number) { const q = Math.min(n, t.max - t.hp); t.hp += q; this.log.push({ e: 'heal', uid: t.uid, n: q, hp: t.hp }); }

  private strike(u: Unit, t: Unit, mult: number, shellK: number, last: boolean) {
    const a = u.atk * (1 + this.mod(u, 'atk'));
    const def = Math.max(0, t.def * (1 + this.mod(t, 'def')));
    const eg = edge(u.flavour, t.flavour);
    const crit = this.rnd() < u.crit + this.mod(u, 'crit');
    let n = a * mult * (260 / (260 + def)) * eg * (1 + this.mod(u, 'dmg')) * (crit ? u.critDmg : 1) * (t.side === 'foe' ? (t.broken ? 1.45 : t.shell > 0 ? 0.88 : 1) : 1) * (0.95 + this.rnd() * 0.1);
    n = Math.max(1, Math.round(n));
    const ab = Math.min(t.shield, n);
    t.shield -= ab;
    t.hp = Math.max(0, t.hp - (n - ab));
    // shells only give way to flavours the foe is weak to
    let cracked = false;
    if (t.side === 'foe' && !t.broken && t.shell > 0) {
      t.shell = Math.max(0, t.shell - 15 * shellK * (t.weak.includes(u.flavour) ? 1.6 : 0.45));
      if (t.shell <= 0) { t.broken = 1; t.charging = false; t.av += (10000 / this.speed(t)) * 0.3; cracked = true; }
    }
    this.log.push({ e: 'hit', uid: t.uid, from: u.uid, n, crit, edge: eg, flavour: u.flavour, hp: t.hp, shield: t.shield, shell: t.shell, last });
    if (cracked) this.log.push({ e: 'crack', uid: t.uid });
    if (t.side === 'ally') this.gain(t, 8);
    if (t.hp <= 0) { this.fall(t); if (u.side === 'ally') this.gain(u, 10); return; }
    if (u.side === 'ally' && last) this.mix(u, t);
  }
  private mix(u: Unit, t: Unit) {
    const prev = t.taste;
    if (!prev) { t.taste = u.flavour; return; }
    if (prev === u.flavour) return;
    t.taste = null;
    const key = mixKey(prev, u.flavour);
    this.log.push({ e: 'mix', uid: t.uid, name: MIXES[key].name });
    const a = u.atk * (1 + this.mod(u, 'atk'));
    const raw = (x: Unit, m: number) => { const n = Math.round(a * m * (260 / (260 + x.def))); x.hp = Math.max(0, x.hp - n); this.log.push({ e: 'hit', uid: x.uid, from: u.uid, n, crit: false, edge: 1, flavour: u.flavour, hp: x.hp, shield: x.shield, shell: x.shell, last: true }); if (x.hp <= 0) this.fall(x); };
    switch (key) {
      case 'spicy+sweet': t.st = t.st.filter((s) => s.name !== 'Sticky'); t.st.push({ kind: 'dot', v: 0, dot: a * 0.45, turns: 2, name: 'Sticky' }); this.log.push({ e: 'status', uid: t.uid, name: 'Burning', good: false }); break;
      case 'sour+sweet': for (const x of [...this.foes]) raw(x, 0.42); break;
      case 'bitter+salty': this.allies.forEach((x) => this.gain(x, 8)); break;
      case 'sour+spicy': raw(t, 0.9); break;
      case 'salty+sweet': t.av += (10000 / this.speed(t)) * (t.boss ? 0.12 : 0.25); this.log.push({ e: 'status', uid: t.uid, name: 'Slowed', good: false }); break;
      case 'bitter+sweet': this.allies.forEach((x) => this.heal(x, Math.round(a * 0.4))); break;
      case 'salty+spicy': if (!t.broken && t.shell > 0) { t.shell = Math.max(0, t.shell - 22); if (t.shell <= 0) { t.broken = 1; t.charging = false; this.log.push({ e: 'crack', uid: t.uid }); } } break;
      case 'salty+sour': this.status(t, { kind: 'mod', stat: 'def', v: -0.25, turns: 2, name: 'Brined' }); break;
      case 'bitter+spicy': this.status(t, { kind: 'mod', stat: 'atk', v: -0.2, turns: 2, name: 'Charred' }); break;
      case 'bitter+sour': this.status(u, { kind: 'mod', stat: 'crit', v: 0.2, turns: 3, name: 'Sharpened' }); break;
    }
  }
  /** Reasonable autoplay, also used by the balance simulator. */
  auto(u: Unit): { kind: 'basic' | 'skill' | 'ult'; target?: string } {
    const k = K[u.key];
    const foes = [...this.foes].sort((a, b) => (b.weak.includes(u.flavour) ? 1 : 0) - (a.weak.includes(u.flavour) ? 1 : 0) || a.hp - b.hp);
    const low = [...this.allies].sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
    const hurt = low.hp / low.max;
    const aim = (m: Move) => (m.aim === 'foe' ? foes[0]?.uid : m.aim === 'ally' ? (k.role === 'Mender' ? low.uid : [...this.allies].filter((x) => x !== u).sort((a, b) => b.atk - a.atk)[0]?.uid ?? u.uid) : undefined);
    if (u.energy >= 100 && (k.role !== 'Mender' || hurt < 0.75)) return { kind: 'ult', target: aim(k.ult) };
    const want = k.role === 'Mender' ? hurt < 0.68 : k.role === 'Warden' ? !u.st.some((s) => s.kind === 'taunt') && this.oil > 1 : k.role === 'Mixer' ? this.oil > 1 && u.turns % 2 === 1 : this.oil > 1;
    if (want && this.oil > 0) return { kind: 'skill', target: aim(k.skill) };
    return { kind: 'basic', target: foes[0]?.uid };
  }
}
