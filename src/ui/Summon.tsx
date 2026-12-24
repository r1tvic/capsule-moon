import { useCallback, useEffect, useRef, useState } from 'react';
import { stage } from '../stage/stage';
import { K, KEEPERS, FLAVOURS } from '../game/keepers';
import { C } from '../game/world';
import { ONE, PITY5, Pull, TEN, useGame } from '../game/store';
import { music, sound } from '../audio/engine';
import type { Rarity } from '../game/types';
import { useUi } from './state';
import { Btn, Card, Face, Flav, Money, Sheet, Stars, Top, Toy } from './bits';

export function Summon() {
  const g = useGame();
  const ui = useUi();
  const [info, setInfo] = useState<null | 'rates' | 'log'>(null);
  const f = K[g.focus];
  const wide = innerWidth / innerHeight > 1;
  useEffect(() => { const s = stage(); s.sky.mood('night'); s.shot('machine', 1.2); s.summon.end(); s.gradeTarget.blur = 0; music('market'); }, []);
  useEffect(() => { void stage().cast([{ id: g.focus, x: wide ? 0.8 : 0.5, h: wide ? 1.02 : 0.6, dy: wide ? 0.12 : -0.3, mood: 'happy' }]); }, [g.focus, wide]);
  const go = (n: 1 | 10) => {
    const pulls = g.pull(n);
    if (!pulls) { sound.no(); ui.toast('Not enough moonlets. Shifts and the notice board pay out more.', 'no'); return; }
    ui.go({ s: 'crank', pulls });
  };
  const first = g.pulls === 0;
  return (
    <div className="summon">
      <Top title="The machine" back={() => ui.go({ s: 'home' })} ks={['moons', 'pearls']} />
      <div className="leaflet" style={{ '--c': f.color, '--c2': f.color2 } as React.CSSProperties}>
        <h2>{f.name}</h2>
        <p className="line"><Stars n={5} size={18} /><Flav f={f.flavour} /> {FLAVOURS[f.flavour].name} {f.role.toLowerCase()}</p>
        <p>{f.tag}.</p>
        <p className="fine">Half of all five-star keepers will be the one you pick here.</p>
        <div className="pickers">{KEEPERS.filter((k) => k.rarity === 5).map((k) => <button key={k.id} className={k.id === g.focus ? 'on' : ''} aria-label={k.name} onClick={() => { sound.tap(); g.set({ focus: k.id }); }}><Face id={k.id} size={58} /></button>)}</div>
      </div>
      <div className="slot">
        <p>{first ? 'Your first ten always includes a five-star keeper.' : `A five-star is guaranteed within ${PITY5 - g.pity5} turns.`}</p>
        <div className="row">
          {!first && <Btn big onClick={() => go(1)} off={g.moons < ONE}><span>Turn once</span><i><Money k="moons" />{ONE}</i></Btn>}
          <Btn big tone="pink" onClick={() => go(10)} off={g.moons < TEN}><span>Turn ten times</span><i><Money k="moons" />{TEN.toLocaleString('en-IN')}</i></Btn>
        </div>
        <div className="row small"><button onClick={() => { sound.tap(); setInfo('rates'); }}>What's inside</button><button onClick={() => { sound.tap(); setInfo('log'); }}>Past turns</button></div>
      </div>
      {info === 'rates' && <Sheet title="What's inside" onClose={() => setInfo(null)}><div className="rates"><p>Moonlets are only earned by playing. Nothing here costs real money.</p><table><tbody><tr><td><Stars n={5} /></td><td>3%</td><td>86% keepers, 14% charms. From the 46th turn without one the chance climbs, and the 60th is certain.</td></tr><tr><td><Stars n={4} /></td><td>17%</td><td>62% keepers, 38% charms. At least one in every ten turns.</td></tr><tr><td><Stars n={3} /></td><td>80%</td><td>34% keepers, 66% charms.</td></tr></tbody></table><p>A keeper you already have becomes a spare part for them, which makes them stronger. You also get spare parts to use in the swap shop.</p></div></Sheet>}
      {info === 'log' && <Sheet title="Past turns" onClose={() => setInfo(null)}><ul className="log">{g.history.length ? g.history.slice(0, 60).map((h, i) => <li key={i} className={`r${h.r}`}><Stars n={h.r} size={13} /> {h.k === 'keeper' ? K[h.id].name : C[h.id].name}</li>) : <li>You haven't turned the crank yet.</li>}</ul></Sheet>}
    </div>
  );
}

export function Crank({ pulls }: { pulls: Pull[] }) {
  const ui = useUi();
  const best = Math.max(...pulls.map((p) => p.rarity)) as Rarity;
  const [hint, setHint] = useState(true);
  const done = useRef(false);
  const last = useRef<number | null>(null);
  const auto = useRef(0);
  const finish = useCallback(async () => {
    if (done.current) return;
    done.current = true;
    setHint(false);
    const s = stage();
    pulls.filter((p) => p.kind === 'keeper').slice(0, 4).forEach((p) => void s.rig(p.id));
    await s.summon.charge(best);
    await s.summon.drop(best);
    await s.summon.open(best);
    ui.go({ s: 'reveal', pulls });
  }, [best, pulls, ui]);
  useEffect(() => { const s = stage(); s.hideCast(); s.summon.begin(); s.shot('crank', 0.9); music('crank'); return () => { cancelAnimationFrame(auto.current); }; }, []);
  const add = (d: number) => { if (done.current) return; const k = stage().summon.turn(d); if (k >= 1) void finish(); };
  const spin = () => { let p = performance.now(); const f = (n: number) => { add(((n - p) / 1000) * 5.2); p = n; if (!done.current) auto.current = requestAnimationFrame(f); }; auto.current = requestAnimationFrame(f); };
  const ang = (e: React.PointerEvent) => { const V = stage().market.machine; const c = stage().project(V.crank.getWorldPosition(V.crank.position.clone())); return Math.atan2(e.clientY - c.y, e.clientX - c.x); };
  return (
    <div className="cranking" onPointerDown={(e) => { last.current = ang(e); (e.target as Element).setPointerCapture?.(e.pointerId); }} onPointerMove={(e) => { if (last.current === null) return; const a = ang(e); let d = a - last.current; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; last.current = a; if (Math.abs(d) < 1) add(Math.abs(d) * 0.9); }} onPointerUp={() => { last.current = null; }}>
      {hint && <div className="hint"><p>Drag around the dial to turn it</p><Btn onClick={spin}>Turn it for me</Btn></div>}
      <div className="skip"><Btn tone="night" onClick={() => { done.current = true; cancelAnimationFrame(auto.current); stage().summon.end(); ui.go({ s: 'haul', pulls }); }}>Skip</Btn></div>
    </div>
  );
}

export function Reveal({ pulls }: { pulls: Pull[] }) {
  const ui = useUi();
  const [i, setI] = useState(0);
  const [on, setOn] = useState(false);
  const busy = useRef(true);
  const p = pulls[i];
  const k = p.kind === 'keeper' ? K[p.id] : null;
  const wide = innerWidth / innerHeight > 1;
  useEffect(() => {
    let live = true;
    busy.current = true;
    setOn(false);
    const s = stage();
    (async () => {
      s.summon.end();
      s.shot('sky', i ? 0.6 : 0.01);
      s.sky.mood(p.rarity === 5 ? 'dusk' : p.rarity === 4 ? 'night' : 'deep');
      s.gradeTarget.dark = p.rarity === 3 ? 0.35 : 0.12;
      if (k) {
        const r = await s.rig(p.id);
        if (!live) return;
        await s.cast([{ id: p.id, x: wide ? 0.62 : 0.5, h: wide ? 1.1 : 0.86, dy: wide ? 0.12 : -0.06, mood: 'happy' }]);
        if (!live) return;
        r.silhouette(1, k.color);
        if (p.rarity === 5) { s.lines(1); await s.wait(0.75); s.lines(0); } else await s.wait(p.rarity === 4 ? 0.4 : 0.15);
        if (!live) return;
        s.flash(p.rarity === 5 ? 1 : 0.6, '#fff8ea');
        if (p.rarity >= 4) { sound.burst(p.rarity); s.shake(0.3); for (let q = 0; q < p.rarity - 2; q++) setTimeout(() => live && s.boom(undefined, undefined, undefined, undefined, true), q * 260); } else sound.open();
        void s.tween(0.4, (t) => r.silhouette(1 - t, k.color));
      } else { s.hideCast(); sound.open(); }
      setOn(true);
      for (let q = 0; q < p.rarity; q++) setTimeout(() => live && sound.star(q), 180 + q * 90);
      setTimeout(() => { busy.current = false; }, p.rarity === 5 ? 700 : 260);
    })();
    return () => { live = false; };
  }, [i]); // eslint-disable-line
  const end = () => { const s = stage(); s.lines(0); s.gradeTarget.dark = 0; ui.go({ s: 'haul', pulls }); };
  const next = () => { if (busy.current) return; if (i + 1 < pulls.length) { pulls.slice(i + 1, i + 3).forEach((q) => q.kind === 'keeper' && void stage().rig(q.id)); setI(i + 1); } else end(); };
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); next(); } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); });
  return (
    <div className={`reveal r${p.rarity}`} onClick={next}>
      {on && (
        <div key={i} className={`who${k ? '' : ' charm'}`} style={{ '--c': k?.color ?? '#ff9d3c', '--c2': k?.color2 ?? '#ffd23f' } as React.CSSProperties}>
          {!k && <div className="toybig"><Toy id={p.id} size={230} /></div>}
          <div className="stamp"><Stars n={p.rarity} size={34} /></div>
          <h2>{k ? k.name : C[p.id].name}</h2>
          {k ? <><p className="line"><Flav f={k.flavour} size={30} /> {FLAVOURS[k.flavour].name} {k.role.toLowerCase()} from the {k.stall.toLowerCase()} stall</p><blockquote>{p.fresh ? k.hello : 'Another one? Good. I could use the spare parts.'}</blockquote></> : <p className="line">{C[p.id].text}</p>}
          {p.fresh ? <span className="sticker">New</span> : p.extra ? <span className="sticker dull">{p.extra}</span> : null}
        </div>
      )}
      <div className="skip"><span>{i + 1} of {pulls.length}</span>{pulls.length > 1 && <Btn tone="night" onClick={end}>Skip</Btn>}</div>
    </div>
  );
}

