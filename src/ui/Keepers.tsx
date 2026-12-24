import { useEffect, useState } from 'react';
import { stage } from '../stage/stage';
import { FLAVOURS, K, KEEPERS } from '../game/keepers';
import { CHARMS, C } from '../game/world';
import { bondNeed, member, SYRUP_COIN, SYRUP_XP, useGame, xpFor } from '../game/store';
import { LEVEL_CAP, power, stats } from '../game/engine';
import { BONDS } from '../game/story';
import { sound } from '../audio/engine';
import type { Charm, Move } from '../game/types';
import { useUi } from './state';
import { Bar, Btn, Card, Flav, Money, Sheet, Stars, Top, Toy } from './bits';

export function Keepers() {
  const g = useGame();
  const ui = useUi();
  useEffect(() => { const s = stage(); s.hideCast(); s.shot('roster', 1.1); s.gradeTarget.dark = 0.35; s.gradeTarget.blur = 0.5; return () => { s.gradeTarget.dark = 0; s.gradeTarget.blur = 0; }; }, []);
  const list = [...KEEPERS].sort((a, b) => (g.keepers[b.id] ? 1 : 0) - (g.keepers[a.id] ? 1 : 0) || b.rarity - a.rarity || (g.keepers[b.id]?.lvl ?? 0) - (g.keepers[a.id]?.lvl ?? 0));
  return (
    <div className="page">
      <Top title="Keepers" back={() => ui.go({ s: 'home' })} ks={['coins', 'syrup']} />
      <div className="wall">{list.map((k) => { const o = g.keepers[k.id]; return <Card key={k.id} id={k.id} rarity={k.rarity} lvl={o?.lvl} shine={o?.shine} dim={!o} extra={o ? undefined : 'Not here yet'} onClick={() => (o ? ui.go({ s: 'keeper', id: k.id }) : ui.toast(`${k.name} is still in the machine`, 'no'))} />; })}</div>
    </div>
  );
}

export const charmText = (c: Charm, lvl = 1) => { const k = 1 + (lvl - 1) * 0.12; const p = (v: number) => `${Math.round(v * k * 1000) / 10}%`; return [c.atk && `Attack +${p(c.atk)}`, c.hp && `Health +${p(c.hp)}`, c.def && `Defence +${p(c.def)}`, c.spd && `Speed +${p(c.spd)}`, c.crit && `Crit +${p(c.crit)}`, c.energy && `Starts with ${c.energy} more energy`].filter(Boolean).join(', '); };

