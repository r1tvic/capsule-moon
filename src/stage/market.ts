import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Batch, canvasTex, glowMat, M4, outline, toon } from './batch';

const HOT = 2.6; // emissive multiplier, pushes lights past the bloom threshold

function sign(text: string, bg: string, fg: string, w = 512, h = 128) {
  return canvasTex(w, h, (c) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = fg;
    c.lineWidth = 8;
    c.strokeRect(12, 12, w - 24, h - 24);
    c.fillStyle = fg;
    let s = h * 0.56;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `${s}px "Dela Gothic One", Impact, sans-serif`;
    while (c.measureText(text).width > w - 70) c.font = `${(s -= 2)}px "Dela Gothic One", Impact, sans-serif`;
    c.fillText(text, w / 2, h / 2 + 4);
  });
}
function awning(a: string, b: string) {
  return canvasTex(512, 256, (c) => {
    const n = 9;
    const w = 512 / n;
    for (let i = 0; i < n; i++) {
      c.fillStyle = i % 2 ? a : b;
      c.fillRect(i * w, 0, w + 1, 214);
      c.beginPath();
      c.arc(i * w + w / 2, 213, w / 2, 0, Math.PI);
      c.fill();
    }
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, 'rgba(30,12,40,.42)');
    g.addColorStop(0.6, 'rgba(30,12,40,0)');
    g.addColorStop(0.82, 'rgba(30,12,40,0)');
    g.addColorStop(0.83, 'rgba(30,12,40,.24)');
    g.addColorStop(1, 'rgba(30,12,40,.3)');
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 256);
  });
}

interface StallDef { name: string; a: string; b: string; body: string; goods: string[]; lamp: string }
const STALLS: StallDef[] = [
  { name: 'Sparklers', a: '#e8432e', b: '#fff1e2', body: '#5a3140', goods: ['#ffd257', '#ff7a3c', '#e8432e'], lamp: '#ff8a4c' },
  { name: 'Shaved ice', a: '#ff7fa4', b: '#ffffff', body: '#6a4a6e', goods: ['#ffffff', '#ff9dbb', '#bfe0ff'], lamp: '#ff9ab8' },
  { name: 'Star charts', a: '#4b3a8c', b: '#ffd873', body: '#2f2750', goods: ['#cbb9f5', '#ffd873', '#8f7ae0'], lamp: '#b9a0ff' },
  { name: 'Garlands', a: '#c2185f', b: '#ffcb4d', body: '#5a2a3c', goods: ['#ffffff', '#ffcb4d', '#ff9d2e'], lamp: '#ffb84c' },
  { name: 'Goldfish', a: '#3f7fd6', b: '#ffffff', body: '#2f4a78', goods: ['#ff5a36', '#ff9a5c', '#ffffff'], lamp: '#8fc4ff' },
  { name: 'Coffee', a: '#7a4a34', b: '#f4ece6', body: '#3d2a2a', goods: ['#f4ece6', '#7a4a34', '#e0b24a'], lamp: '#ffc27a' },
  { name: 'Candy apples', a: '#d8213f', b: '#ffe0e4', body: '#5c1a30', goods: ['#f0243f', '#ff5f6e', '#d8213f'], lamp: '#ff6a78' },
  { name: 'Fortunes', a: '#5d7a4c', b: '#ffd257', body: '#33402c', goods: ['#fffaf2', '#d83a3a', '#ffd257'], lamp: '#ffd27a' },
];

export interface Market {
  group: THREE.Group;
  update(t: number, dt: number): void;
  machine: Machine;
}

