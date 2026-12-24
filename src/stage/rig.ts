import * as THREE from 'three';
import { at, svg } from '../art/draw';
import { brows, BrowState, eyeWhites, EyeState, headBase, irises, lashes, mouth, MouthState } from '../art/face';
import { HX, HY, Mood, MOODS, PH, PW } from '../art/compose';
import { castArt, rasterize } from '../art/raster';

// A 2D puppet: every layer of a portrait is its own mesh, bent in the vertex
// shader. Gives blinking, breathing, swaying hair and eyes that follow you.

type Box = [number, number, number, number]; // x y w h in portrait space
interface LayerDef { key: string; box: Box; svg: string; par: number; follow: number; sway: number; root: number; len: number; phase: number; order: number }

const VERT = /* glsl */ `
uniform float uT, uSway, uRoot, uLen, uPhase, uFollow, uPar, uRot, uBreath, uSquash, uWind;
uniform vec2 uLook;
varying vec2 vUv;
varying vec2 vP;
void main(){
  vUv = uv;
  vec2 p = position.xy;              // portrait space, y down
  float k = clamp((p.y - uRoot) / uLen, 0.0, 1.0);
  // eyelids: squash around the lower lid
  p.y = mix(p.y, 484.0, uSquash);
  // wind
  float bend = k * k;
  float w = sin(uT * 1.25 + uPhase + p.y * 0.004) + 0.45 * sin(uT * 2.3 + uPhase * 1.7 + p.y * 0.009);
  float side = (p.x - 500.0) / 300.0;
  p.x += w * uSway * bend + uWind * uSway * 2.4 * bend;
  p.y -= abs(w) * uSway * 0.12 * bend;
  // follow the head, less so further down the strand
  float f = uFollow * (uFollow > 0.99 ? 1.0 : mix(1.0, 0.25, k));
  vec2 piv = vec2(500.0, 640.0);
  float r = uRot * f;
  vec2 d = p - piv;
  d = vec2(d.x * cos(r) - d.y * sin(r), d.x * sin(r) + d.y * cos(r));
  p = mix(p, piv + d, step(0.001, uFollow));
  float turn = uLook.x;
  p.x += turn * uPar * f;
  p.x -= turn * side * 5.0 * f * step(8.0, uPar) * sign(turn);
  p.y += uLook.y * uPar * 0.7 * f;
  // breath: chest lifts, everything above rides on it
  float chest = smoothstep(1400.0, 700.0, p.y);
  p.y -= uBreath * 7.0 * chest;
  p.x += (p.x - 500.0) * uBreath * 0.006 * chest * (1.0 - uFollow);
  vP = p;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p.x - 500.0, 1400.0 - p.y, position.z, 1.0);
}`;
const FRAG = /* glsl */ `
uniform sampler2D uMap; uniform sampler2D uMask;
uniform float uMasked, uAlpha, uFill, uBottom;
uniform vec2 uShift; uniform vec3 uFillC; uniform vec3 uTint;
varying vec2 vUv; varying vec2 vP;
void main(){
  vec4 c = texture2D(uMap, vUv - uShift);
  if (uMasked > 0.5) c *= texture2D(uMask, vUv).a;
  c.rgb = mix(c.rgb, uFillC * c.a, uFill);
  c.rgb *= mix(vec3(1.0), uTint, smoothstep(500.0, 1400.0, vP.y) * 0.75);
  // halftone dissolve: shared by all layers, so nothing shows through while fading
  if (uAlpha < 0.985) { vec2 g = mat2(0.8, -0.6, 0.6, 0.8) * gl_FragCoord.xy / 11.0; float d = length(fract(g) - 0.5) * 1.42; if (d > uAlpha * 1.15 - 0.02) discard; }
  float a = mix(1.0, smoothstep(1400.0, 1230.0, vP.y), uBottom);
  gl_FragColor = c * a;
  if (gl_FragColor.a < 0.004) discard;
}`;

const FACE_BOX: Box = [350, 370, 300, 130];
const MOUTH_BOX: Box = [450, 520, 100, 70];
const BROW_BOX: Box = [360, 340, 280, 110];

function geo([x, y, w, h]: Box, sx: number, sy: number) {
  const g = new THREE.PlaneGeometry(1, 1, sx, sy);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, x + (p.getX(i) + 0.5) * w, y + (0.5 - p.getY(i)) * h, 0);
  return g;
}
async function tex(markup: string, [x, y, w, h]: Box, k: number, aniso: number) {
  const c = await rasterize(svg(w * k, h * k, at(HX, HY, markup), `${x} ${y} ${w} ${h}`), w * k, h * k);
  const t = new THREE.CanvasTexture(c);
  t.premultiplyAlpha = true;
  t.colorSpace = THREE.NoColorSpace;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = aniso;
  return t;
}

