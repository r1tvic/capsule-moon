import * as THREE from 'three';

// Builds one skinned mesh out of tubes, shells and hair locks, so a whole
// character is a couple of draw calls and bends smoothly at the joints.

export const BONES = [
  'hips', 'spine', 'chest', 'neck', 'head',
  'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR',
  'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR',
  'hairB1', 'hairB2', 'hairL1', 'hairL2', 'hairR1', 'hairR2',
  'skF', 'skB', 'skL', 'skR',
] as const;
export type Bone = (typeof BONES)[number];
export const BI = Object.fromEntries(BONES.map((b, i) => [b, i])) as Record<Bone, number>;
export type W = [Bone, number][];
export type V3 = [number, number, number];

export interface Ring { c: V3; rx: number; rz?: number; w: W; col?: string; rot?: number; sq?: number }

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const mixW = (a: W, b: W, t: number): W => {
  const m = new Map<Bone, number>();
  a.forEach(([k, v]) => m.set(k, (m.get(k) ?? 0) + v * (1 - t)));
  b.forEach(([k, v]) => m.set(k, (m.get(k) ?? 0) + v * t));
  return [...m].filter(([, v]) => v > 0.001).sort((x, y) => y[1] - x[1]).slice(0, 4);
};

export class Skin {
  pos: number[] = []; nor: number[] = []; col: number[] = []; kind: number[] = []; si: number[] = []; sw: number[] = []; idx: number[] = [];
  private C = new THREE.Color();

