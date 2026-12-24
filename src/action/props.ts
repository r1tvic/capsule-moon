import * as THREE from 'three';
import { Batch, canvasTex, outline, toon } from '../stage/batch';

// Each keeper fights with something from their own stall. Props point along +z from the grip.
const lay = new THREE.Matrix4().makeRotationX(Math.PI / 2); // cylinder y axis -> +z
const pole = (b: Batch, r: number, z0: number, z1: number, c: string, r1 = r) => { const g = new THREE.CylinderGeometry(r1, r, z1 - z0, 10); g.translate(0, (z0 + z1) / 2, 0); b.add(g, c, lay); };
const flower = (b: Batch, x: number, y: number, z: number, r: number, c = '#ffffff') => { for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.28; b.ball(r * 0.5, x + Math.sin(a) * r * 0.6, y + Math.cos(a) * r * 0.6, z, c, undefined, 1, 1, 6); } b.ball(r * 0.34, x, y, z + r * 0.2, '#ffd257', undefined, 1, 1, 6); };
export interface Prop { g: THREE.Group; tip: number; base: number; glow?: THREE.Mesh }
const BUILD: Record<string, (b: Batch, hot: Batch) => { tip: number; base?: number }> = {
  kohaku: (b, h) => { pole(b, 0.018, -0.35, 0.5, '#4a2a34'); pole(b, 0.042, 0.42, 0.86, '#e8432e'); for (const z of [0.46, 0.62, 0.78]) pole(b, 0.045, z, z + 0.035, '#ffcf5c'); pole(b, 0.03, -0.42, -0.34, '#ffcf5c'); h.ball(0.055, 0, 0, 0.92, '#ffd76a', undefined, 1, 2.4, 10); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28; const g = new THREE.ConeGeometry(0.012, 0.13, 4); g.translate(0, 0.08, 0); g.rotateZ(a); g.translate(0, 0, 0.92); h.add(g, i % 2 ? '#fff2b0' : '#ff9a3c', undefined, 2.2); } return { tip: 1.02 }; },
  sorane: (b, h) => { b.ball(0.075, 0, 0.0, 0.2, '#efe4ff', undefined, 1, 1, 16); b.ball(0.02, 0.04, 0.045, 0.24, '#cbb9f5'); const t = new THREE.TorusGeometry(0.135, 0.009, 6, 30); t.rotateX(1.2); t.translate(0, 0, 0.2); b.add(t, '#ffcf5c'); const t2 = new THREE.TorusGeometry(0.115, 0.006, 6, 30); t2.rotateY(1); t2.translate(0, 0, 0.2); b.add(t2, '#e0a83c'); h.ball(0.02, 0.13, 0.03, 0.2, '#fff2b8', undefined, 1, 2.4, 8); return { tip: 0.35 }; },
  arare: (b) => { pole(b, 0.02, -0.4, 0.62, '#8fb0e0'); pole(b, 0.028, -0.46, -0.38, '#ff7fa4'); const c = new THREE.CylinderGeometry(0.2, 0.12, 0.17, 18); c.translate(0, 0.72, 0); b.add(c, '#dcebff', lay); b.ball(0.2, 0, 0, 0.84, '#ff9dbb', undefined, 1, 1, 18); b.ball(0.15, 0.02, 0.05, 0.97, '#ffffff', undefined, 1, 1, 16); b.ball(0.045, 0.02, 0.07, 1.13, '#e02b4e', undefined, 1, 1, 10); return { tip: 1.12, base: 0.5 }; },
  malli: (b) => { for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.28; flower(b, Math.sin(a) * 0.36, 0, 0.4 + Math.cos(a) * 0.36, 0.05, i % 5 === 0 ? '#ff9d2e' : '#ffffff'); } const t = new THREE.TorusGeometry(0.36, 0.024, 6, 36); t.rotateX(Math.PI / 2); t.translate(0, 0, 0.4); b.add(t, '#4f8a4a'); return { tip: 0.8, base: 0.1 }; },
  rin: (b) => { pole(b, 0.018, -0.18, 0.42, '#57b6ff'); const t = new THREE.TorusGeometry(0.2, 0.02, 8, 34); t.rotateY(Math.PI / 2); t.translate(0, 0, 0.62); b.add(t, '#57b6ff'); const d = new THREE.CylinderGeometry(0.19, 0.19, 0.006, 28); d.rotateZ(Math.PI / 2); d.translate(0, 0, 0.62); b.add(d, '#eef8ff'); return { tip: 0.84 }; },
  jun: (b) => { pole(b, 0.028, -0.3, 0.3, '#3a2420'); pole(b, 0.034, -0.34, -0.26, '#d8a548'); pole(b, 0.02, 0.3, 0.52, '#cfcad8'); const c = new THREE.CylinderGeometry(0.15, 0.14, 0.13, 20); c.translate(0, 0, 0); c.rotateX(0); c.translate(0, 0.02, 0.66); b.add(c, '#cfcad8'); const d = new THREE.CylinderGeometry(0.125, 0.125, 0.02, 20); d.translate(0, 0.09, 0.66); b.add(d, '#4a2a1c'); const s = new THREE.CylinderGeometry(0.02, 0.03, 0.1, 8); s.translate(0, -0.08, 0.66); b.add(s, '#a8a2b4'); return { tip: 0.82 }; },
  suzu: (b) => { pole(b, 0.024, -0.42, 0.6, '#f0d3a0'); b.ball(0.235, 0, 0, 0.82, '#e8203c', undefined, 0.94, 1, 22); b.ball(0.05, -0.1, 0.13, 0.94, '#ffc2c8', undefined, 1, 1, 10); b.ball(0.035, -0.04, 0.17, 0.98, '#ffffff', undefined, 1, 1, 8); const c = new THREE.CylinderGeometry(0.1, 0.17, 0.09, 14); c.translate(0, 0.62, 0); b.add(c, '#a8142c', lay); const l = new THREE.SphereGeometry(0.06, 8, 6); l.scale(1.6, 0.3, 0.8); l.translate(0.08, 0.04, 1.06); b.add(l, '#5fae4a'); return { tip: 1.06, base: 0.5 }; },
  kaede: (b) => { const n = 11; for (let i = 0; i < n; i++) { const a = -1.15 + (i / (n - 1)) * 2.3; const g = new THREE.BoxGeometry(0.09, 0.006, 0.42); g.translate(0, (i % 2) * 0.007, 0.36); g.rotateY(a); b.add(g, i % 2 ? '#ffc648' : '#ff9a3c'); const e = new THREE.BoxGeometry(0.115, 0.008, 0.06); e.translate(0, (i % 2) * 0.007, 0.59); e.rotateY(a); b.add(e, '#d8433a'); const r = new THREE.BoxGeometry(0.014, 0.012, 0.3); r.translate(0, 0, 0.12); r.rotateY(a); b.add(r, '#3a1c24'); } return { tip: 0.64 }; },
  toma: (b) => { pole(b, 0.014, -0.45, 1.1, '#f0d3a0', 0.004); pole(b, 0.02, -0.5, -0.3, '#34508c'); for (const [z, r] of [[0.5, 0.11], [0.7, 0.105], [0.88, 0.09]] as const) { b.ball(r, 0, 0, z, '#d98a3c', undefined, 1, 1, 14); b.ball(r * 0.98, 0, r * 0.16, z, '#6a3418', undefined, 0.92, 1, 14); b.ball(r * 0.2, r * 0.3, r * 1.0, z, '#6aa84a', undefined, 1, 1, 6); } return { tip: 1.1 }; },
  hina: (b, h) => { const g = new THREE.CylinderGeometry(0.085, 0.085, 0.42, 16); g.translate(0, 0.3, 0); b.add(g, '#8fdcff', lay); pole(b, 0.05, 0.5, 0.64, '#8fdcff', 0.038); pole(b, 0.045, 0.62, 0.7, '#ff6a8a'); pole(b, 0.088, 0.2, 0.36, '#ffffff'); b.ball(0.035, 0, 0.05, 0.28, '#ff6a8a', undefined, 1, 1, 8); pole(b, 0.03, -0.12, 0.1, '#8fdcff', 0.07); h.ball(0.03, 0, 0, 0.56, '#ff9ad0', undefined, 1, 1.6, 8); return { tip: 0.74 }; },
};
export function makeProp(id: string): Prop {
  const b = new Batch(); const h = new Batch();
  const r = BUILD[id](b, h); const g = new THREE.Group(); const q = b.build();
  g.add(new THREE.Mesh(q, toon()), new THREE.Mesh(q, outline(0.0065)));
  let glow: THREE.Mesh | undefined;
  if (['kohaku', 'sorane', 'hina'].includes(id)) { glow = new THREE.Mesh(h.build(), new THREE.MeshBasicMaterial({ vertexColors: true })); g.add(glow); }
  return { g, tip: r.tip, base: r.base ?? 0.2, glow };
}
/** Paper umbrella used for gliding. */
export function umbrella(c1: string, c2: string) {
  const g = new THREE.Group(); const b = new Batch();
  b.cyl(0.012, 0.012, 1.05, 0, 0.4, 0, '#5a3a2c', undefined, 8).ball(0.03, 0, 0.98, 0, '#ffcf5c');
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28; const r = new THREE.CylinderGeometry(0.005, 0.005, 0.74, 4); r.translate(0, 0.37, 0); r.rotateX(1.23); r.rotateY(a); r.translate(0, 0.93, 0); b.add(r, '#3a2420'); }
  const q = b.build(); g.add(new THREE.Mesh(q, toon()), new THREE.Mesh(q, outline(0.006)));
  const t = canvasTex(512, 64, (c) => { for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? c1 : c2; c.fillRect((i * 512) / 12, 0, 512 / 12 + 1, 64); } c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(0, 40, 512, 7); c.fillStyle = 'rgba(40,16,40,.35)'; for (let i = 0; i < 12; i++) c.fillRect((i * 512) / 12, 0, 2, 64); });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.74, 0.27, 24, 1, true), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, color: '#f0dce4' })); cone.position.y = 0.83; g.add(cone);
  return g;
}
