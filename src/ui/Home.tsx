import { useEffect, useMemo, useRef, useState } from 'react';
import { stage } from '../stage/stage';
import { K } from '../game/keepers';
import { badge, loginPay, nextStage, useGame } from '../game/store';
import { FOES } from '../game/world';
import { SCENES } from '../game/story';
import { music, sound, wake } from '../audio/engine';
import type { Mood } from '../art/compose';
import { goOut, useUi } from './state';
import { Face, FoeFace, Icon, Money, Purse, Btn, Sheet } from './bits';

export const Logo = () => (
  <h1 className="logo" aria-label="Capsule Moon">
    <span>Capsule</span>
    <span>M{[0, 1].map((i) => <svg key={i} viewBox="0 0 60 60"><g transform={`rotate(${i ? 14 : -12} 30 30)`}><path d="M4 30a26 26 0 0 1 52 0z" fill="#fff9f2" /><path d="M4 30a26 26 0 0 0 52 0z" fill={i ? '#ffd23f' : '#ff4f7b'} /><path d="M14 22a18 18 0 0 1 10-10" fill="none" stroke={i ? '#ffe9a0' : '#ffd0dc'} strokeWidth="4.500" strokeLinecap="round" /><circle cx="30" cy="30" r="26" fill="none" stroke="#2a1a26" strokeWidth="5" /><path d="M4 30h52" stroke="#2a1a26" strokeWidth="5" /></g></svg>)}n</span>
  </h1>
);

export function Title() {
  const ui = useUi();
  useEffect(() => { const s = stage(); s.sky.mood('night'); s.shot('title', 0); s.hideCast(); s.fireworks = true; return () => { s.fireworks = false; }; }, []);
  const start = () => {
    wake(); sound.open(); music('market');
    const g = useGame.getState();
    if (!g.seen.prologue) { g.see('prologue'); void ui.swipe(() => ui.go({ s: 'story', scene: SCENES.prologue, then: { s: 'summon' } })); } else ui.go({ s: 'home' });
  };
  return <button className="title" onClick={start} autoFocus><Logo /><p>The moon is stuck. The market is empty. You have the key.</p><b className="start">Tap to climb up</b></button>;
}