  /** Raw indexed part. kind: 0 cloth, 1 skin, 2 hair, 3 metal, 4 glow */
  part(p: number[], ix: number[], cols: (i: number) => string | THREE.Color, ws: (i: number) => W, kind = 0) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    const base = this.pos.length / 3;
    const n = g.attributes.normal;
    for (let i = 0; i < p.length / 3; i++) {
      this.pos.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
      this.nor.push(n.getX(i), n.getY(i), n.getZ(i));
      const c = cols(i);
      if (typeof c === 'string') this.C.set(c); else this.C.copy(c);
      this.col.push(this.C.r, this.C.g, this.C.b);
      this.kind.push(kind);
      const w = ws(i).slice(0, 4);
      const t = w.reduce((a, x) => a + x[1], 0) || 1;
      for (let k = 0; k < 4; k++) { this.si.push(w[k] ? BI[w[k][0]] : 0); this.sw.push(w[k] ? w[k][1] / t : 0); }
    }
    for (const i of ix) this.idx.push(base + i);
    return this;
  }

  /** Closed tube through rings; both ends are rounded off. */
  tube(rs: Ring[], col: string, o: { seg?: number; kind?: number; cap0?: boolean; cap1?: boolean; flat?: boolean } = {}) {
    const seg = o.seg ?? 14;
    rs = rs.flatMap((r, i) => (i && (r.col ?? col) !== (rs[i - 1].col ?? col) ? [{ ...r, col: rs[i - 1].col ?? col }, r] : [r]));
    const p: number[] = [];
    const ix: number[] = [];
    const cs: string[] = [];
    const ws: W[] = [];
    const F = new THREE.Vector3(0, 0, 1);
    const pts = rs.map((r) => new THREE.Vector3(...r.c));
    const frame = (i: number) => {
      const T = pts[Math.min(rs.length - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]);
      if (T.lengthSq() < 1e-10) T.copy(pts[Math.min(rs.length - 1, i + 2)]).sub(pts[Math.max(0, i - 2)]);
      T.normalize();
      const f = Math.abs(T.z) > 0.92 ? new THREE.Vector3(0, 1, 0) : F;
      const S = new THREE.Vector3().crossVectors(T, f).normalize();
      const G = new THREE.Vector3().crossVectors(S, T).normalize();
      return { T, S, G };
    };
    rs.forEach((r, i) => {
      const { S, G } = frame(i);
      for (let k = 0; k < seg; k++) {
        const a = (k / seg) * Math.PI * 2 + (r.rot ?? 0);
        const e = r.sq ?? 1;
        const cx = Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), e);
        const cz = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), e);
        const v = pts[i].clone().addScaledVector(S, cx * r.rx).addScaledVector(G, cz * (r.rz ?? r.rx));
        p.push(v.x, v.y, v.z); cs.push(r.col ?? col); ws.push(r.w);
      }
    });
    for (let i = 0; i < rs.length - 1; i++) for (let k = 0; k < seg; k++) { const a = i * seg + k; const b = i * seg + ((k + 1) % seg); const c = a + seg; const d = b + seg; ix.push(a, b, c, b, d, c); }
    const cap = (i: number, dir: number) => {
      const { T } = frame(i); const r = rs[i]; const m = o.flat ? 0 : Math.min(r.rx, r.rz ?? r.rx) * 0.75 * dir;
      const at = p.length / 3; const v = pts[i].clone().addScaledVector(T, m);
      p.push(v.x, v.y, v.z); cs.push(r.col ?? col); ws.push(r.w);
      for (let k = 0; k < seg; k++) { const a = i * seg + k; const b = i * seg + ((k + 1) % seg); if (dir > 0) ix.push(a, b, at); else ix.push(b, a, at); }
    };
    if (o.cap0 !== false) cap(0, -1);
    if (o.cap1 !== false) cap(rs.length - 1, 1);
    return this.part(p, ix, (i) => cs[i], (i) => ws[i], o.kind ?? 0);
  }

  /** Open shell with thickness, e.g. a jacket or a skirt. Angle 0 is the front. */
  shell(rs0: Ring[], a0: number, a1: number, col: string, o: { seg?: number; th?: number; inner?: string; hem?: string; hemH?: number; edge?: string; edgeW?: number; wf?: (ang: number, t: number) => W } = {}) {
    const seg = o.seg ?? 20;
    const th = o.th ?? 0.01;
    const full = Math.abs(a1 - a0 - Math.PI * 2) < 0.01;
    // rows, doubled wherever the colour changes so trims stay crisp
    type Row = Ring & { t: number; k: string };
    const rs: Row[] = [];
    rs0.forEach((r, i) => {
      const t = i / (rs0.length - 1); const k = r.col ?? col; const pr = rs[rs.length - 1];
      if (i === rs0.length - 1 && o.hem) {
        const q = rs0[i - 1]; const len = Math.abs(r.c[1] - q.c[1]) || 0.01; const f = 1 - Math.min(0.8, (o.hemH ?? 0.03) / len); const L = (x: number, y: number) => x + (y - x) * f;
        const mid: Ring = { c: [L(q.c[0], r.c[0]), L(q.c[1], r.c[1]), L(q.c[2], r.c[2])], rx: L(q.rx, r.rx), rz: L(q.rz ?? q.rx, r.rz ?? r.rx), w: mixW(q.w, r.w, f) };
        const tm = (i - 1 + f) / (rs0.length - 1);
        rs.push({ ...mid, t: tm, k: pr.k }, { ...mid, t: tm, k: o.hem }, { ...r, t, k: o.hem });
        return;
      }
      if (pr && pr.k !== k) rs.push({ ...r, t, k: pr.k });
      rs.push({ ...r, t, k });
    });
    // columns, doubled at the piping on open edges
    const an: { a: number; e: boolean }[] = [];
    for (let k = 0; k < (full ? seg : seg + 1); k++) an.push({ a: a0 + ((a1 - a0) * k) / seg, e: false });
    if (!full && o.edge) { const w = o.edgeW ?? 0.13; an.shift(); an.pop(); an.unshift({ a: a0, e: true }, { a: a0 + w, e: true }, { a: a0 + w, e: false }); an.push({ a: a1 - w, e: false }, { a: a1 - w, e: true }, { a: a1, e: true }); an.sort((x, y) => x.a - y.a); }
    const N = an.length;
    const p: number[] = []; const ix: number[] = []; const cs: string[] = []; const ws: W[] = []; const kd: number[] = [];
    for (const side of [0, 1]) rs.forEach((r) => {
      for (const { a, e } of an) {
        const q = side ? -th : 0;
        p.push(r.c[0] + Math.sin(a) * (r.rx + q), r.c[1], r.c[2] + Math.cos(a) * ((r.rz ?? r.rx) + q));
        cs.push(side ? o.inner ?? col : e && o.edge ? o.edge : r.k);
        ws.push(o.wf ? o.wf(a, r.t) : r.w);
        kd.push(side ? 5 : 0);
      }
    });
    const R = rs.length;
    const off = R * N;
    const lim = full ? N : N - 1;
    for (let i = 0; i < R - 1; i++) for (let k = 0; k < lim; k++) {
      const a = i * N + k; const b = i * N + ((k + 1) % N); const c = a + N; const d = b + N;
      ix.push(a, c, b, b, c, d);
      ix.push(off + a, off + b, off + c, off + b, off + d, off + c);
    }
    const g0 = this.kind.length;
    this.part(p, ix, (i) => cs[i], (i) => ws[i], 0);
    kd.forEach((k, i) => (this.kind[g0 + i] = k));
    // rims, as separate faces so they do not bend the shading of the cloth
    const rp: number[] = []; const ri: number[] = []; const rc: string[] = []; const rw: W[] = [];
    const quad = (i1: number, i2: number) => { const n = rp.length / 3; for (const q of [i1, i2, off + i1, off + i2]) { rp.push(p[q * 3], p[q * 3 + 1], p[q * 3 + 2]); rc.push(cs[i1]); rw.push(ws[q]); } ri.push(n, n + 2, n + 1, n + 1, n + 2, n + 3, n, n + 1, n + 2, n + 1, n + 3, n + 2); };
    for (let k = 0; k < lim; k++) { quad((R - 1) * N + k, (R - 1) * N + ((k + 1) % N)); quad(k, (k + 1) % N); }
    if (!full) for (let i = 0; i < R - 1; i++) { quad(i * N, (i + 1) * N); quad(i * N + N - 1, (i + 1) * N + N - 1); }
    const g1 = this.kind.length;
    this.part(rp, ri, (i) => rc[i], (i) => rw[i], 0);
    for (let i = g1; i < this.kind.length; i++) this.kind[i] = 5;
    return this;
  }

  ball(c: V3, r: number | V3, col: string, w: W, o: { kind?: number; seg?: number; m?: THREE.Matrix4 } = {}) {
    const g = new THREE.SphereGeometry(1, o.seg ?? 14, Math.round((o.seg ?? 14) * 0.7));
    const s = typeof r === 'number' ? [r, r, r] : r;
    g.scale(s[0], s[1], s[2]);
    if (o.m) g.applyMatrix4(o.m);
    g.translate(c[0], c[1], c[2]);
    return this.geo(g, col, w, o.kind ?? 0);
  }
  geo(g: THREE.BufferGeometry, col: string, w: W, kind = 0) {
    const q = g.index ? g : g;
    const p = Array.from(q.attributes.position.array as Float32Array);
    const ix = q.index ? Array.from(q.index.array) : p.map((_, i) => i).filter((i) => i < p.length / 3);
    return this.part(p, ix as number[], () => col, () => w, kind);
  }

  /** Tapered hair lock along a bent path. wf gives weights from 0 (root) to 1 (tip). */
  lock(a: V3, b: V3, o: { w: number; t?: number; bend?: V3; base: string; tip: string; tipFrom?: number; wf?: (t: number) => W; seg?: number; p?: number; root?: number; n?: V3 }) {
    const M = o.seg ?? 9;
    const A = new THREE.Vector3(...a);
    const B = new THREE.Vector3(...b);
    const C = A.clone().lerp(B, 0.45).add(new THREE.Vector3(...(o.bend ?? [0, 0, 0])));
    const ca = new THREE.Color(o.base);
    const cb = new THREE.Color(o.tip);
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= M; i++) { const t = i / M; const s = 1 - t; pts.push(A.clone().multiplyScalar(s * s).addScaledVector(C, 2 * s * t).addScaledVector(B, t * t)); }
    const p: number[] = []; const ix: number[] = []; const cs: THREE.Color[] = []; const ws: W[] = [];
    const K = 6;
    const O = new THREE.Vector3(...(o.n ?? [0, 1.44, -0.01]));
    pts.forEach((q, i) => {
      const t = i / M;
      const T = pts[Math.min(M, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize();
      let N = q.clone().sub(O); N.addScaledVector(T, -N.dot(T)); if (N.lengthSq() < 1e-6) N = new THREE.Vector3(0, 0, 1); N.normalize();
      const S = new THREE.Vector3().crossVectors(T, N).normalize();
      const r = Math.min(1, (o.root ?? 0.35) + t / 0.22);
      const wd = o.w * r * Math.pow(1 - t, o.p ?? 0.7) * (1 + 0.35 * Math.sin(Math.PI * t)) + 0.0006;
      const th = wd * (o.t ?? 0.42);
      for (let k = 0; k < K; k++) {
        const a2 = (k / K) * Math.PI * 2;
        const v = q.clone().addScaledVector(S, Math.cos(a2) * wd).addScaledVector(N, Math.sin(a2) * th);
        p.push(v.x, v.y, v.z);
        const u = Math.max(0, (t - (o.tipFrom ?? 0.4)) / (1 - (o.tipFrom ?? 0.4)));
        cs.push(ca.clone().lerp(cb, u));
        ws.push(o.wf ? o.wf(t) : [['head', 1]]);
      }
    });
    for (let i = 0; i < M; i++) for (let k = 0; k < K; k++) { const a1 = i * K + k; const b1 = i * K + ((k + 1) % K); ix.push(a1, b1, a1 + K, b1, b1 + K, a1 + K); }
    // triangle winding depends on the frame, so check it against the outward normal once
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
    const m = Math.floor(M / 2) * K + 1; const nn = new THREE.Vector3().fromBufferAttribute(g.attributes.normal as THREE.BufferAttribute, m); const out = new THREE.Vector3(p[m * 3], p[m * 3 + 1], p[m * 3 + 2]).sub(pts[Math.floor(M / 2)]);
    if (nn.dot(out) < 0) for (let i = 0; i < ix.length; i += 3) { const q = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = q; }
    return this.part(p, ix, (i) => cs[i], (i) => ws[i], 2);
  }

  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('kind', new THREE.Float32BufferAttribute(this.kind, 1));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
    g.setIndex(this.idx);
    return g;
  }
}
export { lerp };

