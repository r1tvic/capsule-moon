import * as THREE from 'three';
import { svg } from '../art/draw';
import { brows, eyeWhites, irises, lashes, mouth } from '../art/face';
import type { FaceSpec } from '../art/face';
import { castArt, rasterize } from '../art/raster';
import { MOODS, Mood } from '../art/compose';
import { BI, Bone, BONES, charMat, charOutline, mixW, Ring, Skin, V3, W } from './skin';

// Proportions in metres: a 1.62 m figure, a little over five heads tall.
export const J: Record<Bone, V3> = {
  hips: [0, 0.86, 0], spine: [0, 0.95, 0], chest: [0, 1.06, 0], neck: [0, 1.235, -0.008], head: [0, 1.3, -0.004],
  armL: [0.142, 1.195, -0.005], foreL: [0.176, 0.975, -0.008], handL: [0.203, 0.77, 0.004], armR: [-0.142, 1.195, -0.005], foreR: [-0.176, 0.975, -0.008], handR: [-0.203, 0.77, 0.004],
  legL: [0.066, 0.83, 0], shinL: [0.072, 0.455, 0.004], footL: [0.075, 0.085, -0.008], legR: [-0.066, 0.83, 0], shinR: [-0.072, 0.455, 0.004], footR: [-0.075, 0.085, -0.008],
  hairB1: [0, 1.42, -0.12], hairB2: [0, 1.12, -0.15], hairL1: [0.13, 1.42, 0], hairL2: [0.15, 1.18, 0], hairR1: [-0.13, 1.42, 0], hairR2: [-0.15, 1.18, 0],
  skF: [0, 0.92, 0.07], skB: [0, 0.92, -0.07], skL: [0.09, 0.92, 0], skR: [-0.09, 0.92, 0],
};
const PARENT: Partial<Record<Bone, Bone>> = {
  spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', armL: 'chest', foreL: 'armL', handL: 'foreL', armR: 'chest', foreR: 'armR', handR: 'foreR',
  legL: 'hips', shinL: 'legL', footL: 'shinL', legR: 'hips', shinR: 'legR', footR: 'shinR', hairB1: 'head', hairB2: 'hairB1', hairL1: 'head', hairL2: 'hairL1', hairR1: 'head', hairR2: 'hairR1', skF: 'hips', skB: 'hips', skL: 'hips', skR: 'hips',
};
export const FK = 0.000845; // face-art unit in metres
export const FY = 1.442; // height of the face-art origin
export const fx = (x: number, y: number, z: number): V3 => [x * FK, FY - y * FK, z];

