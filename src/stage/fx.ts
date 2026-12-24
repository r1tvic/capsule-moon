import * as THREE from 'three';

/** One GPU point cloud for every spark, petal and shard in the 3D world. */
export class Particles {
  points: THREE.Points;
  private n: number;
  private i = 0;
  private pos: Float32Array; private vel: Float32Array; private col: Float32Array; private dat: Float32Array; private life: Float32Array; private phys: Float32Array;
  private geo = new THREE.BufferGeometry();
  private live = 0;
  constructor(n = 1600) {
    this.n = n;
    this.pos = new Float32Array(n * 3); this.vel = new Float32Array(n * 3); this.col = new Float32Array(n * 3);
    this.dat = new Float32Array(n * 3); // size, alpha, shape
    this.life = new Float32Array(n * 2); this.phys = new Float32Array(n * 3); // gravity, drag, spin
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    this.geo.setAttribute('dat', new THREE.BufferAttribute(this.dat, 3));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
      uniforms: { uS: { value: 900 }, uT: { value: 0 } },
      vertexShader: 'attribute vec3 dat; varying vec3 vC; varying vec2 vD; uniform float uS; void main(){ vC=color; vD=dat.yz; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(180., dat.x*uS/max(.1,-m.z)); if(dat.y<=.001) gl_Position=vec4(9.,9.,9.,1.); }',
      fragmentShader: `varying vec3 vC; varying vec2 vD; uniform float uT;
        void main(){ vec2 p=gl_PointCoord*2.-1.; float r=length(p); float a;
          if(vD.y<.5) a=exp(-r*r*5.)+smoothstep(.34,.1,r);
          else if(vD.y<1.5){ float s=1.-smoothstep(0.,.12,abs(p.x)*abs(p.y)*6.+r*.12-.02); a=s*smoothstep(1.,.2,r)*1.6+exp(-r*r*12.); }
          else if(vD.y<2.5){ vec2 q=vec2(abs(p.x),-p.y+.25); float h=length(q-vec2(.34,.36)); float d=min(h-.36, max(q.x*.8-q.y*.0+(-q.y+ -.2)*.62-.42, q.y-.36)); a=smoothstep(.06,-.03,d); }
          else { a=smoothstep(.95,.85,r)*smoothstep(.62,.8,r)+smoothstep(.3,.1,length(p-vec2(-.35,-.35)))*.8; }
          a*=vD.x; if(a<.004) discard; gl_FragColor=vec4(vC*a,a); }`,
    });
    this.points = new THREE.Points(this.geo, m);
    this.points.frustumCulled = false;
    this.points.renderOrder = 60;
  }
  /** shape: 0 glow, 1 star, 2 heart, 3 bubble */
  emit(p: THREE.Vector3, o: { n?: number; color: string | string[]; speed?: number; up?: number; spread?: number; size?: number; life?: number; g?: number; drag?: number; shape?: number; hot?: number; dir?: THREE.Vector3; jitter?: number }) {
    const c = new THREE.Color();
    for (let k = 0; k < (o.n ?? 10); k++) {
      const i = this.i;
      this.i = (this.i + 1) % this.n;
      const a = Math.random() * Math.PI * 2;
      const z = Math.random() * 2 - 1;
      const r = Math.sqrt(1 - z * z);
      const s = (o.speed ?? 3) * (0.35 + Math.random() * 0.75);
      const j = o.jitter ?? 0.1;
      this.pos.set([p.x + (Math.random() - 0.5) * j, p.y + (Math.random() - 0.5) * j, p.z + (Math.random() - 0.5) * j], i * 3);
      const d = o.dir;
      const q = o.spread ?? 1;
      this.vel.set([Math.cos(a) * r * s * q + (d ? d.x * s : 0), z * s * q + (o.up ?? 0) + (d ? d.y * s : 0), Math.sin(a) * r * s * q + (d ? d.z * s : 0)], i * 3);
      c.set(Array.isArray(o.color) ? o.color[Math.floor(Math.random() * o.color.length)] : o.color).multiplyScalar(o.hot ?? 1.8);
      this.col.set([c.r, c.g, c.b], i * 3);
      this.dat.set([(o.size ?? 0.2) * (0.5 + Math.random() * 0.8), 1, o.shape ?? 0], i * 3);
      const l = (o.life ?? 0.8) * (0.6 + Math.random() * 0.7);
      this.life.set([l, l], i * 2);
      this.phys.set([o.g ?? -4, o.drag ?? 1.6, 0], i * 3);
    }
    this.live = Math.max(this.live, 6);
  }
  update(dt: number, t: number, px: number) {
    (this.points.material as THREE.ShaderMaterial).uniforms.uT.value = t;
    (this.points.material as THREE.ShaderMaterial).uniforms.uS.value = px;
    if (this.live <= 0) return;
    let any = false;
    for (let i = 0; i < this.n; i++) {
      const l = this.life[i * 2];
      if (l <= 0) continue;
      any = true;
      const nl = l - dt;
      this.life[i * 2] = nl;
      if (nl <= 0) { this.dat[i * 3 + 1] = 0; continue; }
      const dr = Math.exp(-this.phys[i * 3 + 1] * dt);
      this.vel[i * 3] *= dr; this.vel[i * 3 + 1] = this.vel[i * 3 + 1] * dr + this.phys[i * 3] * dt; this.vel[i * 3 + 2] *= dr;
      this.pos[i * 3] += this.vel[i * 3] * dt; this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      this.dat[i * 3 + 1] = Math.min(1, (nl / this.life[i * 2 + 1]) * 1.8);
    }
    if (!any) this.live -= 1;
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.color.needsUpdate = true; this.geo.attributes.dat.needsUpdate = true;
  }
}

/** Slow drifting motes of light. */
export function motes(n: number, w: number, h: number, d: number, color = '#ffd9a0') {
  const g = new THREE.BufferGeometry();
  const p = new Float32Array(n * 3);
  const s = new Float32Array(n);
  for (let i = 0; i < n; i++) { p.set([(Math.random() - 0.5) * w, Math.random() * h, (Math.random() - 0.5) * d], i * 3); s[i] = Math.random(); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('s', new THREE.BufferAttribute(s, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(color).multiplyScalar(1.6) }, uH: { value: h }, uS: { value: 900 } },
    vertexShader: 'attribute float s; uniform float uT,uH,uS; varying float a; void main(){ vec3 p=position; p.y=mod(p.y+uT*(.12+.2*s),uH); p.x+=sin(uT*.4+s*30.)*.6; p.z+=cos(uT*.33+s*50.)*.5; a=(.4+.6*sin(uT*(1.+s)+s*60.))*smoothstep(0.,.8,p.y)*smoothstep(uH,uH-1.,p.y); vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(40.,(.03+.05*s)*uS/max(.2,-m.z)); }',
    fragmentShader: 'uniform vec3 uC; varying float a; void main(){ float r=length(gl_PointCoord*2.-1.); gl_FragColor=vec4(uC*exp(-r*r*4.)*max(a,0.),1.); }' });
  const q = new THREE.Points(g, m);
  q.frustumCulled = false;
  return q;
}