export class Rig {
  root = new THREE.Group();
  private mats: THREE.ShaderMaterial[] = [];
  private layers = new Map<string, THREE.Mesh>();
  private texs: THREE.Texture[] = [];
  private eyes = new Map<string, THREE.Texture>();
  private mouths = new Map<string, THREE.Texture>();
  private browsT = new Map<string, THREE.Texture>();
  private shared = { uT: { value: 0 }, uLook: { value: new THREE.Vector2() }, uRot: { value: 0 }, uBreath: { value: 0 }, uAlpha: { value: 1 }, uFill: { value: 0 }, uFillC: { value: new THREE.Color(0, 0, 0) }, uTint: { value: new THREE.Color('#c9b2dc') }, uBottom: { value: 1 }, uWind: { value: 0 } };
  private look = new THREE.Vector2();
  target = new THREE.Vector2();
  private blinkAt = 2;
  private blink = 0;
  private mood: Mood = 'calm';
  private seed = Math.random() * 10;
  private wind = 0;
  private lastX = 0;
  talking = false;
  dead = false;
  alpha = 1;
  x = 0; y = 0; scale = 1; // set by the stage, in CSS pixels
  constructor(public id: string) {}

  static async load(id: string, k: number, aniso = 4): Promise<Rig> {
    const a = castArt(id);
    const r = new Rig(id);
    const defs: LayerDef[] = [
      { key: 'back', box: [120, 60, 760, 1200], svg: (a.accBack ?? '') + a.hairBack, par: -7, follow: 0.98, sway: 15, root: 420, len: 700, phase: 0, order: 0 },
      { key: 'body', box: [170, 520, 660, 880], svg: a.body, par: 0, follow: 0, sway: 0, root: 0, len: 1, phase: 0, order: 1 },
      { key: 'head', box: [325, 215, 350, 410], svg: headBase(a.face, a.shadow), par: 7, follow: 1, sway: 0, root: 0, len: 1, phase: 0, order: 2 },
      { key: 'white', box: FACE_BOX, svg: eyeWhites(a.face), par: 12, follow: 1, sway: 0, root: 0, len: 1, phase: 0, order: 3 },
      { key: 'iris', box: FACE_BOX, svg: irises(a.face, false), par: 12, follow: 1, sway: 0, root: 0, len: 1, phase: 0, order: 4 },
      { key: 'bangs', box: [230, 80, 560, 420], svg: a.hairFront, par: 10, follow: 1, sway: 4, root: 300, len: 200, phase: 0.6, order: 7 },
      { key: 'acc', box: [230, 80, 560, 520], svg: a.acc ?? '', par: 11, follow: 1, sway: 0, root: 0, len: 1, phase: 0, order: 9 },
      { key: 'side', box: [240, 170, 540, 990], svg: a.side ?? '', par: 9, follow: 0.98, sway: 11, root: 380, len: 480, phase: 1.4, order: 10 },
      { key: 'front', box: [560, 90, 420, 960], svg: a.front ?? '', par: 0, follow: 0, sway: 0, root: 0, len: 1, phase: 0, order: 11 },
    ];
    const loads = defs.filter((d) => d.svg).map(async (d) => ({ d, t: await tex(d.svg, d.box, d.key === 'white' || d.key === 'iris' ? Math.min(2, k * 1.4) : k, aniso) }));
    const eyes: EyeState[] = ['open', 'closed', 'happy', 'half', 'hurt'];
    const mouths: MouthState[] = ['smile', 'open', 'grin', 'flat', 'pout', 'o', 'frown', 'talk'];
    const br: BrowState[] = ['calm', 'up', 'angry', 'sad'];
    const fk = Math.min(2, k * 1.4);
    const [L, E, M, B] = await Promise.all([
      Promise.all(loads),
      Promise.all(eyes.map((e) => tex(lashes(a.face, e), FACE_BOX, fk, aniso))),
      Promise.all(mouths.map((m) => tex(mouth(a.face, m), MOUTH_BOX, fk, aniso))),
      Promise.all(br.map((b) => tex(brows(a.face, b), BROW_BOX, fk, aniso))),
    ]);
    eyes.forEach((e, i) => r.eyes.set(e, E[i]));
    mouths.forEach((m, i) => r.mouths.set(m, M[i]));
    br.forEach((b, i) => r.browsT.set(b, B[i]));
    r.texs.push(...E, ...M, ...B, ...L.map((l) => l.t));
    const white = L.find((l) => l.d.key === 'white')!.t;
    for (const { d, t } of L) r.add(d, t, d.key === 'iris' ? white : undefined);
    const f = { par: 12, follow: 1, sway: 0, root: 0, len: 1, phase: 0, svg: '' };
    r.add({ key: 'lash', box: FACE_BOX, order: 5, ...f }, E[0]);
    r.add({ key: 'mouth', box: MOUTH_BOX, order: 6, ...f }, M[0]);
    r.add({ key: 'brow', box: BROW_BOX, order: 8, ...f }, B[0]);
    r.setMood('calm');
    return r;
  }
  private add(d: LayerDef, t: THREE.Texture, mask?: THREE.Texture) {
    const m = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      uniforms: {
        ...this.shared, uMap: { value: t }, uMask: { value: mask ?? null }, uMasked: { value: mask ? 1 : 0 }, uShift: { value: new THREE.Vector2() },
        uSway: { value: d.sway }, uRoot: { value: d.root }, uLen: { value: d.len }, uPhase: { value: d.phase }, uFollow: { value: d.follow }, uPar: { value: d.par }, uSquash: { value: 0 },
      },
    });
    const long = d.sway > 5 || d.key === 'body';
    const mesh = new THREE.Mesh(geo(d.box, long ? 10 : 4, long ? 22 : 4), m);
    mesh.frustumCulled = false;
    mesh.renderOrder = d.order;
    this.mats.push(m);
    this.layers.set(d.key, mesh);
    this.root.add(mesh);
  }
  private u(k: string) { return (this.layers.get(k)!.material as THREE.ShaderMaterial).uniforms; }

  setMood(m: Mood) {
    this.mood = m;
    const s = MOODS[m];
    this.u('brow').uMap.value = this.browsT.get(s.brow);
    this.applyEye(false);
    this.u('mouth').uMap.value = this.mouths.get(s.mouth) ?? this.mouths.get('smile');
  }
  private applyEye(shut: boolean) {
    const e = shut ? 'closed' : MOODS[this.mood].eye;
    this.u('lash').uMap.value = this.eyes.get(e);
    const open = e === 'open' || e === 'half';
    this.layers.get('white')!.visible = open;
    this.layers.get('iris')!.visible = open;
  }
  /** 0 = full colour, 1 = flat silhouette */
  silhouette(v: number, c?: string) {
    this.shared.uFill.value = v;
    if (c) this.shared.uFillC.value.set(c).convertLinearToSRGB();
  }
  fadeBottom(v: boolean) { this.shared.uBottom.value = v ? 1 : 0; }
  setOrder(base: number) { for (const [, m] of this.layers) m.renderOrder = (m.renderOrder % 100) + base; }

  update(t: number, dt: number) {
    const s = this.shared;
    s.uT.value = t + this.seed;
    this.look.lerp(this.target, 1 - Math.exp(-dt * 5));
    const idle = Math.sin(t * 0.5 + this.seed) * 0.25;
    s.uLook.value.set(this.look.x + idle * 0.4, this.look.y);
    s.uRot.value = this.look.x * 0.03 + Math.sin(t * 0.7 + this.seed) * 0.012;
    s.uBreath.value = 0.5 + 0.5 * Math.sin(t * 1.7 + this.seed);
    const vx = (this.x - this.lastX) / Math.max(dt, 0.001);
    this.lastX = this.x;
    this.wind += (THREE.MathUtils.clamp(-vx * 0.002, -3, 3) - this.wind) * Math.min(1, dt * 6);
    s.uWind.value = this.wind;
    s.uAlpha.value = this.alpha;
    const iris = this.u('iris').uShift.value as THREE.Vector2;
    iris.set((this.look.x * 7.5) / FACE_BOX[2], (-this.look.y * 5) / FACE_BOX[3]);
    // blink
    const st = MOODS[this.mood].eye;
    if (st === 'open' || st === 'half') {
      this.blinkAt -= dt;
      if (this.blinkAt < 0) { this.blink = 0.17; this.blinkAt = Math.random() < 0.2 ? 0.28 : 2 + Math.random() * 3.6; }
      if (this.blink > 0) {
        this.blink -= dt;
        const shut = this.blink > 0.035 && this.blink < 0.12;
        this.applyEye(shut);
        const q = shut ? 0 : this.blink >= 0.12 ? (0.17 - this.blink) / 0.05 : this.blink / 0.035;
        const sq = this.blink <= 0 ? 0 : shut ? 0 : Math.min(0.75, q * 0.75);
        for (const k of ['lash', 'white', 'iris']) this.u(k).uSquash.value = sq;
      }
    } else for (const k of ['lash', 'white', 'iris']) this.u(k).uSquash.value = 0;
    if (this.talking) {
      const open = Math.sin(t * 17) + Math.sin(t * 11.3) > 0.1;
      this.u('mouth').uMap.value = this.mouths.get(open ? 'talk' : MOODS[this.mood].mouth) ?? this.mouths.get('smile');
    } else this.u('mouth').uMap.value = this.mouths.get(MOODS[this.mood].mouth) ?? this.mouths.get('smile');
    this.root.position.set(this.x, this.y, 0);
    this.root.scale.setScalar(this.scale);
    this.root.visible = this.alpha > 0.01;
  }
  dispose() {
    this.dead = true;
    this.root.removeFromParent();
    this.texs.forEach((t) => t.dispose());
    this.mats.forEach((m) => m.dispose());
    this.layers.forEach((m) => m.geometry.dispose());
  }
}
export { PH, PW };
