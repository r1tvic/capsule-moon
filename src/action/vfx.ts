import * as THREE from 'three';
import type { Particles } from '../stage/fx';

interface Fx { m: THREE.Object3D; t: number; d: number; up?: (k: number, m: THREE.Object3D) => void; mat?: THREE.ShaderMaterial }
const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide } as const;

function arcGeo(a0: number, a1: number, r0: number, r1: number, n = 40) {
  const p: number[] = []; const uv: number[] = []; const ix: number[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n; const a = a0 + (a1 - a0) * t; for (const [r, v] of [[r0, 0], [r1, 1]]) { p.push(Math.sin(a) * r, 0, Math.cos(a) * r); uv.push(t, v); } if (i < n) { const b = i * 2; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
}
const ARC = arcGeo(-1.35, 1.35, 0.42, 1); const FULL = arcGeo(-Math.PI, Math.PI, 0.5, 1, 64); const RING = arcGeo(0, Math.PI * 2, 0.78, 1, 72); const DISC = new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2);
/** vF fades an effect out when the camera is right on top of it, so a big one never fills the screen. */
const VS = 'varying vec2 v; varying vec3 q; varying float vF; void main(){ v=uv; q=position; vec4 m=modelViewMatrix*vec4(position,1.); vF=smoothstep(1.2,6.5,-m.z); gl_Position=projectionMatrix*m; }';

export class Vfx {
  group = new THREE.Group();
  private list: Fx[] = [];
  constructor(private fx: Particles) {}
  private put(m: THREE.Object3D, d: number, mat?: THREE.ShaderMaterial, up?: Fx['up']) { this.group.add(m); this.list.push({ m, t: 0, d, up, mat }); return m; }
  update(dt: number) {
    this.list = this.list.filter((f) => { f.t += dt; const k = Math.min(1, f.t / f.d); if (f.mat) f.mat.uniforms.uK.value = k; f.up?.(k, f.m); if (k < 1) return true; f.m.removeFromParent(); f.m.traverse((o) => { const q = o as THREE.Mesh; if (q.material && !Array.isArray(q.material)) q.material.dispose(); }); return false; });
  }
  clear() { this.list.forEach((f) => f.m.removeFromParent()); this.list = []; }
  /** Crescent sweep in front of the attacker. tilt rolls it around the forward axis. */
  slash(p: THREE.Vector3, yaw: number, o: { r?: number; tilt?: number; c: string; rev?: boolean; full?: boolean; d?: number; pitch?: number }) {
    const m = new THREE.ShaderMaterial({ ...add, uniforms: { uK: { value: 0 }, uC: { value: new THREE.Color(o.c) }, uR: { value: o.rev ? 1 : 0 } }, vertexShader: VS, fragmentShader: 'varying vec2 v; uniform float uK,uR; uniform vec3 uC; void main(){ float t=mix(v.x,1.-v.x,uR); float h=min(1.35,uK*2.6); float s=smoothstep(h-.85,h,t)*step(t,h); float e=smoothstep(0.,.22,v.x)*smoothstep(1.,.78,v.x); float b=pow(max(v.y,0.),2.2); float core=smoothstep(.72,.96,v.y)*smoothstep(1.,.97,v.y); float n=.75+.25*sin(v.y*46.+v.x*9.); gl_FragColor=vec4((uC*b*1.5*n+vec3(1.,.96,.88)*core*2.3)*s*e*(1.-smoothstep(.45,1.,uK)),1.); }' });
    const g = new THREE.Mesh(o.full ? FULL : ARC, m); const w = new THREE.Group(); w.add(g); g.rotation.z = o.tilt ?? 0; g.rotation.x = o.pitch ?? 0; g.rotation.order = 'YXZ'; w.position.copy(p); w.rotation.y = yaw; w.scale.setScalar(o.r ?? 2); g.renderOrder = 45; this.put(w, o.d ?? 0.3, m);
  }
  thrust(p: THREE.Vector3, yaw: number, len: number, c: string) {
    const m = new THREE.ShaderMaterial({ ...add, uniforms: { uK: { value: 0 }, uC: { value: new THREE.Color(c) } }, vertexShader: VS, fragmentShader: 'varying vec2 v; uniform float uK; uniform vec3 uC; void main(){ float w=(1.-v.y)*.5*(1.-uK)+.02; float d=abs(v.x-.5); float b=smoothstep(w,w*.3,d); float s=smoothstep(uK*1.6-.9,uK*1.6,v.y)*smoothstep(uK*4.,uK*4.-.3,v.y); gl_FragColor=vec4((uC*b*1.8+vec3(1.)*smoothstep(w*.4,.0,d)*2.)*s*(1.-uK),1.); }' });
    const g = new THREE.PlaneGeometry(0.9, len); g.translate(0, len / 2, 0); g.rotateX(Math.PI / 2); const a = new THREE.Mesh(g, m); const b = new THREE.Mesh(g, m); b.rotation.z = Math.PI / 2; const w = new THREE.Group(); w.add(a, b); w.position.copy(p); w.rotation.y = yaw; this.put(w, 0.22, m);
  }
  ring(p: THREE.Vector3, r: number, c: string, d = 0.45, tilt = 0) {
    const m = new THREE.ShaderMaterial({ ...add, uniforms: { uK: { value: 0 }, uC: { value: new THREE.Color(c) } }, vertexShader: VS, fragmentShader: 'varying vec2 v; varying float vF; uniform float uK; uniform vec3 uC; void main(){ float b=pow(max(v.y,0.),3.); gl_FragColor=vec4((uC*b*1.6+vec3(1.)*smoothstep(.86,1.,v.y)*1.1)*(1.-uK)*(1.-uK*.4)*(.25+.75*vF),1.); }' });
    const g = new THREE.Mesh(RING, m); g.position.copy(p); g.rotation.x = tilt; g.renderOrder = 6; this.put(g, d, m, (k, o) => o.scale.setScalar(r * (1 - Math.pow(1 - k, 3)) + 0.05));
  }
  pillar(p: THREE.Vector3, r: number, h: number, c: string, d = 0.6) {
    const m = new THREE.ShaderMaterial({ ...add, uniforms: { uK: { value: 0 }, uC: { value: new THREE.Color(c) } }, vertexShader: VS, fragmentShader: 'varying vec2 v; varying float vF; uniform float uK; uniform vec3 uC; void main(){ float s=.6+.4*sin(v.x*62.8+v.y*9.-uK*20.); float y=smoothstep(uK*2.2,uK*2.2-.9,v.y+.1)+(1.-smoothstep(0.,.5,uK)); gl_FragColor=vec4((uC*1.25+vec3(.25))*s*pow(max(1.-v.y,0.),1.5)*(1.-uK)*min(1.,y)*vF*.7,1.); }' });
    const g = new THREE.CylinderGeometry(1, 0.7, 1, 28, 1, true); g.translate(0, 0.5, 0); const q = new THREE.Mesh(g, m); q.position.copy(p); this.put(q, d, m, (k, o) => { const s = r * (0.5 + 0.7 * Math.pow(k, 0.4)); o.scale.set(s, h, s); });
  }
  /** Warning on the floor before something lands. */
  warn(p: THREE.Vector3, r: number, d: number, c = '#ff4a5e') {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uK: { value: 0 }, uC: { value: new THREE.Color(c) } }, vertexShader: VS, fragmentShader: 'varying vec3 q; uniform float uK; uniform vec3 uC; void main(){ float r=length(q.xz); float e=smoothstep(.93,.97,r); float f=smoothstep(uK+.01,uK-.02,r); float a=max(e*.95,f*.42+.14); gl_FragColor=vec4(uC*(1.2+e),a*smoothstep(0.,.08,uK)); }' });
    const g = new THREE.Mesh(DISC, m); g.position.copy(p); g.position.y += 0.05; g.scale.setScalar(r); g.renderOrder = 5; this.put(g, d, m); return g;
  }
  lane(p: THREE.Vector3, yaw: number, w: number, len: number, d: number, c = '#ff4a5e') {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uK: { value: 0 }, uC: { value: new THREE.Color(c) } }, vertexShader: VS, fragmentShader: 'varying vec2 v; uniform float uK; uniform vec3 uC; void main(){ float e=max(smoothstep(.035,.02,v.x),smoothstep(.965,.98,v.x)); float ar=step(.6,fract((v.y+abs(v.x-.5)*.35)*7.-uK*3.)); float a=max(e*.95,.14+ar*.16+smoothstep(uK,uK-.02,v.y)*.2); gl_FragColor=vec4(uC*(1.2+e),a); }' });
    const g = new THREE.Mesh(new THREE.PlaneGeometry(w, len).rotateX(-Math.PI / 2), m); g.position.copy(p); g.position.y += 0.05; g.rotation.y = yaw; g.renderOrder = 5; this.put(g, d, m);
  }
  spark(p: THREE.Vector3, c: string[], n = 14, k = 1, shape = 0) { this.fx.emit(p, { n: Math.round(n * k), color: c, speed: 5 * Math.sqrt(k), size: 0.16, life: 0.5, g: -7, drag: 2.6, shape, hot: 2 }); this.fx.emit(p, { n: Math.round(6 * k), color: '#fff6e0', speed: 8, size: 0.09, life: 0.26, drag: 4, hot: 2.4 }); }
  get p() { return this.fx; }
}

let blobT: THREE.Texture | null = null;
export function blob(r: number) {
  if (!blobT) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!; const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(8,3,14,.7)'); g.addColorStop(0.55, 'rgba(8,3,14,.42)'); g.addColorStop(1, 'rgba(8,3,14,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); blobT = new THREE.CanvasTexture(c); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false })); m.renderOrder = 3; return m;
}