// half width of the face by art-space height, matching the drawn outline
const WT: [number, number][] = [[-198, 6], [-190, 44], [-176, 72], [-150, 101], [-116, 122], [-76, 134], [-34, 138], [10, 139], [44, 137], [72, 130], [96, 118], [118, 98], [138, 74], [152, 52], [163, 27], [168, 6]];
const FR: [number, number][] = [[-198, 6], [-190, 46], [-176, 74], [-150, 100], [-116, 118], [-76, 125], [-34, 126], [10, 124], [44, 122], [72, 119], [96, 114], [118, 106], [138, 96], [152, 84], [163, 66], [168, 50]];
const BK: [number, number][] = [[-198, 6], [-190, 52], [-176, 84], [-150, 114], [-116, 134], [-76, 144], [-34, 142], [10, 130], [44, 112], [72, 92], [96, 70], [118, 46], [138, 26], [152, 14], [163, 4], [168, -10]];
const tab = (t: [number, number][], y: number) => { for (let i = 1; i < t.length; i++) if (y <= t[i][0]) { const k = (y - t[i - 1][0]) / (t[i][0] - t[i - 1][0]); return t[i - 1][1] + (t[i][1] - t[i - 1][1]) * Math.max(0, k); } return t[t.length - 1][1]; };
export const wAt = (y: number, off = 0) => tab(WT, y) + off;
/** Point on the head surface at art coords (x, y), pushed out by off units. front: which side. */
export function onHead(x: number, y: number, off = 0, back = false): V3 {
  const w = tab(WT, y) + off;
  const q = Math.min(1, Math.abs(x) / w);
  const z = back ? -(tab(BK, y) + off) * Math.sqrt(1 - q * q) : (tab(FR, y) + off) * Math.pow(1 - Math.pow(q, 2.3), 0.5);
  return [x * FK, FY - y * FK, z * FK - 0.004];
}
function headPart(s: Skin, col: string) {
  const ys = [-198, -188, -172, -148, -116, -76, -34, 0, 24, 48, 72, 96, 116, 134, 148, 158, 165, 168];
  const seg = 28; const p: number[] = []; const ix: number[] = [];
  for (const y of ys) for (let k = 0; k < seg; k++) {
    const a = (k / seg) * Math.PI * 2; const w = tab(WT, y);
    const sx = Math.sin(a); const cz = Math.cos(a);
    const x = Math.sign(sx) * Math.pow(Math.abs(sx), 0.86) * w;
    const v = onHead(x, y, 0, cz < 0);
    p.push(...v);
  }
  for (let i = 0; i < ys.length - 1; i++) for (let k = 0; k < seg; k++) { const a = i * seg + k; const b = i * seg + ((k + 1) % seg); ix.push(a, a + seg, b, b, a + seg, b + seg); }
  const n = p.length / 3; p.push(0, FY - 169 * FK, 0.03); for (let k = 0; k < seg; k++) ix.push((ys.length - 1) * seg + k, n, (ys.length - 1) * seg + ((k + 1) % seg));
  s.part(p, ix, () => col, () => [['head', 1]], 1);
  for (const m of [1, -1]) s.ball([m * 0.119, FY - 36 * FK, -0.012], [0.014, 0.03, 0.02], col, [['head', 1]], { kind: 1, seg: 10 });
}

export interface Look { skin: string; build?: 'f' | 'm'; legs: string; legKind?: 'skin' | 'cloth'; legW?: number; shoes: string; shoeH?: number; sock?: string; sockTo?: number; hand?: string; wear(s: Skin): void; hair(s: Skin): void; extra?(s: Skin): void }