const TABS = ['Grow', 'Moves', 'Charm', 'Bond'] as const;
export function KeeperPage({ id }: { id: string }) {
  const g = useGame();
  const ui = useUi();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Grow');
  const [pick, setPick] = useState(false);
  const k = K[id];
  const o = g.keepers[id];
  const wide = innerWidth / innerHeight > 1;
  const owned = KEEPERS.filter((x) => g.keepers[x.id]);
  const at = owned.findIndex((x) => x.id === id);
  const flip = (d: number) => { sound.tap(); ui.go({ s: 'keeper', id: owned[(at + d + owned.length) % owned.length].id }); };
  useEffect(() => { const s = stage(); s.shot('detail', 1); void s.cast([{ id, x: wide ? 0.27 : 0.5, h: wide ? 1.1 : 0.74, dy: wide ? 0.12 : -0.28 }]); }, [id, wide]);
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') flip(1); if (e.key === 'ArrowLeft') flip(-1); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); });
  const st = stats(member(g, id));
  const mood = (m: 'joy' | 'happy' | 'shy') => { const r = stage().slots.find((s) => s.rig.id === id)?.rig; r?.setMood(m); setTimeout(() => r?.setMood('calm'), 1500); };
  const feed = (n: number) => { const up = g.feed(id, n); if (up > 0) { sound.level(); mood('joy'); ui.toast(`${k.name} is now level ${useGame.getState().keepers[id].lvl}`); } else if (useGame.getState().keepers[id].xp !== o.xp) sound.coin(); else { sound.no(); ui.toast(o.lvl >= LEVEL_CAP ? 'Already at the top level' : g.syrup ? 'Not enough coins' : 'Out of syrup. Shifts pay it out.', 'no'); } };
  const need = xpFor(o.lvl);
  const toNext = Math.max(1, Math.ceil((need - o.xp) / SYRUP_XP));
  return (
    <div className="keeper" style={{ '--c': k.color, '--c2': k.color2 } as React.CSSProperties}>
      <Top title="" back={() => ui.go({ s: 'keepers' })} ks={['coins', 'syrup']} />
      <div className="big" aria-hidden="true">{k.name}</div>
      {owned.length > 1 && <><button className="round flip l" aria-label="Previous keeper" onClick={() => flip(-1)}>‹</button><button className="round flip r" aria-label="Next keeper" onClick={() => flip(1)}>›</button></>}
      <div className="file">
        <div className="head"><Stars n={k.rarity} size={20} /><h2>{k.name} <small>{k.family}</small></h2><p className="line"><Flav f={k.flavour} /> {FLAVOURS[k.flavour].name} {k.role.toLowerCase()}, {k.age}, runs the {k.stall.toLowerCase()} stall</p>
          {g.lead !== id && <Btn onClick={() => { g.set({ lead: id }); ui.toast(`${k.name} will greet you on the roof`); }}>Greet me at home</Btn>}</div>
        <div className="tabs" role="tablist">{TABS.map((t) => <button key={t} role="tab" aria-selected={t === tab} onClick={() => { sound.tap(); setTab(t); }}>{t}{t === 'Bond' && ((o.bond >= 2 && o.read < 1) || (o.bond >= 4 && o.read < 2)) && <em />}{t === 'Grow' && o.dup > 0 && o.shine < 5 && <em />}</button>)}</div>
        <div className="pane">
          {tab === 'Grow' && <>
            <div className="lvl"><b>Level {o.lvl}</b><Bar v={o.lvl >= LEVEL_CAP ? 1 : o.xp / need} c={k.color} h={14} /><span>{o.lvl >= LEVEL_CAP ? 'Top level' : `${o.xp} / ${need}`}</span></div>
            <dl className="stats">{([['Health', st.hp], ['Attack', st.atk], ['Defence', st.def], ['Speed', st.spd], ['Crit', `${Math.round(st.crit * 100)}%`], ['Strength', power(member(g, id))]] as const).map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{typeof b === 'number' ? b.toLocaleString('en-IN') : b}</dd></div>)}</dl>
            <div className="row"><Btn onClick={() => feed(1)}>Feed 1</Btn><Btn onClick={() => feed(toNext)}>Next level <i><Money k="syrup" size={18} />{toNext}</i></Btn><Btn tone="pink" onClick={() => feed(999)}>Feed all</Btn></div>
            <p className="fine">Each bottle of syrup costs {SYRUP_COIN} coins to serve.</p>
            <div className="shinebox"><span><b>Shine {o.shine} of 5</b><small>{o.shine >= 5 ? 'As bright as they get.' : o.dup ? `${o.dup} spare part${o.dup > 1 ? 's' : ''} ready. Each one adds 7% to every stat.` : 'Turn up another of the same keeper to use it as a spare part.'}</small></span><Btn tone="lemon" off={!o.dup || o.shine >= 5} onClick={() => { if (g.shineUp(id)) { sound.burst(4); stage().flash(0.5); mood('joy'); } }}>Fit part</Btn></div>
          </>}
          {tab === 'Moves' && ([['Basic', k.basic], ['Skill', k.skill], ['Ultimate', k.ult]] as [string, Move][]).map(([t, m]) => <div className="move" key={t}><small>{t}</small><b>{m.name}</b><p>{m.text}</p></div>)}
          {tab === 'Charm' && <>{o.charm ? <div className="equipped"><Toy id={o.charm} size={92} /><span><b>{C[o.charm].name}</b><small>Level {g.charms[o.charm].lvl}</small><p>{charmText(C[o.charm], g.charms[o.charm].lvl)}</p></span></div> : <p>{k.name} isn't carrying a charm. One charm can change how someone fights.</p>}<div className="row"><Btn tone="pink" onClick={() => setPick(true)}>{o.charm ? 'Swap charm' : 'Choose a charm'}</Btn>{o.charm && <Btn onClick={() => g.equip(id, null)}>Take it off</Btn>}</div></>}
          {tab === 'Bond' && <><p>{k.bio}</p><div className="lvl"><b>Bond {o.bond}</b><Bar v={o.bond >= 10 ? 1 : o.bxp / bondNeed(o.bond)} c="#ff4f7b" h={14} /><span>{o.bond >= 10 ? 'Family' : `${o.bxp} / ${bondNeed(o.bond)}`}</span></div>
            {BONDS[id].map((sc, i) => { const lv = i ? 4 : 2; const open = o.bond >= lv; return <button key={sc.id} className={`episode${open ? '' : ' shut'}`} onClick={() => { if (!open) { sound.no(); ui.toast(`Opens at bond ${lv}. Talk and work shifts together.`, 'no'); return; } sound.open(); if (o.read < i + 1) { g.set({ keepers: { ...g.keepers, [id]: { ...o, read: i + 1 } }, moons: g.moons + 100 }); setTimeout(() => ui.toast('100 moonlets for listening'), 900); } void ui.swipe(() => ui.go({ s: 'story', scene: sc, then: { s: 'keeper', id } })); }}><b>{open ? sc.title : 'Locked'}</b><small>{open ? (o.read > i ? 'Read again' : 'New, with 100 moonlets') : `Opens at bond ${lv}`}</small></button>; })}</>}
        </div>
      </div>
      {pick && <Sheet title="Choose a charm" onClose={() => setPick(false)}><div className="charmlist">{CHARMS.filter((c) => g.charms[c.id]).map((c) => { const w = KEEPERS.find((x) => g.keepers[x.id]?.charm === c.id); return <button key={c.id} className={o.charm === c.id ? 'on' : ''} onClick={() => { sound.open(); g.equip(id, c.id); setPick(false); }}><Toy id={c.id} /><span><b>{c.name}</b><small>{charmText(c, g.charms[c.id].lvl)}</small>{w && w.id !== id && <small>With {w.name} now</small>}</span></button>; })}{!Object.keys(g.charms).length && <p>No charms yet. They come out of the machine alongside the keepers.</p>}</div></Sheet>}
    </div>
  );
}

export function Charms() {
  const g = useGame();
  const ui = useUi();
  useEffect(() => { const s = stage(); s.hideCast(); s.shot('roster', 1.1); s.gradeTarget.dark = 0.35; s.gradeTarget.blur = 0.5; return () => { s.gradeTarget.dark = 0; s.gradeTarget.blur = 0; }; }, []);
  return (
    <div className="page">
      <Top title="Charms" back={() => ui.go({ s: 'home' })} ks={['moons']} />
      <div className="toys">{CHARMS.map((c) => { const o = g.charms[c.id]; const w = KEEPERS.find((x) => g.keepers[x.id]?.charm === c.id); return <article key={c.id} className={o ? '' : 'none'}><Toy id={c.id} size={96} /><div><Stars n={c.rarity} size={14} /><b>{o ? c.name : 'Not found yet'}</b>{o && <><small>Level {o.lvl}{w ? `, with ${w.name}` : ''}</small><p>{charmText(c, o.lvl)}</p><Btn off={o.n < 2 || o.lvl >= 10} onClick={() => { if (g.charmUp(c.id)) { sound.level(); ui.toast(`${c.name} is level ${o.lvl + 1}`); } }}>{o.lvl >= 10 ? 'Top level' : o.n < 2 ? 'Needs a double' : `Fuse a double (${o.n - 1})`}</Btn></>}</div></article>; })}</div>
    </div>
  );
}
