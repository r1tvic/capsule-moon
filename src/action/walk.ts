import * as THREE from 'three';
import { create } from 'zustand';
import type { Stage } from '../stage/stage';
import { sound, music } from '../audio/engine';
import { Figure, faceOf } from './body';
import { LOOKS } from './cast3d';
import { CLIPS, ClipName, Puppet, runPose, sample } from './anim';
import { makeProp, Prop, umbrella } from './props';
import { envU, Level, Roof, ROOF_ORDER } from './level';
import { FoeModel, makeFoe } from './foes3d';
import { blob, Vfx } from './vfx';
import { Input } from './input';
import { Atk, KITS } from './kits';
import { edge, FLAVOURS, K, MIXES, mixKey } from '../game/keepers';
import { FOES } from '../game/world';
import { stats } from '../game/engine';
import { member, useGame } from '../game/store';
import type { Flavour, Foe } from '../game/types';

const V3 = THREE.Vector3;
const clamp = THREE.MathUtils.clamp;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const PAL: Record<Flavour, string[]> = { spicy: ['#ff5a2c', '#ffb23c', '#fff0b0'], sour: ['#c8f04a', '#7ad03a', '#ffffc0'], sweet: ['#ff7fb0', '#ffd0e2', '#ffffff'], salty: ['#5ba8ff', '#c8e8ff', '#ffffff'], bitter: ['#9a7bff', '#d8c6ff', '#ffe08a'] };
const LEVELS: Record<string, number> = { laundry: 2, arcade: 6, green: 10, water: 14, bell: 19, library: 25, harbour: 33 };
const PAY: Record<string, { moons: number; coins: number; syrup: number }> = { laundry: { moons: 300, coins: 900, syrup: 14 }, arcade: { moons: 300, coins: 1300, syrup: 22 }, green: { moons: 350, coins: 1700, syrup: 28 }, water: { moons: 350, coins: 2200, syrup: 42 }, bell: { moons: 500, coins: 2800, syrup: 80 }, library: { moons: 1000, coins: 4000, syrup: 130 }, harbour: { moons: 2000, coins: 6000, syrup: 200 } };

export interface HeroView { id: string; hp: number; max: number; en: number; cd: number; cdMax: number; dead: boolean; shield: number }
export interface WalkHud {
  ready: boolean; heroes: HeroView[]; active: number; prompt: string | null; area: string | null; goal: string; combo: number; boss: { name: string; hp: number; shell: number; crack: boolean; weak: Flavour[]; taste: Flavour | null } | null;
  foes: { uid: number; hp: number; shell: number; crack: boolean; weak: Flavour[]; taste: Flavour | null }[]; tip: string | null;
  lit: number; jars: number; note: string | null; sub: { who?: string; t: string } | null; paused: boolean; map: boolean; lantern: string | null; slow: boolean; fight: boolean; cut: { id: string; shout: string; name: string } | null; dodge: number; device: string; drag: boolean; air: boolean; canUlt: boolean; result: { title: string; pay: { moons: number; coins: number; syrup: number } } | null;
}
export const useWalk = create<WalkHud>(() => ({ ready: false, heroes: [], active: 0, prompt: null, area: null, goal: '', combo: 0, boss: null, foes: [], tip: null, lit: 0, jars: 0, note: null, sub: null, paused: false, map: false, lantern: null, slow: false, fight: false, cut: null, dodge: 1, device: 'keys', drag: false, air: false, canUlt: false, result: null }));
const hud = (p: Partial<WalkHud>) => useWalk.setState(p);

interface Hero { id: string; hp: number; max: number; atk: number; def: number; spd: number; crit: number; en: number; cd: number; fig: Figure; pup: Puppet; prop: Prop; fl: Flavour; dead: boolean }
interface Shot { m: THREE.Object3D; p: THREE.Vector3; v: THREE.Vector3; r: number; dmg: number; foe: boolean; t: number; fl: Flavour; home?: Enemy | null; pierce?: boolean; hit: Set<Enemy>; c: string }
export interface PopIn { text: string; kind: string; color?: string; p: THREE.Vector3 }

let UID = 0;
export class Enemy {
  uid = ++UID; g: THREE.Group; pos = new V3(); vel = new V3(); yaw = 0; hp: number; max: number; shell: number; taste: Flavour | null = null; crack = 0; wind = 0; atkT = 0; move = 0;
  st = 'spawn'; t = 0; cd = 0.4 + Math.random() * 1.1; flinchCd = 0; slow = 0; burn = 0; burnN = 0; burnT = 0; defD = 0; atkD = 0; flinch = 0; dead = 0; aim = new V3(); sideD = Math.random() < 0.5 ? 1 : -1; phase = 0; count = 0; sh: THREE.Mesh; atk: number; hitThis = false; air = false;
  constructor(public kind: string, public def: Foe, public model: FoeModel, public lvl: number, public roof: Roof) {
    const g = 0.46 + lvl * 0.062 + Math.pow(lvl / 32, 2) * 0.62;
    this.max = Math.round(def.hp * g * (kind === 'shush' ? 6.4 : def.boss ? 2.8 : 3.5)); this.hp = this.max; this.shell = def.shell; this.atk = def.atk * g * (def.boss ? 5.8 : 4.4);
    this.g = model.g; this.sh = blob(model.r * 1.35); model.u.uGone.value = 1;
  }
  get center() { return this.pos.clone().add(new V3(0, this.kind.includes('moth') ? 1.5 : this.kind === 'longquiet' ? 1.4 : this.model.h * 0.5, 0)); }
  get stunned() { return this.crack > 0; }
}