export const W1 = (b: Bone): W => [[b, 1]];
export function armPart(s: Skin, m: 1 | -1, col: string, r: number[], o: { to?: number; kind?: number; flare?: number; cuff?: string } = {}) {
  // r: radii at shoulder, mid upper, elbow, mid fore, wrist. to: 0..1 along the arm
  const [A, F, H] = m > 0 ? (['armL', 'foreL', 'handL'] as Bone[]) : (['armR', 'foreR', 'handR'] as Bone[]);
  const a = new THREE.Vector3(...J[A]); const f = new THREE.Vector3(...J[F]); const h = new THREE.Vector3(...J[H]);
  const to = o.to ?? 1; const N = 11; const rs: Ring[] = [];
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * to; const c = t < 0.5 ? a.clone().lerp(f, t * 2) : f.clone().lerp(h, t * 2 - 1);
    const q = t * 4; const k = Math.min(3, Math.floor(q)); const rad = r[k] + (r[k + 1] - r[k]) * (q - k);
    const wt = Math.max(0, Math.min(1, (t - 0.42) / 0.16));
    rs.push({ c: [c.x, c.y, c.z], rx: rad + (o.flare ?? 0) * Math.pow(i / N, 3), rz: rad * 0.96 + (o.flare ?? 0) * Math.pow(i / N, 3), w: mixW(W1(A), W1(F), wt * wt * (3 - 2 * wt)), col: o.cuff && i >= N - 1 ? o.cuff : undefined });
  }
  rs.unshift({ ...rs[0], c: [rs[0].c[0], rs[0].c[1] + rs[0].rx * 0.42, rs[0].c[2]], rx: rs[0].rx * 0.8, rz: (rs[0].rz ?? 0.03) * 0.8 });
  s.tube(rs, col, { kind: o.kind ?? 0, seg: 12, flat: false });
}
function hand(s: Skin, m: 1 | -1, col: string) {
  const H = (m > 0 ? 'handL' : 'handR') as Bone; const [x, y, z] = J[H];
  // loosely curled mitten with a thumb, reads as a fist when holding something
  s.tube([{ c: [x, y + 0.012, z], rx: 0.0185, w: W1(H) }, { c: [x + m * 0.003, y - 0.02, z + 0.004], rx: 0.021, rz: 0.03, w: W1(H) }, { c: [x + m * 0.003, y - 0.05, z + 0.008], rx: 0.02, rz: 0.034, w: W1(H) }, { c: [x, y - 0.078, z + 0.016], rx: 0.017, rz: 0.03, w: W1(H) }, { c: [x - m * 0.012, y - 0.09, z + 0.022], rx: 0.012, rz: 0.024, w: W1(H) }], col, { kind: 1, seg: 10 });
  s.tube([{ c: [x - m * 0.004, y - 0.018, z + 0.026], rx: 0.011, w: W1(H) }, { c: [x - m * 0.014, y - 0.042, z + 0.044], rx: 0.0105, w: W1(H) }, { c: [x - m * 0.022, y - 0.062, z + 0.046], rx: 0.0085, w: W1(H) }], col, { kind: 1, seg: 8 });
}
function leg(s: Skin, m: 1 | -1, L: Look) {
  const [A, F, G] = m > 0 ? (['legL', 'shinL', 'footL'] as Bone[]) : (['legR', 'shinR', 'footR'] as Bone[]);
  const a = new THREE.Vector3(...J[A]); const f = new THREE.Vector3(...J[F]); const h = new THREE.Vector3(...J[G]);
  const k = L.legW ?? 1; const N = 14; const rs: Ring[] = [];
  const prof: [number, number][] = [[0, 0.074], [0.12, 0.077], [0.3, 0.066], [0.46, 0.05], [0.54, 0.047], [0.66, 0.05], [0.8, 0.041], [1, 0.029]];
  for (let i = 0; i <= N; i++) {
    const t = i / N; const c = t < 0.5 ? a.clone().lerp(f, t * 2) : f.clone().lerp(h, t * 2 - 1);
    if (i === 0) c.y += 0.03; if (t > 0.55 && t < 0.85) c.z -= 0.008;
    const wt = Math.max(0, Math.min(1, (t - 0.43) / 0.14));
    const r = tab(prof, t) * (L.legKind === 'cloth' ? k + (k > 1 ? t * 0.35 * (k - 1) * 3 : 0) : 1);
    const sock = L.sock && t > (L.sockTo ?? 0.6);
    rs.push({ c: [c.x, c.y, c.z], rx: r + (sock ? 0.002 : 0), rz: r * 1.02 + (sock ? 0.002 : 0), w: mixW(W1(A), W1(F), wt * wt * (3 - 2 * wt)), col: sock ? L.sock : undefined });
  }
  s.tube(rs, L.legs, { kind: L.legKind === 'cloth' ? 0 : 1, seg: 14, cap0: true });
  // shoe
  const [x, y, z] = J[G]; const sh = L.shoeH ?? 0.03;
  s.tube([{ c: [x, y + 0.02 + sh, z], rx: 0.036, w: mixW(W1(G), W1(F), 0.5) }, { c: [x, y - 0.012, z + 0.002], rx: 0.038, rz: 0.044, w: W1(G) }, { c: [x, y - 0.05, z + 0.02], rx: 0.041, rz: 0.066, w: W1(G) }, { c: [x, y - 0.074, z + 0.032], rx: 0.043, rz: 0.082, w: W1(G) }], L.shoes, { seg: 14, flat: true });
  s.tube([{ c: [x, y - 0.066, z + 0.033], rx: 0.045, rz: 0.085, w: W1(G) }, { c: [x, y - 0.085, z + 0.033], rx: 0.045, rz: 0.085, w: W1(G) }], '#fff6f0', { seg: 14, flat: true });
}
export const torsoRings = (b: 'f' | 'm', g = 0): Ring[] => {
  const F = b === 'f';
  return [
    { c: [0, 1.238, -0.01], rx: 0.05 + g, rz: 0.044 + g, w: W1('chest') }, { c: [0, 1.222, -0.01], rx: (F ? 0.105 : 0.12) + g, rz: 0.056 + g, w: W1('chest') },
    { c: [0, 1.185, -0.006], rx: (F ? 0.134 : 0.152) + g, rz: 0.074 + g, w: W1('chest') }, { c: [0, 1.12, 0], rx: (F ? 0.128 : 0.148) + g, rz: (F ? 0.09 : 0.088) + g, w: W1('chest') },
    { c: [0, 1.065, 0.002], rx: (F ? 0.116 : 0.138) + g, rz: (F ? 0.086 : 0.086) + g, w: mixW(W1('chest'), W1('spine'), 0.35) }, { c: [0, 1.0, 0], rx: (F ? 0.097 : 0.122) + g, rz: 0.07 + g, w: mixW(W1('spine'), W1('chest'), 0.2) },
    { c: [0, 0.955, 0], rx: (F ? 0.095 : 0.118) + g, rz: 0.069 + g, w: mixW(W1('spine'), W1('hips'), 0.4) }, { c: [0, 0.9, -0.002], rx: (F ? 0.118 : 0.122) + g, rz: 0.08 + g, w: W1('hips') },
    { c: [0, 0.845, -0.004], rx: (F ? 0.132 : 0.126) + g, rz: 0.088 + g, w: W1('hips') }, { c: [0, 0.8, -0.004], rx: (F ? 0.122 : 0.118) + g, rz: 0.082 + g, w: W1('hips') },
  ];
};
const HIPX: [number, number][] = [[-1.2, 0.09], [-0.95, 0.104], [-0.9, 0.132], [-0.85, 0.15], [-0.78, 0.156], [-0.6, 0.148], [-0.4, 0.13], [-0.1, 0.12]];
const HIPZ: [number, number][] = [[-1.2, 0.07], [-0.95, 0.08], [-0.9, 0.096], [-0.82, 0.104], [-0.6, 0.09], [-0.4, 0.075], [-0.1, 0.07]];
/** Skirt or coat tails that swing on four soft bones. */
export function skirt(s: Skin, o: { y0: number; y1: number; r0: number; r1: number; col: string; hem?: string; a0?: number; a1?: number; inner?: string; edge?: string; n?: number; bands?: Record<number, string>; hemH?: number; z?: number; fit?: number }) {
  const n = o.n ?? 7; const rs: Ring[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n; const y = o.y0 + (o.y1 - o.y0) * t; const r = Math.max(o.r0 + (o.r1 - o.r0) * Math.pow(t, 0.9), tab(HIPX, -y) + (o.fit ?? 0)); rs.push({ c: [0, y, -0.002], rx: r, rz: Math.max(r * (o.z ?? 0.82), tab(HIPZ, -y) + (o.fit ?? 0)), w: W1('hips'), col: o.bands?.[i], sq: undefined }); }
  s.shell(rs, o.a0 ?? 0, o.a1 ?? Math.PI * 2, o.col, {
    seg: 28, hem: o.hem, hemH: o.hemH, inner: o.inner ?? '#4a2a40', edge: o.edge,
    wf: (a, t) => { const f = Math.max(0, Math.cos(a)); const b = Math.max(0, -Math.cos(a)); const l = Math.max(0, Math.sin(a)); const r = Math.max(0, -Math.sin(a)); const S = f * f + b * b + l * l + r * r; const k = Math.min(1, t * 1.5); return mixW(W1('hips'), [['skF', (f * f) / S], ['skB', (b * b) / S], ['skL', (l * l) / S], ['skR', (r * r) / S]], k); },
  });
}

