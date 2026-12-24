// Plays the action mode's story from a first save to the last lantern. usage: node tools/play.mjs tools/tour.mjs
import { readFileSync } from 'node:fs';
export default async ({ p, shot }) => {
  const ok = (c, m) => console.log(c ? 'ok  ' : 'FAIL', m);
  await p.click('.title'); await p.waitForSelector('.story', { timeout: 20000 }); await p.waitForTimeout(900); await p.click('.skip .btn:last-child');
  await p.waitForSelector('.slot .btn.pink', { timeout: 20000 }); ok(true, 'prologue leads to the machine');
  const n = await p.evaluate(() => { const r = cm.game.getState().pull(10); cm.ui.getState().go({ s: 'home' }); return r.length; }); ok(n === 10, 'first ten pulled');
  await p.waitForTimeout(1500); if (await p.locator('.login .btn').count()) await p.click('.login .btn');
  await p.click('.ticket.out'); await p.waitForFunction(() => cm.hud.getState().ready && !cm.ui.getState().wipe, null, { timeout: 60000 }); ok(true, 'stepped outside with ' + (await p.evaluate(() => cm.walk().heroes.map((h) => `${h.id} ${h.max}`).join(', '))));
  const inject = () => p.evaluate(readFileSync(new URL('./bot.js', import.meta.url), 'utf8'));
  await inject();
  for (const id of ['laundry', 'arcade', 'green', 'water', 'bell', 'library', 'harbour']) {
    // spend everything earned so far on the squad, the way a player would
    await p.evaluate(() => { const g = cm.game.getState(); const t = g.team.filter(Boolean).slice(0, 3); for (let i = 0; i < 400; i++) { const s = cm.game.getState(); const k = [...t].sort((a, b) => s.keepers[a].lvl - s.keepers[b].lvl)[0]; if (!s.feed(k, 1) && cm.game.getState().syrup === s.syrup) break; } });
    let tries = 0; let r;
    do {
      tries++;
      await p.evaluate(async (id) => { const { W } = bot; await W.enter(); W.heroes.forEach((h) => { h.hp = h.max; h.dead = false; }); const r = W.level.R(id); W.pos.copy(r.spawn); W.safe.copy(r.spawn); W.grounded = true; bot.quiet(true); for (let i = 0; i < 400 && !W.camp && W.active && W.input.on; i++) { bot.stickTo(r.x, r.z); bot.step(); } bot.quiet(false); }, id);
      if (id === 'library' && tries === 1) { await p.waitForSelector('.story', { timeout: 20000 }); await p.waitForTimeout(1200); await shot('tour-r1'); await p.click('.skip .btn:last-child'); await p.waitForFunction(() => cm.ui.getState().at.s === 'walk' && cm.hud.getState().ready && !cm.ui.getState().wipe, null, { timeout: 60000 }); ok(true, 'reading-room scene returns to the roof'); await p.evaluate(() => { cm.walk().input.poll = () => {}; bot.quiet(true); for (let i = 0; i < 200 && !bot.W.camp; i++) bot.step(); }); }
      r = await p.evaluate(() => bot.fight(500, 0.45)); if (!r.ready) await p.evaluate(() => bot.wait(4));
    } while (!r.ready && tries < 4);
    ok(!!r.ready, `${id}: ${r.t}s, tries ${tries}, levels ${await p.evaluate(() => bot.W.heroes.map((h) => cm.game.getState().keepers[h.id].lvl).join('/'))}, ${r.hp.join(', ')}`);
    await p.evaluate((id) => { const { W, I } = bot; const r = W.level.R(id); W.pos.set(r.lamp.x + 1.6, r.y + 0.1, r.lamp.z + 1.6); W.st = 'free'; bot.wait(0.5); I.press('use'); bot.wait(5.5); bot.draw(); }, id);
    await p.waitForSelector('.result.win .btn', { timeout: 10000 }); if (id === 'laundry') { await p.waitForTimeout(500); await shot('tour-lit'); } await p.click('.result.win .btn');
    if (id === 'library' || id === 'harbour') { await p.waitForSelector('.story', { timeout: 20000 }); await p.waitForTimeout(1200); await p.click('.skip .btn:last-child'); await p.waitForFunction(() => cm.ui.getState().at.s === 'walk' && cm.hud.getState().ready && !cm.ui.getState().wipe, null, { timeout: 60000 }); await p.evaluate(() => { cm.walk().input.poll = () => {}; }); ok(true, 'after-scene returns to the roof'); }
    else await p.evaluate(() => bot.wait(5));
  }
  ok((await p.evaluate(() => cm.game.getState().walk.lit.length)) === 7, 'all seven lit'); await p.evaluate(() => bot.draw()); await shot('tour-end');
  await p.reload(); await p.waitForFunction('window.cm'); ok((await p.evaluate(() => cm.game.getState().walk.lit.length)) === 7, 'progress survives a reload');
};
