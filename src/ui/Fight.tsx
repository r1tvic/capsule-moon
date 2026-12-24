import { useCallback, useEffect, useRef, useState } from 'react';
import { stage } from '../stage/stage';
import type { Pop } from '../stage/battleView';
import { Battle, Ev, Unit } from '../game/engine';
import { FLAVOURS, K } from '../game/keepers';
import { floorStage, ST } from '../game/world';
import { member, nextStage, useGame } from '../game/store';
import { SCENES } from '../game/story';
import { fullUrl } from '../art/raster';
import { music, sound } from '../audio/engine';
import { useUi } from './state';
import { Bar, Btn, Face, Flav, FoeFace, Icon, Money, Stars } from './bits';

type Choice = { k: 'basic' | 'skill'; target?: string } | { k: 'ult'; uid: string } | { k: 'auto' };
interface Cut { id: string; url?: string; shout: string; name: string }

export function Fight({ id }: { id: string }) {
  const ui = useUi();
  const opt = useGame((s) => s.opt);
  const st = id.startsWith('q') ? floorStage(+id.slice(1)) : ST[id];
  const b = useRef<Battle>(null as unknown as Battle);
  const [, draw] = useState(0);
  const [turn, setTurn] = useState<Unit | null>(null);
  const [aim, setAim] = useState<string | null>(null);
  const [pickAlly, setPickAlly] = useState(false);
  const [cut, setCut] = useState<Cut | null>(null);
  const [end, setEnd] = useState<null | { win: boolean; stars: number; pay?: { coins: number; moons: number; syrup: number } }>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [pause, setPause] = useState(false);
  const [tip, setTip] = useState(() => !useGame.getState().seen.fightTip);
  const [ring, setRing] = useState<{ x: number; y: number } | null>(null);
  const live = useRef(true);
  const choose = useRef<((c: Choice) => void) | null>(null);
  const ults = useRef<string[]>([]);
  const press = useRef<(() => void) | null>(null);
  const pops = useRef<HTMLDivElement>(null);
  const bars = useRef<HTMLDivElement>(null);
  const ringEl = useRef<HTMLDivElement>(null);
  const fallen = useRef(0);
  const sync = useCallback(() => draw((x) => x + 1), []);
  const aimRef = useRef<string | null>(null);
  aimRef.current = aim;

  const pop = useCallback((p: Pop) => {
    const el = document.createElement('div');
    el.className = `pop ${p.kind}`;
    el.textContent = p.text;
    el.style.left = `${p.x}px`;
    el.style.top = `${p.y}px`;
    if (p.color) el.style.color = p.color;
    pops.current?.appendChild(el);
    setTimeout(() => el.remove(), 1100);
  }, []);

  const count = (ev: Ev[]) => {
    const g = useGame.getState();
    const mix = ev.filter((e) => e.e === 'mix').length;
    const cr = ev.filter((e) => e.e === 'crack').length;
    fallen.current += ev.filter((e) => e.e === 'down' && e.uid[0] === 'a').length;
    if (mix) g.bump('mix', mix);
    if (mix || cr) g.set({ totals: { ...g.totals, mixes: g.totals.mixes + mix, cracks: g.totals.cracks + cr } });
  };
  const timing = async (uid: string): Promise<number> => {
    const o = useGame.getState().opt;
    if (!o.ring || o.auto) return 1;
    const S = stage();
    const at = S.battle.at(uid);
    setRing(at);
    let res = -1;
    await new Promise<void>((done) => {
      let t = 0;
      const D = 0.78;
      const fin = (v: number) => { if (res >= 0) return; res = v; press.current = null; done(); };
      press.current = () => { const s = 2.7 - (t / D) * 1.7; const d = Math.abs(s - 1); fin(d < 0.16 ? 2 : d < 0.48 ? 1 : 0); };
      S.run((dt) => { if (res >= 0 || !live.current) { if (res < 0) fin(1); return true; } t += dt / S.timeScale; const s = 2.7 - (t / D) * 1.7; if (ringEl.current) { ringEl.current.style.setProperty('--s', String(Math.max(0.6, s))); ringEl.current.classList.toggle('hot', Math.abs(s - 1) < 0.16); } if (s < 0.66) { fin(0); return true; } return false; });
    });
    setRing(null);
    const p = S.battle.at(uid, 1);
    if (res === 2) { sound.perfect(); pop({ kind: 'good', text: 'Perfect', x: p.x, y: p.y - 24 }); const g = useGame.getState(); g.bump('perfect'); g.set({ totals: { ...g.totals, perfect: g.totals.perfect + 1 } }); } else if (res === 1) { sound.good(); pop({ kind: 'good', text: 'Good', x: p.x, y: p.y - 24 }); }
    return res;
  };
  const cutIn = async (u: Unit) => {
    const k = K[u.key];
    const S = stage();
    S.timeScale = 1;
    sound.ult();
    setCut({ id: u.key, shout: k.ult.shout, name: k.ult.name });
    void fullUrl(u.key, 'angry').then((url) => setCut((c) => (c && c.id === u.key ? { ...c, url } : c)));
    S.lines(0.8);
    void S.battle.zoom(u.uid, true);
    await S.wait(1.35);
    setCut(null);
    S.lines(0);
    void S.battle.zoom(u.uid, false);
    S.timeScale = useGame.getState().opt.speed;
  };
  const isDmg = (key: string, kind: 'basic' | 'skill' | 'ult') => K[key][kind].fx.some((f) => f.k === 'dmg');
  const fire = async (uid: string) => {
    const B = b.current;
    const u = B.by(uid);
    if (!u || u.hp <= 0 || u.energy < 100 || B.over) return;
    await cutIn(u);
    if (!live.current) return;
    const tgt = K[u.key].ult.aim === 'foe' ? (aimRef.current && B.by(aimRef.current)?.hp > 0 ? aimRef.current : B.foes[0]?.uid) : undefined;
    const t = isDmg(u.key, 'ult') && B.foes.length ? await timing(tgt ?? B.foes[Math.floor(B.foes.length / 2)].uid) : 1;
    const ev = B.interrupt(uid, tgt, t);
    count(ev);
    const g = useGame.getState();
    g.set({ totals: { ...g.totals, ults: g.totals.ults + 1 } });
    sync();
    await stage().battle.play(ev, B);
    retarget();
  };
  const retarget = () => { const B = b.current; const a = aimRef.current; if (!a || !(B.by(a)?.hp > 0) || !B.units.includes(B.by(a))) { const n = B.foes[Math.floor((B.foes.length - 1) / 2)]?.uid ?? null; aimRef.current = n; setAim(n); } };

  useEffect(() => {
    live.current = true;
    const g = useGame.getState();
    const team = (g.team.filter(Boolean) as string[]).map((x) => member(g, x));
    const B = new Battle(team, st.waves, st.lvl);
    b.current = B;
    const S = stage();
    const boss = st.waves.flat().some((f) => f === 'shush' || f === 'longquiet');
    team.forEach((m) => void fullUrl(m.id, 'angry'));
    S.hideCast();
    S.sky.mood(st.sky);
    S.shot('arena', 0);
    S.gradeTarget.dark = 0; S.gradeTarget.blur = 0;
    S.battle.pop = pop;
    S.battle.sync = sync;
    music(boss ? 'boss' : 'battle');
    sync();
    (async () => {
      await S.battle.load(B);
      if (!live.current) return;
      retarget(); sync();
      setBanner(B.waveCount > 1 ? st.name : st.name);
      await S.wait(1.2);
      setBanner(null);
      S.timeScale = useGame.getState().opt.speed;
      while (live.current && !B.over) {
        while (ults.current.length && !B.over && live.current) await fire(ults.current.shift()!);
        if (B.over || !live.current) break;
        const w = B.wave;
        const { unit, ev } = B.next();
        count(ev);
        sync();
        if (ev.length > 1) await S.battle.play(ev, B);
        if (B.wave !== w) retarget();
        if (!unit || !live.current) continue;
        S.battle.mark(unit.uid, null);
        if (unit.side === 'foe') {
          await S.wait(0.3);
          const e2 = B.foeAct(unit);
          count(e2);
          await S.battle.play(e2, B);
          S.battle.mark(null, null);
          await S.wait(0.12);
          continue;
        }
        setTurn(unit);
        retarget();
        S.battle.mark(unit.uid, aimRef.current);
        for (;;) {
          if (B.over || !live.current || unit.hp <= 0) break;
          let c: Choice;
          if (useGame.getState().opt.auto) {
            await S.wait(0.3);
            const a = B.auto(unit);
            const ready = B.allies.find((x) => x.energy >= 100 && x !== unit && K[x.key].role !== 'Mender');
            c = a.kind === 'ult' ? { k: 'ult', uid: unit.uid } : ready ? { k: 'ult', uid: ready.uid } : { k: a.kind, target: a.target };
          } else if (ults.current.length) c = { k: 'ult', uid: ults.current.shift()! };
          else c = await new Promise<Choice>((r) => { choose.current = r; });
          choose.current = null;
          if (!live.current) return;
          if (c.k === 'auto') continue;
          if (c.k === 'ult') { setTurn(null); await fire(c.uid); if (B.over || !live.current) break; setTurn(unit); S.battle.mark(unit.uid, aimRef.current); continue; }
          setTurn(null); setPickAlly(false);
          const mv = K[unit.key][c.k];
          const tgt = c.target ?? (mv.aim === 'foe' ? aimRef.current ?? undefined : undefined);
          const tm = isDmg(unit.key, c.k) && tgt && B.by(tgt)?.side === 'foe' ? await timing(tgt) : 1;
          if (!live.current) return;
          const e3 = B.act(unit.uid, c.k, tgt, tm);
          count(e3);
          await S.battle.play(e3, B);
          retarget();
          break;
        }
        setTurn(null);
        S.battle.mark(null, null);
      }
      if (!live.current) return;
      S.timeScale = 1;
      if (B.over === 'win') {
        S.battle.cheer(); sound.win(); music('market');
        const stars = 1 + (fallen.current === 0 ? 1 : 0) + (B.allies.reduce((a, x) => a + x.hp / x.max, 0) / B.units.filter((x) => x.side === 'ally').length > 0.6 ? 1 : 0);
        await S.wait(0.9);
        setEnd({ win: true, stars, pay: useGame.getState().win(id, stars) });
      } else { sound.lose(); music(null); await S.wait(0.8); setEnd({ win: false, stars: 0 }); }
    })();
    // Health bars follow the sprites without re-rendering React.
    S.run(() => {
      if (!live.current) return true;
      bars.current?.querySelectorAll<HTMLElement>('[data-u]').forEach((el) => { const p = S.battle.at(el.dataset.u!, 1.04); el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -100%)`; });
      return false;
    });
    return () => { live.current = false; choose.current?.({ k: 'auto' }); press.current?.(); S.timeScale = 1; S.lines(0); S.battle.clear(); S.sky.mood('night'); };
  }, [id]); // eslint-disable-line
  useEffect(() => { stage().timeScale = pause ? 0 : end ? 1 : opt.speed; }, [pause, opt.speed, end]);
  useEffect(() => { stage().battle.mark(turn?.uid ?? null, turn ? aim : null); }, [aim, turn]);

  const B = b.current;
  const mv = turn ? K[turn.key] : null;
  const doMove = (k: 'basic' | 'skill') => {
    if (!turn || !choose.current || !mv) return;
    if (k === 'skill' && !B.can(turn, 'skill')) { sound.no(); ui.toast('No lamp oil left. Basic moves add one.', 'no'); return; }
    if (mv[k].aim === 'ally' && !pickAlly) { sound.tap(); setPickAlly(true); return; }
    sound.tap();
    choose.current({ k });
  };
  const ultPress = (u: Unit) => { if (u.energy < 100 || u.hp <= 0) return; if (choose.current) choose.current({ k: 'ult', uid: u.uid }); else if (!ults.current.includes(u.uid)) { ults.current.push(u.uid); sound.tap(); sync(); } };
  const allyTap = (u: Unit) => { if (pickAlly && choose.current && u.hp > 0) { sound.tap(); choose.current({ k: 'skill', target: u.uid }); } else ultPress(u); };
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === ' ' && press.current) { e.preventDefault(); press.current(); return; }
      if (e.key === 'q' || e.key === 'Q') doMove('basic');
      if (e.key === 'e' || e.key === 'E') doMove('skill');
      if (e.key === 'Escape') { if (pickAlly) setPickAlly(false); else if (!end) setPause((p) => !p); }
      const n = '1234'.indexOf(e.key);
      if (n >= 0 && B) { const u = B.units.filter((x) => x.side === 'ally')[n]; if (u) allyTap(u); }
      if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && B) { const fs = B.foes; const i = fs.findIndex((x) => x.uid === aim); setAim(fs[(i + (e.key === 'ArrowRight' ? 1 : -1) + fs.length) % fs.length]?.uid ?? null); }
    };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  });
  const field = (e: React.PointerEvent) => {
    if (press.current) { press.current(); return; }
    const h = stage().battle.hit(e.clientX, e.clientY, 'foe');
    if (h && h !== aim) { sound.tap(); setAim(h); }
    if (pickAlly) { const a = stage().battle.hit(e.clientX, e.clientY, 'ally'); if (a) allyTap(B.by(a)); }
  };
  const nx = nextStage(useGame.getState());
  const leave = (to: 'map' | 'next' | 'again') => {
    const after = end?.win && 'after' in st && st.after && !useGame.getState().seen[st.after] ? SCENES[st.after] : null;
    const scr = to === 'again' ? ({ s: 'prep', stage: id } as const) : to === 'next' ? (id.startsWith('q') ? ({ s: 'prep', stage: `q${useGame.getState().floor}` } as const) : nx ? ({ s: 'prep', stage: nx.id } as const) : ({ s: 'map' } as const)) : ({ s: 'map' } as const);
    void ui.swipe(() => { stage().shot('map', 0); if (after) { useGame.getState().see(after.id); ui.go({ s: 'story', scene: after, then: scr }); } else ui.go(scr); });
  };
  if (!B) return <div className="fight" />;
  const boss = B.foes.find((x) => x.boss);
  const FoeBar = ({ u }: { u: Unit }) => <div className={`foebar${u.uid === aim ? ' on' : ''}`} data-u={u.uid}><i>{u.weak.map((w) => <Flav key={w} f={w} size={17} />)}{u.taste && <em style={{ background: FLAVOURS[u.taste].color }}>{FLAVOURS[u.taste].name}</em>}</i><Bar v={u.hp / u.max} c="#ff4f7b" h={9} /><span className={`shell${u.broken ? ' gone' : ''}`}><b style={{ width: `${(u.shell / u.shellMax) * 100}%` }} /></span></div>;
  return (
    <div className={`fight${end ? ' over' : ''}`} onPointerDown={field}>
      <div ref={bars} className="bars">{B.foes.filter((u) => !u.boss).map((u) => <FoeBar key={u.uid} u={u} />)}</div>
      <div ref={pops} className="pops" />
      {ring && <div ref={ringEl} className="ring" style={{ left: ring.x, top: ring.y }}><i /><b /></div>}
      <div className="queue" aria-label="Turn order">{B.queue(6).map((u, i) => <span key={i} className={u.side}>{u.side === 'ally' ? <Face id={u.key} size={i ? 36 : 50} /> : <FoeFace art={u.art} size={i ? 36 : 50} />}</span>)}</div>
      {boss && <div className="bossbar"><b>{boss.name}{boss.charging && <em>Breathing in. Crack its shell!</em>}</b><Bar v={boss.hp / boss.max} c="#ff4f7b" h={15} /><span className={`shell${boss.broken ? ' gone' : ''}`}><b style={{ width: `${(boss.shell / boss.shellMax) * 100}%` }} /></span><i>{boss.weak.map((w) => <Flav key={w} f={w} size={20} />)}{boss.taste && <em style={{ background: FLAVOURS[boss.taste].color }}>{FLAVOURS[boss.taste].name}</em>}</i></div>}
      <div className="ctl" onPointerDown={(e) => e.stopPropagation()}><Btn tone={opt.auto ? 'lemon' : 'night'} onClick={() => { useGame.getState().opts({ auto: !opt.auto }); if (!opt.auto) choose.current?.({ k: 'auto' }); }}>Auto</Btn><Btn tone="night" onClick={() => useGame.getState().opts({ speed: opt.speed === 1 ? 1.6 : opt.speed === 1.6 ? 2.4 : 1 })}>{opt.speed === 1 ? '1×' : opt.speed === 1.6 ? '2×' : '3×'}</Btn><Btn tone="night" onClick={() => setPause(true)}>Pause</Btn></div>
      <div className="party" onPointerDown={(e) => e.stopPropagation()}>{B.units.filter((u) => u.side === 'ally').map((u) => { const rdy = u.energy >= 100 && u.hp > 0; return (
        <button key={u.uid} className={`mate${turn?.uid === u.uid ? ' now' : ''}${rdy ? ' rdy' : ''}${u.hp <= 0 ? ' out' : ''}${pickAlly && u.hp > 0 ? ' pick' : ''}${ults.current.includes(u.uid) ? ' wait' : ''}`} style={{ '--c': K[u.key].color, '--e': `${u.energy * 3.6}deg` } as React.CSSProperties} onClick={() => allyTap(u)} aria-label={`${u.name}, ${u.hp} of ${u.max} health${rdy ? ', ultimate ready' : ''}`}>
          <span className="orb"><Face id={u.key} size={62} mood={u.hp <= 0 ? 'hurt' : u.hp / u.max < 0.3 ? 'sad' : 'calm'} /></span>
          <span className="inf"><b>{u.name}</b><Bar v={u.hp / u.max} c={u.hp / u.max < 0.3 ? '#ff5a3c' : '#4cc38a'} h={9} />{u.shield > 0 && <i className="shd" style={{ width: `${Math.min(100, (u.shield / u.max) * 100)}%` }} />}<small>{rdy ? 'Ultimate ready' : u.st.length ? u.st.slice(-1)[0].name : u.hp > 0 ? `${u.hp}` : 'Resting'}</small></span>
        </button>); })}</div>
      <div className={`moves${turn ? ' on' : ''}`} onPointerDown={(e) => e.stopPropagation()}>
        <div className="oil" title="Lamp oil"><span>Lamp oil</span>{Array.from({ length: B.oilMax }, (_, i) => <i key={i} className={i < B.oil ? 'lit' : ''} />)}</div>
        {mv && turn && <><button className="mv basic" onClick={() => doMove('basic')}><small>Basic, +1 oil</small><b>{mv.basic.name}</b><p>{mv.basic.text}</p></button><button className={`mv skill${B.oil < 1 ? ' off' : ''}${pickAlly ? ' sel' : ''}`} style={{ '--c': FLAVOURS[mv.flavour].color } as React.CSSProperties} onClick={() => doMove('skill')}><small>{pickAlly ? 'Now choose a teammate' : 'Skill, uses 1 oil'}</small><b><Icon n={mv.flavour} size={18} /> {mv.skill.name}</b><p>{mv.skill.text}</p></button></>}
      </div>
      {banner && <div className="banner">{banner}</div>}
      {cut && <div className="cut" style={{ '--c': K[cut.id].color, '--c2': K[cut.id].color2 } as React.CSSProperties}><div className="band"><i /></div>{cut.url && <img src={cut.url} alt="" />}<div className="shout"><p>{cut.shout}</p><b>{cut.name}</b></div></div>}
      {tip && !end && <div className="veil" onPointerDown={(e) => e.stopPropagation()}><div className="sheet"><div className="tab"><h2>How a shift works</h2></div><div className="body how"><p><b>Tap a foe to aim.</b> Basic moves earn lamp oil and skills spend it.</p><p><b>Catch the ring.</b> When it closes on the target, tap anywhere for a stronger hit.</p><p><b>Crack the shell.</b> The little icons show which flavours it hates. A cracked foe misses its turn and takes far more damage.</p><p><b>Mix flavours.</b> Hit the same foe with two different ones for a bonus, like sweet and spicy for a burn.</p><p><b>Tap a glowing teammate</b> to use their ultimate, even out of turn.</p><Btn big tone="pink" onClick={() => { useGame.getState().see('fightTip'); setTip(false); }}>Got it</Btn></div></div></div>}
      {pause && <div className="veil" onPointerDown={(e) => e.stopPropagation()}><div className="sheet small"><div className="tab"><h2>Paused</h2></div><div className="body"><Btn big tone="pink" onClick={() => setPause(false)}>Keep going</Btn><Btn big onClick={() => { setPause(false); live.current = false; leave('map'); }}>Leave the shift</Btn></div></div></div>}
      {end && <div className={`result${end.win ? ' win' : ''}`} onPointerDown={(e) => e.stopPropagation()}><h2>{end.win ? 'Shift done' : 'Lights out'}</h2>{end.win ? <><Stars n={end.stars} of={3} size={54} /><div className="pay big"><span><Money k="coins" size={30} />{end.pay!.coins}</span><span><Money k="syrup" size={30} />{end.pay!.syrup}</span><span><Money k="moons" size={30} />{end.pay!.moons}</span></div></> : <p>Feed your keepers some syrup, or bring flavours the foes are weak to.</p>}<div className="row">{end.win ? <><Btn big onClick={() => leave('map')}>Back to the map</Btn><Btn big tone="pink" onClick={() => leave('next')}>Next shift</Btn></> : <><Btn big onClick={() => leave('map')}>Back to the map</Btn><Btn big tone="pink" onClick={() => leave('again')}>Try again</Btn></>}</div></div>}
    </div>
  );
}
