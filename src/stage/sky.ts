import * as THREE from 'three';

const NOISE = /* glsl */ `
float h21(vec2 p){ p = fract(p*vec2(234.34,435.345)); p += dot(p,p+34.23); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+vec2(17.1,9.2); a*=.5; } return s; }`;

export interface SkyMood { top: string; mid: string; low: string; cloud: string; rim: string; moonHi: string; moonLo: string }
export const SKIES: Record<string, SkyMood> = {
  night: { top: '#120d26', mid: '#3a2560', low: '#c25a86', cloud: '#2c1d4c', rim: '#ff9fb0', moonHi: '#fff6e4', moonLo: '#ff7d92' },
  dusk: { top: '#2a1a4e', mid: '#a43f72', low: '#ffb067', cloud: '#5a2a5e', rim: '#ffd29a', moonHi: '#fff3da', moonLo: '#ff9a5c' },
  deep: { top: '#080614', mid: '#1c1a44', low: '#54407e', cloud: '#141230', rim: '#a59af0', moonHi: '#f0ecff', moonLo: '#8a74e8' },
  red: { top: '#16060f', mid: '#5a1430', low: '#ff6a4a', cloud: '#34101f', rim: '#ffb07a', moonHi: '#ffe9d4', moonLo: '#ff4a5a' },
};

