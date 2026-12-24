// Test bot, injected into the page: runs the action mode faster than real time without drawing.
(() => {
  const S = cm.stage; const W = cm.walk(); const I = W.input; const R = S.composer.render.bind(S.composer); const O = S.renderer.render.bind(S.renderer);
  I.poll = () => {}; // the bot holds the stick
  const quiet = (q) => { S.composer.render = q ? () => {} : R; S.renderer.render = q ? () => {} : O; };
  const rnd = Math.random;
  const step = (dt = 1 / 60) => S.frame(dt);
  const stickTo = (x, z, k = 1) => { const dx = x - W.pos.x; const dz = z - W.pos.z; const L = Math.hypot(dx, dz) || 1; const c = Math.cos(W.camY); const s = Math.sin(W.camY); const wx = dx / L; const wz = dz / L; I.mx = (wx * c - wz * s) * k; I.my = (-wx * s - wz * c) * k; return L; };
  const log = { hurt: 0, faint: 0, dodge: 0 };
  const oldFaint = W.faint.bind(W); W.faint = () => { log.faint++; oldFaint(); };
  window.bot = {
    S, W, I, quiet, step, stickTo, log,
    /** Walk through [x, z, opts] waypoints. Returns where it got stuck, if it did. */
    route(pts, max = 12) { quiet(true); const out = []; for (const [x, z, o = {}] of pts) { let t = 0; let ok = false; while (t < max) { t += 1 / 60; const L = stickTo(x, z, o.rise !== undefined ? 0.5 : 1); if (o.jumpAt !== undefined && L < o.jumpAt && W.grounded) I.press('jump'); if (o.glide && !W.grounded && W.vel.y < 1 && W.st === 'free') I.press('jump'); if (o.sprint) { I.held.add('dodge'); W.sprint = true; } if (o.use && W.prompt?.t === o.use) { I.press('use'); } step(); if (L < (o.r ?? 0.9) && (o.rise === undefined || W.pos.y > o.rise) && (o.y === undefined || Math.abs(W.pos.y - o.y) < 1.2)) { ok = true; break; } } out.push(`${ok ? 'ok' : 'STUCK'} ${x},${z} at ${W.pos.toArray().map((v) => v.toFixed(1))} ${t.toFixed(1)}s ${W.st}`); if (!ok) break; } I.mx = I.my = 0; quiet(false); return out; },
    /** Fight whatever is around until it's quiet. skill 0..1 is how well it dodges. */
    fight(max = 240, skill = 0.6) {
      quiet(true); const t0 = W.time; let hp0 = W.heroes.map((h) => h.hp); let sw = 0; let will = false; let was = false; let n = 0; const seen = new Set(); const roof = W.camp?.id;
      while (W.time - t0 < max && (W.camp || W.cine)) {
        n++; I.held.clear(); const T = W.pick(40); const h = W.hero; const h0 = h.hp; const threat = W.foes.some((e) => !e.dead && ((e.wind > 0.78 && Math.hypot(e.aim.x - W.pos.x, e.aim.z - W.pos.z) < (e.kind === 'muffle' ? 4 : 3)) || (e.kind === 'longquiet' && e.st === 'dive' && e.count > 0.75))) || W.shots.some((s) => s.foe && s.p.distanceTo(W.pos) < 2.2) || W.waves.some((w) => !w.hit && Math.abs(Math.hypot(W.pos.x - w.p.x, W.pos.z - w.p.z) - w.r) < 1.6) || W.drops.some((d) => d.t < 0.25 && Math.hypot(d.p.x - W.pos.x, d.p.z - W.pos.z) < 2.2);
        if (threat && !was) will = rnd() < skill; was = threat;
        if (T) { seen.add(`${T.kind}:${T.st}`); const L = stickTo(T.pos.x, T.pos.z); if (L < T.model.r + 1.6) { I.mx *= 0.02; I.my *= 0.02; } if (threat && will && W.dodgeC > 0) { const a = Math.atan2(W.pos.x - T.pos.x, W.pos.z - T.pos.z) + 1.2; stickTo(W.pos.x + Math.sin(a) * 5, W.pos.z + Math.cos(a) * 5); I.press('dodge'); will = false; log.dodge++; } else if (n % 9 === 0 && L < T.model.r + 6) I.press('atk'); if (n % 30 === 0 && L < 8) { if (h.en >= 100) I.press('ult'); else if (h.cd <= 0) I.press('skill'); } sw += 1 / 60; if (sw > 5 || (h.hp / h.max < 0.25 && sw > 1)) { sw = 0; const c = W.heroes.map((x, i) => [i, x]).filter(([i, x]) => i !== W.cur && !x.dead).sort((a, b) => b[1].hp / b[1].max - a[1].hp / a[1].max)[0]; if (c) I.press(['s1', 's2', 's3'][c[0]]); } }
        else { I.mx = I.my = 0; }
        step(); if (h.hp < h0) log.hurt++;
      }
      I.mx = I.my = 0; quiet(false); return { roof, t: +(W.time - t0).toFixed(1), ready: W.campReady, camp: W.camp?.id ?? null, hp: W.heroes.map((h) => `${h.id} ${h.hp}/${h.max}${h.dead ? ' down' : ''}`), was: hp0, log: { ...log }, st: W.st, seen: [...seen].join(' '), foes: W.foes.map((e) => `${e.kind} ${e.st} ${Math.round(e.hp)}/${e.max}`) };
    },
    wait(s) { quiet(true); for (let t = 0; t < s; t += 1 / 60) step(); quiet(false); },
    draw(dt = 0.016) { quiet(false); step(dt); },
  };
})();
