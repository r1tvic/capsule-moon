import { useCallback, useEffect, useRef, useState } from 'react';
import { stage } from '../stage/stage';
import { K } from '../game/keepers';
import type { Line, Scene } from '../game/types';
import { useGame } from '../game/store';
import { music, sound } from '../audio/engine';
import { outside, Screen, useUi } from './state';
import { Btn } from './bits';

export function Story({ scene, then }: { scene: Scene; then: Screen }) {
  const ui = useUi();
  const [q, setQ] = useState<Line[]>(scene.lines);
  const [i, setI] = useState(0);
  const [n, setN] = useState(0);
  const [auto, setAuto] = useState(false);
  const cast = useRef<string[]>([]);
  const out = useRef(false);
  const l = q[i];
  const full = n >= l.t.length;
  const leave = useCallback(() => {
    if (out.current) return;
    out.current = true;
    void useUi.getState().swipe(async () => { stage().hideCast(); useUi.getState().go(then); if (then.s === 'walk') await outside(); }).then((ok) => { if (!ok) out.current = false; });
  }, [then]);
  useEffect(() => { const s = stage(); s.hideCast(); s.sky.mood(scene.sky ?? 'night'); s.shot(scene.id === 'prologue' ? 'title' : 'story', 0); s.gradeTarget.dark = 0.12; s.gradeTarget.blur = 0.28; if (scene.id !== 'prologue') music('market'); return () => { s.gradeTarget.dark = 0; s.gradeTarget.blur = 0; }; }, [scene]);
  useEffect(() => {
    setN(0);
    const wide = innerWidth / innerHeight > 1;
    if (l.who) {
      if (!cast.current.includes(l.who)) cast.current = [...cast.current.slice(-1), l.who];
    }
    const c = cast.current;
    if (c.length) void stage().cast(c.map((id, j) => ({ id, x: c.length === 1 ? 0.5 : wide ? (j ? 0.7 : 0.3) : j ? 0.72 : 0.28, h: wide ? 1.12 : 0.78, dy: wide ? 0.16 : -0.14, mood: l.who === id ? l.m : 'calm', dim: l.who !== id }))).then(() => { const r = stage().slots.find((s) => s.rig.id === l.who)?.rig; if (r) r.talking = true; });
    const t = setInterval(() => setN((v) => { if (v >= l.t.length) { clearInterval(t); return v; } if (v % 3 === 0) sound.blip(v); return v + 1; }), 24);
    return () => clearInterval(t);
  }, [l]);
  useEffect(() => { if (full) stage().slots.forEach((s) => (s.rig.talking = false)); }, [full, l]);
  const next = useCallback(() => {
    if (!full) { setN(l.t.length); return; }
    if (l.pick) return;
    sound.tap();
    if (i + 1 < q.length) setI(i + 1); else leave();
  }, [full, i, l, q.length, leave]);
  useEffect(() => { if (!auto || !full || l.pick) return; const t = setTimeout(next, 900 + l.t.length * 22); return () => clearTimeout(t); }, [auto, full, l, next]);
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === ' ' || e.key === 'Enter') { if ((e.target as HTMLElement).tagName === 'BUTTON') return; e.preventDefault(); next(); } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [next]);
  const who = l.who ? K[l.who] : null;
  return (
    <div className="story" onClick={next}>
      <div className="skip"><Btn tone={auto ? 'lemon' : 'night'} onClick={() => setAuto(!auto)}>Auto</Btn><Btn tone="night" onClick={leave}>Skip</Btn></div>
      {l.pick && full && <div className="picks">{l.pick.map((p) => <button key={p.t} onClick={(e) => { e.stopPropagation(); sound.open(); const id = scene.id.replace(/\d$/, ''); if (K[id]) useGame.getState().bondUp(id, 20); setQ([...q.slice(0, i + 1), ...p.reply, ...q.slice(i + 1)]); setI(i + 1); }}>{p.t}</button>)}</div>}
      <div className={`say${who || l.name ? '' : ' narr'}`} style={{ '--c': who?.color ?? '#2a1a26' } as React.CSSProperties}>
        {(who || l.name) && <b>{who?.name ?? l.name}</b>}
        <p aria-live="polite" aria-label={l.t}>{l.t.slice(0, n)}<span className="ghost" aria-hidden="true">{l.t.slice(n)}</span></p>
        {full && !l.pick && <i className="more" />}
      </div>
    </div>
  );
}
