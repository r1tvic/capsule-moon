import * as THREE from 'three';
import { castArt, rasterize } from '../art/raster';
import { chibiSvg, CH, CW } from '../art/chibi';
import { FOE_ART, foeSvg } from '../art/foes';
import type { Mood } from '../art/compose';

const VERT = /* glsl */ `
uniform float uT, uBend, uFloat, uSquash, uLean; varying vec2 vUv;
void main(){ vUv=uv; vec3 p=position; float h=uv.y; p.x+=sin(uT*2.1+h*1.6)*uBend*h*h + uLean*h; p.y*=1.+uSquash; p.x*=1.-uSquash*.7; p.y+=sin(uT*1.6)*uFloat; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`;
const FRAG = /* glsl */ `
uniform sampler2D uMap; uniform float uFlash,uGone,uAlpha,uRim; uniform vec3 uTint,uRimC,uFlashC; uniform vec2 uPx; varying vec2 vUv;
float h21(vec2 p){ p=fract(p*vec2(234.34,435.345)); p+=dot(p,p+34.23); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
void main(){
  vec4 c=texture2D(uMap,vUv); vec3 g=c.a>.001?c.rgb/c.a:vec3(0.);
  g=pow(g,vec3(2.2))*uTint;
  float o=texture2D(uMap,vUv+uPx).a; g+=uRimC*max(0.,c.a-o)*uRim;
  g=mix(g,uFlashC,uFlash);
  float n=vn(vUv*14.)*.6+vn(vUv*37.)*.4; float th=uGone*1.25-.1+(1.-vUv.y)*.0; float k=smoothstep(th-.02,th+.02,n+.02); float e=smoothstep(th+.12,th,n)*step(.001,uGone);
  g+=vec3(3.,1.7,.8)*e; float a=c.a*k*uAlpha; if(a<.01) discard; gl_FragColor=vec4(g*a,a); }`;

const cache = new Map<string, Promise<THREE.Texture>>();
function texture(key: string, make: () => [string, number, number]) {
  let p = cache.get(key);
  if (!p) cache.set(key, (p = (async () => {
    const [s, w, h] = make();
    const t = new THREE.CanvasTexture(await rasterize(s, w, h));
    t.premultiplyAlpha = true; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.minFilter = THREE.LinearMipmapLinearFilter;
    return t;
  })()));
  return p;
}
const chibiTex = (id: string, m: Mood) => texture(`${id}:${m}`, () => [chibiSvg(id, castArt(id), m, CW * 0.9, CH * 0.9), CW * 0.9, CH * 0.9]);
const foeTex = (id: string) => texture(`foe:${id}`, () => { const a = FOE_ART[id]; const k = a.w > 700 ? 1 : 0.9; return [foeSvg(id, k), a.w * k, a.h * k]; });

let shadowTex: THREE.Texture | null = null;
function shadowMap() {
  if (shadowTex) return shadowTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d')!; const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(10,4,14,.75)'); g.addColorStop(0.6, 'rgba(10,4,14,.35)'); g.addColorStop(1, 'rgba(10,4,14,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return (shadowTex = new THREE.CanvasTexture(c));
}

