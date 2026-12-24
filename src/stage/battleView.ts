import * as THREE from 'three';
import { Sprite } from './sprite';
import type { Stage } from './stage';
import { ease } from './stage';
import type { Battle, Ev, Unit } from '../game/engine';
import { FLAVOURS } from '../game/keepers';
import type { Flavour } from '../game/types';
import { sound } from '../audio/engine';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const PAL: Record<Flavour, { c: string[]; shape: number }> = {
  spicy: { c: ['#ff5a2c', '#ffb23c', '#fff0b0'], shape: 0 }, sour: { c: ['#c8f04a', '#7ad03a', '#ffffc0'], shape: 1 }, sweet: { c: ['#ff7fb0', '#ffd0e2', '#ffffff'], shape: 2 }, salty: { c: ['#5ba8ff', '#c8e8ff', '#ffffff'], shape: 3 }, bitter: { c: ['#9a7bff', '#d8c6ff', '#ffe08a'], shape: 1 },
};
export interface Pop { kind: 'dmg' | 'crit' | 'heal' | 'shield' | 'text' | 'good' | 'bad' | 'mix' | 'crack'; text: string; x: number; y: number; color?: string }

export class BattleView {
  sprites = new Map<string, Sprite>();
  focus: { p: THREE.Vector3; l: THREE.Vector3; k: number } | null = null;
  pop: (p: Pop) => void = () => {};
  sync: () => void = () => {};
  private slashes: { m: THREE.Mesh; t: number; d: number }[] = [];
  private ring: THREE.Mesh;
  private pick: THREE.Mesh;
  private sel: string | null = null;
  private turn: string | null = null;
  constructor(private s: Stage) {
    const mk = (c: string) => new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color(c) }, uT: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform vec3 uC; uniform float uT; void main(){ float r=length(v); float a=atan(v.y,v.x); float d=smoothstep(.04,.0,abs(r-.8))*(.4+.6*step(.0,sin(a*8.+uT*2.)))+smoothstep(.03,.0,abs(r-.66))*.6+smoothstep(.8,.2,r)*.16; gl_FragColor=vec4(uC*d*1.7,1.); }' }));
    this.ring = mk('#ffd76a'); this.pick = mk('#ff5a6e');
    this.ring.renderOrder = this.pick.renderOrder = 5;
    this.ring.visible = this.pick.visible = false;
    s.scene.add(this.ring, this.pick);
  }
  private place(u: Unit, n: number) {
    const tall = this.s.W / this.s.H < 1;
    if (u.side === 'ally') return tall ? V([-1.05, 1.05, -2.45, 2.45][u.slot], 0, [3.1, 3.1, 2.3, 2.3][u.slot]) : V([-1.5, -2.95, -4.15, -6.05][u.slot], 0, [0.75, -0.8, 0.95, -0.5][u.slot]);
    if (u.size > 2) return tall ? V(0.3, 0.1, -2.2) : V(3.7, 0.12, -1.1);
    if (tall) return n === 1 ? V(0, 0, -1.2) : n === 2 ? V([-1.4, 1.4][u.slot], 0, -1.2) : V([0, -2.2, 2.2][u.slot], 0, [-0.5, -1.8, -1.8][u.slot]);
    return n === 1 ? V(3.6, 0, 0.3) : V(n === 2 ? [2.5, 4.7][u.slot] : [2, 3.85, 5.6][u.slot], 0, [0.9, -0.7, 1][u.slot]);
  }
  layout() {
    if (!this.b) return;
    const n = this.b.units.filter((u) => u.side === 'foe').length;
    for (const u of this.b.units) { const p = this.sprites.get(u.uid); if (p) { p.home.copy(this.place(u, n)); p.group.position.copy(p.home); } }
  }
  private b: Battle | null = null;
  async load(b: Battle) {
    this.clear();
    this.b = b;
    await this.fill(b);
  }
  private async fill(b: Battle, drop = false) {
    const n = b.units.filter((u) => u.side === 'foe').length;
    await Promise.all(b.units.map(async (u) => {
      if (this.sprites.has(u.uid) || u.hp <= 0) return;
      const sp = u.side === 'ally' ? await Sprite.ally(u.key) : await Sprite.enemy(u.art, u.size);
      sp.home.copy(this.place(u, n));
      sp.group.position.copy(sp.home);
      this.sprites.set(u.uid, sp);
      this.s.scene.add(sp.group);
      if (drop) { sp.gone = 1; void this.s.tween(0.7, (k) => (sp.gone = 1 - k)); }
    }));
  }
  clear() {
    this.sprites.forEach((x) => x.dispose());
    this.sprites.clear();
    this.b = null; this.focus = null; this.ring.visible = this.pick.visible = false;
    this.sel = this.turn = null;
  }
  mark(turn: string | null, sel: string | null) { this.turn = turn; this.sel = sel; }
  at(uid: string, k = 0.52) { const sp = this.sprites.get(uid); return sp ? this.s.project(sp.center(k)) : { x: -999, y: -999 }; }
  /** Nearest unit to a tap. */
  hit(x: number, y: number, side: 'ally' | 'foe') {
    let best: string | null = null; let bd = 1e9;
    for (const u of this.b?.units ?? []) {
      if (u.side !== side || u.hp <= 0) continue;
      const sp = this.sprites.get(u.uid); if (!sp) continue;
      const c = this.s.project(sp.center()); const top = this.s.project(sp.center(1));
      const r = Math.max(46, (c.y - top.y) * 1.15); const d = Math.hypot(c.x - x, (c.y - y) * 0.85);
      if (d < r && d < bd) { bd = d; best = u.uid; }
    }
    return best;
  }
  update(t: number, dt: number) {
    for (const [, x] of this.sprites) x.update(t, dt, this.s.cam);
    const put = (m: THREE.Mesh, id: string | null) => { const sp = id ? this.sprites.get(id) : null; m.visible = !!sp && !!this.b; if (sp) { m.position.set(sp.group.position.x, 0.05, sp.group.position.z); m.scale.setScalar(Math.max(0.8, sp.width * 0.42)); } (m.material as THREE.ShaderMaterial).uniforms.uT.value = t; };
    put(this.ring, this.turn); put(this.pick, this.sel);
    this.slashes = this.slashes.filter((x) => { x.t += dt; const k = x.t / x.d; (x.m.material as THREE.ShaderMaterial).uniforms.uK.value = k; if (k >= 1) { x.m.removeFromParent(); x.m.geometry.dispose(); (x.m.material as THREE.Material).dispose(); return false; } return true; });
  }
  private slash(p: THREE.Vector3, c: string, size = 3, rot = Math.random() * 1.4 - 0.7, d = 0.28) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color(c) }, uK: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform vec3 uC; uniform float uK; void main(){ vec2 p=v+vec2(0.,.75); float r=length(p); float a=atan(p.x,p.y); float s=smoothstep(.0,.2,a+1.1)*smoothstep(1.1,.2,a); float head=mix(-1.2,1.3,min(1.,uK*1.9)); float tr=smoothstep(head-1.3,head,a)*step(a,head); float w=.13*s*(1.-uK); float d=smoothstep(w,w*.2,abs(r-1.05)); float core=smoothstep(w*.45,.0,abs(r-1.05)); gl_FragColor=vec4((uC*d*2.4+vec3(core)*2.2)*tr*(1.-uK*uK),1.); }' }));
    m.position.copy(p); m.position.z += 0.8; m.quaternion.copy(this.s.cam.quaternion); m.rotateZ(rot); m.renderOrder = 40;
    this.s.scene.add(m);
    this.slashes.push({ m, t: 0, d });
  }
  private burst(p: THREE.Vector3, f: Flavour, k = 1) {
    const q = PAL[f];
    this.s.fx.emit(p, { n: Math.round(16 * k), color: q.c, speed: 5 * Math.sqrt(k), size: 0.26, life: 0.55, g: f === 'spicy' ? 2 : -5, drag: 3, shape: q.shape, hot: 1.9 });
    this.s.fx.emit(p, { n: Math.round(7 * k), color: '#fff6e0', speed: 8, size: 0.14, life: 0.3, drag: 4, hot: 2.4 });
  }
  private async lunge(a: Sprite, to: THREE.Vector3, dur: number) {
    const from = a.group.position.clone();
    await this.s.tween(dur, (k) => { a.group.position.lerpVectors(from, to, k); a.group.position.y = Math.sin(k * Math.PI) * 0.75; a.mat.uniforms.uLean.value = (to.x > from.x ? 0.3 : -0.3) * Math.sin(k * Math.PI); }, ease.inOut);
  }
  /** Move the camera in on a unit for an ultimate. */
  async zoom(uid: string, on: boolean) {
    this.sprites.forEach((x, k) => { x.group.visible = !on || k === uid; });
    if (!on) { const f = this.focus; if (!f) return; const k0 = f.k; await this.s.tween(0.4, (k) => (f.k = k0 * (1 - k))); this.focus = null; return; }
    const sp = this.sprites.get(uid); if (!sp) return;
    const c = sp.center(0.6);
    this.focus = { p: V(c.x + 0.5, c.y + 0.1, c.z + 4.4), l: c, k: 0 };
    await this.s.tween(0.35, (k) => { if (this.focus) this.focus.k = k * 0.85; });
  }

  /** Play back a list of rule events. */
  async play(ev: Ev[], b: Battle) {
    const S = this.s;
    let actor: Sprite | null = null;
    let act: Extract<Ev, { e: 'act' }> | null = null;
    let struck = 0;
    let away = false;
    const name = (uid: string) => this.sprites.get(uid);
    for (let i = 0; i < ev.length; i++) {
      const e = ev[i];
      switch (e.e) {
        case 'act': {
          act = e; actor = name(e.uid) ?? null; struck = 0;
          if (!actor) break;
          const u = b.by(e.uid);
          const dmg = ev.some((x) => x.e === 'hit' && x.from === e.uid);
          if (u.side === 'ally') actor.mood(e.kind === 'ult' ? 'angry' : dmg ? 'angry' : 'joy', 1.1);
          if (dmg && e.targets.length) {
            const foes = e.targets.filter((t) => (t[0] === 'a') !== (e.uid[0] === 'a'));
            const mid = foes.reduce((v, t) => v.add(name(t)?.group.position ?? V(0, 0, 0)), V(0, 0, 0)).divideScalar(Math.max(1, foes.length));
            const dir = u.side === 'ally' ? 1 : -1;
            const tall = S.W / S.H < 1;
            if (u.size > 2) { const y0 = actor.group.position.clone(); await S.tween(0.28, (k) => actor!.group.position.copy(y0).add(V(0.7 * k, 0.4 * k, 0))); void S.tween(0.2, (k) => actor!.group.position.copy(y0).add(V(0.7 - 1.8 * k, 0.4 - 0.4 * k, 0))); away = true; }
            else if (foes.length > 1 || e.kind === 'ult') { const p = tall ? V(0, 0, u.side === 'ally' ? 1.4 : 0.6) : V(-0.6 * dir, 0, 0.6); await this.lunge(actor, p, 0.3); away = true; }
            else { const p = tall ? mid.clone().add(V(0, 0, u.side === 'ally' ? 1.4 : -1.1)) : mid.clone().add(V(-1.75 * dir, 0, 0.15)); await this.lunge(actor, p, 0.27); away = true; }
            sound.swing();
          } else {
            const y = actor.group.position.y; const a = actor;
            void S.tween(0.45, (k) => { a.group.position.y = y + Math.sin(k * Math.PI) * 0.8; });
            this.burst(actor.center(), e.flavour, 1.4);
            await S.wait(0.25);
          }
          break;
        }
        case 'hit': {
          const t = name(e.uid); if (!t) break;
          const c = t.center();
          const col = FLAVOURS[e.flavour].color;
          const heavy = act?.kind === 'ult' || e.crit;
          if (act?.kind === 'foe') { this.slash(c, '#c9a0ff', 2.6); } else this.slash(c, col, act?.kind === 'ult' ? 4.6 : 3.1);
          this.burst(c, e.flavour, heavy ? 2.4 : 1);
          t.hurt(e.crit ? '#fff0a0' : '#fff4e6');
          if (e.crit) sound.crit(); else sound.hit(heavy);
          S.shake(heavy ? 0.42 : 0.16);
          const p = this.at(e.uid, 0.72);
          this.pop({ kind: e.crit ? 'crit' : 'dmg', text: `${e.n}`, x: p.x + (Math.random() - 0.5) * 50, y: p.y + (Math.random() - 0.5) * 26, color: act?.kind === 'foe' ? '#ff8f8f' : e.edge > 1 ? '#ffe08a' : e.edge < 1 ? '#cfc4d6' : '#ffffff' });
          this.sync();
          struck++;
          const nx = ev[i + 1];
          await S.wait(nx?.e === 'hit' ? (nx.uid === e.uid ? 0.13 : 0.05) : 0.1);
          break;
        }
        case 'dot': { const t = name(e.uid); if (!t) break; t.hurt('#ffb070'); S.fx.emit(t.center(0.3), { n: 14, color: ['#ff7a3c', '#ffcf5c'], speed: 1.4, up: 2, size: 0.24, life: 0.7, g: 2 }); const p = this.at(e.uid, 0.7); this.pop({ kind: 'dmg', text: `${e.n}`, x: p.x, y: p.y, color: '#ffa869' }); sound.hit(); this.sync(); await S.wait(0.28); break; }
        case 'heal': { if (e.n <= 0) break; const t = name(e.uid); if (!t) break; S.fx.emit(t.center(0.2), { n: 14, color: ['#9cf0b0', '#fff', '#ffd0e2'], speed: 1.2, up: 2.2, size: 0.2, life: 0.9, g: 0.4, shape: 1 }); t.mood('joy', 0.8); const p = this.at(e.uid, 0.7); this.pop({ kind: 'heal', text: `+${e.n}`, x: p.x, y: p.y }); if (ev[i - 1]?.e !== 'heal') sound.heal(); this.sync(); await S.wait(0.07); break; }
        case 'shield': { const t = name(e.uid); if (!t) break; S.fx.emit(t.center(), { n: 18, color: ['#8fd0ff', '#fff'], speed: 2.6, size: 0.24, life: 0.6, g: 0, drag: 4, shape: 3 }); if (ev[i - 1]?.e !== 'shield') sound.shield(); this.sync(); await S.wait(0.06); break; }
        case 'status': { const p = this.at(e.uid, 0.9); this.pop({ kind: e.good ? 'good' : 'bad', text: e.name, x: p.x, y: p.y }); await S.wait(0.05); break; }
        case 'crack': { const t = name(e.uid); if (!t) break; const c = t.center(); S.fx.emit(c, { n: 44, color: ['#ffffff', '#ffe9a0', '#ffc2d0'], speed: 8, size: 0.28, life: 0.9, g: -9, drag: 1, shape: 1, hot: 2.2 }); S.flash(0.34); S.shake(0.5); sound.crack(); const p = this.at(e.uid, 0.55); this.pop({ kind: 'crack', text: 'Shell cracked', x: p.x, y: p.y }); this.sync(); await S.wait(0.42); break; }
        case 'mix': { const p = this.at(e.uid, 1); this.pop({ kind: 'mix', text: e.name, x: p.x, y: p.y }); const t = name(e.uid); if (t) S.fx.emit(t.center(), { n: 26, color: ['#ff7fb0', '#ffe08a', '#8fd0ff', '#c8f04a'], speed: 5, size: 0.24, life: 0.7, drag: 2.4 }); sound.mix(); await S.wait(0.3); break; }
        case 'charge': { const t = name(e.uid); if (!t) break; S.fx.emit(t.center(), { n: 60, color: ['#9a7bff', '#ff5a8a'], speed: 4, size: 0.4, life: 1.1, g: 0 }); S.shake(0.4); const p = this.at(e.uid, 0.9); this.pop({ kind: 'bad', text: 'Breathing in', x: p.x, y: p.y }); sound.charge(3); await S.wait(0.7); break; }
        case 'down': { const t = name(e.uid); if (!t) break; sound.down(); S.fx.emit(t.center(0.4), { n: t.foe ? 40 : 18, color: t.foe ? ['#ffe08a', '#fff', '#ffb0c0'] : ['#b9a6cf'], speed: 2.4, up: 2.4, size: 0.24, life: 1.2, g: 0.6, shape: t.foe ? 1 : 0 }); const uid = e.uid; void S.tween(0.65, (k) => { t.gone = k; }).then(() => { t.dispose(); if (this.sprites.get(uid) === t) this.sprites.delete(uid); }); this.sync(); await S.wait(0.22); break; }
        case 'skip': { const p = this.at(e.uid, 0.9); this.pop({ kind: 'bad', text: 'Pulls itself together', x: p.x, y: p.y }); await S.wait(0.5); break; }
        case 'wave': { if (actor && away) { await this.home(actor); away = false; } this.sync(); await S.wait(0.5); await this.fill(b, true); this.sync(); await S.wait(0.6); break; }
        default: this.sync();
      }
    }
    if (actor && away) await this.home(actor);
    void struck;
    this.sync();
  }
  private async home(a: Sprite) { const p = a.group.position.clone(); await this.s.tween(0.24, (k) => { a.group.position.lerpVectors(p, a.home, k); a.group.position.y = Math.sin(k * Math.PI) * 0.4; }, ease.inOut); a.mat.uniforms.uLean.value = 0; a.group.position.copy(a.home); }
  cheer() { for (const [id, x] of this.sprites) if (id[0] === 'a') { x.mood('joy'); const t0 = Math.random() * 2; let t = 0; this.s.run((dt) => { t += dt; x.group.position.y = Math.abs(Math.sin((t + t0) * 5)) * 0.4; return !this.sprites.has(id); }); } }
}