export class Machine {
  group = new THREE.Group();
  crank = new THREE.Group();
  dome!: THREE.InstancedMesh;
  private base: THREE.Vector3[] = [];
  private vel: THREE.Vector3[] = [];
  jiggle = 0;
  glow: THREE.Mesh;
  glowMat: THREE.ShaderMaterial;
  bulbs: THREE.InstancedMesh;
  private bulbN = 28;
  light: THREE.PointLight;
  hot = 0; // 0..1 how charged the machine is
  hotColor = new THREE.Color('#ffd76a');
  constructor() {
    const b = new Batch();
    const red = '#e8435a';
    const body = new RoundedBoxGeometry(3.1, 2.5, 2.3, 4, 0.28);
    body.translate(0, 1.45, 0);
    b.add(body, red);
    b.add(new RoundedBoxGeometry(3.5, 0.34, 2.7, 3, 0.12).translate(0, 0.17, 0), '#5a2338');
    b.add(new RoundedBoxGeometry(2.5, 1.86, 0.2, 3, 0.09).translate(0, 1.5, 1.13), '#fff6f2');
    b.add(new RoundedBoxGeometry(3.3, 0.3, 2.5, 3, 0.12).translate(0, 2.82, 0), '#ffd257');
    b.cyl(0.62, 0.62, 0.12, 0, 0, 0, '#ffd257', M4(-0.34, 1.86, 1.25, 0, 1, Math.PI / 2), 28);
    b.cyl(0.5, 0.5, 0.14, 0, 0, 0, '#e8435a', M4(-0.34, 1.86, 1.27, 0, 1, Math.PI / 2), 28);
    // coin slot and price plate
    b.add(new RoundedBoxGeometry(0.5, 0.72, 0.12, 2, 0.05).translate(0.78, 1.98, 1.25), '#d8d3e2');
    b.box(0.06, 0.34, 0.04, 0.78, 2.02, 1.32, '#2a1a26');
    // chute
    b.add(new RoundedBoxGeometry(1.24, 0.72, 0.3, 3, 0.1).translate(0, 0.84, 1.18), '#5a2338');
    b.box(1.02, 0.5, 0.1, 0, 0.84, 1.31, '#1e0e18');
    b.box(1.2, 0.08, 0.66, 0, 0.56, 1.5, '#ffd257');
    b.box(0.08, 0.2, 0.6, -0.58, 0.66, 1.5, '#ffd257').box(0.08, 0.2, 0.6, 0.58, 0.66, 1.5, '#ffd257');
    // crown over the dome
    b.cyl(0.5, 0.86, 0.34, 0, 5.62, 0, red, undefined, 24);
    b.ball(0.24, 0, 5.92, 0, '#ffd257');
    b.cyl(1.32, 1.42, 0.2, 0, 3.05, 0, '#fff6f2', undefined, 32);
    const g = b.build();
    this.group.add(new THREE.Mesh(g, toon()), new THREE.Mesh(g, outline(0.02)));

    // crank
    const k = new Batch();
    k.cyl(0.3, 0.3, 0.16, 0, 0, 0, '#fff6f2', M4(0, 0, 0.06, 0, 1, Math.PI / 2), 24);
    k.add(new RoundedBoxGeometry(0.92, 0.24, 0.2, 3, 0.08).translate(0, 0, 0.2), '#fff6f2');
    k.ball(0.13, 0.36, 0, 0.34, '#ffd257').ball(0.13, -0.36, 0, 0.34, '#ffd257');
    const kg = k.build();
    this.crank.add(new THREE.Mesh(kg, toon()), new THREE.Mesh(kg, outline(0.016)));
    this.crank.position.set(-0.34, 1.86, 1.36);
    this.group.add(this.crank);

    // capsules inside
    const N = 74;
    this.dome = new THREE.InstancedMesh(new THREE.SphereGeometry(0.235, 18, 14), capsuleMat(), N);
    const col = [ '#ff5c8a', '#ffd23f', '#5ba8ff', '#8b6cff', '#ff7a3c', '#4cc38a'];
    let s = 11;
    const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const colors = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      // relaxed pile in a sphere of radius ~1.2 around (0, 4.25)
      const v = new THREE.Vector3(R() * 2 - 1, R() * 1.3 - 1, R() * 2 - 1);
      if (v.length() > 1) v.setLength(0.95 * Math.cbrt(R()));
      this.base.push(v.multiplyScalar(1.1));
      this.vel.push(new THREE.Vector3(R() * 6.3, R() * 6.3, R() * 6.3));
      new THREE.Color(col[Math.floor(R() * col.length)]).toArray(colors, i * 3);
    }
    for (let it = 0; it < 60; it++)
      for (let i = 0; i < N; i++) {
        this.base[i].y -= 0.012;
        for (let j = 0; j < N; j++) if (i !== j) {
          const d = this.base[i].clone().sub(this.base[j]);
          const l = d.length() || 0.001;
          if (l < 0.45) this.base[i].add(d.multiplyScalar(((0.45 - l) / l) * 0.5));
        }
        if (this.base[i].length() > 1.14) this.base[i].setLength(1.14);
      }
    this.dome.geometry.setAttribute('cap', new THREE.InstancedBufferAttribute(colors, 3));
    this.dome.frustumCulled = false;
    this.group.add(this.dome);