export class Walk {
  group = new THREE.Group(); level = new Level(); vfx: Vfx; input: Input;
  active = false; heroes: Hero[] = []; cur = 0;
  pos = new V3(0, 0, 16); vel = new V3(); yaw = Math.PI; ground = 0; grounded = true; airT = 0; jumps = 0;
  st: 'free' | 'atk' | 'dodge' | 'hurt' | 'glide' | 'ride' | 'cast' | 'down' = 'free'; stT = 0;
  camY = 0; camP = 0.2; camD = 4.7; private camDN = 4.7; private camPos = new V3(); private camL = new V3(); private fov = 55; private kick = 0;
  private atk: Atk | null = null; private combo = 0; private comboT = 0; private buf = 0; private hitI = 0; private target: Enemy | null = null; lock = false; private weaponT = 0; private lunge = new V3();
  private iframe = 0; private dodgeC = 2; private dodgeCd = 0; private sprint = false; private perfect = 0; private shield = 0; private shieldT = 0; private orbit = 0; private orbitT = 0; private orbitK: 'star' | 'takoyaki' | 'petal' = 'star'; private critB = 0; private dmgB = 0;
  private slow = 1; private slowT = 0; private stop = 0;
  foes: Enemy[] = []; private shots: Shot[] = []; private wave = -1; private camp: Roof | null = null; private away = 0; private campReady: string | null = null; private hits = 0; private hitsT = 0;
  private umb: THREE.Group; private sh = blob(0.42); private bubble: THREE.Mesh; private orbs: THREE.InstancedMesh; private cable: { a: THREE.Vector3; b: THREE.Vector3; t: number; L: number } | null = null; private safe = new V3(0, 0, 16);
  private npcs: { id: string; fig: Figure; pup: Puppet; at: THREE.Vector3; yaw: number; line: number; near: boolean }[] = []; private marker: THREE.Mesh; private tgtRing: THREE.Mesh;
  private cine: { t: number; d: number; fn: (k: number) => { p: THREE.Vector3; l: THREE.Vector3; fov?: number }; end?: () => void } | null = null; private hudT = 0; private subs: { who?: string; t: string; d: number }[] = []; private subT = 0; private time = 0; private step = 0; private loadId = 0;
  onPop: (p: PopIn) => void = () => {}; onFrame: () => void = () => {}; onExit: (to: 'home' | 'summon' | 'shush' | 'shushEnd' | 'end' | 'keepers') => void = () => {};
  constructor(public S: Stage) {
    this.group.add(this.level.group); this.vfx = new Vfx(S.fx); this.group.add(this.vfx.group); this.group.visible = false; S.scene.add(this.group);
    this.input = new Input(() => S.renderer.domElement); this.input.onDevice = () => hud({ device: this.input.device, drag: this.input.refused });
    this.umb = umbrella('#ff5c7a', '#fff4ec'); this.umb.visible = false; this.group.add(this.umb, this.sh);
    this.bubble = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color('#8fd0ff') }, uT: { value: 0 } }, vertexShader: 'varying vec3 n,e,q; void main(){ q=position; vec4 m=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); e=normalize(-m.xyz); gl_Position=projectionMatrix*m; }', fragmentShader: 'varying vec3 n,e,q; uniform vec3 uC; uniform float uT; void main(){ float f=pow(clamp(1.-abs(dot(n,e)),0.,1.),2.4); float h=step(.94,sin(q.y*16.+uT*2.)*.5+.5)*.25; gl_FragColor=vec4(uC*(f*.85+h*.6),1.); }' })); this.bubble.visible = false; this.group.add(this.bubble);
    this.orbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 12, 9), new THREE.MeshBasicMaterial({ color: '#fff' }), 6); this.orbs.visible = false; this.orbs.frustumCulled = false; this.group.add(this.orbs);
    const mk = (c: string, r: number) => { const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.86, r, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.6), transparent: true, opacity: 0.85, depthWrite: false })); m.renderOrder = 5; m.visible = false; this.group.add(m); return m; };
    this.tgtRing = mk('#ff5a6e', 1); this.marker = mk('#ffd76a', 1);
  }
  get hero() { return this.heroes[this.cur]; }

  // ---------- coming and going ----------
  async enter() {
    const id = ++this.loadId; const g = useGame.getState(); const S = this.S; hud({ ready: false, paused: false, map: false, lantern: null, result: null, cut: null, sub: null, note: null });
    let team = (g.team.filter(Boolean) as string[]).slice(0, 3); if (!team.length) team = Object.keys(g.keepers).slice(0, 3);
    S.hideCast(); S.walk = this; S.market.group.visible = true; S.arena.visible = false; S.city.mesh.visible = false; this.group.visible = true; S.sky.mood('night'); S.sky.placeMoon(0, 19, -40, 24); S.motes.visible = true; S.gradeTarget.dark = 0; S.gradeTarget.blur = 0; S.timeScale = 1;
    const old = this.heroes; const heroes = await Promise.all(team.map(async (h) => {
      const st = stats(member(useGame.getState(), h)); const was = old.find((x) => x.id === h);
      if (was) { const k = was.hp / was.max; Object.assign(was, { max: st.hp, hp: Math.max(1, Math.round(st.hp * (was.dead ? 0.5 : k))), atk: st.atk, def: st.def, spd: st.spd, crit: st.crit, dead: false }); return was; }
      const fig = await new Figure(h, LOOKS[h], faceOf(h)).load(); const pup = new Puppet(fig); const prop = makeProp(h); fig.prop.add(prop.g); prop.g.visible = false; fig.root.visible = false; this.group.add(fig.root);
      return { id: h, hp: st.hp, max: st.hp, atk: st.atk, def: st.def, spd: st.spd, crit: st.crit, en: 40, cd: 0, fig, pup, prop, fl: K[h].flavour, dead: false } as Hero;
    }));
    if (id !== this.loadId) return;
    old.filter((x) => !heroes.includes(x)).forEach((x) => { x.fig.dispose(); });
    this.heroes = heroes; this.cur = 0; heroes.forEach((h, i) => { h.fig.root.visible = i === 0; h.fig.own.uFade.value = 1; });
    for (const r of this.level.roofs) r.u.uLit.value = g.walk.lit.includes(r.id) ? 1 : 0;
    this.gates(); for (const j of this.level.jars) this.level.jarMesh.get(j.id)!.visible = !g.walk.jars.includes(j.id);
    this.clearFoes(); this.st = 'free'; this.vel.set(0, 0, 0); this.cable = null; this.umb.visible = false; this.active = true; this.input.on = true; this.input.flush(); this.camPos.set(0, 0, 0);
    music('roofs'); hud({ ready: true, lit: g.walk.lit.length, jars: g.walk.jars.length, device: this.input.device }); this.push(true);
    void this.people(team, id);
    if (!g.seen.walkIntro) { g.see('walkIntro'); this.camY = 0.35; this.say([{ who: 'hina', t: 'There you are! The roofs next door have gone dark. All of them.' }, { who: 'toma', t: 'It\'s the Hush. Clear them off, then light the big lantern on each roof.' }, { who: 'hina', t: 'Laundry first? It\'s left past the stalls, over the plank bridge. Race you!' }]); }
  }
  private async people(team: string[], id: number) {
    const spots: Record<string, [number, number]> = { kohaku: [-1, 0], arare: [1, 0], sorane: [-1, 1], malli: [1, 1], rin: [-1, 2], jun: [1, 2], suzu: [-1, 3], kaede: [1, 3] }; const free: Record<string, [number, number, number]> = { toma: [3.4, 13.6, -2.4], hina: [-3.2, 14.4, 2.2] };
    const want = Object.keys(useGame.getState().keepers).filter((k) => !team.includes(k));
    this.npcs = this.npcs.filter((n) => { if (want.includes(n.id)) return true; n.fig.dispose(); return false; });
    for (const k of want) {
      if (this.npcs.some((n) => n.id === k)) continue; const fig = await new Figure(k, LOOKS[k], faceOf(k)).load(); if (id !== this.loadId) { fig.dispose(); return; }
      const s = spots[k]; const at = s ? new V3(s[0] * 5.75, 0, -4.4 + s[1] * 4.5) : new V3(free[k][0], 0, free[k][1]); const yaw = s ? (s[0] < 0 ? Math.PI / 2 : -Math.PI / 2) : free[k][2]; fig.root.position.copy(at); fig.root.rotation.y = yaw; this.group.add(fig.root); const pup = new Puppet(fig); pup.play('idle'); pup.t = Math.random() * 3; this.npcs.push({ id: k, fig, pup, at, yaw, line: Math.floor(Math.random() * 5), near: false });
    }
  }
  leave() { this.active = false; this.queue = []; this.input.on = false; this.input.release(); this.loadId++; this.group.visible = false; this.S.walk = null; this.S.city.mesh.visible = true; this.S.sky.mood('night'); this.clearFoes(); this.shots.forEach((s) => s.m.removeFromParent()); this.shots = []; this.vfx.clear(); this.S.lines(0); this.cine = null; hud({ ready: false, boss: null, fight: false }); }
  private gates() { const lit = useGame.getState().walk.lit; const br = ROOF_ORDER.every((r) => lit.includes(r)); this.level.bridge.mesh.visible = br; this.level.bridge.ramp.on = br; const open = lit.includes('library'); this.level.gate.mesh.visible = !open; this.level.gate.solid.y1 = open ? -50 : 9; }
  say(l: { who?: string; t: string }[]) { this.subs.push(...l.map((x) => ({ ...x, d: 1.4 + x.t.length * 0.052 }))); }
  pause(v: boolean) { hud({ paused: v }); if (v) this.input.release(); this.input.flush(); }
  setMap(v: boolean) { hud({ map: v, lantern: null }); if (v) this.input.release(); this.input.flush(); }
  travel(id: string) { const r = id === 'market' ? null : this.level.R(id); this.setMap(false); this.S.flash(0.9); sound.open(); this.clearFoes(); this.pos.copy(r ? r.spawn : new V3(0, 0, 16)); this.safe.copy(this.pos); this.vel.set(0, 0, 0); this.st = 'free'; this.camPos.set(0, 0, 0); this.heroes.forEach((h) => { h.hp = h.max; h.dead = false; }); useGame.getState().set({ walk: { ...useGame.getState().walk, last: id } }); }
  rematch(id: string) { hud({ lantern: null }); const r = this.level.R(id); this.input.flush(); this.start(r); }

  private queue: { t: number; fn: () => void }[] = [];
  private later(t: number, fn: () => void) { this.queue.push({ t, fn }); }

  // ---------- frame ----------
  update(raw: number) {
    if (!this.active) return;
    const H = useWalk.getState(); this.input.poll(raw); this.time += raw;
    if (!H.paused) { const due = this.queue.filter((q) => (q.t -= raw) <= 0); if (due.length) { this.queue = this.queue.filter((q) => q.t > 0); due.forEach((q) => q.fn()); if (!this.active) return; } }
    if (this.input.took('pause')) { if (H.map || H.lantern) this.setMap(false); else this.pause(!H.paused); }
    if (this.input.took('map') && !H.paused) this.setMap(!H.map);
    if (H.paused || H.map || H.lantern || H.result) { this.input.flush(); this.camera(0, raw); this.onFrame(); return; }
    this.stop = Math.max(0, this.stop - raw); this.slowT = Math.max(0, this.slowT - raw); if (this.slowT <= 0 && this.slow < 1) { this.slow = Math.min(1, this.slow + raw * 4); if (this.slow >= 1) hud({ slow: false }); }
    let left = Math.min(0.1, raw) * (this.stop > 0 ? 0.04 : 1); while (left > 1e-5) { const dt = Math.min(1 / 45, left); left -= dt; this.tick(dt); if (!this.active) return; }
    this.vfx.update(raw); this.level.update(this.time); this.camera(raw, raw);
    this.subT -= raw; if (this.subT <= 0) { const n = this.subs.shift(); if (n) { this.subT = n.d; hud({ sub: { who: n.who, t: n.t } }); sound.blip(n.t.length); } else if (H.sub) hud({ sub: null }); }
    this.hudT -= raw; if (this.hudT <= 0) { this.hudT = 0.08; this.push(); }
    this.onFrame(); this.input.lx = this.input.ly = 0; this.input.zoom = 0;
  }
  private tick(dt: number) { const fdt = dt * this.slow; this.player(dt); this.heroesUp(dt); if (!this.active) return; this.enemies(fdt); this.fly(dt, fdt); this.camps(dt); this.things(dt); }

  // ---------- player ----------
  private dirIn() { const f = new V3(-Math.sin(this.camY), 0, -Math.cos(this.camY)); const r = new V3(Math.cos(this.camY), 0, -Math.sin(this.camY)); return f.multiplyScalar(this.input.my).addScaledVector(r, this.input.mx); }
  private play(c: ClipName, s = 1) { this.hero.pup.play(c, s); }
  private to(s: Walk['st']) { this.st = s; this.stT = 0; }
  private player(dt: number) {
    const I = this.input; const h = this.hero; if (!h) return; this.stT += dt; const busy = !!this.cine; const d = busy ? new V3() : this.dirIn(); const mag = Math.min(1, d.length()); if (mag > 0.05) d.normalize();
    this.iframe -= dt; this.buf -= dt; this.comboT -= dt; this.weaponT -= dt; this.critB -= dt; this.dmgB -= dt; this.shieldT -= dt; if (this.shieldT <= 0) this.shield = 0;
    if (this.dodgeC < 2) { this.dodgeCd -= dt; if (this.dodgeCd <= 0) { this.dodgeC++; this.dodgeCd = 0.85; } }
    this.heroes.forEach((x) => { x.cd = Math.max(0, x.cd - dt); });
    if (!busy) {
      if (I.took('lock')) { this.lock = !this.lock && !!this.pick(16); if (this.lock) this.target = this.pick(16); sound.tap(); }
      for (const [i, a] of (['s1', 's2', 's3'] as const).entries()) if (I.took(a)) this.swap(i);
      if (I.took('use')) this.use();
      if (I.took('atk')) this.buf = 0.28;
      if (I.took('ult')) this.ult(); if (I.took('skill')) this.skill();
      if (I.took('dodge')) this.dodge(d, mag); if (!I.held.has('dodge') && this.input.device === 'keys') this.sprint = this.sprint && mag > 0.1; if (mag < 0.1) this.sprint = false;
      if (I.took('jump')) this.jump();
    } else I.flush();
    if (this.buf > 0 && (this.st === 'free' || (this.st === 'atk' && this.atk && this.stT * h.pup.speed >= this.atk.end))) this.attack();
    // horizontal motion
    const top = this.sprint ? 9.2 : 5.9; let sp = 0; const want = new V3();
    if (this.st === 'free') { sp = top * (this.grounded ? 1 : 0.95); want.copy(d).multiplyScalar(mag * sp); if (mag > 0.08) this.turnTo(Math.atan2(d.x, d.z), dt, this.grounded ? 13 : 6); const k = this.grounded ? 13 : 3.6; this.vel.x += (want.x - this.vel.x) * Math.min(1, dt * k); this.vel.z += (want.z - this.vel.z) * Math.min(1, dt * k); }
    else if (this.st === 'glide') { const f = new V3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); if (mag > 0.08) this.turnTo(Math.atan2(d.x, d.z), dt, 3.4); want.copy(f).multiplyScalar(3.2 + mag * 5); this.vel.x += (want.x - this.vel.x) * Math.min(1, dt * 2.6); this.vel.z += (want.z - this.vel.z) * Math.min(1, dt * 2.6); }
    else if (this.st === 'atk') { this.vel.x = this.lunge.x; this.vel.z = this.lunge.z; this.lunge.multiplyScalar(Math.exp(-dt * 9)); if (this.target && this.target.dead === 0) this.turnTo(Math.atan2(this.target.pos.x - this.pos.x, this.target.pos.z - this.pos.z), dt, 9); }
    else if (this.st === 'dodge') { const k = Math.max(0, 1 - this.stT / 0.4); const s = 4 + 12 * k; this.vel.x = this.lunge.x * s; this.vel.z = this.lunge.z * s; if (this.stT > 0.38) { this.to('free'); if (I.held.has('dodge') && mag > 0.2) this.sprint = true; } }
    else if (this.st === 'hurt' || this.st === 'cast' || this.st === 'down') { this.vel.x *= Math.exp(-dt * 7); this.vel.z *= Math.exp(-dt * 7); if (this.st === 'hurt' && this.stT > 0.36) this.to('free'); }
    if (this.st === 'atk') this.attackTick(); if (this.st === 'cast') this.castTick(dt);
    // vertical motion
    if (this.st === 'ride' && this.cable) { const c = this.cable; c.t += (dt * 13) / c.L; const q = c.a.clone().lerp(c.b, Math.min(1, c.t)); this.vel.copy(c.b).sub(c.a).normalize().multiplyScalar(13); this.pos.set(q.x, q.y - 2.02, q.z); if (Math.random() < 0.6) this.S.fx.emit(q, { n: 2, color: ['#ffd76a', '#fff'], speed: 1.6, size: 0.1, life: 0.4, g: -5 }); if (c.t >= 1) { this.vel.multiplyScalar(0.55); this.vel.y = 4; this.cable = null; this.to('free'); this.grounded = false; } this.place(h, dt); return; }
    const vent = this.level.vents.find((v) => this.level.ventOn(v) && Math.hypot(this.pos.x - v.x, this.pos.z - v.z) < v.r + 0.35 && this.pos.y < v.top && this.pos.y > v.y - 0.5);
    if (vent) { this.vel.y += (9.2 - this.vel.y) * Math.min(1, dt * 5); if (this.grounded) { this.grounded = false; this.pos.y += 0.1; sound.swing(); } if (this.st === 'free' && this.vel.y > 3) { this.to('glide'); this.umb.visible = true; } }
    else if (!this.grounded) { const gl = this.st === 'glide'; this.vel.y -= (gl ? 9 : this.vel.y > 0 ? 21 : 27) * dt; if (gl) this.vel.y = Math.max(this.vel.y, -1.55); this.vel.y = Math.max(this.vel.y, -30); }
    if (mag > 0.1) this.did.move += Math.hypot(this.vel.x, this.vel.z) * dt; if (this.st === 'glide') this.did.glide += dt; if (this.sprint) this.did.sprint += dt;
    const py = this.pos.y; this.pos.addScaledVector(this.vel, dt); this.level.push(this.pos, 0.3, 1.5, this.grounded ? 0.42 : 0.3);
    for (const f of this.foes) if (!f.dead && f.kind !== 'longquiet' && this.st !== 'dodge' && Math.abs(f.pos.y - this.pos.y) < 1.4 && !f.kind.includes('moth')) { const dx = this.pos.x - f.pos.x; const dz = this.pos.z - f.pos.z; const q = Math.hypot(dx, dz); const m = f.model.r * 0.8 + 0.28; if (q < m && q > 0.01) { this.pos.x += (dx / q) * (m - q) * 0.5; this.pos.z += (dz / q) * (m - q) * 0.5; } }
    this.ground = this.level.ground(this.pos.x, Math.max(py, this.pos.y) + 0.45, this.pos.z);
    if (this.grounded) { if (this.pos.y - this.ground > 0.5) { this.grounded = false; this.airT = 0; this.jumps = 1; } else { this.pos.y += (this.ground - this.pos.y) * Math.min(1, dt * 22); this.vel.y = 0; } }
    else { this.airT += dt; if (this.vel.y <= 0 && this.pos.y <= this.ground + 0.02 && !vent) this.land(); }
    if (this.grounded && this.ground > -900 && this.st === 'free') { const e = 1.1; if ([[e, 0], [-e, 0], [0, e], [0, -e]].every(([x, z]) => this.pos.y - this.level.ground(this.pos.x + x, this.pos.y + 0.5, this.pos.z + z) < 1)) this.safe.copy(this.pos); }
    if (this.pos.y < Math.min(-13, this.safe.y - 16)) this.fell();
    this.place(h, dt);
  }
  private place(h: Hero, dt: number) {
    const f = h.fig; f.root.position.copy(this.pos); f.root.rotation.y = this.yaw; const sp = Math.hypot(this.vel.x, this.vel.z); const p = h.pup; const armed = this.weaponT > 0; h.prop.g.visible = armed && this.st !== 'glide' && this.st !== 'ride';
    let pose; let rate = 16;
    if (this.st === 'atk' || this.st === 'cast' || this.st === 'dodge' || this.st === 'hurt' || this.st === 'down') { p.advance(dt); pose = sample(p.clip ?? CLIPS.ready, p.t); rate = p.clip?.rate ?? 18; }
    else if (this.st === 'glide' || this.st === 'ride') { const n = this.st; if (p.clipName !== n) p.play(n); p.advance(dt); pose = sample(CLIPS[n], p.t); rate = 10; }
    else if (!this.grounded) { const n: ClipName = this.vel.y > -1 && this.airT < 0.5 ? 'jump' : 'fall'; if (p.clipName !== n) p.play(n); p.advance(dt); pose = sample(CLIPS[n], p.t); rate = 14; }
    else if (sp > 0.5) { const k = sp < 5.9 ? (sp / 5.9) * 1 : 1 + (sp - 5.9) / 3.3; p.phase += dt * (sp < 3 ? 4 + sp * 1.6 : 6.4 + sp * 0.72); pose = runPose(p.phase, clamp(k, 0, 2)); if (p.clipName) p.stop(); const s = Math.floor(p.phase / Math.PI); if (s !== this.step) { this.step = s; sound.step(); if (this.sprint) this.S.fx.emit(this.pos.clone().add(new V3(0, 0.08, 0)), { n: 3, color: '#cbb6d8', speed: 0.9, up: 0.5, size: 0.24, life: 0.4, g: 0, hot: 0.35 }); } }
    else if (p.clipName === 'land' && !p.done) { p.advance(dt); pose = sample(CLIPS.land, p.t); rate = 22; }
    else { const n: ClipName = armed ? 'ready' : 'idle'; if (p.clipName !== n) p.play(n); p.advance(dt); pose = sample(CLIPS[n], p.t); rate = 10; }
    p.lean += (clamp(-wrap(this.yaw - this.yawWas) / Math.max(dt, 0.001) * 0.035 * Math.min(1, sp / 6), -0.3, 0.3) - p.lean) * Math.min(1, dt * 9); this.yawWas = this.yaw;
    p.apply(pose, dt, rate); p.secondary(dt, this.vel, this.yaw); f.tick(dt);
    this.umb.visible = this.st === 'glide'; if (this.umb.visible) { const q = new V3(); f.bones.handR.getWorldPosition(q); this.umb.position.copy(q).add(new V3(0, -0.12, 0)); this.umb.rotation.set(0.12 * Math.cos(this.yaw), this.time * 0.8, -0.12 * Math.sin(this.yaw)); }
    const gy = this.level.ground(this.pos.x, this.pos.y + 0.4, this.pos.z); this.sh.position.set(this.pos.x, gy + 0.03, this.pos.z); (this.sh.material as THREE.MeshBasicMaterial).opacity = clamp(1 - (this.pos.y - gy) * 0.12, 0.15, 1); this.sh.visible = gy > -900;
    envU.uP.value.copy(this.pos); this.bubble.visible = this.shield > 0; this.bubble.position.copy(this.pos).add(new V3(0, 0.85, 0)); this.bubble.scale.setScalar(1.15 + Math.sin(this.time * 5) * 0.02); (this.bubble.material as THREE.ShaderMaterial).uniforms.uT.value = this.time;
  }
  private yawWas = 0;
  private turnTo(a: number, dt: number, k: number) { this.yaw += wrap(a - this.yaw) * Math.min(1, dt * k); }
  private jump() {
    if (this.st === 'ride') { this.cable = null; this.vel.multiplyScalar(0.7); this.vel.y = 7; this.to('free'); this.grounded = false; this.jumps = 1; this.airT = 0; return; }
    if (this.st === 'glide') { this.to('free'); return; }
    if (this.st !== 'free' && this.st !== 'atk') return;
    if (this.grounded || this.airT < 0.1) { this.to('free'); this.vel.y = 8.7; this.grounded = false; this.jumps = 1; this.airT = 0; this.play('jump'); sound.hop(0); }
    else if (this.jumps === 1) { this.jumps = 2; this.vel.y = 8; this.airT = 0; this.play('jump'); sound.hop(1); this.vfx.ring(this.pos.clone(), 0.9, '#ffd0e2', 0.35); }
    else { this.to('glide'); sound.open(); }
  }
  private land() { const v = this.vel.y; this.grounded = true; this.pos.y = this.ground; this.vel.y = 0; if (this.st === 'glide') this.to('free'); if (this.st === 'free' && v < -6) { this.play('land'); sound.thud(clamp(-v / 22, 0.2, 1)); this.S.fx.emit(this.pos.clone().add(new V3(0, 0.05, 0)), { n: 8, color: '#cbb6d8', speed: 2.2, up: 0.3, size: 0.24, life: 0.4, g: 0, hot: 0.35 }); } this.jumps = 0; }
  private fell() { this.S.flash(0.8, '#2a1a38'); this.pos.copy(this.safe); this.vel.set(0, 0, 0); this.grounded = true; this.to('free'); this.camPos.set(0, 0, 0); this.hero.hp = Math.max(1, Math.round(this.hero.hp - this.hero.max * 0.08)); this.iframe = 1.2; sound.back(); }
  private dodge(d: THREE.Vector3, mag: number) {
    if (!this.hero || this.st === 'down' || this.st === 'ride' || this.st === 'hurt' || (this.st === 'cast' && this.casting?.ult) || this.dodgeC < 1) return;
    if (this.st === 'glide') this.umb.visible = false; if (!this.grounded && this.airDash) return; this.airDash = !this.grounded;
    this.did.dodge++; this.dodgeC--; this.dodgeCd = 0.85; const back = mag < 0.1; const a = back ? this.yaw + Math.PI : Math.atan2(d.x, d.z); if (!back) this.yaw = a; this.lunge.set(Math.sin(a), 0, Math.cos(a)).multiplyScalar(back ? 0.7 : 1);
    this.to('dodge'); this.iframe = 0.34; this.perfect = 0; this.casting = null; this.play(back ? 'back' : 'dodge'); this.vel.y = Math.max(this.vel.y, this.grounded ? 0 : 1.5); sound.dash(); this.ghost();
    // a foe about to connect counts as a perfect dodge
    if (this.foes.some((f) => !f.dead && f.wind > 0.55 && f.aim.distanceTo(this.pos) < 4.2) || this.shots.some((s) => s.foe && s.p.distanceTo(this.pos) < 2.6)) this.perfectDodge();
  }
  private airDash = false;
  private perfectDodge() { if (this.perfect) return; this.perfect = 1; this.slow = 0.18; this.slowT = 1.5; hud({ slow: true }); this.dodgeC = 2; this.hero.en = Math.min(100, this.hero.en + 12); this.iframe = 0.6; sound.held(); this.S.flash(0.25, '#cfe4ff'); this.pop('Held breath', 'good', this.pos.clone().add(new V3(0, 2, 0))); useGame.getState().bump('perfect'); }
  private ghost() { this.S.fx.emit(this.pos.clone().add(new V3(0, 0.9, 0)), { n: 16, color: [K[this.hero.id].color2, '#ffffff'], speed: 1.2, size: 0.2, life: 0.35, g: 0, drag: 4, jitter: 0.9, hot: 1.2 }); }
  /** Best foe to aim at: near, and roughly where the camera or stick points. */
  pick(max = 9): Enemy | null {
    if (this.lock && this.target && !this.target.dead && this.target.pos.distanceTo(this.pos) < 20) return this.target; const d = this.dirIn(); const f = d.length() > 0.1 ? d.normalize() : new V3(-Math.sin(this.camY), 0, -Math.cos(this.camY)); let b: Enemy | null = null; let bs = -1e9;
    for (const e of this.foes) { if (e.dead || e.st === 'spawn') continue; const q = e.pos.clone().sub(this.pos); const L = Math.hypot(q.x, q.z) - e.model.r; if (L > max || (Math.abs(q.y) > 5 && e.kind !== 'longquiet')) continue; const s = -L + ((q.x * f.x + q.z * f.z) / (L + e.model.r + 0.01)) * 2.4; if (s > bs) { bs = s; b = e; } } return b;
  }
  private attack() {
    const h = this.hero; this.buf = 0; if (!this.grounded) { if (this.st === 'free' && this.pos.y - this.ground > 1.2) { this.to('atk'); this.atk = { ...KITS.suzu.combo[2], hit: [99], end: 99, m: 1.3 }; this.plunge = true; this.vel.y = -17; this.lunge.set(0, 0, 0); this.weaponT = 4; this.play('sw3', 0.6); sound.swing(); } return; }
    if (this.comboT <= 0) this.combo = 0; const list = KITS[h.id].combo; const a = list[this.combo % list.length]; this.combo = (this.combo + 1) % list.length; this.atk = a; this.hitI = 0; this.plunge = false; const s = 0.92 + (h.spd - 95) * 0.006;
    this.to('atk'); this.play(a.clip, s); this.weaponT = 4; this.comboT = a.end / s + 0.75; const t = this.pick(a.fx === 'shot' || a.fx === 'burst' ? 14 : 7.5); this.target = t; const d = this.dirIn();
    if (t) { const q = t.pos.clone().sub(this.pos); q.y = 0; const L = q.length(); const gap = L - t.model.r - (a.fx === 'shot' || a.fx === 'burst' ? 99 : a.r * 0.55); this.yaw = Math.atan2(q.x, q.z); this.lunge.copy(q.normalize()).multiplyScalar(gap > 0 ? Math.min(17, (gap / Math.max(0.1, a.hit[0] / s)) * 1.7) : 0.6); }
    else { if (d.length() > 0.1) this.yaw = Math.atan2(d.x, d.z); this.lunge.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)).multiplyScalar(a.fx === 'shot' ? 0.4 : 3.6); }
    if (a.heavy) sound.heave(); else sound.swing(); h.fig.setMood('angry');
  }
  private plunge = false;
  private attackTick() {
    const h = this.hero; const a = this.atk!; const t = this.stT * h.pup.speed; if (this.plunge) { this.vel.y = Math.min(this.vel.y, -17); if (this.grounded) { this.plunge = false; const c = this.pos.clone(); this.vfx.ring(c.clone().add(new V3(0, 0.06, 0)), 3.4, FLAVOURS[h.fl].color); this.vfx.pillar(c, 1.3, 2.2, FLAVOURS[h.fl].color, 0.4); this.area(c, 3.2, 1.4, { heavy: true, sh: 1.8 }); this.S.shake(0.4); sound.hit(true); this.atk = KITS.suzu.combo[2]; this.hitI = 9; this.stT = 0.45 / h.pup.speed; } return; }
    while (this.hitI < a.hit.length && t >= a.hit[this.hitI]) { this.hitI++; this.strike(a); }
    if (t >= CLIPS[a.clip].d) { this.to('free'); h.fig.setMood('calm'); }
    else if (t >= a.end && this.dirIn().length() > 0.3 && this.buf <= 0) { this.to('free'); h.fig.setMood('calm'); }
  }
  private strike(a: Atk) {
    const h = this.hero; const c = FLAVOURS[h.fl].color; const f = new V3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); const o = this.pos.clone().add(new V3(0, 0.95, 0));
    if (a.fx === 'shot' || a.fx === 'burst') { for (let i = 0; i < (a.n ?? 1); i++) { const off = a.n! > 1 ? (i - (a.n! - 1) / 2) * 0.4 : 0; const v = new V3(Math.sin(this.yaw + off), 0.04, Math.cos(this.yaw + off)).multiplyScalar(19); this.shoot(o.clone().addScaledVector(f, 0.6), v, { dmg: a.m, foe: false, fl: h.fl, home: this.target, r: 0.5, c }); } sound.zap(); return; }
    if (a.fx === 'slash') this.vfx.slash(o.clone().addScaledVector(f, 0.15), this.yaw, { r: a.r, tilt: a.tilt, c, rev: a.rev, pitch: -0.08 }); if (a.fx === 'spin') this.vfx.slash(o, this.yaw, { r: a.r, c, full: true, tilt: this.hitI % 2 ? 0.12 : -0.12, d: 0.34 }); if (a.fx === 'thrust') this.vfx.thrust(o.clone().addScaledVector(f, 0.3), this.yaw, a.r + 0.5, c);
    if (a.fx === 'slam') { const g = this.pos.clone().addScaledVector(f, a.r * 0.55); this.vfx.slash(o, this.yaw, { r: a.r, tilt: 1.5, c, d: 0.3 }); this.vfx.ring(g.clone().add(new V3(0, 0.06, 0)), 2.3, c); this.vfx.spark(g.clone().add(new V3(0, 0.2, 0)), PAL[h.fl], 16, 1.2); this.S.shake(0.24); sound.thud(1); }
    let n = 0; for (const e of [...this.foes]) { if (e.dead || e.st === 'spawn') continue; const q = e.pos.clone().sub(this.pos); const dy = q.y; q.y = 0; const L = q.length(); if (L - e.model.r > a.r + 0.25 || dy > 3.2 || dy < -2.4) continue; const ang = Math.abs(wrap(Math.atan2(q.x, q.z) - this.yaw)) * 57.3; if (a.arc < 360 && ang > a.arc / 2 + (e.model.r / Math.max(0.6, L)) * 57) continue; this.hurtFoe(e, a.m, { sh: a.sh, heavy: a.heavy, dir: q.normalize(), up: a.up }); n++; }
    if (n) { this.stop = Math.max(this.stop, a.heavy ? 0.075 : 0.034); this.S.shake(a.heavy ? 0.26 : 0.09); }
  }
  area(c: THREE.Vector3, r: number, m: number, o: { heavy?: boolean; sh?: number; pull?: boolean; def?: number; slow?: number; up?: boolean; dy?: number } = {}) { for (const e of [...this.foes]) { if (e.dead || e.st === 'spawn') continue; const q = e.pos.clone().sub(c); const dy = Math.abs(q.y); q.y = 0; if (q.length() - e.model.r > r || dy > (o.dy ?? (e.kind === 'longquiet' ? 9 : 3.4))) continue; if (o.def) e.defD = o.def; if (o.slow) e.slow = o.slow; this.hurtFoe(e, m, { sh: o.sh, heavy: o.heavy, dir: q.normalize().multiplyScalar(o.pull ? -1 : 1), up: o.up }); } }

  hurtFoe(e: Enemy, m: number, o: { sh?: number; heavy?: boolean; dir?: THREE.Vector3; up?: boolean; quiet?: boolean; raw?: number } = {}) {
    const h = this.hero; if (e.dead) return; const g = useGame.getState(); const eg = edge(h.fl, e.def.flavour); const crit = !o.raw && Math.random() < h.crit + (this.critB > 0 ? 0.25 : 0); const df = e.def.def * (0.7 + e.lvl * 0.03) * (e.defD > 0 ? 0.65 : 1);
    let n = o.raw ?? h.atk * m * (260 / (260 + df)) * eg * (crit ? 1.65 : 1) * (e.crack > 0 ? 1.5 : 1) * (this.dmgB > 0 ? 1.35 : 1) * (0.94 + Math.random() * 0.12); n = Math.max(1, Math.round(n)); e.hp -= n; e.model.u.uFlash.value = 0.85; const c = e.center; c.add(new V3((Math.random() - 0.5) * 0.5, Math.random() * 0.4, (Math.random() - 0.5) * 0.5));
    this.pop(`${n}`, crit ? 'crit' : 'dmg', c, eg > 1 ? '#ffe08a' : eg < 1 ? '#cfc4d6' : '#ffffff'); this.hits++; this.hitsT = 2.6; if (!o.quiet) this.did.hit++;
    if (!o.quiet) { this.vfx.spark(e.center.lerp(this.pos.clone().add(new V3(0, 1, 0)), 0.25), PAL[h.fl], 10, o.heavy ? 1.7 : 1, h.fl === 'sweet' ? 2 : h.fl === 'salty' ? 3 : 0); if (crit) sound.crit(); else sound.hit(!!o.heavy); h.en = Math.min(100, h.en + (o.heavy ? 2.6 : 1.5)); this.heroes.forEach((x) => { if (x !== h && !x.dead) x.en = Math.min(100, x.en + 0.4); }); }
    if (!e.def.boss && o.dir) { const k = (o.heavy ? 6.5 : 2.6) / (e.kind === 'muffle' ? 2.6 : 1); e.vel.addScaledVector(o.dir, k); if (o.up && e.kind !== 'muffle') e.vel.y = 6; if (o.heavy ? e.kind !== 'muffle' || (o.sh ?? 1) > 1.9 : e.flinchCd <= 0 && e.wind <= 0 && e.kind !== 'muffle') { e.flinch = Math.max(e.flinch, o.heavy ? 0.42 : 0.2); e.flinchCd = 1.3; if (e.wind > 0) { e.wind = 0; e.model.u.uHot.value = 0; e.st = 'chase'; e.cd = 0.7; } } }
    if (e.crack <= 0 && e.shell > 0) { e.shell -= 5.2 * (o.sh ?? 1) * (e.def.weak.includes(h.fl) ? 1.7 : 0.6) * Math.max(0.6, m); if (e.shell <= 0) { e.shell = 0; e.crack = e.def.boss ? 6.5 : 4.5; e.wind = 0; e.model.u.uHot.value = 0; e.st = 'crack'; sound.crack(); this.S.flash(0.28); this.S.shake(0.4); this.stop = 0.12; this.vfx.ring(e.center, 3.4, '#fff2c8', 0.5); this.vfx.spark(e.center, ['#ffffff', '#ffe9a0', '#ffc2d0'], 40, 2.4, 1); this.pop('Shell cracked', 'crack', e.center.add(new V3(0, 1, 0))); g.set({ totals: { ...g.totals, cracks: g.totals.cracks + 1 } }); } }
    if (!o.raw) this.mix(e, h);
    if (e.hp <= 0) this.kill(e);
  }
  private mix(e: Enemy, h: Hero) {
    if (!e.taste) { e.taste = h.fl; return; } if (e.taste === h.fl) return; const key = mixKey(e.taste, h.fl); e.taste = null; const g = useGame.getState(); g.bump('mix'); g.set({ totals: { ...g.totals, mixes: g.totals.mixes + 1 } }); this.pop(MIXES[key].name, 'mix', e.center.add(new V3(0, 0.9, 0))); sound.mix(); this.vfx.ring(e.center, 2.2, '#ffe08a', 0.4); const raw = (x: Enemy, k: number) => this.hurtFoe(x, 0, { raw: h.atk * k, quiet: true, sh: 0 });
    switch (key) { case 'spicy+sweet': e.burn = 4; e.burnN = h.atk * 0.22; break; case 'sour+sweet': for (const x of [...this.foes]) if (x.pos.distanceTo(e.pos) < 5) raw(x, 0.9); this.vfx.ring(e.pos.clone().add(new V3(0, 0.1, 0)), 5, '#c8f04a'); break; case 'bitter+salty': this.heroes.forEach((x) => (x.en = Math.min(100, x.en + 14))); break; case 'sour+spicy': raw(e, 1.8); break; case 'salty+sweet': e.slow = 4; break; case 'bitter+sweet': this.heal(0.08); break; case 'salty+spicy': e.shell = Math.max(1, e.shell - 24); break; case 'salty+sour': e.defD = 6; break; case 'bitter+spicy': e.atkD = 6; break; case 'bitter+sour': this.critB = 7; break; }
  }
  heal(k: number) { for (const x of this.heroes) if (!x.dead) x.hp = Math.min(x.max, Math.round(x.hp + x.max * k)); this.S.fx.emit(this.pos.clone().add(new V3(0, 0.4, 0)), { n: 18, color: ['#9cf0b0', '#ffffff', '#ffd0e2'], speed: 1.2, up: 2.4, size: 0.16, life: 0.9, g: 0.4, shape: 1, jitter: 0.9 }); this.pop(`+${Math.round(this.hero.max * k)}`, 'heal', this.pos.clone().add(new V3(0, 1.9, 0))); sound.heal(); }
  private kill(e: Enemy) { e.hp = 0; e.dead = 0.001; e.wind = 0; sound.down(); this.S.fx.emit(e.center, { n: e.def.boss ? 120 : 34, color: ['#ffe08a', '#ffffff', '#ffb0c0'], speed: e.def.boss ? 7 : 3, up: 2, size: 0.2, life: 1.3, g: 0.4, shape: 1 }); if (this.target === e) { this.target = null; this.lock = false; } const g = useGame.getState(); g.set({ coins: g.coins + Math.round(12 + e.lvl * 3), syrup: g.syrup + (Math.random() < 0.45 ? 1 : 0) }); if (e.def.boss) { this.slow = 0.12; this.slowT = 2.2; this.S.flash(0.9); this.S.shake(0.9); } }
  hurtMe(n: number, from: THREE.Vector3, o: { heavy?: boolean } = {}) {
    const h = this.hero; if (!h || this.st === 'down' || this.cine || this.casting?.ult) return false; if (this.iframe > 0) { if (this.st === 'dodge') this.perfectDodge(); return false; }
    n = Math.max(1, Math.round(n * (260 / (260 + h.def)) * (0.94 + Math.random() * 0.12))); const ab = Math.min(this.shield, n); this.shield -= ab; n -= ab; this.iframe = 0.45; if (n <= 0) { sound.shield(); return true; }
    h.hp = Math.max(0, h.hp - n); h.fig.flash('#ff9a8a'); h.fig.setMood('hurt'); this.later(0.42, () => h.fig.setMood('calm')); this.pop(`${n}`, 'me', this.pos.clone().add(new V3(0, 1.8, 0)), '#ff8f8f'); this.S.shake(o.heavy ? 0.5 : 0.28); sound.hit(true); h.en = Math.min(100, h.en + 6); this.hits = 0;
    if (h.hp <= 0) { this.faint(); return true; } if (this.st !== 'cast' || o.heavy) { if (this.st === 'glide') this.umb.visible = false; this.casting = null; this.cable = null; this.to('hurt'); this.play('hurt'); const d = this.pos.clone().sub(from); d.y = 0; d.normalize(); this.vel.x = d.x * (o.heavy ? 9 : 5); this.vel.z = d.z * (o.heavy ? 9 : 5); if (o.heavy) { this.vel.y = 4; this.grounded = false; this.jumps = 1; this.airT = 0.2; } } return true;
  }
  private faint() { const h = this.hero; h.dead = true; h.en = 0; sound.lose(); const n = this.heroes.findIndex((x) => !x.dead); if (n >= 0) { this.swap(n, true); return; } this.to('down'); this.play('down'); this.slow = 0.3; this.slowT = 1.6; const g = useGame.getState(); g.set({ walk: { ...g.walk, downed: g.walk.downed + 1 } }); this.later(2.6, () => { if (!this.active) return; const id = useGame.getState().walk.last; this.clearFoes(); this.travel(this.level.roofs.some((r) => r.id === id) ? id : 'market'); this.say([{ t: 'You come round under the nearest lantern. Somebody has put a blanket on you.' }]); }); }

  swap(i: number, force = false) {
    const n = this.heroes[i]; if (!n || n.dead || (i === this.cur && !force) || (!force && (this.st === 'down' || this.st === 'ride' || this.casting?.ult)) || (this.swapCd > this.time && !force)) { if (n && i !== this.cur) sound.no(); return; }
    if (!force) this.did.swap++; const o = this.hero; o.fig.root.visible = false; o.prop.g.visible = false; this.cur = i; this.swapCd = this.time + 0.7; n.fig.root.visible = true; n.fig.setMood('calm'); this.casting = null; this.iframe = 0.5; const c = K[n.id].color2; this.S.fx.emit(this.pos.clone().add(new V3(0, 0.9, 0)), { n: 26, color: [c, '#ffffff', K[n.id].color], speed: 3.4, size: 0.18, life: 0.5, g: 0, drag: 4, shape: 1 }); this.vfx.pillar(this.pos.clone(), 0.8, 2.6, c, 0.35); sound.open();
    const t = this.pick(6.5); if (t) { const big = t.crack > 0; this.yaw = Math.atan2(t.pos.x - this.pos.x, t.pos.z - this.pos.z); this.to('atk'); this.atk = { ...KITS.suzu.combo[3], m: big ? 2.6 : 1, hit: [0.2], heavy: true, r: 3.4, sh: 1.6 }; this.hitI = 0; this.target = t; this.play('spin', 1.15); this.weaponT = 4; const q = t.pos.clone().sub(this.pos); q.y = 0; this.lunge.copy(q).normalize().multiplyScalar(clamp((q.length() - t.model.r - 1.4) * 6, 0, 15)); if (big) { this.pop('Encore', 'mix', this.pos.clone().add(new V3(0, 2.2, 0))); this.S.lines(0.5); this.later(0.34, () => this.S.lines(0)); } } else if (this.st !== 'glide') this.to('free'); this.push(true);
  }
  private swapCd = 0;

  // ---------- skills ----------
  private casting: { ult: boolean; t: number; ev: [number, () => void][]; d: number } | null = null;
  private cast(clip: ClipName, d: number, ev: [number, () => void][], ult = false, speed = 1) { this.to('cast'); this.play(clip, speed); this.weaponT = 4; this.casting = { ult, t: 0, ev: [...ev].sort((a, b) => a[0] - b[0]), d }; const t = this.pick(12); if (t) this.yaw = Math.atan2(t.pos.x - this.pos.x, t.pos.z - this.pos.z); }
  private castTick(dt: number) { const c = this.casting; if (!c) { this.to('free'); return; } c.t += dt; while (c.ev.length && c.t >= c.ev[0][0]) c.ev.shift()![1](); if (c.t >= c.d) { this.casting = null; this.to('free'); } }
  private skill() {
    const h = this.hero; if (h.cd > 0 || this.st === 'down' || this.st === 'ride' || this.st === 'glide' || this.st === 'hurt' || this.casting?.ult) { if (h.cd > 0) sound.no(); return; }
    this.did.skill++; h.cd = KITS[h.id].skill.cd; h.en = Math.min(100, h.en + 8); const c = FLAVOURS[h.fl].color; const P = PAL[h.fl]; const F = () => new V3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); const at = (d: number) => this.pos.clone().addScaledVector(F(), d); this.S.fx.emit(this.pos.clone().add(new V3(0, 1, 0)), { n: 20, color: P, speed: 3, size: 0.18, life: 0.5, g: 0, drag: 3 }); sound.mix();
    const boom = (p: THREE.Vector3, r: number, m: number, o: Parameters<Walk['area']>[3] = {}) => { this.vfx.ring(p.clone().add(new V3(0, 0.08, 0)), r, c, 0.45); this.vfx.pillar(p, r * 0.5, 2.6, c, 0.45); this.vfx.spark(p.clone().add(new V3(0, 0.8, 0)), P, 26, 1.9, h.fl === 'sweet' ? 2 : 1); this.area(p, r, m, { heavy: true, ...o }); this.S.shake(0.3); sound.hit(true); };
    switch (h.id) {
      case 'kohaku': this.cast('ca2', 0.72, [0, 1, 2].map((i) => [0.2 + i * 0.13, () => { const t = this.pick(12); const p = t ? t.pos.clone().add(new V3((Math.random() - 0.5) * 1.6, 0, (Math.random() - 0.5) * 1.6)) : at(3 + i * 1.6); p.y = Math.max(p.y, this.level.ground(p.x, p.y + 2, p.z)); boom(p, 2.6, 0.95); this.S.fx.emit(p.clone().add(new V3(0, 1.6, 0)), { n: 44, color: ['#ff7a3c', '#ffd257', '#ff5a6e'], speed: 6, size: 0.24, life: 0.8, g: -3 }); for (const e of this.foes) if (e.pos.distanceTo(p) < 3) { e.burn = 3; e.burnN = h.atk * 0.16; } }] as [number, () => void])); break;
      case 'sorane': this.orbit = 6; this.orbitK = 'star'; this.orbitT = 9; this.dmgB = 9; this.cast('ca2', 0.5, [[0.2, () => boom(this.pos.clone(), 3, 0.7)]]); break;
      case 'arare': this.cast('ca2', 0.6, [[0.22, () => { this.heal(0.24); boom(this.pos.clone(), 4.4, 0.8, { slow: 5 }); this.S.fx.emit(this.pos.clone().add(new V3(0, 2, 0)), { n: 60, color: ['#ffffff', '#dff0ff', '#ffd0e2'], speed: 4, size: 0.16, life: 1.6, g: -1.6 }); }]]); break;
      case 'malli': this.shield = Math.round(h.def * 3.2 + h.max * 0.16); this.shieldT = 9; this.orbit = 6; this.orbitK = 'petal'; this.orbitT = 8; sound.shield(); this.cast('spin', 0.62, [[0.22, () => boom(this.pos.clone(), 3.2, 0.9)]]); break;
      case 'rin': { this.cast('thrust', 0.42, [[0.1, () => { const t = this.target ?? this.pick(12); const d = t ? Math.min(9, t.pos.distanceTo(this.pos) + 2.4) : 6; const a = this.pos.clone(); const b = at(d); this.iframe = 0.35; this.level.push(b, 0.3, 1.5); const m = a.clone().lerp(b, 0.5); this.vfx.thrust(a.clone().add(new V3(0, 1, 0)), this.yaw, d + 1, c); this.pos.x = b.x; this.pos.z = b.z; this.area(m, d / 2 + 0.8, 1.9, { sh: 4.2, heavy: true }); this.stop = 0.1; this.S.shake(0.35); sound.crit(); this.S.fx.emit(m.add(new V3(0, 1, 0)), { n: 30, color: P, speed: 5, size: 0.2, life: 0.6, shape: 3 }); }]]); break; }
      case 'jun': this.cast('hv1', 0.7, [[0.36, () => { for (let i = 1; i < 4; i++) boom(at(i * 1.7), 2, i === 2 ? 1.2 : 0.55, { def: 7, sh: 1.6 }); }]]); break;
      case 'suzu': this.vel.y = 7.5; this.grounded = false; this.airT = 0; this.jumps = 2; this.cast('hv2', 0.95, [[0.05, () => { const t = this.pick(10); const d = t ? clamp(t.pos.distanceTo(this.pos) - 1.4, 0, 8) : 3.5; this.vel.x = Math.sin(this.yaw) * d * 5.2; this.vel.z = Math.cos(this.yaw) * d * 5.2; }], [0.52, () => { this.vel.y = Math.min(this.vel.y, -16); boom(at(1.2), 3.8, 2.6, { sh: 2.2 }); }]], false, 0.95); break;
      case 'kaede': this.critB = 9; this.cast('spin', 0.66, [[0.14, () => { const p = this.pick(10)?.pos.clone() ?? at(3); for (const e of this.foes) if (!e.def.boss && !e.dead && e.pos.distanceTo(p) < 7) e.vel.add(p.clone().sub(e.pos).setY(0).multiplyScalar(3.2)); this.vfx.pillar(p, 2.4, 4, c, 0.8); }], [0.4, () => boom(this.pick(10)?.pos.clone() ?? at(3), 3.2, 1.6)]]); break;
      case 'toma': this.shield = Math.round(h.def * 2.6 + h.max * 0.12); this.shieldT = 8; this.orbit = 5; this.orbitK = 'takoyaki'; this.orbitT = 8; sound.shield(); this.cast('sw3', 0.6, [[0.3, () => boom(at(1.4), 3, 1.3)]]); break;
      case 'hina': this.cast('thrust', 0.5, [[0.06, () => { this.iframe = 0.45; this.lungeCast = 24; }], [0.14, () => boom(this.pos.clone(), 2.2, 0.7)], [0.26, () => boom(this.pos.clone(), 2.2, 0.7)], [0.38, () => { this.lungeCast = 0; boom(this.pos.clone(), 2.8, 1.2); }]]); break;
    }
    if (this.lungeCast === 0 && h.id === 'hina') { this.vel.x = Math.sin(this.yaw) * 22; this.vel.z = Math.cos(this.yaw) * 22; }
  }
  private lungeCast = 0;
  private ult() {
    const h = this.hero; if (h.en < 100 || this.st === 'down' || this.st === 'ride' || this.casting?.ult) { if (h.en < 100) sound.no(); return; } if (!this.grounded && this.pos.y - this.ground > 3) return;
    this.did.ult++; h.en = 0; const k = K[h.id]; const c = FLAVOURS[h.fl].color; const P = PAL[h.fl]; hud({ cut: { id: h.id, shout: k.ult.shout, name: k.ult.name } }); this.later(1.15, () => hud({ cut: null })); sound.ult(); this.S.lines(0.8); this.slow = 0.02; this.slowT = 1.1; h.fig.setMood('angry'); const g = useGame.getState(); g.set({ totals: { ...g.totals, ults: g.totals.ults + 1 } });
    const t0 = this.pick(14); if (t0) this.yaw = Math.atan2(t0.pos.x - this.pos.x, t0.pos.z - this.pos.z); const y0 = this.yaw; const p0 = this.pos.clone(); const boss = !!t0?.def.boss;
    this.cine = { t: 0, d: 1.05, fn: (q) => { const a = y0 + 0.5 - q * 0.35; const r = 2.5 - q * 0.5; return { p: p0.clone().add(new V3(Math.sin(a) * r, 0.9 + q * 0.3, Math.cos(a) * r)), l: p0.clone().add(new V3(0, 1.15, 0)), fov: 46 }; }, end: () => this.S.lines(0) };
    const shape = KITS[h.id].ult.shape; const ev: [number, () => void][] = []; const N = shape === 3 ? 9 : 7; const each = shape === 3 ? 0.62 : 0.72;
    const centre = () => (this.pick(16)?.pos.clone() ?? this.pos.clone().add(new V3(Math.sin(this.yaw) * 4, 0, Math.cos(this.yaw) * 4)));
    for (let i = 0; i < N; i++) ev.push([1.05 + i * 0.13, () => { const o = centre(); const p = o.clone().add(new V3((Math.random() - 0.5) * (boss ? 3 : 6), 0, (Math.random() - 0.5) * (boss ? 3 : 6))); p.y = this.level.ground(p.x, o.y + 3, p.z); if (p.y < -100) p.y = o.y; if (shape === 3) this.vfx.slash(o.clone().add(new V3(0, 1, 0)), Math.random() * 6.28, { r: 4.2, tilt: (Math.random() - 0.5) * 2.4, c, full: i % 2 === 0, d: 0.3 }); else { this.vfx.pillar(p, shape === 2 ? 2.2 : 1.5, 7, c, 0.5); this.vfx.ring(p.clone().add(new V3(0, 0.08, 0)), 3, P[1], 0.4); } this.vfx.spark(p.clone().add(new V3(0, 1, 0)), P, 30, 2.4, shape === 2 ? 2 : 1); this.area(o, 6, each, { sh: 1.1, dy: 9 }); this.S.shake(0.3); }]);
    ev.push([1.05 + N * 0.13 + 0.16, () => { const o = centre(); this.vfx.ring(o.clone().add(new V3(0, 0.1, 0)), 8, '#fff2d8', 0.7); this.vfx.pillar(o, 5, 12, c, 0.9); this.vfx.spark(o.clone().add(new V3(0, 1.5, 0)), [...P, '#ffffff'], 80, 4, 1); this.area(o, 7.5, 2.8, { heavy: true, sh: 3, dy: 10 }); this.S.flash(0.5); this.S.shake(0.8); this.stop = 0.14; sound.burst(5); for (let i = 0; i < 3; i++) this.S.boom(o.x + (Math.random() - 0.5) * 24, o.y + 17 + Math.random() * 6, o.z - 26, undefined, false); if (['arare', 'toma'].includes(h.id)) this.heal(h.id === 'arare' ? 0.4 : 0.2); if (h.id === 'malli') { this.shield = Math.round(h.def * 5 + h.max * 0.25); this.shieldT = 12; } if (h.id === 'sorane' || h.id === 'kaede') { this.dmgB = 12; this.critB = 12; this.heroes.forEach((x) => { if (x !== h) x.en = Math.min(100, x.en + 25); }); } if (h.id === 'jun') this.foes.forEach((e) => { e.atkD = 9; e.defD = 9; }); h.fig.setMood('calm'); }]);
    this.cast(shape === 3 ? 'spin' : 'ca2', 1.05 + N * 0.13 + 0.42, ev, true, 0.55); this.iframe = 3; this.vel.set(0, 0, 0);
  }

  // ---------- projectiles, companions ----------
  private shoot(p: THREE.Vector3, v: THREE.Vector3, o: { dmg: number; foe: boolean; fl: Flavour; home?: Enemy | null; r?: number; c: string; card?: boolean; t?: number }) {
    const m = new THREE.Group(); if (o.card || (!o.foe && this.hero.id === 'kaede')) { const q = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.02, 0.44), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff4ea').multiplyScalar(1.15) })); m.add(q); const r = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.024, 0.3), new THREE.MeshBasicMaterial({ color: '#d83a3a' })); m.add(r); } else { m.add(new THREE.Mesh(new THREE.SphereGeometry(o.foe ? 0.2 : 0.15, 12, 9), new THREE.MeshBasicMaterial({ color: new THREE.Color(o.c).multiplyScalar(2.4) })), new THREE.Mesh(new THREE.SphereGeometry(o.foe ? 0.11 : 0.085, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff').multiplyScalar(3), depthTest: false }))); }
    m.position.copy(p); this.group.add(m); this.shots.push({ m, p: p.clone(), v, r: o.r ?? 0.45, dmg: o.dmg, foe: o.foe, t: o.t ?? (o.foe ? 4 : 1.1), fl: o.fl, home: o.home, hit: new Set(), c: o.c });
  }
  private fly(dt: number, fdt: number) {
    this.shots = this.shots.filter((s) => {
      const d = s.foe ? fdt : dt; s.t -= d; if (s.home && !s.home.dead && !s.foe) { const w = s.home.center.sub(s.p).normalize().multiplyScalar(s.v.length()); s.v.lerp(w, Math.min(1, d * 8)); } s.p.addScaledVector(s.v, d); s.m.position.copy(s.p); s.m.rotation.y = Math.atan2(s.v.x, s.v.z); s.m.rotation.z += d * 9; if (Math.random() < 0.5) this.S.fx.emit(s.p, { n: 1, color: s.c, speed: 0.5, size: 0.14, life: 0.3, g: 0, hot: 1.6 }); let end = s.t <= 0;
      if (s.foe) { const q = this.pos.clone().add(new V3(0, 0.9, 0)); if (Math.hypot(q.x - s.p.x, q.z - s.p.z) < s.r + 0.3 && Math.abs(q.y - s.p.y) < 1) { if (this.iframe > 0) { if (this.st === 'dodge') this.perfectDodge(); } else { this.hurtMe(s.dmg, s.p.clone().sub(s.v)); end = true; } } }
      else for (const e of this.foes) if (!e.dead && !s.hit.has(e) && e.st !== 'spawn') { const c = e.center; if (Math.hypot(c.x - s.p.x, c.z - s.p.z) < s.r + e.model.r * 0.8 && Math.abs(c.y - s.p.y) < e.model.h * 0.6 + 0.3) { s.hit.add(e); this.hurtFoe(e, s.dmg, { dir: s.v.clone().setY(0).normalize() }); this.S.shake(0.05); end = true; break; } }
      if (!end && s.p.y < this.level.ground(s.p.x, s.p.y + 0.6, s.p.z) - 0.05) end = true; if (end) { this.vfx.spark(s.p, [s.c, '#ffffff'], 8, 0.7); s.m.removeFromParent(); } return !end;
    });
    // orbiting companions from some skills
    this.orbitT -= dt; const on = this.orbitT > 0 && this.orbit > 0; this.orbs.visible = on;
    if (on) { const M = new THREE.Matrix4(); const col = { star: '#ffe9a0', takoyaki: '#d98a3c', petal: '#ffffff' }[this.orbitK]; (this.orbs.material as THREE.MeshBasicMaterial).color.set(col).multiplyScalar(this.orbitK === 'star' ? 1.5 : 1.05); const s = this.orbitK === 'takoyaki' ? 1.5 : 1; for (let i = 0; i < 6; i++) { const a = this.time * 3.4 + (i / this.orbit) * 6.283; const r = i < this.orbit ? 1.7 : 0; const p = new V3(this.pos.x + Math.sin(a) * r, this.pos.y + 1 + Math.sin(a * 2) * 0.16, this.pos.z + Math.cos(a) * r); M.makeScale(i < this.orbit ? s : 0, i < this.orbit ? s : 0, i < this.orbit ? s : 0); M.setPosition(p); this.orbs.setMatrixAt(i, M); } this.orbs.instanceMatrix.needsUpdate = true; this.orbHit -= dt; if (this.orbHit <= 0) { this.orbHit = 0.7; if (this.orbitK === 'star') { const t = this.pick(9); if (t) this.shoot(this.pos.clone().add(new V3(0, 1.7, 0)), new V3(0, 6, 0).add(t.pos.clone().sub(this.pos).normalize().multiplyScalar(10)), { dmg: 0.42, foe: false, fl: this.hero.fl, home: t, c: '#ffe08a' }); } else for (const e of [...this.foes]) if (!e.dead && Math.hypot(e.pos.x - this.pos.x, e.pos.z - this.pos.z) - e.model.r < 2.2 && Math.abs(e.pos.y - this.pos.y) < 3) this.hurtFoe(e, 0.42, { dir: e.pos.clone().sub(this.pos).setY(0).normalize() }); } }
  }
  private orbHit = 0;

  // ---------- enemies ----------
  spawn(kind: string, p: THREE.Vector3, r: Roof, lvl: number) { const e = new Enemy(kind, FOES[kind], makeFoe(kind), lvl, r); e.pos.copy(p); if (kind !== 'longquiet') e.pos.y = this.level.ground(p.x, r.y + 3, p.z); e.yaw = Math.atan2(this.pos.x - p.x, this.pos.z - p.z); e.g.position.copy(e.pos); this.group.add(e.g, e.sh); this.foes.push(e); this.vfx.pillar(e.pos.clone(), 0.9, 3, '#9a7bff', 0.7); return e; }
  clearFoes() { this.foes.forEach((e) => { e.g.removeFromParent(); e.sh.removeFromParent(); }); this.foes = []; this.camp = null; this.wave = -1; this.target = null; this.lock = false; hud({ boss: null, fight: false, foes: [] }); }
  private enemies(dt: number) {
    const busy = this.foes.filter((e) => e.wind > 0 || e.atkT > 0).length;
    for (const e of [...this.foes]) {
      const u = e.model.u; e.t += dt; u.uFlash.value = Math.max(0, u.uFlash.value - dt * 7);
      if (e.dead) { e.dead += dt; u.uGone.value = Math.min(1, e.dead / (e.def.boss ? 1.8 : 0.7)); if (u.uGone.value >= 1) { e.g.removeFromParent(); e.sh.removeFromParent(); this.foes.splice(this.foes.indexOf(e), 1); } e.model.anim(this.time, dt, { move: 0, wind: 0, stun: 1, attack: 0 }); continue; }
      if (e.st === 'spawn') { u.uGone.value = Math.max(0, 1 - e.t / 0.7); if (e.t > 0.75) { e.st = 'chase'; u.uGone.value = 0; } } e.slow -= dt; e.defD -= dt; e.atkD -= dt; e.flinch -= dt; e.flinchCd -= dt; e.cd -= dt * (e.slow > 0 ? 0.5 : 1);
      if (e.burn > 0) { e.burn -= dt; e.burnT -= dt; if (e.burnT <= 0) { e.burnT = 0.6; this.hurtFoe(e, 0, { raw: e.burnN, quiet: true }); this.S.fx.emit(e.center, { n: 5, color: ['#ff7a3c', '#ffcf5c'], speed: 0.8, up: 2, size: 0.2, life: 0.6, g: 2 }); if (e.dead) continue; } }
      if (e.crack > 0) { e.crack -= dt; if (e.crack <= 0) { e.shell = e.def.shell; e.st = 'chase'; e.cd = 0.8; this.pop('Shell back', 'bad', e.center.add(new V3(0, 1, 0))); } }
      const spd = (e.slow > 0 ? 0.5 : 1) * (this.st === 'down' ? 0 : 1); e.move = 0;
      if (e.st !== 'spawn' && e.crack <= 0 && e.flinch <= 0) { if (e.kind === 'shush') this.aiShush(e, dt, spd); else if (e.kind === 'longquiet') this.aiWhale(e, dt); else if (e.kind.includes('moth')) this.aiMoth(e, dt, spd, busy); else this.aiGround(e, dt, spd, busy); }
      if (e.kind !== 'longquiet') { e.vel.x *= Math.exp(-dt * 5); e.vel.z *= Math.exp(-dt * 5); e.pos.addScaledVector(e.vel, dt); const g = this.level.ground(e.pos.x, e.pos.y + 0.6, e.pos.z); if (e.pos.y > g + 0.02 || e.vel.y > 0) e.vel.y -= 20 * dt; if (e.pos.y <= g) { e.pos.y = g; e.vel.y = Math.max(0, e.vel.y); } this.level.push(e.pos, e.model.r * 0.7, 1.6); const R = e.roof; e.pos.x = clamp(e.pos.x, R.x - R.w / 2 + 1, R.x + R.w / 2 - 1); e.pos.z = clamp(e.pos.z, R.z - R.d / 2 + 1, R.z + R.d / 2 - 1); if (e.pos.y < R.y - 3) e.pos.y = R.y + 2; for (const o of this.foes) if (o !== e && !o.dead && o.kind !== 'longquiet') { const dx = e.pos.x - o.pos.x; const dz = e.pos.z - o.pos.z; const q = Math.hypot(dx, dz); const m = (e.model.r + o.model.r) * 0.95; if (q < m && q > 0.01) { e.pos.x += (dx / q) * (m - q) * 0.3; e.pos.z += (dz / q) * (m - q) * 0.3; } } }
      if (e.atkT > 0) e.atkT = Math.max(0, e.atkT - dt * 2.2); u.uHot.value = e.wind > 0 ? e.wind * (0.6 + 0.4 * Math.sin(this.time * 30)) : 0; e.g.position.copy(e.pos); e.g.rotation.y = e.yaw; e.sh.position.set(e.pos.x, (e.kind === 'longquiet' ? e.roof.y : this.level.ground(e.pos.x, e.pos.y + 0.6, e.pos.z)) + 0.035, e.pos.z);
      e.model.anim(this.time + e.sideD, dt, { move: e.move, wind: e.wind, stun: e.crack > 0 || e.flinch > 0 ? 1 : 0, attack: e.atkT });
    }
  }
  private face(e: Enemy, dt: number, k = 6) { e.yaw += wrap(Math.atan2(this.pos.x - e.pos.x, this.pos.z - e.pos.z) - e.yaw) * Math.min(1, dt * k); }
  private walkTo(e: Enemy, d: THREE.Vector3, v: number, dt: number) { e.pos.x += d.x * v * dt; e.pos.z += d.z * v * dt; e.move = Math.min(1, v / 3); }
  private dmgOf(e: Enemy, m: number) { return e.atk * m * (e.atkD > 0 ? 0.75 : 1); }
  private aiGround(e: Enemy, dt: number, spd: number, busy: number) {
    const q = this.pos.clone().sub(e.pos); q.y = 0; const L = q.length(); q.normalize(); const big = e.kind === 'muffle'; const reach = big ? 2.8 : 3.4;
    if (e.wind > 0) { e.wind = Math.min(1, e.wind + (dt / (big ? 1.05 : 0.72)) * spd); if (!big) { this.face(e, dt, 3); } if (e.wind >= 1) { e.wind = 0; e.atkT = 1; e.cd = (big ? 1.9 : 1.4) + Math.random() * 1.4; if (big) { this.vfx.ring(e.aim.clone().add(new V3(0, 0.08, 0)), 3.7, '#ff9aa8', 0.5); this.vfx.spark(e.aim.clone().add(new V3(0, 0.3, 0)), ['#cbb6d8', '#fff'], 24, 1.4); this.S.shake(0.35); sound.thud(1); if (this.near(e.aim, 3.6) && this.pos.y - e.aim.y < 1) this.hurtMe(this.dmgOf(e, 1.25), e.pos, { heavy: true }); } else { e.st = 'leap'; const d = e.aim.clone().sub(e.pos); d.y = 0; e.vel.copy(d.multiplyScalar(2.9)); e.hitThis = false; } } return; }
    if (e.st === 'leap') { if (e.atkT < 0.42 && !e.hitThis) { e.hitThis = true; this.vfx.ring(e.pos.clone().add(new V3(0, 0.08, 0)), 1.9, '#ff9aa8', 0.35); sound.thud(0.6); if (this.near(e.pos, 1.75) && this.pos.y - e.pos.y < 1.1) this.hurtMe(this.dmgOf(e, 1), e.pos); } if (e.atkT <= 0) e.st = 'chase'; return; }
    this.face(e, dt); if (L < reach && e.cd <= 0 && busy < 2 + Math.floor(e.lvl / 10) && Math.abs(this.pos.y - e.pos.y) < 2) { e.wind = 0.01; e.aim.copy(big ? e.pos : this.pos); e.aim.y = this.level.ground(e.aim.x, e.pos.y + 1, e.aim.z); this.vfx.warn(e.aim, big ? 3.6 : 1.8, (big ? 1.05 : 0.95) / Math.max(0.3, spd)); sound.warn(); return; }
    const v = (big ? 2.2 : 3.8) * spd; if (L > reach * 0.8) this.walkTo(e, q, v, dt); else if (e.cd > 0) { const s = new V3(q.z * e.sideD, 0, -q.x * e.sideD); if (L < reach * 0.5) s.addScaledVector(q, -0.8); this.walkTo(e, s, v * 0.45, dt); }
  }
  private near(p: THREE.Vector3, r: number) { return Math.hypot(this.pos.x - p.x, this.pos.z - p.z) < r + 0.25; }
  private aiMoth(e: Enemy, dt: number, spd: number, busy: number) {
    const q = this.pos.clone().sub(e.pos); q.y = 0; const L = q.length(); q.normalize(); this.face(e, dt, 5);
    if (e.wind > 0) { e.wind = Math.min(1, e.wind + (dt / 0.8) * spd); e.aim.copy(this.pos); if (e.wind >= 1) { e.wind = 0; e.atkT = 1; e.cd = 1.9 + Math.random() * 1.5; const n = e.kind === 'pinkmoth' ? 3 : 1; const o = e.pos.clone().add(new V3(0, 1.35, 0)); const t = this.pos.clone().add(new V3(0, 0.9, 0)).sub(o).normalize(); const a = Math.atan2(t.x, t.z); for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * 0.32; const h = Math.hypot(t.x, t.z); this.shoot(o.clone(), new V3(Math.sin(b) * h, t.y, Math.cos(b) * h).multiplyScalar(9.5), { dmg: this.dmgOf(e, 0.85), foe: true, fl: e.def.flavour, c: n > 1 ? '#ff7fb0' : '#ffb04c' }); } sound.zap(); } return; }
    if (e.cd <= 0 && L < 12 && busy < 3) { e.wind = 0.01; sound.warn(); return; } const s = new V3(q.z * e.sideD, 0, -q.x * e.sideD); if (L > 7.5) s.addScaledVector(q, 1.4); else if (L < 4.6) s.addScaledVector(q, -1.5); this.walkTo(e, s.normalize(), 2.7 * spd, dt); if (Math.random() < dt * 0.25) e.sideD *= -1;
  }
  private aiShush(e: Enemy, dt: number, spd: number) {
    const q = this.pos.clone().sub(e.pos); q.y = 0; const L = q.length(); q.normalize(); const hurt = 1 - e.hp / e.max; const fast = 1 + hurt * 0.45;
    if (hurt > 0.35 + e.phase * 0.32 && e.phase < 2) { e.phase++; this.say([{ t: e.phase === 1 ? 'It turns a page. More of them come out from between the shelves.' : 'Its spectacles crack. Somewhere, very faintly, a kettle starts to sing.' }]); for (let i = 0; i < 2 + e.phase; i++) { const a = Math.random() * 6.28; this.spawn(e.phase === 1 ? 'mumble' : 'hotmumble', e.pos.clone().add(new V3(Math.sin(a) * 4, 0, Math.cos(a) * 4)), e.roof, e.lvl - 6); } this.vfx.ring(e.pos.clone().add(new V3(0, 0.1, 0)), 7, '#ff9ab8', 0.7); }
    if (e.wind > 0) {
      const T = { slash: 0.72, cards: 0.8, hush: 1.2, blink: 0.95 }[e.st as 'slash'] ?? 1; e.wind = Math.min(1, e.wind + (dt / T) * fast * spd); if (e.st === 'slash' || e.st === 'cards') this.face(e, dt, 4); if (e.wind < 1) return; e.wind = 0; e.atkT = 1; e.cd = (0.9 + Math.random() * 0.8) / fast;
      if (e.st === 'slash') { this.vfx.slash(e.pos.clone().add(new V3(0, 1.1, 0)), e.yaw, { r: 4.6, c: '#ff7fb0', d: 0.36 }); sound.heave(); if (L < 4.7 && Math.abs(wrap(Math.atan2(q.x, q.z) - e.yaw)) < 1.35) this.hurtMe(this.dmgOf(e, 1.1), e.pos, { heavy: true }); }
      if (e.st === 'cards') { const o = e.pos.clone().add(new V3(0, 1.3, 0)); const n = 5 + e.phase * 2; for (let i = 0; i < n; i++) { const a = e.yaw + (i - (n - 1) / 2) * 0.24; this.shoot(o.clone(), new V3(Math.sin(a), -0.03, Math.cos(a)).multiplyScalar(11), { dmg: this.dmgOf(e, 0.7), foe: true, fl: 'bitter', c: '#ff9ab8', card: true, t: 2.4 }); } sound.zap(); }
      if (e.st === 'hush') { this.vfx.ring(e.pos.clone().add(new V3(0, 0.25, 0)), 15, '#ffb0c8', 1.15); this.waves.push({ p: e.pos.clone(), r: 0.5, v: 13.5, max: 15, dmg: this.dmgOf(e, 1), hit: false }); this.S.shake(0.4); sound.boom(); }
      if (e.st === 'blink') { e.pos.x = e.aim.x; e.pos.z = e.aim.z; this.vfx.ring(e.pos.clone().add(new V3(0, 0.1, 0)), 3.6, '#ff7fb0'); this.vfx.pillar(e.pos.clone(), 1.8, 5, '#ff7fb0', 0.5); this.S.shake(0.4); sound.thud(1); if (this.near(e.aim, 3.3) && this.pos.y - e.pos.y < 1.4) this.hurtMe(this.dmgOf(e, 1.2), e.pos, { heavy: true }); }
      e.st = 'chase'; return;
    }
    this.face(e, dt, 4); if (e.cd <= 0) { e.count++; const r = Math.random(); e.st = L < 4.2 ? (r < 0.55 ? 'slash' : r < 0.8 ? 'hush' : 'blink') : r < 0.45 ? 'cards' : r < 0.75 ? 'blink' : 'hush'; e.wind = 0.01; sound.warn(); const k = 1 / (fast * Math.max(0.3, spd)); if (e.st === 'blink') { e.aim.copy(this.pos).addScaledVector(q, 1); e.aim.y = e.pos.y; this.vfx.warn(e.aim, 3.4, 0.95 * k); } if (e.st === 'hush') this.vfx.warn(e.pos, 4, 1.2 * k); if (e.st === 'slash') { e.aim.copy(this.pos); this.vfx.warn(e.pos, 4.6, 0.72 * k); } if (e.st === 'cards') e.aim.copy(this.pos); return; }
    if (L > 3.6) this.walkTo(e, q, 2.7 * fast * spd, dt); else { this.walkTo(e, new V3(q.z * e.sideD, 0, -q.x * e.sideD), 1.4 * spd, dt); }
  }
  private waves: { p: THREE.Vector3; r: number; v: number; max: number; dmg: number; hit: boolean }[] = [];
  private aiWhale(e: Enemy, dt: number) {
    const R = e.roof; const hurt = 1 - e.hp / e.max; const C = new V3(R.x, R.y, R.z); const fast = 1 + hurt * 0.4; e.count -= dt * fast; const goto = (p: THREE.Vector3, k: number) => { const d = p.clone().sub(e.pos); e.pos.addScaledVector(d, Math.min(1, dt * k)); };
    const look = (d: THREE.Vector3, k = 4) => { if (d.lengthSq() > 0.001) e.yaw += wrap(Math.atan2(d.x, d.z) - e.yaw) * Math.min(1, dt * k); };
    if (e.st === 'chase') { e.st = 'swim'; e.count = 3; }
    if (e.st === 'swim') { e.air = true; const a = this.time * 0.5 * fast; const p = C.clone().add(new V3(Math.sin(a) * 24, 5.5 + Math.sin(this.time) * 1.2, Math.cos(a) * 20)); look(p.clone().sub(e.pos)); goto(p, 1.4); if (e.count <= 0) { e.phase = (e.phase + 1) % 4; if (e.phase === 0) { e.st = 'rest'; e.count = 2.2; } else if (e.phase === 2) { e.st = 'rain'; e.count = 3.4; e.cd = 0; } else { e.st = 'line'; e.count = 1.5; const an = Math.atan2(e.pos.x - C.x, e.pos.z - C.z); e.aim.set(Math.sin(an), 0, Math.cos(an)); const w = this.pos.clone(); w.y = R.y; this.vfx.lane(w, an, 6.4, 46, 1.5 / fast); sound.charge(3); e.wind = 0.01; this.from.copy(w).addScaledVector(e.aim, 26); this.to2.copy(w).addScaledVector(e.aim, -28); } } }
    else if (e.st === 'line') { e.wind = Math.min(1, e.wind + (dt * fast) / 1.5); goto(this.from.clone().setY(R.y + 2.6), 3); look(this.to2.clone().sub(this.from), 6); if (e.count <= 0) { e.st = 'dive'; e.count = 1; e.hitThis = false; e.wind = 0; e.atkT = 1; sound.boom(); this.S.shake(0.5); } }
    else if (e.st === 'dive') { const k = 1 - Math.max(0, e.count); e.pos.lerpVectors(this.from, this.to2, k); e.pos.y = R.y + 2.5 - Math.sin(k * Math.PI) * 0.6; this.S.fx.emit(e.pos.clone().add(new V3((Math.random() - 0.5) * 5, -1.6, 0)), { n: 4, color: ['#8fc4ff', '#ffffff'], speed: 4, up: 3, size: 0.3, life: 0.7 }); const d = this.pos.clone().sub(e.pos); const lx = d.x * Math.cos(e.yaw) - d.z * Math.sin(e.yaw); const lz = d.x * Math.sin(e.yaw) + d.z * Math.cos(e.yaw); if (!e.hitThis && Math.abs(lx) < 3 && Math.abs(lz) < 5 && this.pos.y < R.y + 4.4) { if (this.hurtMe(this.dmgOf(e, 1.3), e.pos, { heavy: true })) e.hitThis = true; } if (e.count <= 0) { e.st = 'swim'; e.count = 2.6; } }
    else if (e.st === 'rain') { const p = C.clone().add(new V3(Math.sin(this.time * 0.7) * 7, 9, -14)); goto(p, 1.6); look(this.pos.clone().sub(e.pos)); e.cd -= dt * fast; if (e.cd <= 0 && e.count > 0.5) { e.cd = 0.34; const t = this.pos.clone().add(new V3((Math.random() - 0.5) * 7, 0, (Math.random() - 0.5) * 7)); t.y = R.y; const dl = 1.05; this.vfx.warn(t, 2, dl); this.drops.push({ p: t, t: dl, dmg: this.dmgOf(e, 0.8), from: e.pos.clone() }); } if (e.count <= 0) { e.st = 'swim'; e.count = 2.4; } }
    else if (e.st === 'rest') { const p = new V3(R.x, R.y + 1.75, R.z + 15.5); goto(p, 2); look(new V3(0, 0, -1), 4); if (e.count <= 0 && e.air) { e.air = false; e.count = 7.5; this.S.shake(0.6); sound.thud(1); this.vfx.ring(new V3(R.x, R.y + 0.1, R.z + 9), 7, '#8fc4ff', 0.7); this.pop('Tired out', 'good', e.center.add(new V3(0, 3, -4))); } else if (e.count <= 0 && !e.air) { e.air = true; e.st = 'swim'; e.count = 3; this.vfx.ring(new V3(R.x, R.y + 0.1, R.z + 10), 9, '#ff9aa8', 0.7); if (this.near(new V3(R.x, 0, R.z + 11), 7)) this.hurtMe(this.dmgOf(e, 0.7), e.pos, { heavy: true }); } }
    if (e.crack > 0) e.st = 'rest';
  }
  private from = new V3(); private to2 = new V3(); private drops: { p: THREE.Vector3; t: number; dmg: number; from: THREE.Vector3 }[] = [];

  // ---------- roofs ----------
  start(r: Roof) { this.clearFoes(); this.campReady = null; this.camp = r; this.wave = -1; this.away = 0; hud({ fight: true }); const boss = r.id === 'library' || r.id === 'harbour'; music(boss ? 'boss' : 'battle'); this.nextWave(); }
  private nextWave() {
    const r = this.camp!; this.wave++; const w = r.camp[this.wave]; if (!w) { this.cleared(); return; } const lv = LEVELS[r.id];
    if (w[0] === 'shush') { this.spawn('shush', new V3(r.x, r.y, r.z - 6), r, lv); this.S.sky.mood('red'); } else if (w[0] === 'longquiet') { const e = this.spawn('longquiet', new V3(r.x, r.y + 6, r.z + 30), r, lv); e.shell = e.def.shell; this.S.sky.mood('deep'); }
    else w.forEach((k, i) => { const a = (i / w.length) * 6.283 + 0.6; let p = new V3(r.x + Math.sin(a) * 4.6, r.y, r.z + Math.cos(a) * 4.2); if (p.distanceTo(this.pos) < 3) p = new V3(r.x - Math.sin(a) * 5, r.y, r.z - Math.cos(a) * 5); this.level.push(p, 0.8, 1.6); this.spawn(k, p, r, lv); });
    sound.warn();
  }
  private cleared() { const r = this.camp!; const lit = useGame.getState().walk.lit.includes(r.id); hud({ fight: false, boss: null }); music('roofs'); useGame.getState().bump('battle'); for (const h of this.heroes) useGame.getState().bondUp(h.id, 14); if (lit) { const p = PAY[r.id]; const pay = { moons: 15, coins: Math.round(p.coins * 0.6), syrup: Math.round(p.syrup * 0.55) }; this.pay(pay); this.note(`Rematch won. ${pay.syrup} syrup, ${pay.coins} coins`); this.camp = null; this.wave = -1; this.S.sky.mood('night'); return; } this.campReady = r.id; this.camp = null; this.wave = -1; sound.win(); this.hero.pup.play('cheer'); this.say([{ t: r.id === 'library' ? 'It closes the book, very gently, and is gone. The lantern behind the desk is waiting.' : r.id === 'harbour' ? 'It lets out one long breath, and all the gulls come back at once. Light the last lantern.' : 'Quiet again, but the ordinary kind. Light the lantern.' }]); }
  private pay(p: { moons: number; coins: number; syrup: number }) { const g = useGame.getState(); g.set({ moons: g.moons + p.moons, coins: g.coins + p.coins, syrup: g.syrup + p.syrup }); }
  note(t: string) { hud({ note: t }); this.noteT = 3.2; } private noteT = 0;
  private light(id: string) {
    const r = this.level.R(id); const g = useGame.getState(); this.campReady = null; this.subs = []; this.subT = 0; hud({ sub: null, prompt: null }); const lit = [...g.walk.lit, id]; g.set({ walk: { ...g.walk, lit, last: id } }); this.pay(PAY[id]); this.vel.set(0, 0, 0); this.to('free'); this.heroes.forEach((h) => { h.hp = h.max; h.dead = false; h.en = Math.min(100, h.en + 40); }); this.hero.fig.setMood('joy'); sound.charge(4); this.S.sky.mood('night'); const L = r.lamp; const a0 = Math.atan2(this.pos.x - L.x, this.pos.z - L.z);
    let done = false; let bn = 0; this.S.run((dt) => { r.u.uLit.value = Math.min(1, r.u.uLit.value + dt * 0.34); if (r.u.uLit.value > 0.02 && !done) { done = true; this.S.flash(0.7, '#ffe6b0'); sound.burst(5); this.vfx.pillar(L.clone(), 2.6, 14, '#ffc46a', 1.4); } bn += dt; if (bn > 0.32) { bn = 0; this.S.boom(L.x + (Math.random() - 0.5) * 34, L.y + 13 + Math.random() * 9, L.z + (this.camPos.z > L.z ? -26 : 26) + (Math.random() - 0.5) * 10); } return r.u.uLit.value >= 1; });
    this.cine = { t: 0, d: 4.2, fn: (k) => { const a = a0 + 0.5 + k * 0.9; const R = 6 + k * 9; return { p: L.clone().add(new V3(Math.sin(a) * R, 2.4 + k * 5, Math.cos(a) * R)), l: L.clone().add(new V3(0, 2.6, 0)), fov: 56 }; }, end: () => { this.hero.fig.setMood('calm'); const all = ROOF_ORDER.every((x) => lit.includes(x)); hud({ lit: lit.length, result: { title: r.name, pay: PAY[id] } }); this.input.release(); this.after = id === 'library' || id === 'harbour' ? id : all && ROOF_ORDER.includes(id) ? 'bridge' : null; } };
  }
  private after: string | null = null;
  closeResult() {
    hud({ result: null }); this.input.flush(); const a = this.after; this.after = null; this.gates(); if (a === 'library') this.onExit('shushEnd'); else if (a === 'harbour') this.onExit('end');
    else if (a === 'bridge') { sound.win(); this.cine = { t: 0, d: 4.4, fn: (k) => ({ p: new V3(9 - k * 5, 13 + k * 3, -40 - k * 4), l: new V3(0, 10.6 + k * 2, -56), fov: 54 }) }; this.say([{ who: 'hina', t: 'Look! There\'s a bridge! Was there always a bridge?' }, { who: 'toma', t: 'That\'s the old reading room. It\'s been shut for years.' }]); }
  }
  private camps(dt: number) {
    if (this.noteT > 0 && (this.noteT -= dt) <= 0) hud({ note: null }); const at = this.level.roofAt(this.pos); if (at !== this.here) { this.here = at; if (at) { const n = at === 'market' ? 'Night market' : this.level.R(at).name; hud({ area: n }); this.areaT = 2.6; } } if (this.areaT > 0 && (this.areaT -= dt) <= 0) hud({ area: null });
    const lit = useGame.getState().walk.lit;
    if (!this.camp && !this.cine && at && at !== 'market' && !lit.includes(at) && this.campReady !== at && this.grounded) { const r = this.level.R(at); const inside = Math.abs(this.pos.x - r.x) < r.w / 2 - 2 && Math.abs(this.pos.z - r.z) < r.d / 2 - 2; if (inside) { if (at === 'library' && !useGame.getState().seen.r1) { this.onExit('shush'); return; } this.start(r); } }
    if (this.camp) { const r = this.camp; const out = Math.abs(this.pos.x - r.x) > r.w / 2 + 9 || Math.abs(this.pos.z - r.z) > r.d / 2 + 9 || this.pos.y < r.y - 8; this.away = out ? this.away + dt : 0; if (this.away > 3.5) { this.clearFoes(); music('roofs'); this.S.sky.mood('night'); this.note('The Hush settles back over the roof'); return; } if (!this.foes.some((e) => !e.dead) && this.foes.length === 0) this.nextWave(); }
    this.waves = this.waves.filter((w) => { w.r += w.v * dt * this.slow; const d = Math.hypot(this.pos.x - w.p.x, this.pos.z - w.p.z); if (!w.hit && Math.abs(d - w.r) < 0.7 && this.pos.y - w.p.y < 0.75) { w.hit = true; this.hurtMe(w.dmg, w.p, { heavy: true }); } return w.r < w.max; });
    this.drops = this.drops.filter((d) => { d.t -= dt * this.slow; if (d.t > 0) return true; this.vfx.pillar(d.p, 1.4, 5, '#5ba8ff', 0.4); this.vfx.ring(d.p.clone().add(new V3(0, 0.1, 0)), 2.2, '#8fc4ff', 0.35); sound.thud(0.5); if (this.near(d.p, 1.9) && this.pos.y - d.p.y < 1.4) this.hurtMe(d.dmg, d.from); return false; });
    this.hitsT -= dt; if (this.hitsT <= 0) this.hits = 0;
  }
  private here: string | null = null; private areaT = 0;
  private prompt: { t: string; fn: () => void } | null = null;
  private use() { if (this.prompt && (this.st === 'free' || this.st === 'atk')) { const p = this.prompt; p.fn(); } }
  private things(dt: number) {
    const g = useGame.getState(); let p: Walk['prompt'] = null;
    for (const j of this.level.jars) { const m = this.level.jarMesh.get(j.id)!; if (m.visible && j.p.distanceTo(this.pos.clone().add(new V3(0, 0.8, 0))) < 1.35) { m.visible = false; g.set({ moons: g.moons + 25, walk: { ...g.walk, jars: [...g.walk.jars, j.id] } }); sound.jar(j.note); this.S.fx.emit(j.p, { n: 30, color: ['#ffd76a', '#fff', '#ffb0c0'], speed: 3, up: 1, size: 0.18, life: 0.9, g: -1, shape: 1 }); this.note(`Lost sound: ${j.label}. 25 moonlets`); hud({ jars: g.walk.jars.length + 1 }); } }
    if (this.st === 'free' && !this.camp && !this.cine) {
      for (const r of this.level.roofs) if (Math.hypot(this.pos.x - r.lamp.x, this.pos.z - r.lamp.z) < 2.9 && Math.abs(this.pos.y - r.y) < 2) { if (this.campReady === r.id) p = { t: 'Light the lantern', fn: () => this.light(r.id) }; else if (g.walk.lit.includes(r.id)) p = { t: 'Rest at the lantern', fn: () => { this.heroes.forEach((h) => { h.hp = h.max; h.dead = false; }); g.set({ walk: { ...useGame.getState().walk, last: r.id } }); sound.heal(); this.input.release(); hud({ lantern: r.id }); } }; }
      if (Math.hypot(this.pos.x, this.pos.z + 3.6) < 1.9 && Math.abs(this.pos.y) < 1) p = { t: 'Turn the crank', fn: () => this.onExit('summon') };
      for (const n of this.npcs) { const d = Math.hypot(this.pos.x - n.at.x, this.pos.z - n.at.z); if (d < 2.9 && Math.abs(this.pos.y) < 1) p = { t: `Talk to ${K[n.id].name}`, fn: () => { const l = K[n.id].lines[n.line++ % 5]; this.subs = []; this.subT = 0; this.say([{ who: n.id, t: l.t }]); n.fig.setMood(l.m === 'joy' || l.m === 'happy' ? 'joy' : l.m === 'angry' ? 'angry' : 'calm'); n.pup.play('wave'); this.later(2.6, () => { n.fig.setMood('calm'); n.pup.play('idle'); }); useGame.getState().talk(n.id); } }; }
    }
    if (this.st === 'free' || this.st === 'glide') for (const c of this.level.cables) for (const [a, b] of [[c.a, c.b], [c.b, c.a]]) if (Math.hypot(this.pos.x - a.x, this.pos.z - a.z) < 1.9 && Math.abs(this.pos.y + 2 - a.y) < 2.4) p = { t: 'Ride the cable', fn: () => { this.cable = { a, b, t: 0.02, L: a.distanceTo(b) }; this.to('ride'); this.grounded = false; this.weaponT = 0; this.yaw = Math.atan2(b.x - a.x, b.z - a.z); sound.dash(); } };
    if ((p?.t ?? null) !== (this.prompt?.t ?? null)) hud({ prompt: p?.t ?? null }); this.prompt = p;
    for (const n of this.npcs) { const d = this.pos.distanceTo(n.at); if (d > 34) { n.fig.root.visible = false; continue; } n.fig.root.visible = true; n.pup.advance(dt); if (n.pup.clipName === '') n.pup.play('idle'); const want = Math.atan2(this.pos.x - n.at.x, this.pos.z - n.at.z); n.pup.lookY = d < 6 ? clamp(wrap(want - n.yaw) * 57.3, -70, 70) : 0; n.pup.apply(sample(n.pup.clip ?? CLIPS.idle, n.pup.t), dt, 9); n.pup.secondary(dt, new V3(), n.yaw); n.fig.tick(dt); }
    const T = this.pick(12); const show = this.lock ? this.target : this.camp ? T : null; this.tgtRing.visible = !!show; if (show) { this.tgtRing.position.set(show.pos.x, (show.kind === 'longquiet' ? show.roof.y : show.pos.y) + 0.06, show.pos.z); this.tgtRing.scale.setScalar(show.model.r * 1.25 + Math.sin(this.time * 6) * 0.05); this.tgtRing.rotation.y = this.time; } if (this.lock && (!this.target || this.target.dead)) { this.target = this.pick(16); if (!this.target) this.lock = false; }
    this.marker.visible = !!this.campReady; if (this.campReady) { const r = this.level.R(this.campReady); this.marker.position.set(r.lamp.x, r.y + 0.07, r.lamp.z); this.marker.scale.setScalar(2.4 + Math.sin(this.time * 4) * 0.12); }
    if (this.grounded) this.airDash = false;
  }
  private heroesUp(dt: number) { void dt; if (this.casting?.ult) return; if (this.hero.id === 'hina' && this.st === 'cast' && this.lungeCast) { this.vel.x = Math.sin(this.yaw) * this.lungeCast; this.vel.z = Math.cos(this.yaw) * this.lungeCast; } else if (this.st !== 'cast') this.lungeCast = 0; }

  // ---------- camera ----------
  private camera(dt: number, raw: number) {
    const cam = this.S.cam; const I = this.input;
    if (this.cine) { const c = this.cine; c.t += dt; const k = Math.min(1, c.t / c.d); const q = c.fn(k * k * (3 - 2 * k)); const j = this.camPos.lengthSq() === 0 ? 1 : Math.min(1, raw * 9); this.camPos.lerp(q.p, j); this.camL.lerp(q.l, j); this.fov += ((q.fov ?? 55) - this.fov) * Math.min(1, raw * 6); cam.position.copy(this.camPos); cam.lookAt(this.camL); if (c.t >= c.d) { this.cine = null; c.end?.(); } }
    else {
      const inv = useGame.getState().opt.invert ? -1 : 1; this.camY -= I.lx; this.camP = clamp(this.camP + I.ly * inv, -0.5, 1.25); this.camD = clamp(this.camD + I.zoom, 2.6, 7.5);
      if (this.lock && this.target) { const a = Math.atan2(this.pos.x - this.target.pos.x, this.pos.z - this.target.pos.z); this.camY += wrap(a - this.camY) * Math.min(1, raw * 4.5); this.camP += (0.24 - this.camP) * Math.min(1, raw * 2); } else if ((I.device !== 'keys' || !I.locked) && Math.abs(I.mx) > 0.2 && !I.lx && this.st !== 'atk') this.camY -= I.mx * raw * 0.9;
      const big = this.foes.some((e) => e.kind === 'longquiet' && !e.dead); const air = this.st === 'glide' ? 1.4 : 0; const D = this.camD + (this.camp ? 0.9 : 0) + (big ? 3 : 0) + air; const tall = this.S.W / this.S.H < 1; const f = this.pos.clone().add(new V3(0, 1.38, 0)); if (this.lock && this.target) f.lerp(this.target.center, 0.16);
      const dir = new V3(Math.sin(this.camY) * Math.cos(this.camP), Math.sin(this.camP), Math.cos(this.camY) * Math.cos(this.camP)); const goal = f.clone().addScaledVector(dir, D * (tall ? 1.25 : 1)); const hit = this.level.ray(f, goal); const far = D * (tall ? 1.25 : 1); const want = hit < 1 ? Math.max(0.9, far * hit - 0.2) : far; this.camDN = want < this.camDN || this.camPos.lengthSq() === 0 ? want + (hit < 1 ? 0 : (this.camDN - want) * Math.exp(-raw * 5)) : this.camDN + (want - this.camDN) * Math.min(1, raw * 3.5); const p = f.clone().addScaledVector(dir, this.camDN); p.y = Math.max(p.y, this.level.ground(p.x, p.y + 0.8, p.z) + 0.25);
      if (this.camPos.lengthSq() === 0) { this.camPos.copy(p); this.camL.copy(f); } this.camL.lerp(f, Math.min(1, raw * 15)); this.camPos.copy(p.add(this.camL).sub(f)); const sp = Math.hypot(this.vel.x, this.vel.z); this.fov += ((tall ? 66 : 55) + clamp((sp - 6) * 1.4, 0, 9) - this.fov) * Math.min(1, raw * 5); cam.position.copy(this.camPos); cam.lookAt(this.camL);
    }
    const sk = this.S.shakeAmt; if (sk > 0.002) { cam.position.x += (Math.random() - 0.5) * sk * 0.5; cam.position.y += (Math.random() - 0.5) * sk * 0.5; this.S.shakeAmt *= Math.exp(-raw * 8); } cam.fov = this.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); void this.kick;
    // the figure fades when the camera is on top of it
    const h = this.hero; if (h) { const fade = this.cine ? 1 : clamp((this.camDN - 0.8) / 0.9, 0.12, 1); h.fig.own.uFade.value = fade; if (fade < 0.6) h.prop.g.visible = false; }
  }
  // ---------- first-time tips ----------
  private tips: { id: string; when: () => boolean; done: () => boolean }[] = [
    { id: 'move', when: () => !this.camp, done: () => this.did.move > 9 },
    { id: 'jump', when: () => !this.camp && this.did.move > 14, done: () => this.did.glide > 0.5 },
    { id: 'fight', when: () => !!this.camp, done: () => this.did.hit >= 3 },
    { id: 'dodge', when: () => !!this.camp && this.foes.some((e) => e.wind > 0), done: () => this.did.dodge >= 2 },
    { id: 'skill', when: () => !!this.camp && this.did.hit > 7 && this.hero?.cd <= 0, done: () => this.did.skill > 0 },
    { id: 'swap', when: () => !!this.camp && this.did.hit > 14 && this.heroes.length > 1, done: () => this.did.swap > 0 },
    { id: 'ult', when: () => !!this.camp && this.hero?.en >= 100, done: () => this.did.ult > 0 },
    { id: 'shell', when: () => this.foes.some((e) => e.crack > 0), done: () => false },
    { id: 'sprint', when: () => !this.camp && this.did.move > 60, done: () => this.did.sprint > 1 },
    { id: 'lock', when: () => this.foes.some((e) => e.def.boss), done: () => this.lock },
    { id: 'cable', when: () => this.prompt?.t === 'Ride the cable', done: () => this.st === 'ride' },
  ];
  private did = { move: 0, glide: 0, hit: 0, dodge: 0, skill: 0, swap: 0, ult: 0, sprint: 0 };
  private tipOn: string | null = null; private tipT = 0; private tipGap = 0;
  private tip(): string | null {
    const seen = useGame.getState().seen; this.tipT += 0.08; this.tipGap -= 0.08;
    if (this.cine) return null;
    if (this.tipOn) { const t = this.tips.find((x) => x.id === this.tipOn)!; if (t.done() || this.tipT > 11 || (!t.when() && this.tipT > 4)) { useGame.getState().see(`t_${this.tipOn}`); this.tipOn = null; this.tipGap = 1.2; } }
    if (!this.tipOn && this.tipGap <= 0) { const t = this.tips.find((x) => !seen[`t_${x.id}`] && x.when()); if (t) { this.tipOn = t.id; this.tipT = 0; } }
    return this.tipOn;
  }
  // ---------- hud ----------
  pop(text: string, kind: string, p: THREE.Vector3, color?: string) { this.onPop({ text, kind, p, color }); }
  goal(): { t: string; p: THREE.Vector3 | null } {
    const lit = useGame.getState().walk.lit; if (this.campReady) { const r = this.level.R(this.campReady); return { t: 'Light the lantern', p: r.lamp.clone().add(new V3(0, 2.6, 0)) }; } if (this.camp) return { t: this.camp.id === 'library' ? 'See off the Shush' : this.camp.id === 'harbour' ? 'Quieten the Long Quiet' : `Clear the ${this.camp.name.toLowerCase()}`, p: null };
    const n = ROOF_ORDER.find((r) => !lit.includes(r)) ?? (!lit.includes('library') ? 'library' : !lit.includes('harbour') ? 'harbour' : null); if (!n) return { t: 'Every roof is lit. Find the last sounds', p: null }; const r = this.level.R(n); return { t: n === 'library' ? 'Cross the lantern bridge' : n === 'harbour' ? 'Follow the pier to the harbour' : `Relight the ${r.name.toLowerCase()}`, p: r.lamp.clone().add(new V3(0, 3, 0)) };
  }
  private push(full = false) {
    void full; const b = this.foes.find((e) => e.def.boss && !e.dead); const s = useWalk.getState(); const g = this.goal().t;
    hud({ heroes: this.heroes.map((h) => ({ id: h.id, hp: h.hp, max: h.max, en: h.en, cd: h.cd, cdMax: KITS[h.id].skill.cd, dead: h.dead, shield: h === this.hero ? this.shield : 0 })), active: this.cur, combo: this.hits, foes: this.foes.filter((e) => !e.def.boss && !e.dead).map((e) => ({ uid: e.uid, hp: e.hp / e.max, shell: e.shell / e.def.shell, crack: e.crack > 0, weak: e.def.weak, taste: e.taste })), tip: this.tip(), boss: b ? { name: b.def.name, hp: b.hp / b.max, shell: b.shell / b.def.shell, crack: b.crack > 0, weak: b.def.weak, taste: b.taste } : null, dodge: this.dodgeC, air: !this.grounded, ...(s.goal !== g ? { goal: g } : {}) });
  }
}
let W: Walk | null = null;
export const walk = (S?: Stage) => (W ??= S ? new Walk(S) : (null as unknown as Walk));