export class Sprite {
  group = new THREE.Group();
  body: THREE.Mesh;
  mirrorBody: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  private shadow: THREE.Mesh;
  private texs = new Map<string, THREE.Texture>();
  height: number; width: number;
  home = new THREE.Vector3();
  t0 = Math.random() * 9;
  float = 0;
  private flash = 0;
  private shakeT = 0;
  gone = 0;
  private moodBack = 0;
  private blinkAt = 1 + Math.random() * 3;
  base: Mood = 'calm';
  constructor(public key: string, public foe: boolean, size: number, ts: [string, THREE.Texture][]) {
    ts.forEach(([k, t]) => this.texs.set(k, t));
    const img = ts[0][1].image as HTMLCanvasElement;
    const asp = img.width / img.height;
    this.height = foe ? 1.95 * size : 2.1;
    this.width = this.height * asp;
    const g = new THREE.PlaneGeometry(this.width, this.height, 6, 10);
    g.translate(0, this.height / 2 - (foe ? 0.02 : 0.09), 0);
    this.mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { uMap: { value: ts[0][1] }, uT: { value: 0 }, uBend: { value: foe ? 0.05 * size : 0.035 }, uFloat: { value: 0 }, uSquash: { value: 0 }, uLean: { value: 0 }, uFlash: { value: 0 }, uFlashC: { value: new THREE.Color(1.6, 1.5, 1.4) }, uGone: { value: 0 }, uAlpha: { value: 1 }, uTint: { value: new THREE.Color(0.93, 0.86, 0.95) }, uRim: { value: 0.9 }, uRimC: { value: new THREE.Color('#ffb0a0') }, uPx: { value: new THREE.Vector2(0.008, 0.009) } } });
    this.body = new THREE.Mesh(g, this.mat);
    this.body.renderOrder = 10;
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(this.width * (foe ? 0.95 : 0.62), this.width * 0.32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shadowMap(), transparent: true, depthWrite: false }));
    this.shadow.position.y = 0.03;
    this.shadow.renderOrder = 4;
    // soft reflection on the wet floor
    const mm = this.mat.clone();
    mm.uniforms = { ...this.mat.uniforms, uAlpha: { value: 0.22 }, uRim: { value: 0 } };
    this.mirrorBody = new THREE.Mesh(g, mm);
    this.mirrorBody.scale.y = -1;
    this.mirrorBody.renderOrder = 3;
    this.group.add(this.mirrorBody, this.shadow, this.body);
  }
  static async ally(id: string) {
    const ms: Mood[] = ['calm', 'joy', 'hurt', 'angry'];
    const t = await Promise.all(ms.map((m) => chibiTex(id, m)));
    return new Sprite(id, false, 1, ms.map((m, i) => [m, t[i]]));
  }
  static async enemy(art: string, size: number) {
    const s = new Sprite(art, true, size, [['calm', await foeTex(art)]]);
    s.float = art === 'muffle' ? 0 : art.startsWith('moth') ? 0.24 : 0.09;
    s.mat.uniforms.uFloat.value = s.float;
    return s;
  }
  mood(m: Mood, secs = 0) {
    const t = this.texs.get(m);
    if (t) this.mat.uniforms.uMap.value = t;
    if (secs) this.moodBack = secs; else this.base = m;
  }
  hurt(c = '#fff4e6') { this.flash = 1; this.mat.uniforms.uFlashC.value.set(c).multiplyScalar(1.5); this.shakeT = 0.3; if (!this.foe) this.mood('hurt', 0.55); }
  center(k = 0.52) { return this.group.position.clone().add(new THREE.Vector3(0, this.height * k * this.group.scale.y, 0)); }
  update(t: number, dt: number, cam: THREE.Camera) {
    const u = this.mat.uniforms;
    u.uT.value = t + this.t0;
    this.flash = Math.max(0, this.flash - dt * 5.5);
    u.uFlash.value = this.flash;
    this.shakeT = Math.max(0, this.shakeT - dt);
    const sh = Math.sin(t * 74) * this.shakeT * 0.42;
    this.body.position.x = sh;
    this.mirrorBody.position.x = sh;
    if (!this.foe) { const br = Math.sin(t * 2.6 + this.t0) * 0.012; u.uSquash.value += (br - u.uSquash.value) * Math.min(1, dt * 9); }
    if (this.moodBack > 0 && (this.moodBack -= dt) <= 0) this.mood(this.base);
    else if (this.moodBack <= 0 && !this.foe && this.base === 'calm') { this.blinkAt -= dt; if (this.blinkAt < 0) this.blinkAt = 2 + Math.random() * 3; }
    u.uGone.value = this.gone;
    (this.shadow.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - this.gone * 1.4) / (1 + this.group.position.y * 1.4);
    this.shadow.position.y = 0.03 - this.group.position.y;
    this.mirrorBody.position.y = -2 * this.group.position.y;
    const yaw = Math.atan2(cam.position.x - this.group.position.x, cam.position.z - this.group.position.z);
    this.group.rotation.y = yaw * 0.7;
  }
  dispose() { this.group.removeFromParent(); this.body.geometry.dispose(); this.mat.dispose(); }
}