    // inner glow
    this.glowMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color('#ffd76a') }, uK: { value: 0 }, uT: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.); m.xy+=position.xy; gl_Position=projectionMatrix*m; }', fragmentShader: 'varying vec2 v; uniform vec3 uC; uniform float uK,uT; void main(){ float r=length(v); float a=atan(v.y,v.x); float ray=.55+.45*sin(a*9.+uT*1.7)*sin(a*5.-uT); float g=exp(-r*r*5.)+ray*smoothstep(1.,.1,r)*.5; gl_FragColor=vec4(uC*g*uK*1.15*smoothstep(1.,.7,r),1.); }' });
    this.glow = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), this.glowMat);
    this.glow.position.set(0, 4.25, 0);
    this.group.add(this.glow);

    // glass
    const glass = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: 'varying vec3 n,e; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); e=normalize(-m.xyz); gl_Position=projectionMatrix*m; }',
      fragmentShader: 'varying vec3 n,e; void main(){ vec3 nn=normalize(n); float f=pow(clamp(1.-abs(dot(nn,normalize(e))),0.,1.),2.6); float s1=smoothstep(.965,.985,dot(n,normalize(vec3(-.55,.6,.6)))); float s2=smoothstep(.985,.992,dot(n,normalize(vec3(.62,-.3,.72)))); float w=smoothstep(.02,.0,abs(n.x+.72+n.y*.12))*step(-.35,n.y)*step(n.y,.45); gl_FragColor=vec4(vec3(1.,.95,1.)*(f*.75+s1*1.1+s2*.6+w*.5), clamp(f*.55+s1+s2*.7+w*.5+.05,0.,1.)); }',
    });
    const sph = new THREE.Mesh(new THREE.SphereGeometry(1.46, 40, 28), glass);
    sph.position.set(0, 4.25, 0);
    this.group.add(sph);

    // name board with chasing bulbs
    const board = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.55), new THREE.MeshBasicMaterial({ map: canvasTex(880, 220, (c) => {
      c.fillStyle = '#5a2338'; c.fillRect(0, 0, 880, 220);
      c.fillStyle = '#ffd257'; c.font = '118px "Dela Gothic One", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Capsule Moon', 440, 118, 810);
    }) }));
    board.position.set(0, 6.55, 0.13);
    const bb = new Batch();
    bb.add(new RoundedBoxGeometry(2.6, 0.92, 0.2, 3, 0.09).translate(0, 6.55, 0), '#e8435a');
    bb.cyl(0.06, 0.06, 0.6, -0.4, 5.96, 0, '#5a2338').cyl(0.06, 0.06, 0.6, 0.4, 5.96, 0, '#5a2338');
    const bg = bb.build();
    this.group.add(board, new THREE.Mesh(bg, toon()), new THREE.Mesh(bg, outline(0.018)));
    this.bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.052, 10, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), this.bulbN);
    const m = new THREE.Matrix4();
    for (let i = 0; i < this.bulbN; i++) {
      const t = (i / this.bulbN) * 6.72;
      const W = 2.44, H = 0.76;
      let x: number, y: number;
      const per = 2 * (W + H);
      let d = (t / 6.72) * per;
      if (d < W) { x = -W / 2 + d; y = H / 2; } else if ((d -= W) < H) { x = W / 2; y = H / 2 - d; } else if ((d -= H) < W) { x = W / 2 - d; y = -H / 2; } else { d -= W; x = -W / 2; y = -H / 2 + d; }
      this.bulbs.setMatrixAt(i, m.makeTranslation(x, 6.55 + y, 0.14));
      this.bulbs.setColorAt(i, new THREE.Color(1, 1, 1));
    }
    this.group.add(this.bulbs);
    this.light = new THREE.PointLight('#ffb38a', 6, 13, 1.6);
    this.light.position.set(0, 3.2, 3);
    this.group.add(this.light);
    this.place(0);
  }
  private place(t: number) {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const j = this.jiggle;
    this.base.forEach((b, i) => {
      const v = this.vel[i];
      const p = b.clone();
      if (j > 0.001) {
        p.x += Math.sin(t * 13 + v.x * 9) * 0.24 * j;
        p.y += Math.abs(Math.sin(t * 11 + v.y * 9)) * 0.75 * j;
        p.z += Math.cos(t * 12 + v.z * 9) * 0.24 * j;
        if (p.length() > 1.18) p.setLength(1.18);
      }
      e.set(v.x + j * t * 3, v.y + j * t * 4, v.z);
      m.compose(p.add(new THREE.Vector3(0, 4.25, 0)), q.setFromEuler(e), new THREE.Vector3(1, 1, 1));
      this.dome.setMatrixAt(i, m);
    });
    this.dome.instanceMatrix.needsUpdate = true;
  }
  update(t: number, dt: number) {
    if (this.jiggle > 0.001) { this.place(t); this.jiggle *= Math.exp(-dt * 2.4); }
    this.glowMat.uniforms.uK.value += (this.hot - this.glowMat.uniforms.uK.value) * Math.min(1, dt * 5);
    this.glowMat.uniforms.uT.value = t;
    this.glowMat.uniforms.uC.value.copy(this.hotColor);
    const c = new THREE.Color();
    const sp = 6 + this.hot * 22;
    for (let i = 0; i < this.bulbN; i++) {
      const on = (Math.floor(t * sp) + i) % 4 === 0 ? 1 : 0.22;
      c.set('#ffcf6a').multiplyScalar(on * 3.4);
      this.bulbs.setColorAt(i, c);
    }
    this.bulbs.instanceColor!.needsUpdate = true;
    this.light.intensity = 6 + this.hot * 7;
  }
}

