import { CSSProperties, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { stage } from '../stage/stage';
import { useWalk, walk } from '../action/walk';
import type { Act } from '../action/input';
import { KITS } from '../action/kits';
import { FLAVOURS, K } from '../game/keepers';
import { SCENES } from '../game/story';
import { useGame } from '../game/store';
import { fullUrl } from '../art/raster';
import { sound } from '../audio/engine';
import { useUi } from './state';
import { Bar, Btn, Face, Flav, Icon, Money, Sheet, useUrl } from './bits';

const Key = ({ k }: { k: string }) => <kbd>{k}</kbd>;
type Dev = 'keys' | 'touch' | 'pad';
const TIPS: Record<string, Record<Dev, string>> = {
  move: { keys: 'WASD to run, mouse to look around', touch: 'Left thumb to run, right thumb to look around', pad: 'Left stick to run, right stick to look around' },
  jump: { keys: 'Space to jump. Twice for a hop, three times to open the umbrella', touch: 'Jump twice for a hop, three times to open the umbrella', pad: 'A to jump. Twice for a hop, three times to open the umbrella' },
  sprint: { keys: 'Keep Shift held after a dodge to sprint', touch: 'Keep the dodge button held to sprint', pad: 'Keep B held after a dodge to sprint' },
  fight: { keys: 'Left click to attack, and keep clicking for the whole combo', touch: 'Tap the big button to attack, and keep tapping for the whole combo', pad: 'X to attack, and keep pressing for the whole combo' },
  dodge: { keys: 'Red means a blow is landing there. Right click at the last moment to dodge and slow time', touch: 'Red means a blow is landing there. Dodge at the last moment to slow time', pad: 'Red means a blow is landing there. B at the last moment to dodge and slow time' },
  skill: { keys: 'E uses your skill', touch: 'The flavour button uses your skill', pad: 'Y uses your skill' },
  swap: { keys: '1, 2 and 3 swap keepers. Two flavours on one foe mix into something worse', touch: 'Tap a face to swap keepers. Two flavours on one foe mix into something worse', pad: 'The d-pad swaps keepers. Two flavours on one foe mix into something worse' },
  ult: { keys: 'The capsule is full. Q lets go of everything', touch: 'The capsule is full. Tap it to let go of everything', pad: 'The capsule is full. RT lets go of everything' },
  shell: { keys: 'Its shell cracked, so it can\'t move. Swap keepers now for an encore', touch: 'Its shell cracked, so it can\'t move. Swap keepers now for an encore', pad: 'Its shell cracked, so it can\'t move. Swap keepers now for an encore' },
  lock: { keys: 'R keeps the camera on one foe', touch: 'The eye button keeps the camera on one foe', pad: 'Press the right stick to keep the camera on one foe' },
  cable: { keys: 'F rides the cable. Space lets go', touch: 'Use rides the cable. Jump lets go', pad: 'RB rides the cable. A lets go' },
};
const PADK: Record<string, string> = { skill: 'Y', ult: 'RT', use: 'RB' };

function Hold({ a, className, children, label, style }: { a: Act; className: string; children: React.ReactNode; label: string; style?: CSSProperties }) {
  const I = () => walk().input;
  return <button className={className} style={style} aria-label={label} onPointerDown={(e) => { e.stopPropagation(); (e.target as HTMLElement).setPointerCapture?.(e.pointerId); I().press(a); }} onPointerUp={() => I().up(a)} onPointerCancel={() => I().up(a)}>{children}</button>;
}
function Stick() {
  const base = useRef<HTMLDivElement>(null); const nub = useRef<HTMLElement>(null); const st = useRef<{ id: number; x: number; y: number } | null>(null);
  const mv = (e: React.PointerEvent) => { const s = st.current; if (!s || s.id !== e.pointerId) return; let dx = e.clientX - s.x; let dy = e.clientY - s.y; const L = Math.hypot(dx, dy); const R = 52; if (L > R) { dx *= R / L; dy *= R / L; } nub.current!.style.transform = `translate(${dx}px,${dy}px)`; const I = walk().input; I.touch.x = L < 7 ? 0 : dx / R; I.touch.y = L < 7 ? 0 : -dy / R; };
  const up = (e: React.PointerEvent) => { if (st.current?.id !== e.pointerId) return; st.current = null; const I = walk().input; I.touch.x = I.touch.y = 0; nub.current!.style.transform = ''; const b = base.current!; b.classList.remove('on'); b.style.left = b.style.top = ''; };
  return <div className="w-stick" onPointerDown={(e) => { if (st.current) return; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); st.current = { id: e.pointerId, x: e.clientX, y: e.clientY }; const r = e.currentTarget.getBoundingClientRect(); const b = base.current!; b.style.left = `${e.clientX - r.left}px`; b.style.top = `${e.clientY - r.top}px`; b.classList.add('on'); }} onPointerMove={mv} onPointerUp={up} onPointerCancel={up}><div ref={base} className="w-base"><i ref={nub} /></div></div>;
}
function Look() {
  const st = useRef<{ id: number; x: number; y: number } | null>(null);
  return <div className="w-look" onPointerDown={(e) => { if (st.current) return; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); st.current = { id: e.pointerId, x: e.clientX, y: e.clientY }; }} onPointerMove={(e) => { const s = st.current; if (!s || s.id !== e.pointerId) return; walk().input.look(e.clientX - s.x, e.clientY - s.y); s.x = e.clientX; s.y = e.clientY; }} onPointerUp={(e) => { if (st.current?.id === e.pointerId) st.current = null; }} onPointerCancel={() => { st.current = null; }} />;
}
const Pay = ({ p }: { p: { coins: number; syrup: number; moons: number } }) => <div className="pay big">{(['moons', 'coins', 'syrup'] as const).map((k) => <span key={k}><Money k={k} size={28} />{p[k].toLocaleString('en-IN')}</span>)}</div>;