export function Home() {
  const g = useGame();
  const ui = useUi();
  const owned = Object.keys(g.keepers);
  const lead = g.keepers[g.lead] ? g.lead : owned[0];
  const [say, setSay] = useState<string | null>(null);
  const [day, setDay] = useState(0);
  const idx = useRef(Math.floor(Math.random() * 5));
  const tm = useRef(0);
  const next = nextStage(g);
  const wide = innerWidth / innerHeight > 1;
  const speak = (t: string, m: Mood) => {
    setSay(t);
    const rig = stage().slots.find((s) => s.rig.id === lead)?.rig;
    rig?.setMood(m);
    if (rig) rig.talking = true;
    clearTimeout(tm.current);
    tm.current = window.setTimeout(() => { if (rig) rig.talking = false; tm.current = window.setTimeout(() => { setSay(null); rig?.setMood('calm'); }, 2600); }, 700 + t.length * 32);
  };
  useEffect(() => {
    const s = stage(); useUi.setState({ base: 'home' });
    s.sky.mood('night'); s.shot('home', 1.4); s.gradeTarget.dark = 0; s.gradeTarget.blur = 0; music('market');
    const d = g.rollDay();
    if (d) setDay(d);
    return () => clearTimeout(tm.current);
  }, []); // eslint-disable-line
  useEffect(() => {
    if (!lead) return;
    void stage().cast([{ id: lead, x: wide ? 0.33 : 0.5, h: wide ? 1.08 : 0.82, dy: wide ? 0.1 : -0.16 }]);
  }, [lead, wide]);
  const tap = () => {
    if (!lead) return;
    const l = K[lead].lines[idx.current++ % K[lead].lines.length];
    sound.tap();
    const up = g.keepers[lead].bond;
    const more = g.talk(lead);
    speak(l.t, l.m);
    if (more && useGame.getState().keepers[lead].bond > up) { sound.level(); ui.toast(`${K[lead].name} trusts you a little more`); }
  };
  const n = badge(g);
  const lit = g.walk.lit.length;
  const nav = useMemo(() => [['Keepers', 'people', '#5ba8ff', 'keepers'], ['Charms', 'toy', '#4cc38a', 'charms'], ['Notice board', 'board', '#ff9d3c', 'board'], ['Swap shop', 'shop', '#8b6cff', 'shop']] as const, []);
  return (
    <div className="home">
      <header className="top bare"><button className="id" onClick={() => { sound.tap(); ui.go({ s: 'settings' }); }}>{lead && <Face id={lead} size={46} />}<span><b>{g.name}</b><small>{owned.length} of 10 keepers home</small></span></button><Purse ks={['moons', 'coins', 'syrup']} /><button className="round" aria-label="Settings" onClick={() => { sound.tap(); ui.go({ s: 'settings' }); }}><Icon n="gear" /></button></header>
      {lead && <button className="touch" aria-label={`Talk to ${K[lead].name}`} onClick={tap} />}
      {lead && <div className={`bubble${say ? ' on' : ''}`} style={{ '--c': K[lead].color } as React.CSSProperties}><b>{K[lead].name}</b><p>{say ?? ''}</p></div>}
      <div className="desk">
        <button className="ticket out" onClick={() => { sound.open(); void goOut(); }}>
          <span className="pics">{(g.team.filter(Boolean) as string[]).slice(0, 3).map((id) => <Face key={id} id={id} size={76} mood="happy" />)}</span>
          <small>{lit === 0 ? 'The roofs next door have gone dark' : lit < 7 ? `${lit} of 7 roofs relit` : 'Every roof is lit'}</small><b>Go outside</b><p>Run the rooftops and fight the Hush yourself.</p>
        </button>
        {next ? (
          <button className="ticket shift" onClick={() => { sound.open(); ui.go({ s: 'map' }); }}>
            <span className="pics"><FoeFace art={FOES[next.waves[next.waves.length - 1][0]].art} size={64} /></span>
            <small>Story shift {next.ch}-{next.n}</small><b>{next.name}</b>
          </button>
        ) : (
          <button className="ticket shift" onClick={() => { sound.open(); ui.go({ s: 'map' }); }}><small>Every shift is done</small><b>Endless queue, customer {g.floor}</b></button>
        )}
        <button className="ticket crank" onClick={() => { sound.open(); ui.go({ s: 'summon' }); }}>
          <span className="pics"><Face id={g.focus} size={64} mood="happy" /></span>
          <small>{g.moons >= 1000 ? 'Enough for ten turns' : `${1000 - g.moons} to go for ten`}</small><b>Turn the crank</b>
        </button>
      </div>
      <nav className="caps">{nav.map(([l, i, c, s]) => <button key={s} onClick={() => { sound.tap(); ui.go({ s } as never); }}><span className="capsule" style={{ '--c': c } as React.CSSProperties}><Icon n={i} size={26} /></span>{l}{s === 'board' && n > 0 && <em>{n}</em>}</button>)}</nav>
      {day > 0 && <Sheet title={day > 1 ? `Night ${day} in a row` : 'Good evening'} onClose={() => setDay(0)}><div className="login"><div className="days">{[1, 2, 3, 4, 5, 6, 7].map((d) => <span key={d} className={(day - 1) % 7 + 1 >= d ? 'got' : ''}><Money k="moons" size={26} /><b>{loginPay(d)}</b></span>)}</div><p>You found {loginPay(day)} moonlets under the machine.</p><Btn tone="pink" big onClick={() => { sound.coin(); setDay(0); }}>Pocket them</Btn></div></Sheet>}
    </div>
  );
}