export class Sky {
  group = new THREE.Group();
  dome: THREE.ShaderMaterial;
  moon: THREE.ShaderMaterial;
  moonMesh: THREE.Mesh;
  private from = SKIES.night;
  constructor() {
    const c = (h: string) => ({ value: new THREE.Color(h) });
    const s = SKIES.night;
    this.dome = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false,
      uniforms: { uT: { value: 0 }, top: c(s.top), mid: c(s.mid), low: c(s.low), cloud: c(s.cloud), rim: c(s.rim), uMoon: { value: new THREE.Vector3(0, 0.25, -1).normalize() } },
      vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position,1.0); gl_Position = p.xyww; }`,
      fragmentShader: `varying vec3 vD; uniform float uT; uniform vec3 top,mid,low,cloud,rim,uMoon; ${NOISE}
      void main(){
        vec3 d = normalize(vD); float y = d.y;
        vec3 c = mix(low, mid, smoothstep(-0.02,0.2,y)); c = mix(c, top, smoothstep(0.14,0.62,y));
        vec2 sp = vec2(atan(d.x,-d.z), asin(clamp(y,-1.,1.)));
        // stars
        for(int i=0;i<3;i++){ float sc = 26.+float(i)*24.; vec2 g = sp*sc; vec2 id = floor(g); vec2 f = fract(g)-.5; float r = h21(id+float(i)*7.); vec2 o=(vec2(h21(id+3.1),h21(id+8.7))-.5)*.7; float l=length(f-o); float tw=.6+.4*sin(uT*(1.+r*3.)+r*40.); c += vec3(1.,.93,.86)*smoothstep(.07+.05*r,.0,l)*step(.8,r)*tw*smoothstep(.04,.3,y)*(1.3+r); }
        // two bands of painted cloud, lit from the moon side
        float m = clamp(dot(d, uMoon),0.,1.);
        for(int i=0;i<2;i++){ float fi=float(i); vec2 q = vec2(sp.x*(2.2+fi)+uT*(.006+.005*fi), y*(9.-fi*2.)+fi*4.); float n = fbm(q+fbm(q*1.7)*.6); float cov = smoothstep(.02,.1,y)*smoothstep(.62-fi*.16,.2,y); float e = smoothstep(.5,.56,n)*cov; float n2 = fbm(q+vec2(0.,.22)+fbm(q*1.7)*.6); float lit = clamp((n-n2)*5.,0.,1.); vec3 cc = mix(cloud, mix(mid,low,.35), .35+.3*fi); cc = mix(cc, rim, lit*(.25+.75*pow(m,3.))); c = mix(c, cc, e*(.88-.2*fi)); }
        c += rim*pow(m,12.)*.12 + rim*pow(m,70.)*.16;
        gl_FragColor = vec4(c,1.);
      }`,
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), this.dome);
    dome.renderOrder = -100;
    dome.frustumCulled = false;
    this.group.add(dome);

    // The moon is a capsule: milk-white lid on top, tinted cup full of little lights below.
    this.moon = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uT: { value: 0 }, hi: c(s.moonHi), lo: c(s.moonLo), uOpen: { value: 0 }, uPulse: { value: 0 }, uTurn: { value: 0 } },
      vertexShader: `varying vec2 v; void main(){ v = uv*2.-1.; vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position = vec4(p.xy, p.w*.99999, p.w); }`,
      fragmentShader: `varying vec2 v; uniform float uT,uOpen,uPulse,uTurn; uniform vec3 hi,lo; ${NOISE}
      void main(){
        vec2 p = v*1.7; float a = -.16+uTurn; p = mat2(cos(a),-sin(a),sin(a),cos(a))*p;
        float side = sign(p.y); p.y -= side*uOpen*.34*step(.0,abs(p.y)-uOpen*.17);
        float r = length(p); float disc = smoothstep(1.,.985,r);
        if(uOpen>.001) disc *= smoothstep(uOpen*.3, uOpen*.34, abs(p.y+side*uOpen*.34));
        vec3 n = vec3(p, sqrt(max(0.,1.-r*r))); float lit = clamp(dot(n, normalize(vec3(-.5,.6,.75))),0.,1.);
        vec2 q = n.xy/(1.+n.z)*2.4;
        // lid
        float cr=0.; for(int i=0;i<9;i++){ float fi=float(i); vec2 o=vec2(h21(vec2(fi,2.))*2.-1., h21(vec2(fi,5.)))*vec2(1.7,1.6); float rr=.1+.2*h21(vec2(fi,9.)); float l=length(q-o); cr += smoothstep(rr,rr*.86,l)*.5 - smoothstep(rr*.8,rr*.6,length(q-o-vec2(.03,-.03)))*.25; }
        vec3 up = hi*(.6+.34*smoothstep(.1,.75,lit)); up = mix(up, up*vec3(.86,.8,.9), clamp(cr,0.,1.)*.8); up *= mix(1., .82, smoothstep(.45,.4,lit));
        // cup, with capsules inside
        vec3 dn = lo*mix(.22,.62,lit)*mix(1.,.55,smoothstep(.0,-.95,p.y)); vec2 g = p*5.4+vec2(uTurn*3.,.1); g.x += .5*mod(floor(g.y),2.); vec2 id=floor(g); vec2 f=fract(g)-.5; float cap = smoothstep(.45,.4,length(f)); float k=h21(id);
        vec3 cc = k<.25?vec3(1.,.82,.32):k<.5?vec3(1.,.96,.93):k<.75?vec3(.55,.78,1.):vec3(1.,.5,.66); cc = mix(cc, vec3(1.), step(0.,f.y)*.55); cc *= .8+.3*sin(uT*1.2+k*30.);
        dn = mix(dn, cc*mix(.4,.95,lit), cap*.8*smoothstep(-.02,-.14,p.y)*smoothstep(1.02,.8,r)); dn += lo*pow(clamp(1.-n.z,0.,1.),3.)*.55;
        vec3 col = mix(dn, up, smoothstep(-.012,.012,p.y));
        float band = smoothstep(.075,.06,abs(p.y)); col = mix(col, mix(vec3(1.,.97,.94), lo, .22)*(.75+.4*lit), band*(1.-step(.001,uOpen)*.0)); col *= 1.-.55*smoothstep(.012,.0,abs(abs(p.y)-.072));
        col += vec3(1.)*smoothstep(.11,.0,length((p-vec2(-.46,.6))*vec2(1.,1.9)))*.8;
        col *= 1.05+.25*uPulse;
        float glow = exp(-max(r-1.,0.)*4.2)*.26*(1.-disc); float ring = smoothstep(.03,.0,abs(r-1.34))*.05;
        vec3 inside = vec3(1.6,1.3,.9)*uOpen*2.*smoothstep(1.,.2,r)*(1.-disc);
        float edge = smoothstep(1.7,1.2,length(v)*1.7);
        gl_FragColor = vec4(col*disc + (mix(hi,lo,.5)*(glow*(1.+uPulse)+ring))*edge + inside, max(disc, clamp(glow+ring,0.,1.)*edge));
        gl_FragColor.a = disc + (1.-disc)*0.;
      }`,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    this.moonMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.moon);
    this.moonMesh.renderOrder = -90;
    this.moonMesh.frustumCulled = false;
    this.group.add(this.moonMesh);
    this.placeMoon(0, 15.6, -40, 17.5);
  }
  placeMoon(x: number, y: number, z: number, size: number) {
    this.moonMesh.position.set(x, y, z);
    this.moonMesh.scale.setScalar(size * 1.7);
    this.dome.uniforms.uMoon.value.set(x, y, z).normalize();
  }
  mood(k: string) {
    const s = SKIES[k] ?? SKIES.night;
    this.from = s;
    const u = this.dome.uniforms;
    u.top.value.set(s.top); u.mid.value.set(s.mid); u.low.value.set(s.low); u.cloud.value.set(s.cloud); u.rim.value.set(s.rim);
    this.moon.uniforms.hi.value.set(s.moonHi); this.moon.uniforms.lo.value.set(s.moonLo);
  }
  get current() { return this.from; }
  update(t: number, cam: THREE.Camera) {
    this.dome.uniforms.uT.value = t;
    this.moon.uniforms.uT.value = t;
    this.group.position.copy(cam.position);
    this.moonMesh.lookAt(cam.position);
  }
}

/** City ring: one instanced draw, windows painted in the shader. */
export function makeCity() {
  const n = 760;
  const g = new THREE.BoxGeometry(1, 1, 1);
  g.translate(0, 0.5, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, near: { value: new THREE.Color('#241a3a') }, far: { value: new THREE.Color('#8a4a7c') } },
    vertexShader: `attribute vec4 seed; varying vec3 vN; varying vec3 vP; varying vec4 vS; varying float vD; varying float vY;
      void main(){ vS=seed; vN=normal; vec3 s=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vP=position*s; vec4 w=instanceMatrix*vec4(position,1.); vY=w.y; vec4 m=modelViewMatrix*w; vD=-m.z; gl_Position=projectionMatrix*m; }`,
    fragmentShader: `varying vec3 vN,vP; varying vec4 vS; varying float vD,vY; uniform float uT; uniform vec3 near,far; ${NOISE}
      void main(){
        vec3 c = near*(.75+.5*max(vN.x*.7+vN.z*.2,0.)+.35*max(vN.y,0.));
        float fog = smoothstep(18.,120.,vD); 
        if(abs(vN.y)<.5){ vec2 q = vec2(abs(vN.x)>.5?vP.z:vP.x, vP.y)*vec2(1.25,1.); vec2 id=floor(q); vec2 f=fract(q); float r=h21(id+vS.xy*91.); float on=step(.62,r); float w = step(.2,f.x)*step(f.x,.8)*step(.25,f.y)*step(f.y,.78); float fl = step(.995,sin(uT*.2+r*90.)*.5+.5); vec3 wc = mix(vec3(1.,.72,.36),mix(vec3(1.,.9,.7),vec3(.62,.8,1.),step(.93,h21(id+4.))),step(.6,h21(id+9.))); c += wc*w*on*(1.-fl)*(.55+.75*h21(id+2.)); }
        c = mix(c, far, fog*.82); c = mix(c, far*1.15, smoothstep(6.,-10.,vY)*.5);
        gl_FragColor = vec4(c,1.);
      }`,
  });
  const mesh = new THREE.InstancedMesh(g, mat, n);
  const seed = new Float32Array(n * 4);
  const m = new THREE.Matrix4();
  let rng = 7;
  const R = () => ((rng = (rng * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) {
    const layer = i % 4;
    const a = (R() * 1.7 - 0.85) * Math.PI;
    const d = 24 + layer * 20 + R() * 16;
    const x = Math.sin(a) * d;
    const z = -Math.cos(a) * d - 4;
    const centre = Math.exp(-Math.pow(a / 0.42, 2));
    const h = (9 + R() * R() * (18 + layer * 7)) * (1 - centre * 0.45);
    const w = 3 + R() * 4.5;
    m.makeRotationY(Math.round(R() * 4) * 0.2 - 0.4);
    m.scale(new THREE.Vector3(w, h, 3 + R() * 4));
    m.setPosition(x, -16 + (layer > 1 ? 3 : 0), z);
    mesh.setMatrixAt(i, m);
    seed.set([R(), R(), R(), R()], i * 4);
  }
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4));
  mesh.frustumCulled = false;
  return { mesh, mat };
}