function Map({ close }: { close: () => void }) {
  const W = walk(); const g = useGame(); const lit = g.walk.lit; const L = W.level;
  const all = [{ id: 'market', name: 'Night market', x: 0, z: 6, w: 19, d: 34 }, ...L.roofs];
  const [sel, setSel] = useState<string | null>(null);
  const jars = (id: string) => { const r = all.find((x) => x.id === id)!; const a = L.jars.filter((j) => Math.abs(j.p.x - r.x) < r.w / 2 + 5 && Math.abs(j.p.z - r.z) < r.d / 2 + 5); return [a.filter((j) => g.walk.jars.includes(j.id)).length, a.length]; };
  const open = (id: string) => id === 'market' || lit.includes(id); const known = (id: string) => (id !== 'library' || L.bridge.ramp.on) && (id !== 'harbour' || lit.includes('library')); const s = sel ? all.find((x) => x.id === sel)! : null;
  return (
    <Sheet title="The roofs" onClose={close}><div className="w-map">
      <svg viewBox="-52 -98 104 184" role="img" aria-label="Map of the rooftops">
        {L.cables.map((c, i) => <line key={i} x1={c.a.x} y1={c.a.z} x2={c.b.x} y2={c.b.z} stroke="#8a7084" strokeWidth="1" strokeDasharray="2 2" />)}
        {([[-9, 16, -18, 16], [9, 16, 19, 16]] as const).map((l, i) => <line key={i} x1={l[0]} y1={l[1]} x2={l[2]} y2={l[3]} stroke="#8a5a3c" strokeWidth="3" />)}
        <line x1="0" y1="-49" x2="0" y2="-60" stroke={known('library') ? '#ffb43c' : '#6a5866'} strokeWidth="3" strokeDasharray={known('library') ? undefined : '1.5 2'} /><line x1="0" y1="23" x2="0" y2="44" stroke={known('harbour') ? '#8a5a3c' : '#6a5866'} strokeWidth="3" strokeDasharray={known('harbour') ? undefined : '1.5 2'} />
        {all.map((r) => <g key={r.id} onClick={() => { if (known(r.id)) { sound.tap(); setSel(r.id); } }} style={{ cursor: known(r.id) ? 'pointer' : 'default' }}><rect x={r.x - r.w / 2} y={r.z - r.d / 2} width={r.w} height={r.d} rx="3" fill={!known(r.id) ? '#54434f' : open(r.id) ? '#ffcf5c' : '#7b6a83'} stroke={sel === r.id ? '#ff4f7b' : '#2a1a26'} strokeWidth={sel === r.id ? 2.4 : 1.4} />{known(r.id) ? <circle cx={r.x} cy={r.z} r="3.4" fill={open(r.id) ? '#ff4f7b' : '#4a3b50'} stroke="#2a1a26" strokeWidth="1.2" /> : <text x={r.x} y={r.z + 3} textAnchor="middle" fontSize="9" fill="#a08c9a">?</text>}</g>)}
        <g transform={`translate(${W.pos.x} ${W.pos.z}) rotate(${180 - (W.yaw * 180) / Math.PI})`}><path d="M0 -5L4 4L0 2L-4 4z" fill="#5bc0ff" stroke="#2a1a26" strokeWidth="1.2" strokeLinejoin="round" /></g>
      </svg>
      <div className="w-side">
        {s ? <><h3>{s.name}</h3><p>{open(s.id) ? 'The lantern is lit here.' : 'The Hush has this roof. Clear it, then light the lantern.'}</p>{jars(s.id)[1] > 0 && <p>{jars(s.id)[0]} of {jars(s.id)[1]} lost sounds found here.</p>}{open(s.id) && !!W.foes.length && <p>Finish the fight before you go.</p>}{open(s.id) && <Btn tone="pink" off={!!W.foes.length} onClick={() => { W.travel(s.id); W.input.grab(); }}>Go here</Btn>}<Btn onClick={() => setSel(null)}>All roofs</Btn></> : <><h3>{lit.length} of 7 lit</h3><p>{g.walk.jars.length} of 24 lost sounds found. Pick a lit roof to go straight there.</p><ul className="w-roofs">{all.filter((r) => known(r.id)).map((r) => <li key={r.id}><button className={open(r.id) ? 'lit' : ''} onClick={() => { sound.tap(); setSel(r.id); }}><i />{r.name}<small>{jars(r.id).join('/')}</small></button></li>)}</ul></>}
      </div>
    </div></Sheet>
  );
}

