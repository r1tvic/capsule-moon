import { CSSProperties, ReactNode, useEffect, useRef, useState } from 'react';
import { cardUrl, faceUrl, foeUrl, toyUrl } from '../art/raster';
import type { Mood } from '../art/compose';
import { sound } from '../audio/engine';
import { FLAVOURS, K } from '../game/keepers';
import type { Flavour, Rarity } from '../game/types';
import { useGame } from '../game/store';
import { C } from '../game/world';
import { useUi } from './state';

export function useUrl(p: () => Promise<string>, key: string) {
  const [u, set] = useState<string>();
  useEffect(() => { let on = true; set(undefined); p().then((x) => on && set(x), () => {}); return () => { on = false; }; }, [key]); // eslint-disable-line
  return u;
}
export function Face({ id, mood = 'calm', size = 56 }: { id: string; mood?: Mood; size?: number }) {
  const u = useUrl(() => faceUrl(id, mood), id + mood);
  return <span className="face" style={{ width: size, height: size, background: K[id].color2 }}>{u && <img src={u} alt="" />}</span>;
}
export function FoeFace({ art, size = 56 }: { art: string; size?: number }) {
  const u = useUrl(() => foeUrl(art), art);
  return <span className="face foe" style={{ width: size, height: size }}>{u && <img src={u} alt="" />}</span>;
}
export function Toy({ id, size = 64 }: { id: string; size?: number }) {
  const u = useUrl(() => toyUrl(id), id);
  return <span className="toy" style={{ width: size, height: size }}>{u && <img src={u} alt="" />}</span>;
}

const P: Record<string, string> = {
  spicy: 'M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z',
  sour: 'M12 3l2.4 5.2L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.6-.8z',
  sweet: 'M12 20C5 15 3 12 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500C21 12 19 15 12 20z',
  salty: 'M12 2l6 6-6 14L6 8z',
  bitter: 'M15 3A9 9 0 1 0 21 15 8 8 0 0 1 15 3z',
  back: 'M14 5l-7 7 7 7', close: 'M6 6l12 12M18 6L6 18', gear: 'M12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
  people: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 4.500a3 3 0 0 1 0 6M18 14.500c2 .8 3.500 2.500 3.500 5.500',
  queue: 'M4 20V9l4-4 4 4v11M12 20v-7h8v7M2 20h20', board: 'M5 4h14v17H5zM9 2.500h6V6H9zM8.500 11h7M8.500 15h5', shop: 'M4 9l1.500-5h13L20 9M4 9h16v11H4zM4 9c0 3 4 3 4 0 0 3 4 3 4 0 0 3 4 3 4 0 0 3 4 3 4 0M10 20v-5h4v5', toy: 'M12 4v3M4 10h16l-8 11zM4 10c3-3 13-3 16 0',
};
export function Icon({ n, size = 20, fill }: { n: string; size?: number; fill?: string }) {
  const solid = n in FLAVOURS;
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill={solid ? fill ?? 'currentColor' : 'none'} stroke={solid ? 'none' : 'currentColor'} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d={P[n]} /></svg>;
}
export const Flav = ({ f, size = 26 }: { f: Flavour; size?: number }) => <span className="flav" style={{ background: FLAVOURS[f].color, width: size, height: size }} title={FLAVOURS[f].name}><Icon n={f} size={size * 0.64} fill="#fff" /></span>;

export function Money({ k, size = 22 }: { k: 'moons' | 'coins' | 'syrup' | 'pearls'; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      {k === 'moons' && <><path d="M2.500 12a9.500 9.500 0 0 1 19 0z" fill="#fff7f0" /><path d="M2.500 12a9.500 9.500 0 0 0 19 0z" fill="#ff5c8a" /><circle cx="12" cy="12" r="9.500" fill="none" stroke="#2a1a26" strokeWidth="2" /><path d="M2.500 12h19" stroke="#2a1a26" strokeWidth="2" /></>}
      {k === 'coins' && <><circle cx="12" cy="12" r="9.500" fill="#ffcf4a" stroke="#2a1a26" strokeWidth="2" /><rect x="9.300" y="9.300" width="5.400" height="5.400" fill="#2a1a26" /></>}
      {k === 'syrup' && <><path d="M9 3h6v3l2.500 4v10.500h-11V10L9 6z" fill="#ff9d3c" stroke="#2a1a26" strokeWidth="2" strokeLinejoin="round" /><path d="M7 13h10v4H7z" fill="#fff" /></>}
      {k === 'pearls' && <><path d="M12 2.500l8 5v9l-8 5-8-5v-9z" fill="#8fd0ff" stroke="#2a1a26" strokeWidth="2" strokeLinejoin="round" /><circle cx="12" cy="12" r="3.200" fill="#fff" stroke="#2a1a26" strokeWidth="1.600" /></>}
    </svg>
  );
}
export const MONEY = { moons: 'Moonlets', coins: 'Coins', syrup: 'Syrup', pearls: 'Spare parts' } as const;
export function Purse({ ks = ['moons', 'coins'] as (keyof typeof MONEY)[] }) {
  const g = useGame();
  return <div className="purse">{ks.map((k) => <span key={k} title={MONEY[k]}><Money k={k} /><b>{g[k].toLocaleString('en-IN')}</b></span>)}</div>;
}
export const Stars = ({ n, size = 18, of = 0 }: { n: number; size?: number; of?: number }) => (
  <span className="stars" aria-label={`${n} star`}>{Array.from({ length: Math.max(n, of) }, (_, i) => <svg key={i} width={size} height={size} viewBox="0 0 24 24"><path d="M12 1.800l3.100 6.700 7.200.8-5.400 4.900 1.500 7.200L12 17.700l-6.400 3.700 1.500-7.200L1.700 9.300l7.200-.8z" fill={i < n ? '#ffd23f' : 'rgba(42,26,38,.18)'} stroke="#2a1a26" strokeWidth="1.800" strokeLinejoin="round" /></svg>)}</span>
);

