import { useEffect, useRef, useState } from 'react';
import { makeStage, stage } from './stage/stage';
import { useGame } from './game/store';
import { wake } from './audio/engine';
import { useUi } from './ui/state';
import { Home, Title } from './ui/Home';
import { Crank, Haul, Reveal, Summon } from './ui/Summon';
import { Charms, KeeperPage, Keepers } from './ui/Keepers';
import { Prep, StageMap } from './ui/Stages';
import { Story } from './ui/Story';
import { Board, Settings, Shop } from './ui/Misc';
import { Fight } from './ui/Fight';
import { WalkScreen } from './ui/Walk';
import { useWalk, walk } from './action/walk';
import { Toasts } from './ui/bits';

export default function App() {
  const cv = useRef<HTMLCanvasElement>(null);
  const [ok, setOk] = useState<'load' | 'yes' | 'no'>('load');
  const at = useUi((s) => s.at);
  const wipe = useUi((s) => s.wipe);
  const [, size] = useState(0);
  useEffect(() => {
    let off = () => {};
    (async () => {
      try {
        await Promise.race([Promise.all([document.fonts.load('40px "Dela Gothic One"'), document.fonts.load('700 16px "Zen Maru Gothic"')]), new Promise((r) => setTimeout(r, 2500))]);
        const s = makeStage(cv.current!);
        const o = useGame.getState().opt;
        s.motion = o.motion && !matchMedia('(prefers-reduced-motion: reduce)').matches;
        s.setQuality(o.quality);
        const re = () => { s.resize(); size((x) => x + 1); };
        addEventListener('resize', re);
        const vis = () => { s.hidden = document.hidden; };
        document.addEventListener('visibilitychange', vis);
        addEventListener('pointerdown', wake);
        off = () => { removeEventListener('resize', re); document.removeEventListener('visibilitychange', vis); };
        if (!new URLSearchParams(location.search).has('still')) s.start();
        (window as unknown as { cm: unknown }).cm = { stage: s, game: useGame, ui: useUi, walk: () => walk(s), hud: useWalk };
        setOk('yes');
      } catch (e) { console.error(e); setOk('no'); }
    })();
    return () => off();
  }, []);
  void stage;
  const scr = () => {
    switch (at.s) {
      case 'title': return <Title />;
      case 'home': return <Home />;
      case 'summon': return <Summon />;
      case 'crank': return <Crank pulls={at.pulls} />;
      case 'reveal': return <Reveal pulls={at.pulls} />;
      case 'haul': return <Haul pulls={at.pulls} />;
      case 'keepers': return <Keepers />;
      case 'keeper': return <KeeperPage id={at.id} />;
      case 'map': return <StageMap />;
      case 'prep': return <Prep key={at.stage} id={at.stage} />;
      case 'battle': return <Fight key={at.stage} id={at.stage} />;
      case 'story': return <Story key={at.scene.id} scene={at.scene} then={at.then} />;
      case 'board': return <Board />;
      case 'shop': return <Shop />;
      case 'charms': return <Charms />;
      case 'settings': return <Settings />;
      case 'walk': return <WalkScreen />;
    }
  };
  return (
    <>
      <canvas ref={cv} id="stage" aria-hidden="true" />
      {ok === 'load' && <div className="boot"><span className="capsule spin" /><p>Climbing nineteen floors</p></div>}
      {ok === 'no' && <div className="boot"><p>This game needs WebGL 2, which this browser has turned off. Try the latest Chrome, Edge, Firefox or Safari with hardware acceleration on.</p></div>}
      {ok === 'yes' && <main key={at.s} className={`scr s-${at.s}`}>{scr()}</main>}
      {wipe > 0 && <div className={`wipe ${wipe === 1 ? 'in' : 'out'}`} aria-hidden="true"><i /><b /></div>}
      <Toasts />
    </>
  );
}