export function WalkScreen() {
  const h = useWalk(); const g = useGame(); const ui = useUi();
  const bars = useRef<HTMLDivElement>(null); const pops = useRef<HTMLDivElement>(null); const goal = useRef<HTMLDivElement>(null);
  const [help, setHelp] = useState(false);
  const ids = h.heroes.map((x) => x.id).join(); useEffect(() => { ids.split(',').filter(Boolean).forEach((id) => void fullUrl(id, 'angry')); }, [ids]);
  const cut = useUrl(() => (h.cut ? fullUrl(h.cut.id, 'angry') : Promise.resolve('')), h.cut?.id ?? '');
  const dev = h.device as Dev; const touch = dev === 'touch';
  useEffect(() => {
    const S = stage(); const W = walk(S); useUi.setState({ base: 'walk' });
    const v = new THREE.Vector3(); const f = new THREE.Vector3();
    const at = (p: THREE.Vector3) => { v.copy(p).sub(S.cam.position); S.cam.getWorldDirection(f); const front = v.dot(f); const q = S.project(p); return { x: q.x, y: q.y, front }; };
    W.onPop = (p) => {
      const box = pops.current; if (!box || box.childElementCount > 16) return; const q = at(p.p); if (q.front < 0.4) return;
      const el = document.createElement('span'); el.className = `pop ${p.kind}`; el.textContent = p.text; if (p.color) el.style.color = p.color; el.style.left = `${q.x + (Math.random() - 0.5) * 30}px`; el.style.top = `${q.y}px`; box.append(el); setTimeout(() => el.remove(), 1000);
    };
    W.onFrame = () => {
      for (const e of W.foes) { const el = bars.current?.querySelector<HTMLElement>(`[data-u="${e.uid}"]`); if (!el) continue; const q = at(e.center.add(new THREE.Vector3(0, e.model.h * 0.62 + 0.2, 0))); const d = e.pos.distanceTo(W.pos); const on = q.front > 0.5 && d < 26; el.style.opacity = on ? '1' : '0'; const k = Math.max(0.62, Math.min(1, 9 / Math.max(6, q.front))); el.style.transform = `translate(${q.x}px,${q.y}px) translate(-50%,-100%) scale(${k})`; }
      const G = W.goal(); const el = goal.current; if (el) { if (!G.p || useWalk.getState().fight) el.style.opacity = '0'; else { const q = at(G.p); const m = 46; let { x, y } = q; const off = q.front < 0 || x < m || x > S.W - m || y < 90 || y > S.H - 150; if (off) { let dx = x - S.W / 2; let dy = y - S.H / 2; if (q.front < 0) { dx = -dx; dy = Math.abs(dy) + 1; } const k = Math.min((S.W / 2 - m) / Math.max(1, Math.abs(dx)), (S.H / 2 - 120) / Math.max(1, Math.abs(dy))); x = S.W / 2 + dx * Math.min(k, 1e3); y = S.H / 2 + dy * Math.min(k, 1e3); } const d = Math.round(G.p.distanceTo(W.pos)); el.style.opacity = d < 5 ? '0' : '1'; el.style.transform = `translate(${x}px,${y}px)`; el.lastElementChild!.textContent = `${d} m`; } }
    };
    W.onExit = (to) => {
      const u = useUi.getState(); W.input.on = false; W.input.release(); const story = (id: string) => { useGame.getState().see(id); return u.swipe(() => u.go({ s: 'story', scene: SCENES[id], then: { s: 'walk' } })); };
      const p = to === 'home' ? u.swipe(() => u.go({ s: 'home' })) : to === 'summon' ? u.swipe(() => u.go({ s: 'summon' })) : to === 'keepers' ? u.swipe(() => u.go({ s: 'keepers' })) : to === 'shush' ? story('r1') : to === 'shushEnd' ? story('r1b') : story('r2'); void p.then((ok) => { if (!ok) W.input.on = true; });
    };
    void W.enter();
    return () => { W.leave(); };
  }, []);
  const W = h.ready ? walk() : null; const me = h.heroes[h.active];
  const cont = () => { W?.pause(false); W?.input.grab(); };
  if (!W || !me) return <div className="walk" />;
  const kit = KITS[me.id]; const fl = K[me.id].flavour; const c = FLAVOURS[fl].color; const lk = (k: string, a: string) => (dev === 'keys' ? <Key k={k} /> : dev === 'pad' ? <Key k={PADK[a]} /> : null); const low = me.hp / me.max < 0.3;
  const quiet = h.paused || h.map || !!h.lantern || !!h.result;
  return (
    <div className={`walk d-${dev}${h.slow ? ' slow' : ''}${h.cut ? ' cutting' : ''}${quiet ? ' quiet' : ''}${h.fight ? ' fighting' : ''}`}>
      {touch && !quiet && <><Look /><Stick /></>}
      <div ref={bars} className="bars">{h.foes.map((f) => <div key={f.uid} data-u={f.uid} className="foebar" style={{ opacity: 0 }}><i>{f.weak.map((w) => <Flav key={w} f={w} size={17} />)}{f.taste && <em style={{ background: FLAVOURS[f.taste].color }}>{FLAVOURS[f.taste].name}</em>}</i><Bar v={f.hp} c="#ff4f7b" h={9} /><span className={`shell${f.crack ? ' gone' : ''}`}><b style={{ width: `${f.shell * 100}%` }} /></span></div>)}</div>
      <div ref={goal} className="w-goal" style={{ opacity: 0 }}><i /><b /></div>
      <div ref={pops} className="pops" />
      <div className="w-hud">
        <div className="w-tag"><b>{h.goal}</b><span>{h.lit} of 7 roofs</span><span>{h.jars} of 24 sounds</span></div>
        <div className="w-ctl"><button className="round" aria-label="Map" onClick={() => { sound.open(); W.setMap(true); }}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14" /></svg></button><button className="round" aria-label="Pause" onClick={() => { sound.tap(); W.pause(true); }}><svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="5" strokeLinecap="round"><path d="M8 5v14M16 5v14" /></svg></button></div>
        {h.boss && <div className="bossbar"><b>{h.boss.name}</b><Bar v={h.boss.hp} c="#ff4f7b" h={15} /><span className={`shell${h.boss.crack ? ' gone' : ''}`}><b style={{ width: `${h.boss.shell * 100}%` }} /></span><i>{h.boss.weak.map((w) => <Flav key={w} f={w} size={20} />)}{h.boss.taste && <em style={{ background: FLAVOURS[h.boss.taste].color }}>{FLAVOURS[h.boss.taste].name}</em>}</i></div>}
        <div className="w-team">{h.heroes.map((x, i) => <button key={x.id} className={`w-mate${i === h.active ? ' now' : ''}${x.dead ? ' out' : ''}${x.en >= 100 && !x.dead ? ' rdy' : ''}`} style={{ '--c': FLAVOURS[K[x.id].flavour].color, '--e': `${x.en * 3.6}deg` } as CSSProperties} aria-label={`Swap to ${K[x.id].name}`} onPointerDown={(e) => { e.stopPropagation(); W.input.press((['s1', 's2', 's3'] as const)[i]); }}><span className="nm"><b>{K[x.id].name}</b><Bar v={x.hp / x.max} c={x.hp / x.max < 0.3 ? '#ff5a3c' : '#4cc38a'} h={9} /></span><span className="orb"><Face id={x.id} size={46} mood={x.dead ? 'hurt' : 'calm'} /></span>{!touch && <Key k={`${i + 1}`} />}</button>)}</div>
        <div className={`w-me${low ? ' low' : ''}`}><span className="w-hp"><Bar v={me.hp / me.max} c={low ? '#ff5a3c' : '#4cc38a'} h={18} />{me.shield > 0 && <i style={{ width: `${Math.min(100, (me.shield / me.max) * 100)}%` }} />}<b>{me.hp.toLocaleString('en-IN')} / {me.max.toLocaleString('en-IN')}</b></span><span className="w-pips" aria-label={`${h.dodge} dodges left`}>{[0, 1].map((i) => <i key={i} className={i < h.dodge ? 'on' : ''} />)}</span></div>
        <div className="w-act">
          {touch && <><Hold a="atk" label="Attack" className="w-btn atk"><svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20C6 11 12 5 20 4c-1 8-7 14-16 16zM4 20l7-7" /></svg></Hold><Hold a="dodge" label="Dodge" className="w-btn dg"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7l5 5-5 5M12 7l5 5-5 5" /></svg></Hold><Hold a="jump" label="Jump" className="w-btn jp"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 13l7-7 7 7M5 19l7-7 7 7" /></svg></Hold>{h.fight && <Hold a="lock" label="Keep the camera on one foe" className="w-btn lk"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6"><path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z" /><circle cx="12" cy="12" r="2.500" /></svg></Hold>}</>}
          <Hold a="skill" label={`Skill: ${kit.skill.name}`} className={`w-btn sk${me.cd > 0 ? ' wait' : ''}`} style={{ '--c': c, '--k': `${(me.cd / me.cdMax) * 360}deg` } as CSSProperties}><Icon n={fl} size={34} fill="#fff" />{me.cd > 0 && <em>{Math.ceil(me.cd)}</em>}{lk('E', 'skill')}</Hold>
          <Hold a="ult" label={`Ultimate: ${K[me.id].ult.name}`} className={`w-btn ul${me.en >= 100 ? ' rdy' : ''}`} style={{ '--c': c, '--e': `${100 - me.en}%` } as CSSProperties}><i />{lk('Q', 'ult')}</Hold>
        </div>
        {h.prompt && !h.cut && <button className="w-use" onPointerDown={(e) => { e.stopPropagation(); W.input.press('use'); }}>{!touch && <Key k={dev === 'pad' ? 'RB' : 'F'} />}{h.prompt}</button>}
        {h.combo > 4 && <div className="w-combo" key={Math.floor(h.combo / 5)}><b>{h.combo}</b>hits</div>}
        {h.area && <div className="w-area" key={h.area}>{h.area}</div>}
        {h.note && <div className="w-note" key={h.note}>{h.note}</div>}
        {h.tip && !h.sub && <div className="w-tip">{h.tip === 'move' && dev === 'keys' && h.drag ? 'WASD to run. Hold a mouse button and drag to look, or use the arrow keys' : TIPS[h.tip][dev]}</div>}
        {h.sub && <div className="w-sub">{h.sub.who && <b style={{ background: K[h.sub.who].color }}>{K[h.sub.who].name}</b>}<p>{h.sub.t}</p></div>}
      </div>
      {h.cut && <div className="cut" style={{ '--c': K[h.cut.id].color, '--c2': K[h.cut.id].color2 } as CSSProperties}><div className="band"><i /></div>{cut && <img src={cut} alt="" />}<div className="shout"><p>{h.cut.shout}</p><b>{h.cut.name}</b></div></div>}
      {h.map && <Map close={() => { W.setMap(false); W.input.grab(); }} />}
      {h.lantern && <Sheet title={W.level.R(h.lantern).name} onClose={() => { W.setMap(false); W.input.grab(); }}><div className="how"><p>Everyone has caught their breath. If anyone falls, you'll come round here.</p><Btn big tone="pink" onClick={() => { W.setMap(false); W.input.grab(); }}>Carry on</Btn><Btn big onClick={() => W.setMap(true)}>Go to another roof</Btn><Btn big onClick={() => { W.rematch(h.lantern!); W.input.grab(); }}>Fight the Hush here again</Btn><Btn big onClick={() => W.onExit('keepers')}>Feed your keepers</Btn></div></Sheet>}
      {h.result && <div className="result win"><h2>{h.result.title}, relit</h2><Pay p={h.result.pay} /><Btn big tone="pink" onClick={() => { W.closeResult(); W.input.grab(); }}>Carry on</Btn></div>}
      {h.paused && !help && <div className="veil"><div className="sheet small"><div className="tab"><h2>Paused</h2></div><div className="body"><Btn big tone="pink" onClick={cont}>Keep going</Btn><Btn big onClick={() => { W.pause(false); W.onExit('keepers'); }}>Feed your keepers</Btn><Btn big onClick={() => setHelp(true)}>Controls</Btn><Btn big onClick={() => { W.pause(false); W.onExit('home'); }}>Back to the stall</Btn></div></div></div>}
      {h.paused && help && <Sheet title="Controls" onClose={() => setHelp(false)}><div className="w-help">
        {touch ? <dl><dt>Run</dt><dd>Left half of the screen</dd><dt>Look</dt><dd>Drag the right half</dd><dt>Sprint</dt><dd>Hold dodge</dd><dt>Umbrella</dt><dd>Jump a third time in the air</dd></dl>
          : dev === 'pad' ? <dl><dt>Run, look</dt><dd>Sticks</dd><dt>Attack</dt><dd>X</dd><dt>Dodge, sprint</dt><dd>B, then hold</dd><dt>Jump, glide</dt><dd>A, up to three times</dd><dt>Skill, ultimate</dt><dd>Y, RT</dd><dt>Swap</dt><dd>D-pad</dd><dt>Talk, use, ride</dt><dd>RB</dd><dt>Lock on</dt><dd>Right stick</dd></dl>
            : <dl><dt>Run</dt><dd><Key k="W" /><Key k="A" /><Key k="S" /><Key k="D" /></dd><dt>Look</dt><dd>{h.drag ? 'Hold a mouse button and drag, or use the arrow keys' : 'Mouse, or the arrow keys'}</dd><dt>Attack</dt><dd>Left click, or <Key k="J" /></dd><dt>Dodge, sprint</dt><dd>Right click, or <Key k="Shift" /> and hold</dd><dt>Jump, glide</dt><dd><Key k="Space" /> up to three times</dd><dt>Skill, ultimate</dt><dd><Key k="E" /><Key k="Q" /></dd><dt>Swap keepers</dt><dd><Key k="1" /><Key k="2" /><Key k="3" /></dd><dt>Talk, use, ride</dt><dd><Key k="F" /></dd><dt>Lock on, map</dt><dd><Key k="R" /><Key k="M" /></dd></dl>}
        <label className="set"><span>Camera speed</span><input type="range" min="0.3" max="2.5" step="0.1" value={g.opt.look} onChange={(e) => g.opts({ look: +e.target.value })} /></label>
        <label className="set"><span>Flip the camera up and down</span><input type="checkbox" checked={g.opt.invert} onChange={(e) => g.opts({ invert: e.target.checked })} /></label>
        <label className="set"><span>Music</span><input type="range" min="0" max="1" step="0.05" value={g.opt.music} onChange={(e) => g.opts({ music: +e.target.value })} /></label>
        <label className="set"><span>Sound effects</span><input type="range" min="0" max="1" step="0.05" value={g.opt.sfx} onChange={(e) => g.opts({ sfx: +e.target.value })} /></label>
      </div></Sheet>}
    </div>
  );
}
