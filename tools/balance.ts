import { Battle, TeamMember } from '../src/game/engine';
import { floorStage, STAGES } from '../src/game/world';
const mk = (ids: string[], lvl: number, charm = true): TeamMember[] => ids.map((id) => ({ id, lvl, shine: 0, charm: charm ? { id: 'bell', lvl: 1 } : undefined }));
function sim(team: TeamMember[], waves: string[][], lvl: number) {
  const b = new Battle(team, waves, lvl);
  let n = 0;
  while (!b.over && n++ < 400) { const { unit } = b.next(); if (!unit) continue; if (unit.side === 'foe') b.foeAct(unit); else { const a = b.auto(unit); b.act(unit.uid, a.kind, a.target, 1); } }
  return { win: b.over === 'win', n, hp: b.allies.reduce((s, a) => s + a.hp / a.max, 0) / 4 };
}
const teams = { starter: ['toma', 'hina', 'arare', 'jun'], low: ['toma', 'hina', 'suzu', 'rin'], good: ['kohaku', 'sorane', 'arare', 'malli'] };
for (const s of [...STAGES, floorStage(5), floorStage(10), floorStage(20)])
  console.log(s.id.padEnd(5), String(s.lvl).padStart(3), Object.entries(teams).map(([k, ids]) => { const r = Array.from({ length: 60 }, () => sim(mk(ids, Math.max(1, s.lvl - 5)), s.waves, s.lvl)); return `${k}: ${Math.round((r.filter((x) => x.win).length / 60) * 100)}% ${Math.round(r.reduce((a, x) => a + x.n, 0) / 60)}t ${(r.reduce((a, x) => a + x.hp, 0) / 60).toFixed(2)}hp`; }).join('  |  '));
