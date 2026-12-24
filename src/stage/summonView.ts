import * as THREE from 'three';
import { capsuleMat } from './market';
import type { Stage } from './stage';
import { ease } from './stage';
import { sound } from '../audio/engine';
import type { Rarity } from '../game/types';

const COL: Record<Rarity, { main: string; pop: string[] }> = {
  3: { main: '#5ba8ff', pop: ['#5ba8ff', '#c8e8ff', '#ffffff'] },
  4: { main: '#ff5c8a', pop: ['#ff5c8a', '#ffc2d3', '#ffffff'] },
  5: { main: '#ffc23a', pop: ['#ffd23f', '#ff7fb0', '#8fd0ff', '#c8f04a', '#ffffff'] },
};
export class SummonView {
  angle = 0;
  private vel = 0;
  private lastTick = 0;
  cap: THREE.Group;
  private halves: THREE.Mesh[] = [];
  private mat: THREE.ShaderMaterial;
  private beam: THREE.Mesh;
  active = false;
  constructor(private s: Stage) {
    this.cap = new THREE.Group();
    this.mat = capsuleMat();
    for (const top of [true, false]) {
      const g = new THREE.SphereGeometry(0.42, 40, 18, 0, Math.PI * 2, top ? 0 : Math.PI / 2, Math.PI / 2);
      const n = g.attributes.position.count;
      g.setAttribute('cap', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      const m = new THREE.Mesh(g, this.mat);
      this.halves.push(m);
      this.cap.add(m);
    }
    this.cap.visible = false;
    this.beam = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 }, uT: { value: 0 }, uC: { value: new THREE.Color() }, uRain: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.); m.xy+=position.xy; gl_Position=projectionMatrix*m; }', fragmentShader: 'varying vec2 v; uniform float uK,uT,uRain; uniform vec3 uC; void main(){ float r=length(v); float a=atan(v.y,v.x); float ray=pow(.5+.5*sin(a*7.+uT*.9),3.)+pow(.5+.5*sin(a*11.-uT*1.4+1.),4.)*.8; vec3 rb=.55+.45*cos(vec3(0.,2.1,4.2)+a*2.+uT*2.-r*5.); vec3 c=mix(uC,rb*1.5,uRain); float g=exp(-r*r*9.)*2.2+ray*smoothstep(1.,.0,r)*.9; gl_FragColor=vec4(c*g*uK,1.); }' }));
    this.beam.renderOrder = 30;
    this.beam.visible = false;
    s.scene.add(this.cap, this.beam);
  }
  private paint(r: Rarity) {
    const c = new THREE.Color(COL[r].main);
    for (const h of this.halves) { const a = h.geometry.attributes.cap as THREE.BufferAttribute; for (let i = 0; i < a.count; i++) a.setXYZ(i, c.r, c.g, c.b); a.needsUpdate = true; }
    this.mat.uniforms.uG.value.copy(c);
  }
  get m() { return this.s.market.machine; }
  begin() { this.angle = 0; this.vel = 0; this.lastTick = 0; this.active = true; this.cap.visible = false; this.beam.visible = false; this.m.crank.rotation.z = 0; }
  /** Add rotation from the player's drag. Returns progress 0..1 (one full turn). */
  turn(d: number) {
    if (!this.active) return 0;
    this.angle = Math.min(Math.PI * 2, this.angle + Math.max(0, d));
    const k = Math.floor(this.angle / (Math.PI / 9));
    if (k !== this.lastTick) { this.lastTick = k; sound.tick(this.angle / 6.3); this.m.jiggle = Math.min(1, this.m.jiggle + 0.35); this.s.shake(0.03); }
    return this.angle / (Math.PI * 2);
  }
  /** Machine lights up in the colour of the best capsule. */
  async charge(best: Rarity) {
    this.active = false;
    sound.clunk();
    this.s.shake(0.35);
    this.m.jiggle = 1;
    this.m.hotColor.set(COL[best].main);
    this.s.shot('dome', 0.8);
    await this.s.wait(0.35);
    sound.charge(best);
    this.m.hot = best === 5 ? 1.5 : best === 4 ? 0.9 : 0.45;
    let t = 0;
    this.s.run((dt) => { t += dt; if (t < 1.2) this.m.jiggle = 1; if (best === 5) this.m.hotColor.setHSL((t * 0.7) % 1, 0.9, 0.62); return t > 1.6; });
    if (best === 5) { this.s.sky.moon.uniforms.uPulse.value = 1; this.s.shake(0.2); }
    await this.s.wait(1.2);
  }
  /** One capsule rolls out and comes to rest in front of the camera. */
  async drop(best: Rarity) {
    this.paint(best);
    const C = this.cap;
    this.halves.forEach((h) => { h.position.set(0, 0, 0); h.rotation.set(0, 0, 0); });
    this.mat.uniforms.uGlow.value = 0;
    this.s.shot('chute', 0.5, ease.out);
    await this.s.wait(0.32);
    this.m.hot = 0.2;
    C.visible = true;
    C.scale.setScalar(1);
    const a = new THREE.Vector3(0, 0.95, -4.7);
    const e = new THREE.Vector3(0.04, 0.42, -3.75);
    sound.clunk();
    let bn = 0;
    await this.s.tween(1.05, (k) => {
      C.position.lerpVectors(a, e, k);
      const h = Math.abs(Math.cos(k * Math.PI * 2.5)) * 0.62 * Math.pow(1 - k, 1.4);
      C.position.y = 0.42 + h;
      C.rotation.set(k * 9.4, 0, 0.25 - k * 0.25);
      const q = Math.floor(k * 2.5 + 0.5);
      if (q > bn) { bn = q; sound.bounce(1 - k * 0.6); }
    }, ease.lin);
    C.rotation.set(0, 0, 0);
    await this.s.wait(0.25);
  }
  /** Shiver, leak light, split. */
  async open(best: Rarity) {
    const C = this.cap;
    const M = this.beam.material as THREE.ShaderMaterial;
    this.beam.visible = true;
    this.beam.position.copy(C.position);
    M.uniforms.uC.value.set(COL[best].main);
    M.uniforms.uRain.value = best === 5 ? 1 : 0;
    const p = C.position.clone();
    const n = best === 3 ? 1 : best === 4 ? 2 : 3;
    for (let i = 0; i < n; i++) {
      sound.bounce(0.7);
      await this.s.tween(0.3, (k) => { C.rotation.z = Math.sin(k * 20) * 0.22 * (1 - k); C.position.y = p.y + Math.sin(k * Math.PI) * 0.12; }, ease.lin);
      this.mat.uniforms.uGlow.value = (i + 1) / n;
      M.uniforms.uK.value = ((i + 1) / n) * 0.35;
      this.s.fx.emit(C.position, { n: 14, color: COL[best].pop, speed: 2.4, size: 0.1, life: 0.6, g: -2, shape: 1, hot: 2 });
      await this.s.wait(0.16);
    }
    sound.burst(best);
    this.s.flash(1, best === 5 ? '#fff6d8' : best === 4 ? '#ffe4ec' : '#e8f4ff');
    this.s.shake(0.5);
    this.s.fx.emit(C.position, { n: best === 5 ? 160 : 70, color: COL[best].pop, speed: 6, size: 0.17, life: 1.3, g: -2.6, drag: 1.6, shape: 1, hot: 2.2 });
    void this.s.tween(0.5, (k) => {
      this.halves[0].position.set(-0.25 * k, 1.5 * k, 0.1 * k); this.halves[0].rotation.z = 1.2 * k;
      this.halves[1].position.set(0.2 * k, -0.5 * k, 0); this.halves[1].rotation.z = -0.6 * k;
      M.uniforms.uK.value = 0.35 + 0.6 * Math.sin(k * Math.PI * 0.6);
    });
    await this.s.wait(0.5);
  }
  end() {
    this.cap.visible = false; this.beam.visible = false; this.active = false;
    this.m.hot = 0; this.m.hotColor.set('#ffd76a');
    this.s.sky.moon.uniforms.uPulse.value = 0;
  }
  update(t: number, dt: number) {
    (this.beam.material as THREE.ShaderMaterial).uniforms.uT.value = t;
    const c = this.m.crank.rotation;
    c.z += (-this.angle - c.z) * Math.min(1, dt * 22);
    void this.vel;
  }
}
