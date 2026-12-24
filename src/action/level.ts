import * as THREE from 'three';
import { Batch, canvasTex, M4 } from '../stage/batch';
import { SKIES } from '../stage/sky';

export interface Solid { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }
export interface Cyl { x: number; z: number; r: number; y0: number; y1: number }
export interface Ramp { x0: number; x1: number; z0: number; z1: number; ya: number; yb: number; axis: 'x' | 'z'; on: boolean; th: number }
export interface Vent { x: number; y: number; z: number; r: number; top: number; roof: string }
export interface Cable { a: THREE.Vector3; b: THREE.Vector3 }
export interface Jar { id: string; p: THREE.Vector3; label: string; note: number }
export interface Roof { id: string; name: string; x: number; z: number; w: number; d: number; y: number; lamp: THREE.Vector3; u: { uLit: { value: number }; uC: { value: THREE.Vector3 } }; camp: string[][]; spawn: THREE.Vector3; group: THREE.Group; paper?: THREE.Mesh }

const WAVE = /* glsl */ `
  float hush(vec3 w){ float r = distance(w, uC); float f = uLit * 62.0; return clamp(smoothstep(f, f - 5.0, r), 0.0, 1.0); }
  float edge(vec3 w){ float r = distance(w, uC); float f = uLit * 62.0; return smoothstep(2.2, 0.0, abs(r - f + 1.0)) * step(0.004, uLit) * step(uLit, 0.97); }`;
const FOG = `vec3 fogged(vec3 c, float d, vec3 fc){ return mix(c, fc, smoothstep(38.0, 190.0, d) * 0.8); }`;
export const envU = { uFog: { value: new THREE.Color('#8a4a7c') }, uT: { value: 0 }, uShade: { value: new THREE.Color('#6c5890') }, uKey: { value: new THREE.Color('#ffd9cf') }, uP: { value: new THREE.Vector3() } };

/** Cel-shaded scenery that stays grey and dim until its roof is relit. */
export function envMat(u: Roof['u'], glow = false) {
  return new THREE.ShaderMaterial({
    vertexColors: true, uniforms: { ...u, ...envU },
    vertexShader: 'varying vec3 vC,vN,vW; varying float vD; void main(){ vC=color; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 m=viewMatrix*w; vD=-m.z; gl_Position=projectionMatrix*m; }',
    fragmentShader: `varying vec3 vC,vN,vW; varying float vD; uniform float uLit,uT; uniform vec3 uC,uFog,uShade,uKey,uP; ${WAVE} ${FOG}
      void main(){ vec3 n=normalize(vN); float k=hush(vW);
        ${glow
          ? 'vec3 e=normalize(cameraPosition-vW); float f=abs(dot(n,e)); vec3 c=vC*(.36+.78*f*f)+vC*vec3(1.,.8,.5)*pow(f,7.)*.62; float g=dot(c,vec3(.33)); c=mix(vec3(g*.07+.012),c,k);'
          : 'float d=dot(n,normalize(vec3(-.42,.8,.5)))*.5+.5; float s=d>.78?1.:d>.52?.8:.52; vec3 c=vC*mix(uShade,uKey,s)*s; float g=dot(c,vec3(.3,.55,.15)); c=mix(vec3(g*.62,g*.6,g*.9)*.98+vec3(.008,.005,.018),c,k); { vec3 pd=vW-uP; c+=vC*vec3(.5,.3,.3)*exp(-dot(pd,pd)*.05)*(1.-k)*(.4+.6*max(d,0.)); } c+=vC*vec3(1.,.62,.36)*k*.22*max(0.,1.-distance(vW,uC)/16.);'}
        c+=vec3(1.9,1.25,.6)*edge(vW); c=fogged(c,vD,uFog*.7); gl_FragColor=vec4(c,1.); }`,
  });
}
function floorMat(u: Roof['u'], tint: string) {
  return new THREE.ShaderMaterial({
    uniforms: { ...u, ...envU, uTint: { value: new THREE.Color(tint) }, uSky: { value: new THREE.Color(SKIES.night.low) } },
    vertexShader: 'varying vec3 vW; varying float vD; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 m=viewMatrix*w; vD=-m.z; gl_Position=projectionMatrix*m; }',
    fragmentShader: `varying vec3 vW; varying float vD; uniform float uLit,uT; uniform vec3 uC,uFog,uTint,uSky,uP; ${WAVE} ${FOG}
      float h(vec2 p){ p=fract(p*vec2(234.34,435.345)); p+=dot(p,p+34.23); return fract(p.x*p.y); }
      float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ float k=hush(vW); vec2 q=vW.xz/1.6; q.x+=.5*mod(floor(q.y),2.); vec2 f=fract(q); vec2 id=floor(q);
        float g=smoothstep(.0,.03,f.x)*smoothstep(1.,.97,f.x)*smoothstep(.0,.03,f.y)*smoothstep(1.,.97,f.y);
        vec3 c=uTint*(.72+.5*h(id)); c*=mix(.5,1.,g);
        float pud=vn(vW.xz*.42)+.5*vn(vW.xz*1.1); float wet=smoothstep(.72,.98,pud); vec3 V=normalize(cameraPosition-vW); float fr=pow(clamp(1.-V.y,0.,1.),3.);
        c=mix(c,uSky*.55,wet*(.16+.7*fr)); c+=uSky*fr*.07;
        float lum=dot(c,vec3(.3,.55,.15)); c=mix(vec3(lum*.98,lum*.92,lum*1.4),c,k); { vec3 pd=vW-uP; c+=(vec3(.34,.2,.2)*(.35+lum*2.)+uTint*.5)*exp(-dot(pd,pd)*.032)*(.55-.4*k); }
        float dl=distance(vW,uC); c+=vec3(1.,.5,.26)*k*.3*exp(-dl*dl*.022);
        c+=vec3(1.9,1.2,.5)*edge(vW); c=fogged(c,vD,uFog*.7); gl_FragColor=vec4(c,1.); }`,
  });
}

type Cd = [string, number][];
const DEF: { id: string; name: string; x: number; z: number; w: number; d: number; y: number; tint: string; lamp: [number, number]; camp: string[][] }[] = [
  { id: 'laundry', name: 'Laundry roof', x: -29, z: 16, w: 22, d: 18, y: 1.5, tint: '#3a2b48', lamp: [-36, 20], camp: [['mumble', 'mumble', 'mumble'], ['hotmumble', 'mumble', 'mumble']] },
  { id: 'arcade', name: 'Arcade roof', x: 31, z: 15, w: 24, d: 20, y: -1.5, tint: '#2e2850', lamp: [39, 20], camp: [['hotmumble', 'hotmumble', 'moth'], ['moth', 'moth', 'hotmumble', 'mumble']] },
  { id: 'green', name: 'Glasshouse roof', x: -33, z: -13, w: 26, d: 22, y: 5, tint: '#2c3a3c', lamp: [-42, -20], camp: [['tartmumble', 'tartmumble', 'pinkmoth'], ['tartmumble', 'pinkmoth', 'pinkmoth', 'tartmumble']] },
  { id: 'water', name: 'Water-tank yard', x: 33, z: -14, w: 22, d: 22, y: 4, tint: '#33304a', lamp: [40, -21], camp: [['muffle', 'mumble', 'mumble'], ['muffle', 'moth', 'tartmumble']] },
  { id: 'bell', name: 'Bell roof', x: 0, z: -38, w: 26, d: 22, y: 8, tint: '#40294a', lamp: [0, -46], camp: [['pinkmoth', 'hotmumble', 'tartmumble', 'mumble'], ['muffle', 'muffle', 'pinkmoth']] },
  { id: 'library', name: 'Reading-room roof', x: 0, z: -76, w: 34, d: 32, y: 13, tint: '#3c2236', lamp: [0, -89], camp: [['shush']] },
  { id: 'harbour', name: 'Harbour helipad', x: 0, z: 62, w: 40, d: 36, y: -3, tint: '#262a4a', lamp: [0, 77], camp: [['longquiet']] },
];
export const ROOF_ORDER = ['laundry', 'arcade', 'green', 'water', 'bell'];