// ---------- the figure ----------
const MOODSET: Mood[] = ['calm', 'joy', 'angry', 'hurt'];
const faceCache = new Map<string, Promise<THREE.Texture>>();
function faceTex(id: string, f: FaceSpec, m: Mood | 'shut'): Promise<THREE.Texture> {
  const key = `${id}:${m}`;
  let p = faceCache.get(key);
  if (!p) faceCache.set(key, (p = (async () => {
    const st = m === 'shut' ? { eye: 'closed' as const, brow: 'calm' as const, mouth: 'smile' as const } : MOODS[m];
    const open = st.eye === 'open' || st.eye === 'half';
    const k = f.blush ?? 0.5;
    const blush = [-82, 82].map((x) => `<ellipse cx="${x}" cy="84" rx="26" ry="14" fill="#ff5a6e" opacity="${0.36 * k}"/>` + [-10, 0, 10].map((d) => `<path d="M${x + d + 3} 78L${x + d - 3} 91" stroke="#f04a62" stroke-width="2.600" opacity="${0.55 * k}"/>`).join('')).join('');
    const nose = '<path d="M-1 88C5 90 8 94 3 97C0 98 -3 97 -4 96C1 95 1 92 -1 88Z" fill="#a8455a" opacity=".55"/>';
    const extra = (f.mole ? `<circle cx="${f.mole[0]}" cy="${f.mole[1]}" r="3" fill="#4a2030"/>` : '') + (f.bindi ? '<circle cx="0" cy="-26" r="7" fill="#c3183f"/>' : '') + (f.freckles ? [[-60, 78], [-48, 84], [-72, 88], [-34, 80], [60, 78], [48, 84], [72, 88], [34, 80]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.600" fill="#b4552d" opacity=".7"/>`).join('') : '');
    const art = blush + nose + extra + (open ? eyeWhites(f) + irises(f) : '') + lashes(f, st.eye) + mouth(f, st.mouth) + brows(f, st.brow);
    const c = await rasterize(svg(640, 640, art, '-160 -120 320 320'), 640, 640);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.premultiplyAlpha = false; t.anisotropy = 4; t.minFilter = THREE.LinearMipmapLinearFilter;
    return t;
  })()));
  return p;
}
function faceGeo() {
  const nx = 22; const ny = 22; const p: number[] = []; const uv: number[] = []; const ix: number[] = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const y = -120 + (j / ny) * 285; const w = tab(WT, y) * 0.985; const x = (i / nx) * 2 * w - w;
    p.push(...onHead(x, y, 0.9)); uv.push((x + 160) / 320, 1 - (y + 120) / 320);
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; ix.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.translate(-J.head[0], -J.head[1], -J.head[2]);
  return g;
}

export class Figure {
  root = new THREE.Group();
  bones = {} as Record<Bone, THREE.Bone>;
  skel: THREE.Skeleton;
  mesh: THREE.SkinnedMesh; line: THREE.SkinnedMesh; face: THREE.Mesh;
  own = { uFlash: { value: 0 }, uFlashC: { value: new THREE.Color(1.6, 1.5, 1.4) }, uFade: { value: 1 } };
  private tex = new Map<string, THREE.Texture>();
  mood: Mood = 'calm';
  private blinkAt = 2; private shut = 0;
  prop = new THREE.Group(); // held in the right hand
  propL = new THREE.Group();
  private faceMat: THREE.ShaderMaterial;
  constructor(public id: string, look: Look, private f: FaceSpec) {
    const s = new Skin();
    // body under the clothes
    s.tube([{ c: [0, 1.305, -0.006], rx: 0.036, w: W1('head') }, { c: [0, 1.27, -0.008], rx: 0.034, w: mixW(W1('head'), W1('neck'), 0.6) }, { c: [0, 1.238, -0.01], rx: 0.038, w: W1('neck') }, { c: [0, 1.215, -0.008], rx: 0.055, rz: 0.044, w: W1('chest') }], look.skin, { kind: 1, seg: 14 });
    headPart(s, look.skin);
    for (const m of [1, -1] as const) { armPart(s, m, look.skin, [0.034, 0.033, 0.026, 0.0265, 0.0175], { kind: 1 }); hand(s, m, look.hand ?? look.skin); leg(s, m, look); }
    look.wear(s); look.hair(s); look.extra?.(s);
    const g = s.build();
    for (const b of BONES) { const o = new THREE.Bone(); o.name = b; this.bones[b] = o; }
    for (const b of BONES) { const q = PARENT[b]; const at = new THREE.Vector3(...J[b]); if (q) { this.bones[q].add(this.bones[b]); at.sub(new THREE.Vector3(...J[q])); } this.bones[b].position.copy(at); }
    this.root.add(this.bones.hips);
    this.root.updateMatrixWorld(true);
    this.skel = new THREE.Skeleton(BONES.map((b) => this.bones[b]));
    this.mesh = new THREE.SkinnedMesh(g, charMat(this.own));
    this.line = new THREE.SkinnedMesh(g, charOutline(this.own));
    for (const m of [this.mesh, this.line]) { m.bind(this.skel, new THREE.Matrix4()); m.frustumCulled = false; this.root.add(m); }
    this.mesh.castShadow = true;
    this.faceMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { uMap: { value: null }, ...this.own },
      vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec2 v; uniform sampler2D uMap; uniform float uFlash,uFade; uniform vec3 uFlashC; void main(){ vec4 c=texture2D(uMap,v); if(c.a<.01) discard; float dz=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453); if(uFade<.99&&dz>uFade) discard; gl_FragColor=vec4(mix(c.rgb*.97,uFlashC,uFlash),c.a);\n#include <colorspace_fragment>\n }' });
    this.face = new THREE.Mesh(faceGeo(), this.faceMat);
    this.face.renderOrder = 1; this.face.frustumCulled = false; this.face.visible = false;
    this.bones.head.add(this.face);
    this.prop.position.set(0, -0.055, 0.012); this.bones.handR.add(this.prop);
    this.propL.position.set(0, -0.055, 0.012); this.bones.handL.add(this.propL);
  }
  async load() {
    const ms = [...MOODSET, 'shut'] as (Mood | 'shut')[];
    const t = await Promise.all(ms.map((m) => faceTex(this.id, this.f, m)));
    ms.forEach((m, i) => this.tex.set(m, t[i]));
    this.setMood('calm'); this.face.visible = true;
    return this;
  }
  setMood(m: Mood) { this.mood = m; const t = this.tex.get(m) ?? this.tex.get('calm'); if (t) this.faceMat.uniforms.uMap.value = t; }
  tick(dt: number) {
    this.own.uFlash.value = Math.max(0, this.own.uFlash.value - dt * 6);
    if (this.mood !== 'calm') return;
    this.blinkAt -= dt;
    if (this.blinkAt < 0) { this.shut = 0.11; this.blinkAt = 2 + Math.random() * 3.4; const t = this.tex.get('shut'); if (t) this.faceMat.uniforms.uMap.value = t; }
    if (this.shut > 0 && (this.shut -= dt) <= 0) this.setMood('calm');
  }
  flash(c = '#fff2d8') { this.own.uFlashC.value.set(c).multiplyScalar(1.4); this.own.uFlash.value = 0.9; }
  dispose() { this.root.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); (this.line.material as THREE.Material).dispose(); this.faceMat.dispose(); this.face.geometry.dispose(); this.skel.dispose(); }
}
export const faceOf = (id: string) => castArt(id).face;
export { BI };
