import { create } from 'zustand';
import type { Pull } from '../game/store';
import type { Scene } from '../game/types';
import { useWalk } from '../action/walk';

export type Screen =
  | { s: 'title' } | { s: 'home' } | { s: 'summon' } | { s: 'crank'; pulls: Pull[] } | { s: 'reveal'; pulls: Pull[] } | { s: 'haul'; pulls: Pull[] }
  | { s: 'keepers' } | { s: 'keeper'; id: string } | { s: 'map' } | { s: 'prep'; stage: string } | { s: 'battle'; stage: string }
  | { s: 'story'; scene: Scene; then: Screen } | { s: 'board' } | { s: 'shop' } | { s: 'charms' } | { s: 'settings' } | { s: 'walk' };
interface Ui {
  at: Screen;
  toasts: { id: number; t: string; tone: 'ok' | 'no' }[];
  go(s: Screen): void;
  toast(t: string, tone?: 'ok' | 'no'): void;
  wipe: number;
  /** Where the menus lead back to: the front of the stall, or out on the roofs. */
  base: 'home' | 'walk';
  back(): void;
  /** Cover the screen, run the change, uncover it. */
  swipe(fn: () => void | Promise<void>): Promise<boolean>;
}
/** Step outside, keeping the screen covered until the roofs are ready. */
export const goOut = () => useUi.getState().swipe(async () => { useUi.getState().go({ s: 'walk' }); await outside(); });
export const outside = () => new Promise<void>((res) => { const t0 = performance.now(); const f = () => { if (useWalk.getState().ready || performance.now() - t0 > 20000) res(); else setTimeout(f, 60); }; setTimeout(f, 60); });
let n = 0;
export const useUi = create<Ui>((set, get) => ({
  at: { s: 'title' },
  toasts: [],
  wipe: 0,
  base: 'home',
  back: () => { if (get().base === 'walk') void goOut(); else set({ at: { s: 'home' } }); },
  go: (at) => set({ at }),
  toast: (t, tone = 'ok') => { const id = ++n; set((s) => ({ toasts: [...s.toasts.slice(-2), { id, t, tone }] })); setTimeout(() => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })), 2600); },
  swipe: async (fn) => { while (get().wipe === 2) await new Promise((r) => setTimeout(r, 60)); if (get().wipe) return false; set({ wipe: 1 }); await new Promise((r) => setTimeout(r, 520)); await fn(); await new Promise((r) => setTimeout(r, 120)); set({ wipe: 2 }); setTimeout(() => set({ wipe: 0 }), 560); return true; },
}));
