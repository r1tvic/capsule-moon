import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Collects static geometry with vertex colours so a whole street is one draw call. */
export class Batch {
  private parts: THREE.BufferGeometry[] = [];
  add(g: THREE.BufferGeometry, color: THREE.ColorRepresentation, m?: THREE.Matrix4, k = 1) {
    const q = g.index ? g.toNonIndexed() : g.clone();
    if (m) q.applyMatrix4(m);
    for (const n of Object.keys(q.attributes)) if (n !== 'position' && n !== 'normal') q.deleteAttribute(n);
    const c = new THREE.Color(color).multiplyScalar(k);
    const n = q.attributes.position.count;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
    q.setAttribute('color', new THREE.BufferAttribute(col, 3));
    // averaged normals, used to grow the outline hull without gaps
    const pos = q.attributes.position;
    const nor = q.attributes.normal;
    const map = new Map<string, THREE.Vector3>();
    const key = (i: number) => `${pos.getX(i).toFixed(3)},${pos.getY(i).toFixed(3)},${pos.getZ(i).toFixed(3)}`;
    for (let i = 0; i < n; i++) {
      const k2 = key(i);
      const v = map.get(k2) ?? new THREE.Vector3();
      v.add(new THREE.Vector3(nor.getX(i), nor.getY(i), nor.getZ(i)));
      map.set(k2, v);
    }
    const on = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) map.get(key(i))!.clone().normalize().toArray(on, i * 3);
    q.setAttribute('oNormal', new THREE.BufferAttribute(on, 3));
    this.parts.push(q);
    return this;
  }
  box(w: number, h: number, d: number, x: number, y: number, z: number, c: THREE.ColorRepresentation, m?: THREE.Matrix4, k = 1) {
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(x, y, z);
    return this.add(g, c, m, k);
  }
  cyl(r0: number, r1: number, h: number, x: number, y: number, z: number, c: THREE.ColorRepresentation, m?: THREE.Matrix4, seg = 12, k = 1) {
    const g = new THREE.CylinderGeometry(r0, r1, h, seg);
    g.translate(x, y, z);
    return this.add(g, c, m, k);
  }
  ball(r: number, x: number, y: number, z: number, c: THREE.ColorRepresentation, m?: THREE.Matrix4, sy = 1, k = 1, seg = 14) {
    const g = new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7));
    g.scale(1, sy, 1);
    g.translate(x, y, z);
    return this.add(g, c, m, k);
  }
  build() {
    const g = mergeGeometries(this.parts, false)!;
    this.parts.forEach((p) => p.dispose());
    this.parts = [];
    return g;
  }
}

let ramp: THREE.DataTexture | null = null;
export function toonRamp() {
  if (ramp) return ramp;
  const d = new Uint8Array([70, 70, 70, 255, 130, 130, 130, 255, 205, 205, 205, 255, 255, 255, 255, 255]);
  ramp = new THREE.DataTexture(d, 4, 1, THREE.RGBAFormat);
  ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
  ramp.needsUpdate = true;
  return ramp;
}
export const toon = () => new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonRamp() });
/** Paper lantern look: hot in the middle, darker at the rim, faint ribs. */
export const glowMat = () => new THREE.ShaderMaterial({
  vertexColors: true,
  vertexShader: 'varying vec3 vC,n,e; varying float y; void main(){ vC=color; vec4 m=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); e=normalize(-m.xyz); y=position.y; gl_Position=projectionMatrix*m; }',
  fragmentShader: 'varying vec3 vC,n,e; varying float y; void main(){ float f=clamp(abs(dot(normalize(n),normalize(e))),0.,1.); float rib=.9+.1*smoothstep(.12,.3,abs(fract(y*13.)-.5)); vec3 c=vC*(.36+.78*f*f)*rib; c+=vC*vec3(1.,.8,.5)*pow(f,7.)*.62; gl_FragColor=vec4(c,1.); }',
});
export const outline = (w = 0.018, c = '#1a1018') =>
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { uW: { value: w }, uC: { value: new THREE.Color(c) } },
    vertexShader: `attribute vec3 oNormal; uniform float uW; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * oNormal); p.xyz += n * uW * clamp(-p.z * 0.16, 0.6, 2.4); gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform vec3 uC; void main(){ gl_FragColor = vec4(uC, 1.0); }`,
  });

export function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
export const M4 = (x: number, y: number, z: number, ry = 0, s = 1, rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s));
