import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { makeCity, Sky } from './sky';
import { makeArena, makeMarket, Market } from './market';
import { motes, Particles } from './fx';
import { Rig } from './rig';
import { BattleView } from './battleView';
import { SummonView } from './summonView';
import { sound } from '../audio/engine';
import type { Mood } from '../art/compose';

export const ease = {
  out: (t: number) => 1 - Math.pow(1 - t, 3),
  inOut: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  back: (t: number) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2),
  in: (t: number) => t * t * t,
  lin: (t: number) => t,
};
interface Shot { p: [number, number, number]; l: [number, number, number]; fov: number; fit?: number }
const SHOTS: Record<string, Shot> = {
  title: { p: [0, 2.5, 16.5], l: [0, 6.2, -10], fov: 50 },
  home: { p: [-1.4, 2.1, 10.6], l: [1.1, 3.7, -6], fov: 46 },
  roster: { p: [3.6, 2.6, 6], l: [-6, 2.4, -1.5], fov: 42 },
  detail: { p: [-3.2, 2, 7.4], l: [5.6, 2.5, 1], fov: 40 },
  map: { p: [0, 7.6, 14], l: [0, 6.4, -16], fov: 48 },
  machine: { p: [0, 3.1, 5.2], l: [0, 3.6, -6], fov: 47, fit: 5.4 },
  crank: { p: [-0.15, 2.4, -0.6], l: [-0.1, 2.35, -6], fov: 44, fit: 3.7 },
  dome: { p: [0.2, 3.6, -0.2], l: [0, 4.3, -6], fov: 46, fit: 3.6 },
  chute: { p: [1.15, 1.25, -0.7], l: [0.05, 0.72, -4.1], fov: 40, fit: 2.4 },
  sky: { p: [0, 2.2, 6], l: [0, 17, -30], fov: 56 },
  story: { p: [1.8, 2.2, 8], l: [-3, 2.8, -4], fov: 42 },
  arena: { p: [0, 2.9, 10.8], l: [0, 1.05, -2], fov: 38, fit: 13.8 },
};
export interface Slot { rig: Rig; tx: number; h: number; dy: number; x: number; a: number; on: boolean }