// ---------- shading ----------
export interface ToonUniforms { uL: { value: THREE.Vector3 }; uKey: { value: THREE.Color }; uShade: { value: THREE.Color }; uRim: { value: THREE.Color }; uFlash: { value: number }; uFlashC: { value: THREE.Color }; uFade: { value: number }; uGhost: { value: number } }
export const shared = { uL: { value: new THREE.Vector3(-0.4, 0.75, 0.55).normalize() }, uKey: { value: new THREE.Color('#fff1ea') }, uShade: { value: new THREE.Color('#a287b4') }, uRim: { value: new THREE.Color('#ffb4a8') } };

const DITHER = 'float dz = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898,78.233)))*43758.5453); if (uFade < .99 && dz > uFade) discard;';
export function charMat(own: { uFlash: { value: number }; uFlashC: { value: THREE.Color }; uFade: { value: number } }) {
  return new THREE.ShaderMaterial({
    vertexColors: true,
    uniforms: { ...shared, ...own },
    vertexShader: `attribute float kind; varying vec3 vC, vN, vV; varying float vK;
      #include <common>
      #include <skinning_pars_vertex>
      void main(){
        vC = color; vK = kind;
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <defaultnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        vec4 m = modelViewMatrix * vec4(transformed, 1.0);
        vN = normalize(transformedNormal); vV = -m.xyz;
        gl_Position = projectionMatrix * m;
      }`,
    fragmentShader: `varying vec3 vC, vN, vV; varying float vK; uniform vec3 uL, uKey, uShade, uRim, uFlashC; uniform float uFlash, uFade;
      void main(){
        ${DITHER}
        vec3 n = normalize(gl_FrontFacing ? vN : vN); vec3 v = normalize(vV); vec3 L = normalize((viewMatrix * vec4(uL, 0.0)).xyz);
        float d = dot(n, L) * 0.5 + 0.5;
        float soft = vK > 0.5 && vK < 1.5 ? 0.06 : 0.018;
        float s = smoothstep(0.47 - soft, 0.47 + soft, d);
        vec3 c = vC * mix(uShade, uKey, s);
        if (vK > 0.5 && vK < 1.5) c = mix(c, vC * vec3(1.0, 0.8, 0.78), (1.0 - s) * 0.55);
        float nv = clamp(dot(n, v), 0.0, 1.0);
        vec3 h = normalize(L + v); float nh = clamp(dot(n, h), 0.0, 1.0);
        if (vK > 1.5 && vK < 2.5) { float b = smoothstep(0.90, 0.915, nh) * (1.0 - smoothstep(0.965, 0.975, nh)); c += (vC * 0.75 + 0.1) * b * 0.75 * s; }
        if (vK > 2.5 && vK < 3.5) c += smoothstep(0.93, 0.95, nh) * 0.7;
        if (vK > 3.5 && vK < 4.5) c = vC * (1.5 + 0.6 * nv);
        float rim = smoothstep(0.62, 0.72, 1.0 - nv) * smoothstep(0.1, 0.6, dot(n, L) + 0.35);
        c += uRim * rim * 0.42;
        c = mix(c, uFlashC, uFlash);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}
export function charOutline(own: { uFade: { value: number } }, w = 0.0032) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, vertexColors: true,
    uniforms: { ...own, uW: { value: w } },
    vertexShader: `attribute float kind; uniform float uW; varying vec3 vC;
      #include <common>
      #include <skinning_pars_vertex>
      void main(){
        vC = color;
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <defaultnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        vec4 m = modelViewMatrix * vec4(transformed, 1.0);
        m.xyz += normalize(transformedNormal) * uW * clamp(-m.z * 0.32, 0.75, 4.5);
        gl_Position = projectionMatrix * m;
        if (kind > 4.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragmentShader: `varying vec3 vC; uniform float uFade; void main(){ ${DITHER} gl_FragColor = vec4(vC * vC * 0.16 + vec3(0.012, 0.005, 0.014), 1.0);
      #include <colorspace_fragment>
      }`,
  });
}
