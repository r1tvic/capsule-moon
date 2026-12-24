// Balance check: a bot clears every roof. usage: node tools/play.mjs tools/roofs.mjs 640x360
// with URL=http://localhost:5173/?still, and optionally TEAM=rin,toma,jun  SKILL=0.5,0.1  ONLY=laundry,library
import { readFileSync } from 'node:fs';
export default async ({ p }) => {
  const lv = { laundry: 2, arcade: 7, green: 11, water: 14, bell: 18, library: 24, harbour: 31 };
  const only = process.env.ONLY?.split(',') ?? Object.keys(lv);
  const team = (process.env.TEAM ?? 'kohaku,rin,toma').split(',');
  await p.evaluate((team) => {
    const ks = {};
    for (const k of [...team, 'hina']) ks[k] = { lvl: 5, xp: 0, shine: 0, dup: 0, bond: 1, bxp: 0, charm: null, at: 1, read: 0, talked: '' };
    cm.game.getState().set({ keepers: ks, team: [...team, 'hina'], lead: team[0], seen: { prologue: true, walkIntro: true, r1: true, r1b: true, r2: true } });
    cm.ui.getState().go({ s: 'walk' });
  }, team);
  await p.waitForFunction(() => cm.hud.getState().ready, null, { timeout: 60000 });
  await p.evaluate(readFileSync(new URL('./bot.js', import.meta.url), 'utf8'));
  for (const sk of (process.env.SKILL ?? '0.5').split(',').map(Number)) for (const id of only) {
    await p.evaluate((l) => { const g = cm.game.getState(); const ks = {}; for (const k in g.keepers) ks[k] = { ...g.keepers[k], lvl: l }; g.set({ keepers: ks, walk: { ...g.walk, lit: [] } }); bot.W.campReady = null; }, lv[id]);
    console.log(await p.evaluate(async ({ id, sk }) => {
      const { W } = bot; await W.enter(); W.heroes.forEach((h) => { h.hp = h.max; h.en = 0; h.dead = false; });
      const r = W.level.R(id); bot.log.hurt = bot.log.faint = bot.log.dodge = 0; W.pos.copy(r.spawn); W.safe.copy(r.spawn); W.grounded = true; bot.quiet(true);
      for (let i = 0; i < 400 && !W.camp; i++) { bot.stickTo(r.x, r.z); bot.step(); }
      const o = bot.fight(400, sk); return `${id}, dodging ${sk}: ${o.ready ? 'won' : 'lost'} in ${o.t}s, hit ${o.log.hurt} times, ${o.log.faint} down. ${o.hp.join(', ')}`;
    }, { id, sk }));
  }
};