const LABELS = ['Doorbell, 3rd floor', 'Bus 14, back seat', 'Rain on tin, August', 'Kettle, just before', 'Someone humming', 'Lift arriving', 'Bicycle bell', 'Ice in a glass', 'Shutters going up', 'Pigeons, startled', 'Radio between stations', 'Pages turning', 'A cat, unimpressed', 'Noodles, slurped', 'First train', 'Skipping rope', 'Wind in washing', 'Coins in a tin', 'Trumpet practice', 'Neighbours laughing', 'Broom on concrete', 'Moth on a lamp', 'Ship leaving', 'Your own name, called'];

export class Level {
  group = new THREE.Group();
  solids: Solid[] = []; cyls: Cyl[] = []; ramps: Ramp[] = []; vents: Vent[] = []; cables: Cable[] = []; jars: Jar[] = [];
  roofs: Roof[] = [];
  bridge!: { mesh: THREE.Object3D; ramp: Ramp }; gate!: { mesh: THREE.Object3D; solid: Solid };
  private cloths: THREE.Mesh[] = []; private ventM!: THREE.InstancedMesh; private ventMat!: THREE.ShaderMaterial;
  jarMesh = new Map<string, THREE.Group>();
  private always = { uLit: { value: 1 }, uC: { value: new THREE.Vector3(0, 0, 6) } };
  constructor() {
    this.marketSolids();
    const facade: { x: number; y: number; z: number; w: number; h: number; d: number }[] = [{ x: 0, y: -0.06, z: 5.75, w: 19.4, h: 44, d: 34 }];
    const common = new Batch(); const cglow = new Batch();
    for (const d of DEF) this.roof(d, facade);
    // bridges and steps
    this.plank(common, cglow, -18, -9.5, 15, 18.2, 1.5, 0, 'x'); this.plank(common, cglow, 9.5, 19, 15, 18.2, 0, -1.5, 'x');
    for (const [x, z, y, w, dd] of [[27, 3.2, -0.1, 3.4, 2.4], [30.4, 1.4, 1.2, 3, 2.4], [33.6, -0.2, 2.5, 3, 2.4], [36.6, -1.7, 3.6, 3, 2.6]] as const) { common.box(w, 0.22, dd, x, y - 0.11, z, '#8a5a48'); for (const sx of [-1, 1]) for (const sz of [-1, 1]) common.cyl(0.06, 0.06, 16, x + (sx * w) / 2.3, y - 8, z + (sz * dd) / 2.4, '#4a3448', undefined, 6); this.solids.push({ x0: x - w / 2, x1: x + w / 2, y0: y - 0.25, y1: y, z0: z - dd / 2, z1: z + dd / 2 }); cglow.ball(0.13, x + w / 2 - 0.1, y + 0.75, z, '#ffd27a', undefined, 1.15, 1.3, 10); common.cyl(0.025, 0.025, 0.7, x + w / 2 - 0.1, y + 0.35, z, '#3a2432', undefined, 6); }
    // pier to the harbour, shut until the Shush is gone
    this.plank(common, cglow, -2.6, 2.6, 22.5, 44, 0, -3, 'z');
    this.cable(common, new THREE.Vector3(-22, 8.4, -21), new THREE.Vector3(-11, 11.4, -30)); this.cable(common, new THREE.Vector3(24, 7.4, -23), new THREE.Vector3(11, 11.4, -30)); this.cable(common, new THREE.Vector3(8, 11.4, -28.6), new THREE.Vector3(7.6, 3.6, -9.6));
    const cm = envMat(this.always); this.group.add(new THREE.Mesh(common.build(), cm), new THREE.Mesh(cglow.build(), envMat(this.always, true)));
    this.makeGate(); this.makeBridge();
    this.vents.push({ x: -31, y: 1.5, z: 10, r: 1.5, top: 13, roof: 'market' }, { x: -22, y: 5, z: -8, r: 1.4, top: 15, roof: 'green' }, { x: 26, y: 4, z: -7, r: 1.4, top: 14, roof: 'water' }, { x: 0, y: 0, z: -9, r: 1.3, top: 15.5, roof: 'bell' }, { x: 41, y: -1.5, z: 8, r: 1.4, top: 10, roof: 'arcade' });
    this.makeVents();
    this.placeJars();
    this.city(facade);
  }
  // ---------- pieces ----------
  private box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) { this.solids.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0, y1, z0: Math.min(z0, z1), z1: Math.max(z0, z1) }); }
  private marketSolids() {
    this.box(-9.6, 9.6, -40, 0, -10.8, 22.5);
    for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1; const z = -4.4 + Math.floor(i / 2) * 4.5; this.box(s * 6.75, s * 4.15, 0, 3.7, z - 1.95, z + 1.95); }
    this.box(-1.75, 1.75, 0, 7, -7.4, -4.55); this.cyls.push({ x: -7.6, z: -8.4, r: 1.35, y0: 0, y1: 5.4 }, { x: 7.4, z: -8.6, r: 1.35, y0: 0, y1: 5.4 });
    for (const s of [-1, 1]) { this.box(s * 9.2, s * 9.6, 0, 0.85, -10.8, 14.6); this.box(s * 9.2, s * 9.6, 0, 0.85, 18.6, 22.5); } this.box(-9.6, 9.6, 0, 0.85, -10.8, -10.4);
  }
  private plank(b: Batch, g: Batch, x0: number, x1: number, z0: number, z1: number, ya: number, yb: number, axis: 'x' | 'z') {
    this.ramps.push({ x0, x1, z0, z1, ya, yb, axis, on: true, th: 0.4 });
    const L = axis === 'x' ? x1 - x0 : z1 - z0; const W = axis === 'x' ? z1 - z0 : x1 - x0; const n = Math.round(L / 0.62); const a = Math.atan2(yb - ya, L);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; const y = ya + (yb - ya) * t - 0.06; const p = (axis === 'x' ? x0 : z0) + L * t; const m = axis === 'x' ? M4(p, y, (z0 + z1) / 2, 0, 1, 0, a) : M4((x0 + x1) / 2, y, p, 0, 1, -a, 0); if (axis === 'x') b.box(0.56, 0.1, W, 0, 0, 0, i % 3 ? '#8f5d4a' : '#7a4c40', m); else b.box(W, 0.1, 0.56, 0, 0, 0, i % 3 ? '#8f5d4a' : '#7a4c40', m); }
    const k = Math.max(2, Math.round(L / 3.4)); for (let i = 0; i <= k; i++) for (const s of [0, 1]) { const t = i / k; const y = ya + (yb - ya) * t; const x = axis === 'x' ? x0 + L * t : s ? x1 - 0.08 : x0 + 0.08; const z = axis === 'x' ? (s ? z1 - 0.08 : z0 + 0.08) : z0 + L * t; b.cyl(0.05, 0.06, 1.25, x, y + 0.5, z, '#5a3444', undefined, 7); g.ball(0.14, x, y + 1.24, z, ['#ff7a5c', '#ffd27a', '#ff9ab8'][(i + s) % 3], undefined, 1.15, 1.35, 10); }
  }
  private cable(b: Batch, a: THREE.Vector3, c: THREE.Vector3) {
    this.cables.push({ a, b: c }); const d = c.clone().sub(a); const L = d.length(); const g = new THREE.CylinderGeometry(0.03, 0.03, L, 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2); b.add(g, '#ffcf8a');
    for (const p of [a, c]) { b.cyl(0.09, 0.12, 4.2, p.x, p.y - 2, p.z, '#5a3444', undefined, 8).box(0.9, 0.14, 0.9, p.x, p.y + 0.1, p.z, '#e8435a').cyl(0.2, 0.2, 0.12, p.x, p.y, p.z, '#ffcf5c', undefined, 14); this.cyls.push({ x: p.x, z: p.z, r: 0.18, y0: p.y - 5, y1: p.y }); }
  }
  private roof(d: (typeof DEF)[number], facade: { x: number; y: number; z: number; w: number; h: number; d: number }[]) {
    const g = new THREE.Group(); const u = { uLit: { value: 0 }, uC: { value: new THREE.Vector3(d.lamp[0], d.y + 2, d.lamp[1]) } };
    const X0 = d.x - d.w / 2; const X1 = d.x + d.w / 2; const Z0 = d.z - d.d / 2; const Z1 = d.z + d.d / 2; const y = d.y;
    this.box(X0, X1, y - 40, y, Z0, Z1); facade.push({ x: d.x, y: y - 0.06, z: d.z, w: d.w, h: 44, d: d.d });
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(d.w, d.d).rotateX(-Math.PI / 2), floorMat(u, d.tint)); fl.position.set(d.x, y, d.z); g.add(fl);
    const b = new Batch(); const h = new Batch();
    // parapet with openings where paths arrive
    const gaps: Record<string, [string, number, number][]> = { laundry: [['e', 14.6, 18.6], ['n', -34, -26]], arcade: [['w', 14.6, 18.6], ['n', 25, 38.5]], green: [['s', -36, -24], ['e', -12, -4]], water: [['s', 34.6, 38.6], ['w', -12, -4]], bell: [['s', -9.6, 9.6], ['n', -2.6, 2.6]], library: [['s', -2.6, 2.6]], harbour: [['n', -2.6, 2.6]] };
    const wall = (ax: 'x' | 'z', c: number, a0: number, a1: number, gs: [number, number][]) => { let s = a0; for (const [p, q] of [...gs].sort((m, n) => m[0] - n[0]).concat([[a1, a1]])) { if (p - s > 0.2) { const m = (s + p) / 2; const L = p - s; if (ax === 'x') { b.box(L, 0.7, 0.34, m, y + 0.35, c, '#54425e').box(L + 0.1, 0.1, 0.5, m, y + 0.74, c, '#7a6284'); this.box(s, p, y, y + 0.78, c - 0.2, c + 0.2); } else { b.box(0.34, 0.7, L, c, y + 0.35, m, '#54425e').box(0.5, 0.1, L + 0.1, c, y + 0.74, m, '#7a6284'); this.box(c - 0.2, c + 0.2, y, y + 0.78, s, p); } } s = q; } };
    const G = (s: string) => (gaps[d.id] ?? []).filter((q) => q[0] === s).map((q) => [q[1], q[2]] as [number, number]);
    if (d.id !== 'harbour') { wall('x', Z0 + 0.2, X0, X1, G('n')); wall('x', Z1 - 0.2, X0, X1, G('s')); wall('z', X0 + 0.2, Z0, Z1, G('w')); wall('z', X1 - 0.2, Z0, Z1, G('e')); }
    // the big lantern
    const [lx, lz] = d.lamp;
    for (const s of [-1, 1]) b.box(0.22, 4.6, 0.22, lx + s * 1.35, y + 2.3, lz, '#7a3444'); b.box(3.6, 0.24, 0.34, lx, y + 4.5, lz, '#8f3f50').box(3, 0.16, 0.26, lx, y + 3.95, lz, '#7a3444').box(3.3, 0.2, 1.1, lx, y + 0.1, lz, '#5a3a4a');
    this.box(lx - 1.55, lx - 1.15, y, y + 4.6, lz - 0.2, lz + 0.2); this.box(lx + 1.15, lx + 1.55, y, y + 4.6, lz - 0.2, lz + 0.2);
    const paper = new Batch(); paper.ball(1.02, 0, 0, 0, d.id === 'library' ? '#ff6a78' : d.id === 'harbour' ? '#8fc4ff' : '#ffb04c', undefined, 1.18, 1.5, 26); const pm = new THREE.Mesh(paper.build(), envMat(u, true)); pm.position.set(lx, y + 2.5, lz); g.add(pm);
    b.cyl(0.5, 0.5, 0.14, lx, y + 3.74, lz, '#2d1826', undefined, 18).cyl(0.5, 0.5, 0.14, lx, y + 1.26, lz, '#2d1826', undefined, 18);
    this.dress(d.id, b, h, g, y, u);
    g.add(new THREE.Mesh(b.build(), envMat(u)), new THREE.Mesh(h.build(), envMat(u, true)));
    this.group.add(g);
    this.roofs.push({ id: d.id, name: d.name, x: d.x, z: d.z, w: d.w, d: d.d, y, lamp: new THREE.Vector3(lx, y, lz), u, camp: d.camp, spawn: new THREE.Vector3(lx, y + 0.1, lz + (lz > d.z ? -2.4 : 2.4)), group: g, paper: pm });
  }
  private crate(b: Batch, x: number, y: number, z: number, s = 1, c = '#8a5a48') { b.box(s, s, s, x, y + s / 2, z, c).box(s * 1.04, s * 0.12, s * 1.04, x, y + s * 0.92, z, '#a87058').box(s * 1.04, s * 0.12, s * 1.04, x, y + s * 0.1, z, '#a87058'); this.box(x - s / 2, x + s / 2, y, y + s, z - s / 2, z + s / 2); }
  private ac(b: Batch, x: number, y: number, z: number, w = 1.8) { b.box(w, 1, 1, x, y + 0.5, z, '#8d8199').box(w * 0.8, 0.66, 0.06, x, y + 0.54, z + 0.52, '#3c3346').box(w, 0.1, 1.1, x, y + 1.03, z, '#a99cb4'); this.box(x - w / 2, x + w / 2, y, y + 1.08, z - 0.52, z + 0.55); }
  private tank(b: Batch, x: number, y: number, z: number, r = 1.5, c = '#7a5f8c') { for (const [a, e] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.cyl(0.08, 0.08, 2.2, x + a * r * 0.6, y + 1.1, z + e * r * 0.6, '#3a2c44', undefined, 6); b.cyl(r, r, 2.6, x, y + 3.4, z, c, undefined, 22).cyl(0.1, r * 1.12, 0.8, x, y + 5.1, z, '#5a4468', undefined, 22).cyl(r * 1.02, r * 1.02, 0.1, x, y + 2.6, z, '#4a3a58', undefined, 22).cyl(r * 1.02, r * 1.02, 0.1, x, y + 4.2, z, '#4a3a58', undefined, 22); this.cyls.push({ x, z, r: r * 0.95, y0: y, y1: y + 5.1 }); }
  private hut(b: Batch, h: Batch, x: number, y: number, z: number, face: 1 | -1 = 1, c = '#6a4a5e') { b.box(4, 3.1, 2.8, x, y + 1.55, z, c).box(4.3, 0.2, 3.1, x, y + 3.2, z, '#8a6474').box(1.2, 2.2, 0.1, x, y + 1.1, z + face * 1.42, '#3a2836'); h.box(0.5, 0.16, 0.12, x, y + 2.5, z + face * 1.46, '#ffd27a', undefined, 1.8); this.box(x - 2.05, x + 2.05, y, y + 3.3, z - 1.5, z + 1.5); }
  private posts(b: Batch, h: Batch, pts: [number, number, number][], y0 = 3.6) { const v = pts.map(([x, y, z]) => new THREE.Vector3(x, y + y0, z)); pts.forEach(([x, y, z]) => { b.cyl(0.055, 0.075, y0, x, y + y0 / 2, z, '#3a2432', undefined, 7); }); for (let i = 0; i < v.length - 1; i++) { const n = 10; let p = v[i]; for (let k = 1; k <= n; k++) { const t = k / n; const q = v[i].clone().lerp(v[i + 1], t); q.y -= Math.sin(t * Math.PI) * 0.7; const d = q.clone().sub(p); const g = new THREE.CylinderGeometry(0.014, 0.014, d.length(), 4); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2); b.add(g, '#1f1420'); if (k < n) { if (k % 3 === 0) h.ball(0.2, q.x, q.y - 0.3, q.z, ['#ff7a5c', '#ffd27a', '#ff9ab8', '#ffb84c'][(k / 3 + i) % 4 | 0], undefined, 1.15, 1.35, 10); else h.ball(0.05, q.x, q.y - 0.05, q.z, '#ffdf9a', undefined, 1, 2.4, 6); } p = q; } } }
  private sign(g: THREE.Group, u: Roof['u'], text: string, w: number, h: number, x: number, y: number, z: number, ry: number, bg: string, fg: string, sub?: string) {
    const t = canvasTex(1024, Math.round((1024 * h) / w), (c) => { const H = c.canvas.height; c.fillStyle = bg; c.fillRect(0, 0, 1024, H); c.strokeStyle = fg; c.lineWidth = 14; c.strokeRect(22, 22, 980, H - 44); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; let s = H * (sub ? 0.36 : 0.5); c.font = `${s}px "Dela Gothic One", Impact, sans-serif`; while (c.measureText(text).width > 900) c.font = `${(s -= 4)}px "Dela Gothic One", Impact, sans-serif`; c.fillText(text, 512, sub ? H * 0.42 : H / 2); if (sub) { c.font = `900 ${H * 0.13}px "Zen Maru Gothic", sans-serif`; c.fillText(sub, 512, H * 0.74); } });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...u, uMap: { value: t } }, vertexShader: 'varying vec2 v; varying vec3 vW; void main(){ v=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `varying vec2 v; varying vec3 vW; uniform sampler2D uMap; uniform float uLit; uniform vec3 uC; ${WAVE} void main(){ vec3 c=texture2D(uMap,v).rgb; float g=dot(c,vec3(.33)); c=mix(vec3(g*.09,g*.08,g*.13),c*1.12,hush(vW)); gl_FragColor=vec4(c,1.); }` }));
    m.position.set(x, y, z); m.rotation.y = ry; g.add(m);
  }
  private sheet(g: THREE.Group, u: Roof['u'], c: string, w: number, h: number, x: number, y: number, z: number, ry: number) { const geo = new THREE.PlaneGeometry(w, h, 8, 8); geo.translate(0, -h / 2, 0); const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...u, ...envU, uCol: { value: new THREE.Color(c) } }, vertexShader: 'uniform float uT; varying vec3 vW; varying float s; void main(){ vec3 p=position; float k=-p.y; float a=uT*1.7+p.x*1.6+modelMatrix[3].x; p.z+=sin(a)*.14*k+sin(a*.6+1.)*.1*k; s=cos(a); vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `varying vec3 vW; varying float s; uniform vec3 uCol,uC; uniform float uLit; ${WAVE} void main(){ vec3 c=uCol*(s>.1?1.:.74); float g=dot(c,vec3(.33)); gl_FragColor=vec4(mix(vec3(g*.2,g*.19,g*.3),c*.92,hush(vW)),1.); }` })); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); this.cloths.push(m); }

  /** What makes each roof its own place. */
  private dress(id: string, b: Batch, h: Batch, g: THREE.Group, y: number, u: Roof['u']) {
    if (id === 'laundry') {
      const cs = ['#fff4ec', '#ff9db5', '#8fc4ff', '#ffe08a', '#c9b6ff', '#fff4ec', '#9fe0b4'];
      for (const [z, x0, x1] of [[9.6, -39, -33.6], [13, -39, -27], [23.4, -33, -21]] as const) { for (const x of [x0, x1]) { b.cyl(0.05, 0.06, 2.9, x, y + 1.45, z, '#8a7a94', undefined, 7).box(0.1, 0.1, 0.7, x, y + 2.85, z, '#8a7a94'); this.cyls.push({ x, z, r: 0.12, y0: y, y1: y + 2.9 }); } b.box(x1 - x0, 0.02, 0.02, (x0 + x1) / 2, y + 2.8, z, '#1f1420'); let i = 0; for (let x = x0 + 1; x < x1 - 0.6; x += 1.75) this.sheet(g, u, cs[(i++ + Math.round(z)) % 7], 1.45, 1.5 + (i % 3) * 0.25, x, y + 2.8, z, 0); }
      this.hut(b, h, -21.5, y, 9.6, 1); for (const [x, z, s] of [[-38.6, 16.4, 1.1], [-37.6, 15.4, 0.8], [-20, 22.6, 1.2], [-21.2, 23.6, 0.8]] as const) this.crate(b, x, y, z, s);
      for (const [x, z] of [[-25, 21.4], [-34.6, 11.4]] as const) { b.cyl(0.55, 0.45, 0.5, x, y + 0.25, z, '#d98a5c', undefined, 14).ball(0.44, x, y + 0.5, z, '#fff4ec', undefined, 0.5, 1, 10); this.cyls.push({ x, z, r: 0.55, y0: y, y1: y + 0.5 }); }
      this.posts(b, h, [[-39.4, y, 24.4], [-29, y, 24.4], [-18.7, y, 24.4]]); this.sign(g, u, 'Suds', 3.4, 1.2, -21.5, y + 3.9, 11.1, 0, '#3f7fd6', '#ffffff');
    }
    if (id === 'arcade') {
      this.hut(b, h, 22, y, 8, 1, '#4a3a78');
      for (let i = 0; i < 5; i++) { const x = 27 + i * 1.75; const z = 23.6; b.box(1.1, 1.9, 0.9, x, y + 0.95, z, ['#e8435a', '#5ba8ff', '#ffcf4a', '#8b6cff', '#4cc38a'][i]).box(1.16, 0.12, 1, x, y + 1.95, z, '#2a1a2e'); h.box(0.84, 0.6, 0.05, x, y + 1.32, z - 0.47, ['#9adcff', '#ffd0e0', '#c8ffd8', '#ffe9a0', '#e0ccff'][i], undefined, 1.1); this.box(x - 0.6, x + 0.6, y, y + 2, z - 0.5, z + 0.5); }
      for (const [x, z, c] of [[24, 13, '#ff7fb0'], [24, 20.5, '#5ba8ff']] as const) { b.box(1.7, 1, 1.7, x, y + 0.5, z, c).box(1.8, 0.24, 1.8, x, y + 2.7, z, c); for (const a of [-1, 1]) for (const e of [-1, 1]) b.box(0.09, 1.6, 0.09, x + a * 0.78, y + 1.8, z + e * 0.78, '#fff4ec'); for (let i = 0; i < 9; i++) b.ball(0.2, x + Math.sin(i * 2.4) * 0.5, y + 1.15 + (i % 2) * 0.16, z + Math.cos(i * 2.4) * 0.5, ['#ffd257', '#ff7a5c', '#9fe0b4', '#fff'][i % 4], undefined, 1, 1, 8); h.box(1.5, 0.05, 1.5, x, y + 2.56, z, '#fff2c0', undefined, 1.7); this.box(x - 0.9, x + 0.9, y, y + 2.85, z - 0.9, z + 0.9); }
      for (const sx of [-1, 1]) b.box(0.24, 7, 0.24, 42.3, y + 3.5, 14 + sx * 3.2, '#3a2c44'); b.box(0.3, 3.4, 8, 42.4, y + 5.6, 14, '#2a1a2e'); this.sign(g, u, 'Insert coin', 7.6, 3, 42.2, y + 5.6, 14, -Math.PI / 2, '#241a4a', '#ff7fb0', 'one more go, then home');
      for (let i = 0; i < 22; i++) h.ball(0.09, 42.15, y + (i < 11 ? 7.2 : 4), 10.1 + (i % 11) * 0.78, i % 2 ? '#ffd257' : '#ff7fb0', undefined, 1, 2.2, 6);
      this.ac(b, 30, y, 6.6); this.ac(b, 21, y, 23.4, 2.4); this.crate(b, 41.4, y, 22, 1); this.crate(b, 40.4, y, 6.4, 1.2); this.posts(b, h, [[20, y, 24.4], [31, y, 24.4], [42.4, y, 24.4]]);
    }
    if (id === 'green') {
      const X = -31; const Z = -17; b.box(9, 0.5, 6, X, y + 0.25, Z, '#6a5a6e'); for (let i = 0; i <= 6; i++) for (const s of [-1, 1]) b.box(0.1, 2.6, 0.1, X - 4.4 + i * 1.466, y + 1.8, Z + s * 2.9, '#e8f0ea'); for (const s of [-1, 1]) b.box(9, 0.1, 0.1, X, y + 3.1, Z + s * 2.9, '#e8f0ea'); b.box(9, 0.12, 0.12, X, y + 4.3, Z, '#e8f0ea'); for (let i = 0; i <= 6; i++) for (const s of [-1, 1]) b.box(0.09, 0.09, 3.15, X - 4.4 + i * 1.466, y + 3.7, Z + s * 1.45, '#e8f0ea', undefined);
      const gl = new THREE.Mesh(new THREE.BoxGeometry(8.9, 2.6, 5.8), new THREE.MeshBasicMaterial({ color: '#9fe0c8', transparent: true, opacity: 0.13, depthWrite: false })); gl.position.set(X, y + 1.8, Z); g.add(gl); this.box(X - 4.5, X + 4.5, y, y + 3.2, Z - 3, Z + 3);
      for (let i = 0; i < 26; i++) { const x = X - 4 + (i % 9); const z = Z - 2.2 + Math.floor(i / 9) * 2.1; b.ball(0.42 + (i % 3) * 0.12, x, y + 1 + (i % 4) * 0.2, z, ['#5fa85a', '#7cc06a', '#4a8f5a'][i % 3], undefined, 1.2, 1, 8); if (i % 2) h.ball(0.1, x + 0.2, y + 1.6, z + 0.3, ['#ff9db5', '#ffd257', '#ff7a5c'][i % 3], undefined, 1, 1.2, 6); }
      for (const [x, z, w, dd] of [[-41.5, -6, 5, 1.6], [-23.4, -20.4, 1.6, 5], [-43.8, -13, 1.6, 5], [-34, -5, 4, 1.4]] as const) { b.box(w, 0.6, dd, x, y + 0.3, z, '#9a6048').box(w - 0.2, 0.1, dd - 0.2, x, y + 0.62, z, '#3a2a24'); this.box(x - w / 2, x + w / 2, y, y + 0.66, z - dd / 2, z + dd / 2); for (let i = 0; i < 9; i++) { const px = x + (Math.sin(i * 5.1) * w) / 2.4; const pz = z + (Math.cos(i * 3.7) * dd) / 2.6; b.ball(0.26 + (i % 3) * 0.1, px, y + 0.9 + (i % 2) * 0.16, pz, ['#5fa85a', '#7cc06a', '#4a8f5a'][i % 3], undefined, 1.3, 1, 7); if (i % 3 === 0) b.ball(0.1, px + 0.1, y + 1.34, pz, ['#ff9db5', '#fff4ec', '#ffd257'][i % 3], undefined, 1, 1, 6); } }
      for (const [x, z] of [[-38.6, -10], [-24.6, -4]] as const) { b.cyl(0.14, 0.2, 2.2, x, y + 1.1, z, '#6a4434', undefined, 8).cyl(0.7, 0.6, 0.5, x, y + 0.25, z, '#c97a54', undefined, 14); for (const [a, e, c, r] of [[0, 2.7, 0, 1], [0.7, 2.3, 0.3, 0.7], [-0.7, 2.4, -0.2, 0.75], [0.1, 2.4, -0.7, 0.7], [0, 3.3, 0.1, 0.7]] as const) b.ball(r, x + a, y + e, z + c, '#f0a0b8', undefined, 0.85, 1, 9); this.cyls.push({ x, z, r: 0.7, y0: y, y1: y + 0.5 }, { x, z, r: 0.22, y0: y, y1: y + 2 }); }
      this.posts(b, h, [[-45.4, y, -2.8], [-36, y, -2.8]]); this.posts(b, h, [[-20.8, y, -23.2], [-32, y, -23.2], [-45, y, -23.2]]);
    }
    if (id === 'water') {
      this.tank(b, 27, y, -20.6, 1.9, '#8a5a66'); this.tank(b, 32.4, y, -21.6, 1.5); this.tank(b, 41.6, y, -8, 1.7, '#6a6688'); this.hut(b, h, 41, y, -14.6, 1, '#5a5478');
      const pipe = (x0: number, z0: number, x1: number, z1: number, py: number, r = 0.26) => { const L = Math.hypot(x1 - x0, z1 - z0); const q = new THREE.CylinderGeometry(r, r, L, 12); q.rotateZ(Math.PI / 2); q.rotateY(-Math.atan2(z1 - z0, x1 - x0)); q.translate((x0 + x1) / 2, y + py, (z0 + z1) / 2); b.add(q, '#c97a54'); for (const [x, z] of [[x0, z0], [x1, z1]]) b.ball(r * 1.25, x, y + py, z, '#a85a44', undefined, 1, 1, 10); this.box(Math.min(x0, x1) - r, Math.max(x0, x1) + r, y + py - r, y + py + r, Math.min(z0, z1) - r, Math.max(z0, z1) + r); };
      pipe(24, -14, 31, -14, 0.3); pipe(31, -14, 31, -9.5, 0.3); pipe(35.6, -17.6, 35.6, -12.4, 0.3); this.ac(b, 25, y, -10); this.ac(b, 36, y, -4.6, 2.2); this.crate(b, 23.6, y, -17.4, 1.2); this.crate(b, 38.2, y, -6, 0.9); this.posts(b, h, [[23, y, -24.2], [34, y, -24.2], [43.2, y, -24.2], [43.2, y, -14]]); this.sign(g, u, 'No swimming', 3, 1, 32.4, y + 3.4, -20.05, 0, '#fff4ec', '#3f7fd6');
    }
    if (id === 'bell') {
      for (const s of [-1, 1]) { b.box(0.5, 6, 0.5, s * 3.2, y + 3, -38, '#8f3f50').box(0.4, 0.4, 4, s * 3.2, y + 0.2, -38, '#6a2f42'); this.box(s * 3.2 - 0.3, s * 3.2 + 0.3, y, y + 6, -38.3, -37.7); } b.box(8.4, 0.5, 0.7, 0, y + 6.1, -38, '#a84a5c').box(9, 0.22, 1.1, 0, y + 6.5, -38, '#5a2338').box(7, 0.3, 0.4, 0, y + 5.2, -38, '#8f3f50');
      const pr = [[0, 1.9], [0.5, 1.88], [0.8, 1.6], [0.92, 1], [1.05, 0.3], [1.22, 0], [1.1, -0.02]].reverse().map(([r, q]) => new THREE.Vector2(r, q)); const bell = new THREE.LatheGeometry(pr, 26); bell.translate(0, y + 3, -38); b.add(bell, '#d8a03c'); b.cyl(0.95, 0.95, 0.1, 0, y + 4.1, -38, '#b07a28', undefined, 26).ball(0.2, 0, y + 2.95, -38, '#6a4418').cyl(0.06, 0.06, 0.6, 0, y + 5, -38, '#3a2432');
      for (const [x, z] of [[-10, -32], [10, -44], [-10, -44]] as const) { b.box(0.9, 0.5, 0.9, x, y + 0.25, z, '#8d8199').box(0.5, 1, 0.5, x, y + 1, z, '#a99cb4').box(1, 0.16, 1, x, y + 1.9, z, '#8d8199').box(0.7, 0.4, 0.7, x, y + 1.62, z, '#6a5a78'); h.box(0.5, 0.3, 0.74, x, y + 1.62, z, '#ffc24a', undefined, 1.3); this.box(x - 0.45, x + 0.45, y, y + 2, z - 0.45, z + 0.45); }
      for (let i = 0; i < 5; i++) { const x = -6 + i * 3; if (x === 0) continue; b.box(0.7, 0.16, 5, x, y + 0.08, -31, '#5a4468'); } this.crate(b, 10.6, y, -33, 1); this.posts(b, h, [[-12.3, y, -48], [-5, y, -48]]); this.posts(b, h, [[5, y, -48], [12.3, y, -48], [12.3, y, -36]]);
    }
    if (id === 'library') {
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = s * 13.6; const z = -86 + i * 6.4; b.box(1.1, 4, 4.4, x, y + 2, z, '#5a2e3a'); for (let r = 0; r < 4; r++) { b.box(1.16, 0.08, 4.3, x, y + 0.5 + r * 0.95, z, '#7a4450'); for (let k = 0; k < 15; k++) { const q = Math.abs(Math.sin(k * 12.9 + r * 78 + i * 37 + s)); b.box(0.5, 0.5 + q * 0.28, 0.2, x - s * 0.36, y + 0.55 + r * 0.95 + (0.5 + q * 0.28) / 2, z - 1.95 + k * 0.28, ['#c2185f', '#3f7fd6', '#e8c06a', '#5fa85a', '#8b6cff', '#fff4ec'][Math.floor(q * 6)]); } } this.box(x - 0.6, x + 0.6, y, y + 4, z - 2.2, z + 2.2); }
      b.box(4.6, 0.5, 2.2, 0, y + 0.25, -85.4, '#6a3444').box(3.4, 1.1, 1.1, 0, y + 1.05, -85.4, '#8f4a58').box(3.7, 0.12, 1.4, 0, y + 1.64, -85.4, '#a86470'); h.ball(0.24, 1.2, y + 2.1, -85.4, '#ffe08a', undefined, 0.8, 1.6, 12); this.box(-2.3, 2.3, y, y + 1.7, -86.5, -84.3);
      for (const [x, z] of [[-7, -64], [7, -64], [-7, -88], [7, -88]] as const) { b.cyl(0.08, 0.14, 3.4, x, y + 1.7, z, '#3a2432', undefined, 8); h.ball(0.36, x, y + 3.6, z, '#ff9aa8', undefined, 1.1, 1.4, 14); this.cyls.push({ x, z, r: 0.2, y0: y, y1: y + 3.4 }); } this.sign(g, u, 'Quiet, please', 6, 1.5, 0, y + 5.6, -91.4, 0, '#fff4ec', '#8f2f48'); for (const s of [-1, 1]) b.box(0.18, 6.4, 0.18, s * 2.8, y + 3.2, -91.6, '#3a2432');
    }
    if (id === 'harbour') {
      const ring = (r0: number, r1: number, c: string, yy: number) => { const q = new THREE.RingGeometry(r0, r1, 64); q.rotateX(-Math.PI / 2); q.translate(0, y + yy, 62); b.add(q, c); }; ring(11.4, 12, '#ffcf5c', 0.02); ring(4.4, 4.8, '#ffcf5c', 0.02); for (const [w, dd, x] of [[0.9, 5.4, -1.7], [0.9, 5.4, 1.7], [2.6, 0.9, 0]] as const) { const q = new THREE.PlaneGeometry(w, dd); q.rotateX(-Math.PI / 2); q.translate(x, y + 0.025, 62); b.add(q, '#fff4ec'); }
      for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283; h.ball(0.13, Math.sin(a) * 13, y + 0.1, 62 + Math.cos(a) * 13, i % 2 ? '#8fc4ff' : '#ffd27a', undefined, 1, 1.8, 7); } for (const [x, z] of [[-19, 45], [19, 45], [-19, 79], [19, 79]] as const) { b.cyl(0.14, 0.2, 5, x, y + 2.5, z, '#4a3a58', undefined, 8).box(1.3, 0.3, 0.7, x, y + 5, z, '#7a6a8c'); h.box(1.1, 0.12, 0.5, x, y + 4.82, z, '#e8f4ff', undefined, 2); this.cyls.push({ x, z, r: 0.25, y0: y, y1: y + 5 }); }
      for (const [x, z, s] of [[-17.6, 50, 1.6], [-16.2, 51.2, 1.1], [17.4, 74, 1.7], [16, 75.4, 1.1], [17.6, 50.6, 1.3]] as const) this.crate(b, x, y, z, s, ['#c2543f', '#3f7fd6', '#e0a83c'][Math.floor(s * 7) % 3]);
    }
  }
  private makeGate() {
    const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 4, 1, 1), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: envU, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float uT; float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} void main(){ float a=n(v*vec2(4.,3.)+vec2(0.,-uT*.5))*.6+n(v*9.+uT*.3)*.4; float e=smoothstep(0.,.14,v.x)*smoothstep(1.,.86,v.x)*smoothstep(1.,.6,v.y); vec3 c=mix(vec3(.06,.03,.1),vec3(.42,.2,.5),a); gl_FragColor=vec4(c,(.35+a*.6)*e); }' })); m.position.set(0, 1.7, 22.7); g.add(m); this.group.add(g);
    const s: Solid = { x0: -2.8, x1: 2.8, y0: -2, y1: 9, z0: 22.3, z1: 22.9 }; this.solids.push(s); this.gate = { mesh: g, solid: s };
  }
  private makeBridge() {
    const g = new THREE.Group(); const n = 16; const b = new Batch(); const h = new Batch();
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; const z = -49 - 11 * t; const y = 8 + 5 * t; h.box(4.2, 0.1, 0.56, 0, y - 0.04, z, i % 2 ? '#ffe2a0' : '#ffb87a', undefined, 0.95); for (const s of [-1, 1]) if (i % 3 === 1) { h.ball(0.2, s * 2.3, y + 0.9, z, '#ffc46a', undefined, 1.15, 1.5, 12); b.cyl(0.03, 0.03, 0.8, s * 2.3, y + 0.35, z, '#7a3444', undefined, 6); } }
    g.add(new THREE.Mesh(b.build(), envMat(this.always)), new THREE.Mesh(h.build(), envMat(this.always, true))); g.visible = false; this.group.add(g);
    const r: Ramp = { x0: -2.1, x1: 2.1, z0: -60, z1: -49, ya: 13, yb: 8, axis: 'z', on: false, th: 0.4 }; this.ramps.push(r); this.bridge = { mesh: g, ramp: r };
  }
  private makeVents() {
    const b = new Batch(); for (const v of this.vents) { b.cyl(v.r, v.r * 1.1, 0.3, v.x, v.y + 0.15, v.z, '#6a5a78', undefined, 22).cyl(v.r * 0.84, v.r * 0.84, 0.06, v.x, v.y + 0.31, v.z, '#1e1424', undefined, 22); for (let i = 0; i < 4; i++) b.box(v.r * 1.7, 0.05, 0.1, v.x, v.y + 0.35, v.z, '#a99cb4', new THREE.Matrix4().makeTranslation(v.x, 0, v.z).multiply(new THREE.Matrix4().makeRotationY((i * Math.PI) / 4)).multiply(new THREE.Matrix4().makeTranslation(-v.x, 0, -v.z))); }
    this.group.add(new THREE.Mesh(b.build(), envMat(this.always)));
    this.ventMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: envU, vertexShader: 'attribute float on; varying vec2 v; varying float o; void main(){ v=uv; o=on; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; varying float o; uniform float uT; void main(){ float s=0.; for(int i=0;i<4;i++){ float f=float(i); float a=fract(v.x+f*.27+v.y*(.35+.1*f)); float l=smoothstep(.035,.0,abs(a-.5)); float d=fract(v.y*1.2-uT*(.55+.12*f)+f*.31); s+=l*smoothstep(0.,.3,d)*smoothstep(.75,.3,d); } gl_FragColor=vec4(vec3(1.,.86,.72)*s*.42*o*smoothstep(1.,.55,v.y)*smoothstep(0.,.06,v.y),1.); }' });
    this.ventM = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 0.86, 1, 28, 1, true).translate(0, 0.5, 0), this.ventMat, this.vents.length); this.vents.forEach((v, i) => this.ventM.setMatrixAt(i, new THREE.Matrix4().makeTranslation(v.x, v.y + 0.3, v.z).scale(new THREE.Vector3(v.r, v.top - v.y, v.r)))); this.ventM.geometry.setAttribute('on', new THREE.InstancedBufferAttribute(new Float32Array(this.vents.length).fill(0), 1)); this.ventM.frustumCulled = false; this.ventM.renderOrder = 20; this.group.add(this.ventM);
  }
  ventOn(v: Vent) { return v.roof === 'market' || (this.roofs.find((r) => r.id === v.roof)?.u.uLit.value ?? 0) > 0.5; }
  private placeJars() {
    const at: [number, number, number][] = [[7.8, 1, 20.6], [-7.8, 1, -5], [0, 8, -6], [-38.6, 3.4, 16.4], [-21.5, 5.8, 9.6], [-31, 9.5, 10], [-25, 3.2, 24], [22, 2.9, 8], [32, 1.5, 23.6], [24, 2.5, 13], [41, 6.5, 8], [30.4, 2.6, 1.4], [-31, 9.4, -17], [-44.6, 6.2, -4], [-22, 12.5, -8], [-23.4, 6.8, -22.6], [27, 10.4, -20.6], [41, 8.5, -14.6], [26, 11, -7], [0, 9.2, -38], [-10, 11, -44], [11.4, 9.2, -28.6], [-14.6, 16.4, -73.2], [16, 0.4, 76.6]];
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.34, 14), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: envU, vertexShader: 'varying vec3 n,e; varying vec2 v; void main(){ v=uv; vec4 m=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); e=normalize(-m.xyz); gl_Position=projectionMatrix*m; }', fragmentShader: 'varying vec3 n,e; varying vec2 v; uniform float uT; void main(){ float f=pow(clamp(1.-abs(dot(normalize(n),normalize(e))),0.,1.),2.); vec3 c=vec3(1.,.86,.55)*(1.1+.5*sin(uT*3.))*(1.-f)+vec3(.9,.95,1.)*f*1.4; gl_FragColor=vec4(c,.42+f*.5); }' }));
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.07, 14).translate(0, 0.2, 0), new THREE.MeshBasicMaterial({ color: '#e8435a' })); const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.075, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd76a').multiplyScalar(2.6) }));
    at.forEach(([x, y, z], i) => { const g = new THREE.Group(); g.add(body.clone(), lid.clone(), core.clone()); g.position.set(x, y, z); this.group.add(g); const id = `j${i}`; this.jarMesh.set(id, g); this.jars.push({ id, p: g.position.clone(), label: LABELS[i], note: [0, 2, 4, 7, 9, 12, 14, 16][i % 8] }); });
  }
  private city(facade: { x: number; y: number; z: number; w: number; h: number; d: number }[]) {
    const R0 = [{ x: 0, z: 6, w: 19, d: 34 }, ...DEF]; let r = 11; const R = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    const L: { x: number; y: number; z: number; w: number; h: number; d: number }[] = [...facade];
    for (let i = 0; i < 520; i++) { const x = (R() - 0.5) * 170; const z = -110 + R() * 190; const w = 7 + R() * 9; const d = 7 + R() * 9; if (z > 40 && Math.abs(x) < 70) continue; if (R0.some((q) => Math.abs(q.x - x) < (q.w + w) / 2 + 1.6 && Math.abs(q.z - z) < (q.d + d) / 2 + 1.6)) continue; if (Math.abs(x) < 5 && z > 20) continue; L.push({ x, y: -26 + R() * 15 + (Math.hypot(x, z + 20) > 70 ? 8 : 0), z, w, h: 40, d }); }
    for (let i = 0; i < 560; i++) { const a = (R() * 1.72 - 0.86) * Math.PI; const D = 104 + R() * 150; const x = Math.sin(a) * D; const z = -20 - Math.cos(a) * D; const c = Math.exp(-Math.pow(a / 0.34, 2)); const h = 30 + R() * R() * 62 * (1 - c * 0.72); const w = 9 + R() * 12; L.push({ x, y: -44 + h, z, w, h: h + 10, d: 9 + R() * 12 }); }
    const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, -0.5, 0); const seed = new Float32Array(L.length * 4);
    const mat = new THREE.ShaderMaterial({ uniforms: { ...envU, near: { value: new THREE.Color('#2a1e42') } }, vertexShader: 'attribute vec4 seed; varying vec3 vN,vP,vW; varying vec4 vS; varying float vD; void main(){ vS=seed; vN=normal; vec3 s=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vP=position*s; vec4 w=instanceMatrix*vec4(position,1.); vW=w.xyz; vec4 m=viewMatrix*w; vD=-m.z; gl_Position=projectionMatrix*m; }', fragmentShader: 'varying vec3 vN,vP,vW; varying vec4 vS; varying float vD; uniform float uT; uniform vec3 near,uFog; float h21(vec2 p){ p=fract(p*vec2(234.34,435.345)); p+=dot(p,p+34.23); return fract(p.x*p.y); } void main(){ vec3 c=near*(.7+.5*max(vN.x*.6+vN.z*.4,0.)+.45*max(vN.y,0.)); if(abs(vN.y)<.5){ vec2 q=vec2(abs(vN.x)>.5?vP.z:vP.x,vP.y)*vec2(.8,.62); vec2 id=floor(q); vec2 f=fract(q); float r=h21(id+floor(vS.xy*91.)); float on=step(.6,r); float w=step(.2,f.x)*step(f.x,.8)*step(.25,f.y)*step(f.y,.78); vec3 wc=mix(vec3(1.,.72,.36),mix(vec3(1.,.9,.7),vec3(.62,.8,1.),step(.93,h21(id+4.))),step(.6,h21(id+9.))); c+=wc*w*on*(.4+.7*h21(id+2.)); } c=mix(c,uFog*.62,smoothstep(30.,210.,vD)*.86); c=mix(c,uFog*.8,smoothstep(-14.,-42.,vW.y)*.7); gl_FragColor=vec4(c,1.); }' });
    const m = new THREE.InstancedMesh(g, mat, L.length); const M = new THREE.Matrix4(); L.forEach((q, i) => { M.makeScale(q.w, q.h, q.d); M.setPosition(q.x, q.y, q.z); m.setMatrixAt(i, M); seed.set([R(), R(), R(), R()], i * 4); }); g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4)); m.frustumCulled = false; this.group.add(m);
    // streets far below, and the sea past the harbour
    const st = new THREE.Mesh(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: envU, vertexShader: 'varying vec3 vW; varying float vD; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 m=viewMatrix*w; vD=-m.z; gl_Position=projectionMatrix*m; }', fragmentShader: 'varying vec3 vW; varying float vD; uniform float uT; uniform vec3 uFog; float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} void main(){ vec3 c=uFog*.5; float sea=smoothstep(52.,60.,vW.z); vec2 g=abs(fract(vW.xz/26.)-.5)*26.; float road=smoothstep(2.4,1.6,min(g.x,g.y)); float car=smoothstep(.6,.2,abs(min(g.x,g.y)-.7))*step(.9,fract((g.x<g.y?vW.z:vW.x)*.05+uT*.12+h(floor(vW.xz/26.)))); c+=vec3(1.,.55,.25)*road*.28+vec3(1.,.8,.5)*car*1.2; vec2 q=vW.xz*vec2(.12,.34); float w=n(q+vec2(uT*.2,uT*.12))*.6+n(q*2.3-uT*.2)*.4; vec3 s=mix(vec3(.045,.03,.11),uFog*.55,smoothstep(60.,260.,vD)); s+=vec3(1.,.62,.62)*smoothstep(.66,.8,w)*.35; c=mix(c,s,sea); c=mix(c,uFog*.62,smoothstep(120.,320.,vD)*.8); gl_FragColor=vec4(c,1.); }' })); st.position.y = -44; this.group.add(st);
  }

  // ---------- queries ----------
  /** Height of the walkable surface under (x, z), looking down from y. */
  ground(x: number, y: number, z: number, r = 0.22): number {
    let g = -1e3;
    for (const s of this.solids) if (s.y1 <= y && s.y1 > g && x > s.x0 - r && x < s.x1 + r && z > s.z0 - r && z < s.z1 + r) g = s.y1;
    for (const c of this.cyls) if (c.y1 <= y && c.y1 > g && Math.hypot(x - c.x, z - c.z) < c.r + r * 0.6) g = c.y1;
    for (const p of this.ramps) if (p.on && x > p.x0 - 0.1 && x < p.x1 + 0.1 && z > p.z0 - 0.3 && z < p.z1 + 0.3) { const t = p.axis === 'x' ? (x - p.x0) / (p.x1 - p.x0) : (z - p.z0) / (p.z1 - p.z0); const h = p.ya + (p.yb - p.ya) * Math.max(0, Math.min(1, t)); if (h <= y + 0.35 && h > g) g = h; }
    return g;
  }
  /** Push a standing cylinder out of anything taller than a step. */
  push(p: THREE.Vector3, r: number, h: number, step = 0.42) {
    for (let k = 0; k < 2; k++) {
      for (const s of this.solids) {
        if (s.y1 <= p.y + step || s.y0 >= p.y + h) continue;
        const cx = Math.max(s.x0, Math.min(s.x1, p.x)); const cz = Math.max(s.z0, Math.min(s.z1, p.z)); const dx = p.x - cx; const dz = p.z - cz; const d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x = cx + (dx / d) * r; p.z = cz + (dz / d) * r; } else { const e = [p.x - s.x0, s.x1 - p.x, p.z - s.z0, s.z1 - p.z]; const m = e.indexOf(Math.min(...e)); if (m === 0) p.x = s.x0 - r; else if (m === 1) p.x = s.x1 + r; else if (m === 2) p.z = s.z0 - r; else p.z = s.z1 + r; }
      }
      for (const c of this.cyls) { if (c.y1 <= p.y + step || c.y0 >= p.y + h) continue; const dx = p.x - c.x; const dz = p.z - c.z; const d = Math.hypot(dx, dz); if (d < c.r + r && d > 1e-5) { p.x = c.x + (dx / d) * (c.r + r); p.z = c.z + (dz / d) * (c.r + r); } }
    }
  }
  /** Shorten a camera ray so it stops before scenery. */
  ray(a: THREE.Vector3, b: THREE.Vector3): number {
    const d = b.clone().sub(a); let best = 1;
    for (const s of this.solids) { let t0 = 0; let t1 = 1; let hit = true; for (const [o, v, lo, hi] of [[a.x, d.x, s.x0 - 0.15, s.x1 + 0.15], [a.y, d.y, s.y0, s.y1 + 0.15], [a.z, d.z, s.z0 - 0.15, s.z1 + 0.15]]) { if (Math.abs(v) < 1e-7) { if (o < lo || o > hi) { hit = false; break; } continue; } let p = (lo - o) / v; let q = (hi - o) / v; if (p > q) [p, q] = [q, p]; t0 = Math.max(t0, p); t1 = Math.min(t1, q); if (t0 > t1) { hit = false; break; } } if (hit && t0 > 0.001 && t0 < best) best = t0; }
    const A = d.x * d.x + d.z * d.z;
    if (A > 1e-6) for (const c of this.cyls) { const r = c.r + 0.25; const ox = a.x - c.x; const oz = a.z - c.z; const B = ox * d.x + oz * d.z; const D = B * B - A * (ox * ox + oz * oz - r * r); if (D <= 0) continue; const q = Math.sqrt(D); const t0 = (-B - q) / A; const t1 = (-B + q) / A; if (t1 < 0 || t0 > best) continue; const t = Math.max(t0, 0); const y0 = a.y + d.y * t; const y1 = a.y + d.y * Math.min(1, t1); if (Math.max(y0, y1) < c.y0 - 0.2 || Math.min(y0, y1) > c.y1 + 0.2) continue; if (t0 > 0.02) best = Math.min(best, t0); }
    return best;
  }
  roofAt(p: THREE.Vector3) { if (Math.abs(p.x) < 10 && p.z > -11 && p.z < 23 && p.y > -2) return 'market'; return this.roofs.find((r) => Math.abs(p.x - r.x) < r.w / 2 + 1 && Math.abs(p.z - r.z) < r.d / 2 + 1 && p.y > r.y - 2)?.id ?? null; }
  R(id: string) { return this.roofs.find((r) => r.id === id)!; }
  update(t: number) {
    envU.uT.value = t; const on = this.ventM.geometry.attributes.on as THREE.BufferAttribute; this.vents.forEach((v, i) => on.setX(i, this.ventOn(v) ? 1 : 0)); on.needsUpdate = true;
    for (const [, g] of this.jarMesh) { g.rotation.y = t * 1.2; g.children[2].position.y = Math.sin(t * 3) * 0.04; }
    for (const r of this.roofs) if (r.paper) r.paper.rotation.z = Math.sin(t * 1.1 + r.x) * 0.03;
  }
}
type _ = Cd;
