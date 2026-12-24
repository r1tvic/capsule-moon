import { useEffect, useState } from 'react';
import { stage } from '../stage/stage';
import { DAILIES, exportSave, GOALS, loginPay, useGame } from '../game/store';
import { K, KEEPERS } from '../game/keepers';
import { sound } from '../audio/engine';
import { useUi } from './state';
import { Bar, Btn, Card, Money, MONEY, Top } from './bits';

const useBack = () => useEffect(() => { const s = stage(); s.hideCast(); s.shot('roster', 1.1); s.gradeTarget.dark = 0.35; s.gradeTarget.blur = 0.5; return () => { s.gradeTarget.dark = 0; s.gradeTarget.blur = 0; }; }, []);
const Pay = ({ p }: { p: Partial<Record<keyof typeof MONEY, number>> }) => <span className="pay">{(Object.entries(p) as [keyof typeof MONEY, number][]).map(([k, v]) => <span key={k}><Money k={k} size={20} />{v}</span>)}</span>;

export function Board() {
  const g = useGame();
  const ui = useUi();
  useBack();
  const take = (fn: () => void) => { sound.coin(); fn(); };
  return (
    <div className="page board">
      <Top title="Notice board" back={() => ui.go({ s: 'home' })} ks={['moons', 'coins', 'syrup']} />
      <div className="notes">
        <section><h2>Tonight</h2><p>Fresh notes go up each day. Come back tomorrow for {loginPay(g.streak + 1)} moonlets.</p>{DAILIES.map((d) => { const v = Math.min(d.need, g.daily[d.id] ?? 0); const done = v >= d.need; return <article key={d.id} className={g.claimed[d.id] ? 'got' : done ? 'done' : ''}><span><b>{d.name}</b><Bar v={v / d.need} c="#ff9d3c" /><small>{v} of {d.need} {d.unit}</small></span><Pay p={d.pay} /><Btn tone={done && !g.claimed[d.id] ? 'pink' : 'milk'} off={!done || g.claimed[d.id]} onClick={() => take(() => g.claim(d.id))}>{g.claimed[d.id] ? 'Taken' : 'Take'}</Btn></article>; })}</section>
        <section><h2>For good</h2><p>One-time notes. No rush.</p>{[...GOALS].sort((a, b) => (g.goals[a.id] ? 1 : 0) - (g.goals[b.id] ? 1 : 0)).map((d) => { const done = d.done(g); return <article key={d.id} className={g.goals[d.id] ? 'got' : done ? 'done' : ''}><span><b>{d.name}</b></span><Pay p={d.pay} /><Btn tone={done && !g.goals[d.id] ? 'pink' : 'milk'} off={!done || g.goals[d.id]} onClick={() => take(() => g.claimGoal(d.id))}>{g.goals[d.id] ? 'Taken' : 'Take'}</Btn></article>; })}</section>
      </div>
    </div>
  );
}

export function Shop() {
  const g = useGame();
  const ui = useUi();
  useBack();
  const cost = (r: number) => (r === 5 ? 240 : r === 4 ? 90 : 30);
  return (
    <div className="page shop">
      <Top title="Swap shop" back={() => ui.go({ s: 'home' })} ks={['pearls', 'syrup']} />
      <p className="blurb">Every double from the machine leaves you with spare parts. Trade them here for exactly who you want.</p>
      <div className="wall">
        <article className="offer"><div className="syr"><Money k="syrup" size={90} /></div><b>5 bottles of syrup</b><Btn off={g.pearls < 5} onClick={() => { if (g.buy('syrup')) sound.coin(); }}><Money k="pearls" size={18} />5</Btn></article>
        {[...KEEPERS].sort((a, b) => a.rarity - b.rarity).map((k) => <article className="offer" key={k.id}><Card id={k.id} rarity={k.rarity} fresh={!g.keepers[k.id]} /><Btn off={g.pearls < cost(k.rarity)} onClick={() => { if (g.buy('keeper', k.id)) { sound.burst(k.rarity); ui.toast(`${K[k.id].name} ${g.keepers[k.id] ? 'left a spare part' : 'has joined the market'}`); } }}><Money k="pearls" size={18} />{cost(k.rarity)}</Btn></article>)}
      </div>
    </div>
  );
}

export function Settings() {
  const g = useGame();
  const ui = useUi();
  const [code, setCode] = useState('');
  const [sure, setSure] = useState(false);
  useBack();
  const o = g.opt;
  const sw = (l: string, on: boolean, f: (v: boolean) => void, note?: string) => <label className="set"><span>{l}{note && <small>{note}</small>}</span><input type="checkbox" checked={on} onChange={(e) => { sound.tap(); f(e.target.checked); }} /></label>;
  return (
    <div className="page settings">
      <Top title="Settings" back={() => ui.go({ s: 'home' })} ks={[]} />
      <div className="notes">
        <section><h2>Play</h2>
          <label className="set"><span>What should people call you?</span><input type="text" value={g.name} maxLength={16} onChange={(e) => g.set({ name: e.target.value })} onBlur={() => !g.name.trim() && g.set({ name: 'Caretaker' })} /></label>
          <label className="set"><span>Music</span><input type="range" min="0" max="1" step="0.05" value={o.music} onChange={(e) => g.opts({ music: +e.target.value })} /></label>
          <label className="set"><span>Sound effects</span><input type="range" min="0" max="1" step="0.05" value={o.sfx} onChange={(e) => g.opts({ sfx: +e.target.value })} onPointerUp={() => sound.perfect()} /></label>
          <label className="set"><span>Picture quality<small>Low is kinder to phones and batteries.</small></span><select value={o.quality} onChange={(e) => { g.opts({ quality: e.target.value as 'auto' }); stage().setQuality(e.target.value as 'auto'); }}><option value="auto">Automatic</option><option value="high">High</option><option value="low">Low</option></select></label>
          {sw('Timing ring in battle', o.ring, (v) => g.opts({ ring: v }), 'Turn off to always land a good hit without timing it.')}
          {sw('Camera movement and flashes', o.motion, (v) => { g.opts({ motion: v }); stage().motion = v; })}
        </section>
        <section><h2>Your save</h2><p>Progress is kept in this browser. Copy the code to move it to another one.</p>
          <div className="row"><Btn onClick={() => { void navigator.clipboard?.writeText(exportSave()).then(() => ui.toast('Save code copied'), () => setCode(exportSave())); }}>Copy save code</Btn></div>
          <textarea value={code} placeholder="Paste a save code here" onChange={(e) => setCode(e.target.value)} aria-label="Save code" />
          <div className="row"><Btn off={!code.trim()} onClick={() => { if (g.load(code)) { sound.level(); ui.toast('Save loaded'); ui.go({ s: 'home' }); } else { sound.no(); ui.toast('That code is not a Capsule Moon save. Check that all of it was pasted.', 'no'); } }}>Load this code</Btn></div>
          <div className="row"><Btn tone={sure ? 'pink' : 'milk'} onClick={() => { if (!sure) { setSure(true); return; } g.reset(); ui.go({ s: 'title' }); }}>{sure ? 'Yes, erase everything' : 'Start over'}</Btn>{sure && <Btn onClick={() => setSure(false)}>Keep my save</Btn>}</div>
        </section>
      </div>
    </div>
  );
}
