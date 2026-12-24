import { useEffect, useState } from 'react';
import { stage } from '../stage/stage';
import { K, KEEPERS } from '../game/keepers';
import { CHAPTERS, floorStage, FOES, ST, STAGES } from '../game/world';
import { member, nextStage, unlocked, useGame } from '../game/store';
import { power } from '../game/engine';
import { SCENES } from '../game/story';
import { sound } from '../audio/engine';
import { useUi } from './state';
import { Btn, Card, Flav, FoeFace, Money, Stars, Top } from './bits';

export function StageMap() {
  const g = useGame();
  const ui = useUi();
  const nx = nextStage(g);
  const [ch, setCh] = useState(nx?.ch ?? 0);
  useEffect(() => { const s = stage(); s.hideCast(); s.shot('map', 1.2); s.gradeTarget.dark = 0.12; return () => { s.gradeTarget.dark = 0; }; }, []);
  useEffect(() => { stage().sky.mood(ch === 2 ? 'dusk' : ch === 0 ? 'deep' : 'night'); }, [ch]);
  const fl = floorStage(g.floor);
  return (
    <div className="page map">
      <Top title="Shifts" back={() => ui.go({ s: 'home' })} />
      <div className="tabs chap" role="tablist">{CHAPTERS.map((c) => <button key={c.n} role="tab" aria-selected={ch === c.n} onClick={() => { sound.tap(); setCh(c.n); }}>{c.name}</button>)}<button role="tab" aria-selected={ch === 0} onClick={() => { sound.tap(); setCh(0); }}>Endless queue</button></div>
      {ch > 0 ? <>
        <p className="blurb">{CHAPTERS[ch - 1].text}</p>
        <ol className="street">{STAGES.filter((s) => s.ch === ch).map((s) => { const open = unlocked(g, s.id); const st = g.cleared[s.id] ?? 0; const f = FOES[s.waves[s.waves.length - 1][0]]; return (
          <li key={s.id} className={`${open ? '' : 'shut'}${nx?.id === s.id ? ' now' : ''}${f.boss ? ' boss' : ''}`}>
            <button onClick={() => { if (!open) { sound.no(); ui.toast('Finish the shift before it first', 'no'); return; } sound.open(); ui.go({ s: 'prep', stage: s.id }); }}>
              <FoeFace art={f.art} size={f.boss ? 118 : 92} /><span><small>{s.id}, level {s.lvl}</small><b>{open ? s.name : 'Lights are out'}</b><p>{open ? s.blurb : ''}</p>{st > 0 && <Stars n={st} of={3} size={18} />}</span>
            </button>
            {st > 0 && (s.before || s.after) && <div className="replay">{[s.before, s.after].filter(Boolean).map((q, i) => <button key={q} onClick={() => { sound.tap(); void ui.swipe(() => ui.go({ s: 'story', scene: SCENES[q!], then: { s: 'map' } })); }}>{i ? 'Story, after' : 'Story'}</button>)}</div>}
          </li>); })}</ol>
      </> : (
        <div className="endless"><h2>Customer {g.floor}</h2><p>The queue never ends and it gets hungrier. Every fifth customer is trouble, and pays better.</p><div className="foes">{[...new Set(fl.waves.flat())].map((f) => <span key={f}><FoeFace art={FOES[f].art} size={104} />{FOES[f].name}</span>)}</div><p className="fine">Level {fl.lvl}. First clear pays {fl.moons} moonlets.</p><Btn big tone="pink" onClick={() => ui.go({ s: 'prep', stage: `q${g.floor}` })}>Serve them</Btn></div>
      )}
    </div>
  );
}

export function Prep({ id }: { id: string }) {
  const g = useGame();
  const ui = useUi();
  const [slot, setSlot] = useState(() => Math.max(0, g.team.indexOf(null)));
  const st = id.startsWith('q') ? floorStage(+id.slice(1)) : ST[id];
  useEffect(() => { const s = stage(); s.hideCast(); s.gradeTarget.dark = 0.35; s.gradeTarget.blur = 0.5; return () => { s.gradeTarget.dark = 0; s.gradeTarget.blur = 0; }; }, []);
  const team = g.team.filter(Boolean) as string[];
  const p = team.reduce((a, x) => a + power(member(g, x)), 0);
  const need = Math.round(3.6 * (1000 + st.lvl * 70 + st.lvl * st.lvl * 0.6));
  const foes = [...new Set(st.waves.flat())];
  const go = () => {
    if (!team.length) { sound.no(); return; }
    sound.open();
    const sc = 'before' in st && st.before && !g.seen[st.before] ? SCENES[st.before] : null;
    if (sc) { g.see(sc.id); void ui.swipe(() => ui.go({ s: 'story', scene: sc, then: { s: 'battle', stage: id } })); } else void ui.swipe(() => ui.go({ s: 'battle', stage: id }));
  };
  const put = (k: string) => { const i = g.team.indexOf(k); if (i === slot) { g.setTeam(slot, null); return; } g.setTeam(slot, k); const e = useGame.getState().team.indexOf(null); if (e >= 0) setSlot(e); };
  return (
    <div className="page prep">
      <Top title={st.name} back={() => ui.go({ s: 'map' })} ks={['coins']} />
      <section className="against"><div className="foes">{foes.map((f) => <span key={f}><FoeFace art={FOES[f].art} size={84} /><b>{FOES[f].name}</b><i>{FOES[f].weak.map((w) => <Flav key={w} f={w} size={22} />)}</i></span>)}</div><p>Those are the flavours that crack each one's shell fastest.</p><p className="pay"><Money k="coins" />{st.coins}<Money k="syrup" />{st.syrup}<Money k="moons" />{(id.startsWith('q') ? +id.slice(1) >= g.floor : !g.cleared[id]) ? st.moons : 10}</p></section>
      <section className="four">{g.team.map((t, i) => <div key={i} className={`place${slot === i ? ' on' : ''}`}>{t ? <Card id={t} rarity={K[t].rarity} lvl={g.keepers[t].lvl} shine={g.keepers[t].shine} onClick={() => setSlot(i)} /> : <button className="empty" onClick={() => { sound.tap(); setSlot(i); }}>Choose someone</button>}</div>)}
        <div className="gobox"><p className={p < need * 0.8 ? 'low' : ''}>Team strength <b>{p.toLocaleString('en-IN')}</b><small>{p < need * 0.8 ? `This shift suits about ${need.toLocaleString('en-IN')}. Feed your keepers some syrup first.` : 'Ready for this one.'}</small></p><Btn big tone="pink" off={!team.length} onClick={go}>Start the shift</Btn></div></section>
      <section className="bench">{KEEPERS.filter((k) => g.keepers[k.id]).sort((a, b) => g.keepers[b.id].lvl - g.keepers[a.id].lvl || b.rarity - a.rarity).map((k) => <Card key={k.id} id={k.id} rarity={k.rarity} lvl={g.keepers[k.id].lvl} sel={g.team.includes(k.id)} onClick={() => put(k.id)} />)}</section>
    </div>
  );
}