/** Two-tone capsule: coloured cup, milky lid, seam. */
export function capsuleMat(glow = 0) {
  return new THREE.ShaderMaterial({
    uniforms: { uGlow: { value: glow }, uG: { value: new THREE.Color('#fff') } },
    vertexShader: `attribute vec3 cap; varying vec3 vC,vN,vO,vE; void main(){ vC=cap; vO=normalize(position);
      #ifdef USE_INSTANCING
      mat4 im = instanceMatrix;
      #else
      mat4 im = mat4(1.0);
      #endif
      vec4 m=modelViewMatrix*im*vec4(position,1.); vN=normalize(normalMatrix*mat3(im)*normal); vE=normalize(-m.xyz); gl_Position=projectionMatrix*m; }`,
    fragmentShader: `varying vec3 vC,vN,vO,vE; uniform float uGlow; uniform vec3 uG;
      void main(){ vec3 n=normalize(vN); float l=dot(n,normalize(vec3(-.4,.8,.5)))*.5+.5; float st = l>.72?1.:l>.42?.82:.6; vec3 c = vO.y>0.?vec3(1.,.965,.95):vC; c*=st; c=mix(c,vC*.35,smoothstep(.1,.07,abs(vO.y))*.55); c+=smoothstep(.93,.96,dot(n,normalize(vec3(-.45,.65,.62))))*.8; float f=pow(clamp(1.-dot(n,normalize(vE)),0.,1.),3.); c+=vC*f*.8; c+=uG*uGlow*(smoothstep(.16,.0,abs(vO.y))*3.+f*1.5); gl_FragColor=vec4(c,1.); }`,
  });
}

