// Plays the whole campaign with an average player who feeds everyone evenly.
import { Battle, TeamMember } from '../src/game/engine';
import { STAGES } from '../src/game/world';
const xpFor = (l: number) => Math.round(60 + l * 24 + l * l * 0.6);
for (const ids of [['hina', 'toma', 'jun', 'kohaku'], ['hina', 'toma', 'kaede', 'arare'], ['hina', 'toma', 'suzu', 'malli']]) {
  let syrup = 10; const lv = ids.map(() => 1); const xp = ids.map(() => 0); let coins = 1500; let line = '';
  for (const s of STAGES) {
    while (syrup > 0 && coins >= 30) { const i = lv.indexOf(Math.min(...lv)); syrup--; coins -= 30; xp[i] += 160; while (xp[i] >= xpFor(lv[i])) { xp[i] -= xpFor(lv[i]); lv[i]++; } }
    let w = 0; let turns = 0; const N = 80;
    for (let k = 0; k < N; k++) { const team: TeamMember[] = ids.map((id, i) => ({ id, lvl: lv[i], shine: 0 })); const b = new Battle(team, s.waves, s.lvl); let n = 0; while (!b.over && n++ < 500) { const { unit } = b.next(); if (!unit) continue; if (unit.side === 'foe') b.foeAct(unit); else { const a = b.auto(unit); b.act(unit.uid, a.kind, a.target, 1); } } if (b.over === 'win') w++; turns += n; }
    line += `${s.id} lv${Math.min(...lv)}/${s.lvl} ${Math.round((w / N) * 100)}% ${Math.round(turns / N)}t | `;
    syrup += s.syrup; coins += s.coins;
  }
  console.log(ids.join(' '), '\n  ', line);
}