export function Btn({ children, onClick, tone = 'milk', big, off, title, style, k, snd = 'tap' }: { children: ReactNode; onClick?: () => void; tone?: 'milk' | 'pink' | 'lemon' | 'night'; big?: boolean; off?: boolean; title?: string; style?: CSSProperties; k?: string; snd?: 'tap' | 'back' | 'open' | 'no' }) {
  return <button className={`btn ${tone}${big ? ' big' : ''}`} aria-disabled={off || undefined} title={title} style={style} data-k={k} onClick={() => { if (off) { sound.no(); return; } sound[snd](); onClick?.(); }}>{children}</button>;
}
export function Top({ title, back, ks, children }: { title: string; back: () => void; ks?: (keyof typeof MONEY)[]; children?: ReactNode }) {
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') { sound.back(); back(); } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); });
  return <header className="top"><button className="round" aria-label="Back" onClick={() => { sound.back(); back(); }}><Icon n="back" size={24} /></button><h1>{title}</h1>{children}<Purse ks={ks} /></header>;
}

/** Collectible card with foil that follows the pointer. */
export function Card({ id, kind = 'keeper', rarity, lvl, shine, fresh, extra, onClick, sel, dim, w }: { id: string; kind?: 'keeper' | 'charm'; rarity: Rarity; lvl?: number; shine?: number; fresh?: boolean; extra?: string; onClick?: () => void; sel?: boolean; dim?: boolean; w?: number }) {
  const u = useUrl(() => (kind === 'keeper' ? cardUrl(id) : toyUrl(id)), kind + id);
  const ref = useRef<HTMLButtonElement>(null);
  const k = kind === 'keeper' ? K[id] : null;
  const move = (e: React.PointerEvent) => { const r = ref.current!.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width; const y = (e.clientY - r.top) / r.height; ref.current!.style.cssText += `;--mx:${x};--my:${y};--rx:${(0.5 - y) * 14}deg;--ry:${(x - 0.5) * 16}deg`; };
  const leave = () => { const s = ref.current!.style; for (const p of ['--mx', '--my', '--rx', '--ry']) s.removeProperty(p); };
  return (
    <button ref={ref} className={`card r${rarity} ${kind}${sel ? ' sel' : ''}${dim ? ' dim' : ''}`} style={{ '--c1': k?.color ?? '#5a4a66', '--c2': k?.color2 ?? '#cbb9f5', width: w } as CSSProperties} onPointerMove={move} onPointerLeave={leave} onClick={() => { if (onClick) { sound.tap(); onClick(); } }} aria-label={k?.name ?? C[id].name}>
      <span className="in">
        <span className="bg" />
        {u && <img src={u} alt="" draggable={false} />}
        <span className="foil" />
        <span className="cap"><Stars n={rarity} size={13} /><b>{k?.name ?? C[id].name}</b>{lvl !== undefined && <i>Lv {lvl}</i>}</span>
        {k && <Flav f={k.flavour} size={24} />}
        {!!shine && <span className="shine">+{shine}</span>}
      </span>
      {fresh && <span className="sticker">New</span>}
      {extra && <span className="extra">{extra}</span>}
    </button>
  );
}
export function Toasts() {
  const t = useUi((s) => s.toasts);
  return <div className="toasts" role="status">{t.map((x) => <div key={x.id} className={x.tone}>{x.t}</div>)}</div>;
}
export const Bar = ({ v, c = '#ff4f7b', h = 12 }: { v: number; c?: string; h?: number }) => <span className="bar" style={{ height: h }}><i style={{ width: `${Math.max(0, Math.min(1, v)) * 100}%`, background: c }} /></span>;
export function Sheet({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return <div className="veil" onClick={onClose}><div className="sheet" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}><div className="tab"><h2>{title}</h2><button className="round sm" aria-label="Close" onClick={() => { sound.back(); onClose(); }}><Icon n="close" size={18} /></button></div><div className="body">{children}</div></div></div>;
}