export function makeMarket(): Market {
  const group = new THREE.Group();
  const solid = new Batch();
  const glow = new Batch();
  const cloth: THREE.Mesh[] = [];

  // roof edge, water tank, vents
  const stone = '#4a3a52';
  solid.box(19, 0.8, 0.4, 0, 0.4, -10.6, stone).box(19.2, 0.12, 0.6, 0, 0.85, -10.6, '#6d5672');
  for (const sx of [-1, 1]) for (const [z0, z1] of [[-10.8, 14.8], [18.4, 22.5]]) solid.box(0.4, 0.8, z1 - z0, sx * 9.4, 0.4, (z0 + z1) / 2, stone).box(0.6, 0.12, z1 - z0, sx * 9.4, 0.85, (z0 + z1) / 2, '#6d5672');
  for (const [x, z] of [[-7.6, -8.4], [7.4, -8.6]] as const) {
    for (const [a, c] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) solid.cyl(0.07, 0.07, 2.6, x + a, 1.3, z + c, '#3a2c40');
    solid.cyl(1.25, 1.25, 2.3, x, 3.7, z, x < 0 ? '#8a5a66' : '#6a6688', undefined, 20).cyl(0.1, 1.4, 0.7, x, 5.2, z, '#5a4256', undefined, 20);
    solid.cyl(1.28, 1.28, 0.1, x, 3.1, z, '#5a4256', undefined, 20).cyl(1.28, 1.28, 0.1, x, 4.3, z, '#5a4256', undefined, 20);
  }
  // antennas
  for (const [x, h] of [[-4.6, 5.2], [4.9, 4.4], [5.4, 6]] as const) {
    solid.cyl(0.035, 0.05, h, x, h / 2, -10, '#2e2234', undefined, 6);
    for (let i = 0; i < 4; i++) solid.box(1.3 - i * 0.22, 0.04, 0.04, x, h - 0.3 - i * 0.34, -10, '#2e2234');
    glow.ball(0.07, x, h + 0.05, -10, '#ff3a4a', undefined, 1, HOT, 8);
  }

  const lampPos: THREE.Vector3[] = [];
  const lampCol: string[] = [];
  STALLS.forEach((s, i) => {
    const left = i % 2 === 0;
    const row = Math.floor(i / 2);
    const x = left ? -5.6 : 5.6;
    const z = -4.4 + row * 4.5;
    const M = M4(x, 0, z, left ? Math.PI / 2 : -Math.PI / 2);
    const wood = '#8a5a48';
    solid.box(3.6, 1.05, 0.9, 0, 0.53, 0.9, s.body, M).box(3.8, 0.1, 1.1, 0, 1.1, 0.9, wood, M);
    for (let k = 0; k < 6; k++) solid.box(0.04, 0.9, 0.04, -1.6 + k * 0.64, 0.55, 1.36, s.a, M);
    for (const px of [-1.75, 1.75]) solid.box(0.12, 3.1, 0.12, px, 1.55, 1.2, wood, M).box(0.12, 3.5, 0.12, px, 1.75, -0.9, wood, M);
    solid.box(3.6, 2.4, 0.08, 0, 1.9, -0.95, s.body, M).box(3.4, 0.07, 0.5, 0, 1.75, -0.68, wood, M).box(3.4, 0.07, 0.5, 0, 2.4, -0.68, wood, M);
    let r = i * 31 + 5;
    const R = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < 13; k++) {
      const c = s.goods[Math.floor(R() * s.goods.length)];
      const gx = -1.5 + (k / 12) * 3;
      if (R() > 0.45) solid.ball(0.1 + R() * 0.07, gx, 1.28, 0.7 + R() * 0.5, c, M, 1, 1, 10);
      else solid.cyl(0.08, 0.1, 0.24 + R() * 0.2, gx, 1.28, 0.7 + R() * 0.5, c, M, 10);
      solid.box(0.16, 0.2 + R() * 0.2, 0.16, gx, 1.9, -0.66, s.goods[Math.floor(R() * 3)], M);
      if (R() > 0.3) solid.ball(0.09, gx, 2.53, -0.66, s.goods[Math.floor(R() * 3)], M, 1, 1, 8);
    }
    const aw = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 2.5, 12, 6), new THREE.MeshBasicMaterial({ map: awning(s.a, s.b), alphaTest: 0.5, side: THREE.DoubleSide, color: '#d9c0cf' }));
    const p = aw.geometry.attributes.position;
    for (let v = 0; v < p.count; v++) { const ty = 0.5 - p.getY(v) / 2.5; p.setZ(v, Math.sin(p.getX(v) * 2.1 + i) * 0.05 * ty + (ty > 0.8 ? -(ty - 0.8) * 1.4 : 0)); }
    aw.applyMatrix4(new THREE.Matrix4().multiplyMatrices(M, M4(0, 3.18, 0.78, 0, 1, -1.13)));
    cloth.push(aw);
    group.add(aw);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.56), new THREE.MeshBasicMaterial({ map: sign(s.name, '#fff6f2', s.a === '#ff7fa4' ? '#d8436a' : s.a) }));
    sg.applyMatrix4(new THREE.Matrix4().multiplyMatrices(M, M4(0, 3.95, 0.35)));
    group.add(sg);
    solid.box(2.42, 0.68, 0.08, 0, 3.95, 0.3, s.a, M);
    for (const lx of [-1.5, 1.5]) {
      const v = new THREE.Vector3(lx, 2.45, 1.75).applyMatrix4(M);
      lampPos.push(v);
      lampCol.push(s.lamp);
    }
  });

  // paper lanterns on the stalls and across the lane
  const lamp = (v: THREE.Vector3, c: string, r = 0.25) => {
    glow.ball(r, v.x, v.y, v.z, c, undefined, 1.15, 1.35, 18);
    solid.cyl(r * 0.5, r * 0.5, 0.07, v.x, v.y + r * 1.14, v.z, '#2d1826', undefined, 10).cyl(r * 0.5, r * 0.5, 0.07, v.x, v.y - r * 1.14, v.z, '#2d1826', undefined, 10);
  };
  lampPos.forEach((v, i) => lamp(v, lampCol[i]));
  const wire: number[] = [];
  const bulbs: THREE.Vector3[] = [];
  const palette = ['#ff7a5c', '#ffd27a', '#ff9ab8', '#ffb84c', '#ff6a78'];
  for (let k = 0; k < 7; k++) {
    const z = -6.4 + k * 3.1;
    const y = 5.6 + (k % 2) * 0.5;
    let prev: THREE.Vector3 | null = null;
    const N = 18;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const v = new THREE.Vector3(-6.9 + 13.8 * t, y - Math.sin(t * Math.PI) * 1.1, z + Math.sin(t * 3 + k) * 0.35);
      if (prev) wire.push(prev.x, prev.y, prev.z, v.x, v.y, v.z);
      prev = v;
      if (i > 0 && i < N) {
        if (i % 4 === 2) { const q = v.clone(); q.y -= 0.42; lamp(q, palette[(i + k) % 5], 0.27); } else bulbs.push(v.clone().add(new THREE.Vector3(0, -0.07, 0)));
      }
    }
    for (const x of [-6.9, 6.9]) solid.cyl(0.06, 0.08, y, x, y / 2, z, '#3a2432', undefined, 8);
  }
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
  group.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#1f1420' })));
  const bi = new THREE.InstancedMesh(new THREE.SphereGeometry(0.065, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffdf9a').multiplyScalar(2.6), toneMapped: false }), bulbs.length);
  const m = new THREE.Matrix4();
  bulbs.forEach((v, i) => bi.setMatrixAt(i, m.makeTranslation(v.x, v.y, v.z)));
  group.add(bi);

  const sG = solid.build();
  const gG = glow.build();
  const sM = new THREE.Mesh(sG, toon());
  const oM = new THREE.Mesh(sG, outline(0.017));
  const gM = new THREE.Mesh(gG, glowMat());
  group.add(sM, oM, gM);

  const machine = new Machine();
  machine.group.position.set(0, 0, -6);
  group.add(machine.group);

  // wet rooftop: a mirrored copy of the lit things under a translucent floor
  const mir = new THREE.Group();
  mir.scale.y = -1;
  mir.add(new THREE.Mesh(gG, gM.material), new THREE.Mesh(sG, new THREE.MeshBasicMaterial({ vertexColors: true, color: '#5a4a62' })));
  const b2 = new THREE.InstancedMesh(bi.geometry, bi.material, bulbs.length);
  b2.instanceMatrix = bi.instanceMatrix;
  mir.add(b2);
  for (const a of cloth) { const c = new THREE.Mesh(a.geometry, new THREE.MeshBasicMaterial({ map: (a.material as THREE.MeshBasicMaterial).map, alphaTest: 0.5, side: THREE.DoubleSide, color: '#8a7088' })); c.matrixAutoUpdate = false; c.matrix.copy(a.matrix); mir.add(c); }
  group.add(mir);
  group.add(well(19, 34, 0, 5.5), wetFloor(19, 34, 0, 5.5));

  // light pools
  const pools = lampPos.map((v, i) => [v.x * 0.86, v.z, lampCol[i], 3.4] as const);
  group.add(lightPools([...pools, [0, -3.4, '#c47a5a', 6]]));
  const hemi = new THREE.HemisphereLight('#7a6cc0', '#5a2c40', 1.15);
  const key = new THREE.DirectionalLight('#ffd0c4', 1.25);
  key.position.set(-3, 9, 8);
  const l1 = new THREE.PointLight('#ff9a6a', 16, 14, 1.5);
  l1.position.set(0, 4.2, 3);
  group.add(hemi, key, l1);

  return {
    group, machine,
    update(t, dt) {
      machine.update(t, dt);
      l1.intensity = 16 + Math.sin(t * 7) * 0.8 + Math.sin(t * 3.1);
    },
  };
}

/** Dark well under the wet floor, so reflections sit on sky colour and not on the city below. */
function well(w: number, d: number, x: number, z: number) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 9, d), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying float y; void main(){ y=position.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float y; void main(){ float k=clamp((4.5-y)/9.,0.,1.); gl_FragColor=vec4(mix(vec3(.30,.07,.15),vec3(.035,.014,.07),smoothstep(.0,.7,k)),1.); }' }));
  m.position.set(x, -4.5, z);
  return m;
}
export function wetFloor(w: number, d: number, x: number, z: number, tint = '#2c2036') {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { uC: { value: new THREE.Color(tint) } },
    vertexShader: 'varying vec3 w; varying float dep; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; vec4 m=viewMatrix*p; dep=-m.z; gl_Position=projectionMatrix*m; }',
    fragmentShader: `varying vec3 w; varying float dep; uniform vec3 uC;
      float h(vec2 p){ p=fract(p*vec2(234.34,435.345)); p+=dot(p,p+34.23); return fract(p.x*p.y); }
      float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec2 q=w.xz/vec2(1.5,1.5); q.x+=.5*mod(floor(q.y),2.); vec2 f=fract(q); vec2 id=floor(q); float g=smoothstep(.0,.03,f.x)*smoothstep(1.,.97,f.x)*smoothstep(.0,.03,f.y)*smoothstep(1.,.97,f.y); vec3 c=uC*(.8+.45*h(id)); c*=mix(.5,1.,g); float pud=vn(w.xz*.55)+.5*vn(w.xz*1.4); float wet=smoothstep(.62,.95,pud); vec3 V=normalize(cameraPosition-w); float fr=pow(clamp(1.-V.y,0.,1.),3.); float a=mix(.97,.72,wet); a=mix(a,a*.72,fr); gl_FragColor=vec4(c,a); }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, 0, z);
  m.renderOrder = 1;
  return m;
}
export function lightPools(p: readonly (readonly [number, number, string, number])[]) {
  const g = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: canvasTex(128, 128, (c) => { const q = c.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,.55)'); q.addColorStop(0.5, 'rgba(255,255,255,.16)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = '#000'; c.fillRect(0, 0, 128, 128); c.fillStyle = q; c.fillRect(0, 0, 128, 128); }) }), p.length);
  const m = new THREE.Matrix4();
  p.forEach(([x, z, c, s], i) => { m.makeScale(s, 1, s); m.setPosition(x, 0.02 + i * 0.0006, z); g.setMatrixAt(i, m); g.setColorAt(i, new THREE.Color(c)); });
  g.renderOrder = 2;
  return g;
}

/** Battle rooftop. */
export function makeArena() {
  const group = new THREE.Group();
  const b = new Batch();
  const gl = new Batch();
  const st = '#51405c';
  b.box(26, 1, 0.5, 0, 0.5, -5.6, st).box(26.2, 0.14, 0.72, 0, 1.06, -5.6, '#77607e');
  for (let i = 0; i < 27; i++) b.box(0.06, 1.1, 0.06, -13 + i, 1.65, -5.6, '#33263a');
  b.box(26, 0.08, 0.08, 0, 2.2, -5.6, '#33263a');
  // stairwell hut + neon
  b.box(4.2, 3.4, 2.4, -9.6, 1.7, -3.8, '#6a4a5e').box(4.5, 0.2, 2.8, -9.6, 3.5, -3.8, '#8a6474').box(1.2, 2.2, 0.1, -9.2, 1.1, -2.56, '#3a2836');
  // tank
  for (const [a, c] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) b.cyl(0.08, 0.08, 2.8, 9.4 + a, 1.4, -3.9 + c, '#33263a');
  b.cyl(1.5, 1.5, 2.6, 9.4, 4, -3.9, '#7a5f8c', undefined, 22).cyl(0.1, 1.7, 0.8, 9.4, 5.7, -3.9, '#5a4468', undefined, 22);
  for (const [x, w] of [[-4.9, 1.6], [4.9, 1.9], [2.4, 1.2]] as const) b.box(w, 0.9, 1, x, 0.45, -4.4, '#8d8199').box(w * 0.8, 0.6, 0.06, x, 0.48, -3.88, '#3c3346');
  // crates of lanterns
  for (const x of [-12, -6.4, 0, 6.4, 12]) { b.cyl(0.06, 0.08, 4.4, x, 2.2, -5.1, '#33263a', undefined, 8); }
  const bulbs: [number, number, number][] = [];
  for (let k = 0; k < 4; k++) for (let i = 1; i < 12; i++) { const t = i / 12; const x = -12 + k * 6.2 + t * 6; const y = 4.4 - Math.sin(t * Math.PI) * 0.8; if (i % 3 === 0) gl.ball(0.24, x, y - 0.3, -5.1, ['#ff7a5c', '#ffd27a', '#ff9ab8'][(i / 3 + k) % 3], undefined, 1.15, 1.8, 12); else bulbs.push([x, y, -5.1]); }
  for (const [x, y, z] of bulbs) gl.ball(0.05, x, y, z, '#ffdf9a', undefined, 1, 2.6, 6);
  const bg = b.build();
  const gg = gl.build();
  const gm = glowMat();
  group.add(new THREE.Mesh(bg, toon()), new THREE.Mesh(bg, outline(0.02)), new THREE.Mesh(gg, gm));
  const mir = new THREE.Group();
  mir.scale.y = -1;
  mir.add(new THREE.Mesh(gg, gm), new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ vertexColors: true, color: '#5a4a62' })));
  group.add(mir, well(34, 17, 0, 2.6), wetFloor(34, 17, 0, 2.6, '#34263f'));
  group.add(lightPools([[-4, 0.4, '#ff9ab8', 9], [4, 0.2, '#8f7ae0', 9], [0, -4, '#ffb38a', 10]]));
  const hemi = new THREE.HemisphereLight('#8676cc', '#5a2c40', 1.25);
  const key = new THREE.DirectionalLight('#ffd0c4', 1.3);
  key.position.set(-3, 9, 8);
  group.add(hemi, key);
  return group;
}