export function Haul({ pulls }: { pulls: Pull[] }) {
  const ui = useUi();
  const g = useGame();
  useEffect(() => { const s = stage(); s.hideCast(); s.summon.end(); s.sky.mood('night'); s.gradeTarget.dark = 0.3; s.shot('machine', 0.9); music('market'); return () => { s.gradeTarget.dark = 0; }; }, []);
  const first = !g.cleared['1-1'];
  const again = () => { const q = g.pull(pulls.length === 10 ? 10 : 1); if (q) ui.go({ s: 'crank', pulls: q }); else { sound.no(); ui.toast('Not enough moonlets', 'no'); } };
  return (
    <div className="haul">
      <h2>{pulls.length > 1 ? 'Ten capsules, opened' : 'One capsule, opened'}</h2>
      <div className={`grid n${pulls.length}`}>{pulls.map((p, i) => <span key={i} style={{ animationDelay: `${i * 55}ms` }}><Card id={p.id} kind={p.kind} rarity={p.rarity} fresh={p.fresh} extra={p.extra} /></span>)}</div>
      <div className="row">{first ? <Btn big tone="pink" onClick={() => ui.go({ s: 'home' })}>Open the market</Btn> : <><Btn big onClick={() => ui.go({ s: 'summon' })}>Done</Btn><Btn big tone="pink" onClick={again}>Turn again</Btn></>}</div>
    </div>
  );
}