export class Stage {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  overlay = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(46, 1, 0.1, 400);
  ocam = new THREE.OrthographicCamera(0, 1, 1, 0, -100, 100);
  composer: EffectComposer;
  bloom: UnrealBloomPass;
  grade: ShaderPass;
  sky = new Sky();
  city = makeCity();
  market: Market;
  arena: THREE.Group;
  fx = new Particles();
  motes: THREE.Points;
  battle: BattleView;
  summon: SummonView;
  W = 1; H = 1;
  time = 0;
  timeScale = 1;
  motion = true;
  private a: { p: THREE.Vector3; l: THREE.Vector3; fov: number };
  private b: { p: THREE.Vector3; l: THREE.Vector3; fov: number };
  private k = 1; private dur = 1; private ez = ease.inOut;
  private look = new THREE.Vector3();
  shotName = 'title';
  pointer = new THREE.Vector2();
  private pt = new THREE.Vector2();
  shakeAmt = 0;
  slots: Slot[] = [];
  private rigs = new Map<string, Promise<Rig>>();
  private anims = new Set<(dt: number) => boolean>();
  private last = 0;
  private slow = 0; private frames = 0;
  dpr = 1;
  quality: 'high' | 'low' = 'high';
  fireworks = false;
  private fwAt = 1.5;
  hidden = false;
  walk: { update(raw: number): void } | null = null;
  gradeTarget = { dark: 0, blur: 0, flash: 0, sat: 1.08 };

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false });
    this.renderer.autoClear = false;
    this.renderer.toneMapping = THREE.NoToneMapping;
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(this.renderer, rt);
    this.composer.addPass(new RenderPass(this.scene, this.cam));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.42, 0.66, 1.0);
    this.composer.addPass(this.bloom);
    this.grade = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, uDark: { value: 0 }, uFlash: { value: 0 }, uFlashC: { value: new THREE.Color('#fff4e2') }, uSat: { value: 1.08 }, uT: { value: 0 }, uAsp: { value: 1.6 }, uLines: { value: 0 }, uBlur: { value: 0 } },
      vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `varying vec2 v; uniform sampler2D tDiffuse; uniform float uDark,uFlash,uSat,uT,uAsp,uLines,uBlur; uniform vec3 uFlashC;
        float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
        void main(){ vec3 c; vec2 d=v-.5;
          if(uBlur>.01){ c=vec3(0.); for(int i=0;i<10;i++){ float k=float(i)/9.; c+=texture2D(tDiffuse,.5+d*(1.-uBlur*.16*k)).rgb; } c/=10.; } else c=texture2D(tDiffuse,v).rgb;
          c=c/(1.+max(max(c.r,max(c.g,c.b))-.85,0.)*.75);
          float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,uSat); c=mix(c,c*c*(3.-2.*c),.3); c*=1.06;
          c+=vec3(.012,.004,.02); c*=1.-dot(d*vec2(min(uAsp,1.5)*.72,.95),d*vec2(min(uAsp,1.5)*.72,.95))*.85; c*=1.-uDark;
          if(uLines>.01){ float a=atan(d.y,d.x*uAsp); float n=h(vec2(floor(a*46.),floor(uT*16.))); float r=length(d*vec2(uAsp,1.)); c+=vec3(1.,.96,.9)*step(.72,n)*smoothstep(.3,.9,r)*uLines*.6; }
          c=pow(clamp(c,0.,1.),vec3(1./2.2)); c=mix(c,uFlashC,uFlash); c+=(h(v*917.+uT)-.5)*.014; gl_FragColor=vec4(c,1.); }`,
    });
    this.composer.addPass(this.grade);
    this.scene.add(this.sky.group, this.city.mesh);
    this.market = makeMarket();
    this.arena = makeArena();
    this.arena.visible = false;
    this.motes = motes(90, 16, 7, 24);
    this.scene.add(this.market.group, this.arena, this.fx.points, this.motes);
    this.battle = new BattleView(this);
    this.summon = new SummonView(this);
    const s = this.solve('title');
    this.a = s; this.b = s;
    this.cam.position.copy(s.p);
    this.look.copy(s.l);
    addEventListener('pointermove', (e) => this.pointer.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1), { passive: true });
  }
  /** Shots widen or step back on tall screens so nothing important is cropped. */
  private solve(n: string) {
    const s = SHOTS[n];
    const p = new THREE.Vector3(...s.p);
    const l = new THREE.Vector3(...s.l);
    let fov = s.fov;
    const asp = this.W / this.H || 1.6;
    if (n === 'arena' && asp < 1) { p.set(0, 5.6, 11.6); l.set(0, 0.2, 0.4); fov = Math.min(66, 2 * Math.atan(3.45 / 11.6 / asp) * 57.3); return { p, l, fov }; }
    if (s.fit) {
      const d = p.distanceTo(n === 'arena' ? new THREE.Vector3(0, 1.9, 0.4) : l.clone().setZ(Math.max(l.z, -4.6)));
      const need = 2 * Math.atan(s.fit / 2 / d / asp) * 57.3;
      fov = Math.min(74, Math.max(fov, need));
    } else if (asp < 1) { fov = Math.min(68, fov * (1 + (1 - asp) * 0.5)); if (n === 'title') l.y += 2; }
    return { p, l, fov };
  }
  setQuality(q: 'auto' | 'high' | 'low') {
    const mobile = matchMedia('(pointer: coarse)').matches;
    this.quality = q === 'auto' ? (mobile ? 'low' : 'high') : q;
    this.bloom.enabled = true;
    this.resize();
  }
  resize() {
    this.W = innerWidth; this.H = innerHeight;
    const cap = this.quality === 'high' ? 2 : 1.25;
    this.dpr = Math.min(devicePixelRatio || 1, cap);
    const px = this.W * this.H * this.dpr * this.dpr;
    const lim = this.quality === 'high' ? 3.4e6 : 1.3e6;
    if (px > lim) this.dpr *= Math.sqrt(lim / px);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(this.W, this.H, false);
    this.composer.setPixelRatio(this.dpr);
    this.composer.setSize(this.W, this.H);
    this.bloom.setSize(this.W * this.dpr * 0.5, this.H * this.dpr * 0.5);
    this.cam.aspect = this.W / this.H;
    this.ocam.right = this.W; this.ocam.top = this.H;
    this.ocam.updateProjectionMatrix();
    this.grade.uniforms.uAsp.value = this.W / this.H;
    this.b = this.solve(this.shotName);
    if (this.k >= 1) this.a = this.b;
    this.battle.layout();
  }
  shot(n: string, dur = 1.3, e = ease.inOut) {
    this.a = { p: this.cam.position.clone(), l: this.look.clone(), fov: this.cam.fov };
    // undo the drifting offset so a chained move starts cleanly
    this.b = this.solve(n);
    this.shotName = n;
    this.k = dur <= 0 ? 1 : 0; this.dur = Math.max(dur, 0.001); this.ez = e;
    const arena = n === 'arena';
    this.market.group.visible = !arena;
    this.arena.visible = arena;
    this.sky.placeMoon(arena ? 5 : 0, arena ? 10.5 : 15.6, -40, arena ? 13 : 17.5);
    if (n === 'sky') this.sky.placeMoon(0, 17, -34, 22);
    this.motes.visible = n !== 'crank' && n !== 'chute';
  }
  shake(v: number) { if (this.motion) this.shakeAmt = Math.max(this.shakeAmt, v); }
  flash(v = 0.8, c = '#fff4e2') { this.grade.uniforms.uFlashC.value.set(c).convertLinearToSRGB(); this.grade.uniforms.uFlash.value = this.motion ? v : v * 0.25; }
  lines(v: number) { this.grade.uniforms.uLines.value = this.motion ? v : 0; }
  /** Run a function every frame until it returns true. */
  run(fn: (dt: number) => boolean) { this.anims.add(fn); }
  tween(secs: number, fn: (k: number) => void, e = ease.out): Promise<void> {
    return new Promise((res) => {
      let t = 0;
      this.run((dt) => { t += dt; const k = Math.min(1, t / secs); fn(e(k)); if (k >= 1) { res(); return true; } return false; });
    });
  }
  wait(s: number) { return this.tween(s, () => {}); }

  // ---------- portraits ----------
  rig(id: string): Promise<Rig> {
    let p = this.rigs.get(id);
    if (!p) {
      const k = this.quality === 'high' ? Math.min(1.5, Math.max(0.8, (this.H * this.dpr * 1.05) / 1400)) : 0.75;
      this.rigs.set(id, (p = Rig.load(id, k)));
      if (this.rigs.size > 5) {
        const used = new Set(this.slots.map((s) => s.rig.id));
        for (const [q, v] of this.rigs) if (q !== id && !used.has(q)) { this.rigs.delete(q); void v.then((r) => r.dispose()); break; }
      }
    }
    return p;
  }
  /** Place portraits. x is 0..1 across the screen, h is height as a share of it. */
  private want = 0;
  async cast(list: { id: string; x: number; h?: number; dy?: number; mood?: Mood; dim?: boolean }[]) {
    const token = ++this.want;
    const rs = await Promise.all(list.map((l) => this.rig(l.id)));
    if (token !== this.want) return;
    for (const s of this.slots) if (!list.some((l) => l.id === s.rig.id)) s.on = false;
    list.forEach((l, i) => {
      const r = rs[i];
      let s = this.slots.find((q) => q.rig === r);
      if (!s) {
        s = { rig: r, tx: l.x, x: l.x + (l.x < 0.5 ? -0.07 : 0.07), h: l.h ?? 1, dy: l.dy ?? 0, a: 0, on: true };
        this.slots.push(s);
        this.overlay.add(r.root);
      }
      s.on = true; s.tx = l.x; s.h = l.h ?? 1; s.dy = l.dy ?? 0;
      r.setOrder(100 + (l.dim ? 0 : 200) + i * 20);
      r.silhouette(l.dim ? 0.38 : 0, '#1c1220');
      r.setMood(l.mood ?? 'calm');
      r.talking = false;
    });
  }
  hideCast() { this.want++; this.slots.forEach((s) => (s.on = false)); }
  /** Fireworks over the city. */
  boom(x = (Math.random() - 0.5) * 30, y = 13 + Math.random() * 8, z = -34, cols = [['#ff7a5c', '#ffd27a'], ['#ff9ab8', '#ffffff'], ['#9a7bff', '#ff9ad0'], ['#ffcf5c', '#fff2c0']][Math.floor(Math.random() * 4)], snd = true) {
    const p = new THREE.Vector3(x, y, z);
    this.fx.emit(p, { n: 80, color: cols[0], speed: 9, size: 0.9, life: 1.7, g: -2.4, drag: 1.5, hot: 2.6 });
    this.fx.emit(p, { n: 34, color: cols[1], speed: 5, size: 0.7, life: 1.3, g: -2, drag: 1.4, hot: 3, shape: 1 });
    if (snd) sound.boom();
  }
  project(v: THREE.Vector3) { const p = v.clone().project(this.cam); return { x: ((p.x + 1) / 2) * this.W, y: ((1 - p.y) / 2) * this.H }; }

  start() {
    this.last = performance.now();
    const loop = (now: number) => { requestAnimationFrame(loop); if (!this.hidden) this.frame(Math.min(0.05, (now - this.last) / 1000)); this.last = now; };
    requestAnimationFrame(loop);
  }
  frame(raw: number) {
    // quietly step down if the device is struggling
    if (raw > 0.001) { this.frames++; if (raw > 0.034) this.slow++; if (this.frames > 150) { if (this.slow > 90 && this.dpr > 0.7) { this.dpr = Math.max(0.65, this.dpr * 0.8); this.renderer.setPixelRatio(this.dpr); this.composer.setPixelRatio(this.dpr); this.bloom.setSize(this.W * this.dpr * 0.5, this.H * this.dpr * 0.5); } this.frames = this.slow = 0; } }
    const dt = raw * this.timeScale;
    this.time += dt;
    const t = this.time;
    for (const f of [...this.anims]) if (f(dt)) this.anims.delete(f);
    if (this.walk) this.walk.update(raw);
    else {
    // camera
    this.k = Math.min(1, this.k + raw / this.dur);
    const e = this.ez(this.k);
    this.pt.lerp(this.pointer, 1 - Math.exp(-raw * 3));
    const sway = this.motion ? 1 : 0;
    const pos = new THREE.Vector3().lerpVectors(this.a.p, this.b.p, e);
    this.look.lerpVectors(this.a.l, this.b.l, e);
    const tight = this.shotName === 'crank' || this.shotName === 'chute' ? 0.25 : this.shotName === 'arena' ? 0.5 : 1;
    pos.x += (this.pt.x * 0.42 + Math.sin(t * 0.21) * 0.16) * sway * tight;
    pos.y += (-this.pt.y * 0.2 + Math.sin(t * 0.33) * 0.06) * sway * tight;
    if (this.battle.focus) { pos.lerp(this.battle.focus.p, this.battle.focus.k); this.look.lerp(this.battle.focus.l, this.battle.focus.k); }
    if (this.shakeAmt > 0.002) { pos.x += (Math.random() - 0.5) * this.shakeAmt; pos.y += (Math.random() - 0.5) * this.shakeAmt; this.shakeAmt *= Math.exp(-raw * 7); }
    this.cam.position.copy(pos);
    this.cam.lookAt(this.look);
    this.cam.fov = this.a.fov + (this.b.fov - this.a.fov) * e;
    this.cam.updateProjectionMatrix();
    this.cam.updateMatrixWorld();
    }
    this.sky.update(t, this.cam);
    this.city.mat.uniforms.uT.value = t;
    if (this.market.group.visible) this.market.update(t, dt);
    this.battle.update(t, dt);
    this.summon.update(t, dt);
    this.fx.update(dt, t, this.H * this.dpr * 1.1);
    (this.motes.material as THREE.ShaderMaterial).uniforms.uT.value = t; if (this.walk) this.motes.position.set(this.cam.position.x, this.cam.position.y - 3, this.cam.position.z); else this.motes.position.set(0, 0, 0);
    (this.motes.material as THREE.ShaderMaterial).uniforms.uS.value = this.H * this.dpr;
    if (this.fireworks && this.motion) { this.fwAt -= raw; if (this.fwAt < 0) { this.boom(undefined, undefined, undefined, undefined, true); this.fwAt = 1.4 + Math.random() * 3.4; } }
    // portraits
    if (this.walk && !this.slots.length) { /* no portraits outside */ }
    for (const s of [...this.slots]) {
      s.a = THREE.MathUtils.clamp(s.a + (s.on ? raw * 3.4 : -raw * 5), 0, 1);
      s.x += (s.tx - s.x) * Math.min(1, raw * 7);
      const r = s.rig;
      r.alpha = s.a;
      const sc = (this.H * s.h) / 1400;
      r.scale = sc; r.x = s.x * this.W; r.y = -s.dy * this.H;
      const hx = r.x; const hy = this.H - (r.y + 970 * sc);
      r.target.set(THREE.MathUtils.clamp(((this.pointer.x + 1) / 2 * this.W - hx) / (this.W * 0.4), -1, 1), THREE.MathUtils.clamp(((this.pointer.y + 1) / 2 * this.H - hy) / (this.H * 0.5), -1, 1));
      r.update(t, raw);
      if (!s.on && s.a < 0.02) { r.root.removeFromParent(); this.slots.splice(this.slots.indexOf(s), 1); }
    }
    const g = this.grade.uniforms;
    g.uT.value = t % 100;
    g.uFlash.value *= Math.exp(-raw * 4.5);
    if (g.uFlash.value < 0.004) g.uFlash.value = 0;
    g.uDark.value += (this.gradeTarget.dark - g.uDark.value) * Math.min(1, raw * 6);
    g.uBlur.value += (this.gradeTarget.blur - g.uBlur.value) * Math.min(1, raw * 6);
    this.composer.render(raw);
    this.renderer.setRenderTarget(null);
    this.renderer.clearDepth();
    this.renderer.render(this.overlay, this.ocam);
  }
}
let st: Stage | null = null;
export const stage = () => st!;
export const makeStage = (c: HTMLCanvasElement) => (st ??= new Stage(c));
