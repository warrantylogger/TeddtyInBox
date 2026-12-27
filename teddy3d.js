/* Teddy3D: one WebGL renderer that draws the same live teddy into any <canvas class="stage"> on the page.
   Fur = opaque skin + textured shells (undercoat) + thousands of real hair ribbons, all deformed by six joints. */
(function () {
  'use strict';
  const T = window.THREE, M = window.TEDDY_MODEL;
  if (!T || !M) return;
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const pos16 = s => Float32Array.from(new Int16Array(bytes(s).buffer), v => v / 16000);
  const dir8 = s => Float32Array.from(new Int8Array(bytes(s).buffer), v => v / 127);
  const V3 = (x, y, z) => new T.Vector3(x, y, z);
  const rng = (s => () => (s = Math.imul(s ^ s >>> 15, 1 | s), s ^= s + Math.imul(s ^ s >>> 7, 61 | s), ((s ^ s >>> 14) >>> 0) / 4294967296))(7);
  let seedable = 1; const rnd = () => { seedable = (seedable * 16807) % 2147483647; return seedable / 2147483647; };

  /* ---------- shaders ---------- */
  const COMMON_V = `
    uniform mat4 uB[6]; uniform float uLen,uBreath,uPack,uTime; uniform vec3 uSway; uniform mat4 uShM; uniform highp sampler2D uSh; uniform float uShOn;
    vec3 sk(vec3 p,float b,float w){return mix(p,(uB[int(b+.5)]*vec4(p,1.)).xyz,w);}
    vec3 skd(vec3 v,float b,float w){return normalize(mix(v,mat3(uB[int(b+.5)])*v,w)+1e-5);}
    vec3 body(vec3 p,vec3 n){
      p+=n*uBreath*smoothstep(.2,.65,p.y)*smoothstep(1.2,.95,p.y);
      p+=n*uPack*(.035*sin(p.x*31.+p.y*17.)*sin(p.y*27.-p.z*21.)-.03); return p;}
    float shadow(vec3 w){ if(uShOn<.5) return 1.; vec4 s=uShM*vec4(w,1.); vec3 q=s.xyz*.5+.5; float r=0.;
      for(int i=0;i<4;i++){vec2 o=(vec2(float(i&1),float(i>>1))-.5)*.024; r+=step(q.z-.018,texture(uSh,q.xy+o).r);} return r*.25;}`;
  // light is worked out once per vertex (D multiplies the fur colour, A is added on top), pixels only mix colour
  const LIGHT_V = `
    void lit(vec3 N,vec3 T,vec3 V,float h,float ao,float sh,out vec3 D,out vec3 A){
      vec3 K=normalize(vec3(-.52,.72,.62)),F=normalize(vec3(.85,.25,.45)),B=normalize(vec3(.35,.55,-.8));
      float tl=dot(T,K),tv=dot(T,V),sl=sqrt(max(0.,1.-tl*tl)),sv=sqrt(max(0.,1.-tv*tv));
      float kd=clamp((dot(N,K)+.26)/1.26,0.,1.); kd=mix(kd,kd*sl,.45);
      float spec=pow(clamp(sl*sv-tl*tv,0.,1.),22.)*sh*h,nv=clamp(dot(N,V),0.,1.);
      vec3 rim=vec3(1.,.97,.93)*pow(1.-nv,2.6)*(.22+.62*clamp(dot(N,B)+.45,0.,1.))*h;
      D=mix(vec3(.62,.47,.44),vec3(1.,.97,.95),N.y*.5+.5)*.46*mix(.12,1.,ao*ao)+vec3(1.,.93,.84)*1.9*kd*mix(.16,1.,sh)*mix(.6,1.,ao)
       +vec3(1.,.80,.84)*.42*clamp((dot(N,F)+.3)/1.3,0.,1.)*ao+rim*.55+spec*.10;
      A=rim*.05+spec*.01; }`;
  const COL = `
    vec3 furCol(vec3 alb,float h,vec3 D,vec3 A){ float lum=dot(alb,vec3(.3,.6,.1));
      vec3 a=mix(alb*mix(vec3(1.),alb/(lum+.02),.38)*mix(.38,.80,smoothstep(.25,.8,lum)),alb,smoothstep(-.05,.85,h)),c=a*D+A;
      return max(vec3(0.),mix(vec3(dot(c,vec3(.3,.6,.1))),c,1.32))*(1.+.42*smoothstep(.35,.85,lum)); }`;
  const OUT = `\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n`;
  const SHELL_V = `precision highp sampler3D; ${COMMON_V} ${LIGHT_V} uniform float uN,uDen; uniform sampler3D uTex; uniform vec3 uBase,uPatch;
    attribute vec3 aN,aC; attribute vec4 aA; attribute float aAO,aH; varying vec3 vP,vD,vA,vB; varying float vH;
    void main(){ float ln=uLen*aA.w,h=1.-aH/uN; vec3 p=body(position,aN),d=normalize(aN+aC*.62);
      p+=d*ln*h*.94+aC*ln*.38*h*h; p.y-=ln*.12*h*h;
      vec4 w=modelMatrix*vec4(sk(p,aA.x,aA.y),1.); mat3 m=mat3(modelMatrix);
      vec3 N=normalize(m*skd(aN,aA.x,aA.y)),T=normalize(m*skd(d+aC*.7*h,aA.x,aA.y)); w.xyz+=uSway*h*h*ln;
      lit(N,T,normalize(cameraPosition-w.xyz),aA.w<.35?max(h,.6):h,aAO,shadow(w.xyz+N*.03),vD,vA);
      vP=(position-aC*h*.02)*uDen; vH=h; vB=mix(uBase,uPatch,smoothstep(.2,.8,aA.z))*(.9+.2*textureLod(uTex,position*uDen*.23+.37,0.).g);
      gl_Position=projectionMatrix*viewMatrix*w; }`;
  const SHELL_F = `precision highp sampler3D; ${COL} uniform sampler3D uTex; varying vec3 vP,vD,vA,vB; varying float vH;
    void main(){ vec2 t=texture(uTex,vP).rg; float a=1.;
      if(vH>.001){ float die=.52+.55*t.g; if(vH>die) discard; a=mix(.60,.10,vH/die)-t.r; a=clamp(a/max(fwidth(a),1e-4)+.5,0.,1.); if(a<.12) discard; }
      gl_FragColor=vec4(furCol(vB*(.84+.3*t.g),vH*(1.-.1*t.g),vD,vA),a); ${OUT} }`;
  const HAIR_V = `${COMMON_V} ${LIGHT_V} ${COL} uniform float uW,uCl; uniform vec3 uBase,uPatch;
    attribute vec2 aU; attribute vec4 i0,i1,i2,i3; attribute vec3 i4; attribute vec2 i5; varying vec3 vCol;
    vec3 crv(float u){ vec3 N=i1.xyz,C=i2.xyz,D=i4; float ln=i0.w*uLen; vec3 q=D*ln*u+C*ln*.38*u*u; q.y-=ln*.12*u*u;
      q=mix(q,i3.xyz*uLen*u,uCl*pow(u,1.4)); float ph=i1.w*41.; vec3 S=normalize(cross(N,C+.001)); q+=(S*sin(ph+u*7.)+cross(S,N)*cos(ph+u*7.))*ln*.05*u; return q;}
    void main(){ float u=aU.x; vec3 r=body(i0.xyz,i1.xyz),a=crv(u),b=crv(u+.12);
      vec3 p=(modelMatrix*vec4(sk(r+a,i5.x,i5.y),1.)).xyz,p2=(modelMatrix*vec4(sk(r+b,i5.x,i5.y),1.)).xyz;
      mat3 m=mat3(modelMatrix); vec3 N=normalize(m*skd(i1.xyz,i5.x,i5.y)),T=normalize(p2-p+1e-6),D,A;
      p+=uSway*u*u*uLen; vec3 V=normalize(cameraPosition-p),s=normalize(cross(T,V)); float h=.16+.70*u;
      lit(N,T,V,h,i3.w,shadow((modelMatrix*vec4(sk(r,i5.x,i5.y),1.)).xyz+N*.05),D,A);
      vCol=furCol(mix(uBase,uPatch,smoothstep(.2,.8,i2.w))*(.84+.26*fract(i1.w*17.3)),h,D,A);
      p+=s*aU.y*uW*mix(1.,.28,u)*(.75+.5*i1.w); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
  const HAIR_F = `varying vec3 vCol; void main(){ gl_FragColor=vec4(vCol,1.); ${OUT} }`;
  const DEPTH_V = `${COMMON_V} attribute vec3 aN; attribute vec4 aA; void main(){ gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(sk(body(position,aN)+aN*.02,aA.x,aA.y),1.); }`;

  /* ---------- fur noise: tiling 3D cells, each cell is one tuft ---------- */
  function furTexture() {
    const S = 64, C = 9, d = new Uint8Array(S * S * S * 2), P = new Float32Array(C * C * C * 4);
    for (let i = 0; i < P.length; i++) P[i] = rnd();
    let o = 0;
    for (let z = 0; z < S; z++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const X = x / S * C, Y = y / S * C, Z = z / S * C, a = X | 0, b = Y | 0, c = Z | 0; let m = 9, r = 0;
      for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
        const q = (((c + k + C) % C) * C + (b + j + C) % C) * C + (a + i + C) % C, u = a + i + P[q * 4] - X, v = b + j + P[q * 4 + 1] - Y, w = c + k + P[q * 4 + 2] - Z, l = u * u + v * v + w * w;
        if (l < m) { m = l; r = P[q * 4 + 3]; }
      }
      d[o++] = Math.min(255, Math.sqrt(m) * 255); d[o++] = r * 255;
    }
    const t = new T.Data3DTexture(d, S, S, S); t.format = T.RGFormat; t.minFilter = T.LinearFilter; t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
  }

  /* ---------- hair roots ---------- */
  function hairs(g, count) {
    const { p, n, c, a, ao, idx } = g, F = idx.length / 3, cum = new Float32Array(F); let A = 0;
    const e1 = V3(), e2 = V3(), v = i => V3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
    for (let f = 0; f < F; f++) { const A0 = v(idx[f * 3]); e1.copy(v(idx[f * 3 + 1])).sub(A0); e2.copy(v(idx[f * 3 + 2])).sub(A0); A += e1.cross(e2).length(); cum[f] = A; }
    const R = { i0: new Float32Array(count * 4), i1: new Float32Array(count * 4), i2: new Float32Array(count * 4), i3: new Float32Array(count * 4), i4: new Float32Array(count * 3), i5: new Float32Array(count * 2) };
    const nT = Math.round(count / 16), cell = .055, grid = new Map(), key = (x, y, z) => ((x + 64) * 128 + y + 64) * 128 + z + 64, lens = new Float32Array(count);
    const wob = (x, y, z, s) => Math.sin(x * 21 + s * 5 + Math.sin(y * 17 + s)) * Math.cos(y * 19 - s * 3 + Math.sin(z * 23)) ;
    for (let i = 0; i < count; i++) {
      const r = rnd() * A; let lo = 0, hi = F - 1; while (lo < hi) { const m = lo + hi >> 1; cum[m] < r ? lo = m + 1 : hi = m; }
      let u = rnd(), w = rnd(); if (u + w > 1) { u = 1 - u; w = 1 - w; } const q = 1 - u - w, I = idx[lo * 3], J = idx[lo * 3 + 1], K = idx[lo * 3 + 2];
      const mix = (arr, s, k) => arr[I * s + k] * q + arr[J * s + k] * u + arr[K * s + k] * w;
      const P = [0, 1, 2].map(k => mix(p, 3, k)), N = V3(mix(n, 3, 0), mix(n, 3, 1), mix(n, 3, 2)).normalize(), C = [0, 1, 2].map(k => mix(c, 3, k));
      const bone = Math.max(a[I * 4], a[J * 4], a[K * 4]), fl = mix(a, 4, 3), ln = fl * (.8 + .5 * rnd());
      const D = V3(N.x + C[0] * .62 + wob(P[0], P[1], P[2], 1) * .34 + (rnd() - .5) * .42, N.y + C[1] * .62 + wob(P[0], P[1], P[2], 2) * .34 + (rnd() - .5) * .42, N.z + C[2] * .62 + wob(P[0], P[1], P[2], 3) * .34 + (rnd() - .5) * .42).normalize();
      R.i0.set([...P, ln], i * 4); R.i1.set([N.x, N.y, N.z, rnd()], i * 4); R.i2.set([...C, mix(a, 4, 2)], i * 4); R.i3[i * 4 + 3] = mix(ao, 1, 0); R.i4.set([D.x, D.y, D.z], i * 3); R.i5.set([bone, mix(a, 4, 1)], i * 2);
      if (i < nT) { const k = key(Math.floor(P[0] / cell), Math.floor(P[1] / cell), Math.floor(P[2] / cell)); grid.has(k) ? grid.get(k).push(i) : grid.set(k, [i]); }
    }
    for (let i = 0; i < count; i++) { // pull each tip towards its tuft
      const x = R.i0[i * 4], y = R.i0[i * 4 + 1], z = R.i0[i * 4 + 2], a0 = Math.floor(x / cell), b0 = Math.floor(y / cell), c0 = Math.floor(z / cell); let m = 9, best = -1;
      for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let h = -1; h < 2; h++) { const L = grid.get(key(a0 + h, b0 + j, c0 + k)); if (L) for (const t of L) { const l = (R.i0[t * 4] - x) ** 2 + (R.i0[t * 4 + 1] - y) ** 2 + (R.i0[t * 4 + 2] - z) ** 2; if (l < m) { m = l; best = t; } } }
      const t = best < 0 ? i : best, ln = R.i0[i * 4 + 3];
      for (let k = 0; k < 3; k++) R.i3[i * 4 + k] = (R.i0[t * 4 + k] - R.i0[i * 4 + k]) / .062 + (R.i4[t * 3 + k] + R.i2[t * 4 + k] * .35) * ln;
    }
    return R;
  }

  /* ---------- cardboard ---------- */
  function cardTexture(print, brand) {
    const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#d3a06c'; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5200; i++) { x.fillStyle = `rgba(${rnd() > .5 ? '255,226,184' : '122,76,38'},${rnd() * .10})`; x.fillRect(rnd() * 512, rnd() * 512, 8 + rnd() * 34, 1); }
    if (print) {
      x.fillStyle = '#8e2436'; x.save(); x.translate(256, 268); x.scale(5.4, 5.4); x.beginPath(); x.moveTo(0, 16); x.bezierCurveTo(-30, -4, -14, -26, 0, -11); x.bezierCurveTo(14, -26, 30, -4, 0, 16); x.fill(); x.restore();
      x.textAlign = 'center'; x.font = '54px "Bagel Fat One", sans-serif'; x.fillText(brand, 256, 440);
    }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }

  /* ================= engine ================= */
  function create(opt = {}) {
    const tier = opt.tier || 'hi', Q = { hi: { mesh: 'hi', shells: 14, hair: 64000, dpr: 1.75 }, lo: { mesh: 'lo', shells: 10, hair: 26000, dpr: 1.75 } }[tier];
    const cv = document.createElement('canvas'), R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!R.capabilities.isWebGL2) throw new Error('WebGL2 needed');
    R.setPixelRatio(1); R.toneMapping = T.AgXToneMapping; R.toneMappingExposure = 1.04; R.setClearColor(0, 0); R.autoClear = false;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(22, 1, .1, 60);

    // light set for box, eyes, nose, ribbon
    const env = new T.Scene(), big = new T.Mesh(new T.SphereGeometry(10, 24, 16), new T.MeshBasicMaterial({ color: '#d9b7ae', side: T.BackSide })); env.add(big);
    const panel = (x, y, z, w, h, k, col) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
    panel(-4, 5, 5, 4, 4, 9, '#fff6ea'); panel(6, 2, 3, 2, 5, 3, '#ffdfe4'); panel(2, 5, -6, 5, 3, 5, '#ffffff');
    const pm = new T.PMREMGenerator(R); scene.environment = pm.fromScene(env, .02).texture;
    const kl = new T.DirectionalLight('#fff0dd', 2.4); kl.position.set(-2.6, 3.6, 3.1); scene.add(kl);

    // geometry
    const D = M[Q.mesh], g = { p: pos16(D.p), n: dir8(D.n), c: dir8(D.c), ao: Float32Array.from(bytes(D.ao), v => v / 255), idx: new Uint16Array(bytes(D.i).buffer) };
    const raw = bytes(D.a); g.a = new Float32Array(raw.length); for (let i = 0; i < raw.length; i += 4) { g.a[i] = Math.round(raw[i] / 40); for (let k = 1; k < 4; k++) g.a[i + k] = raw[i + k] / 255; }
    const bones = Array.from({ length: 6 }, () => new T.Matrix4());
    const smRT = new T.WebGLRenderTarget(512, 512, { depthTexture: new T.DepthTexture(512, 512, T.UnsignedIntType) });
    const U = { uB: { value: bones }, uLen: { value: .062 }, uBreath: { value: 0 }, uPack: { value: 0 }, uTime: { value: 0 }, uSway: { value: V3() }, uShM: { value: new T.Matrix4() }, uSh: { value: smRT.depthTexture }, uShOn: { value: 1 }, uBase: { value: new T.Color() }, uPatch: { value: new T.Color() }, uN: { value: Q.shells }, uTex: { value: furTexture() }, uDen: { value: 1 / (9 * (tier === 'hi' ? .0175 : .021)) }, uW: { value: .004 }, uCl: { value: .55 } };
    const SM = (v, f, o) => new T.ShaderMaterial(Object.assign({ uniforms: U, vertexShader: v, fragmentShader: f, toneMapped: true }, o));
    const bear = new T.Group(); scene.add(bear);
    const at = (geo, o) => { for (const k in o) geo.setAttribute(k, new T.BufferAttribute(o[k][0], o[k][1])); return geo; };
    const sg = at(new T.InstancedBufferGeometry(), { position: [g.p, 3], aN: [g.n, 3], aC: [g.c, 3], aA: [g.a, 4], aAO: [g.ao, 1] }); sg.setIndex(new T.BufferAttribute(g.idx, 1));
    const hs = new Float32Array(Q.shells + 1); for (let i = 0; i <= Q.shells; i++) hs[i] = i; sg.setAttribute('aH', new T.InstancedBufferAttribute(hs, 1)); sg.instanceCount = Q.shells + 1;
    const shells = new T.Mesh(sg, SM(SHELL_V, SHELL_F, { alphaToCoverage: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.ZeroFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor })); shells.frustumCulled = false; shells.renderOrder = 1; bear.add(shells); // hair first, then outer to inner shells, so hidden fur is skipped
    const hg = new T.InstancedBufferGeometry(), SEG = tier === 'hi' ? 4 : 3, aU = [], hi = [];
    for (let i = 0; i < SEG; i++) aU.push(i / SEG, -1, i / SEG, 1); aU.push(1, 0);
    for (let i = 0; i < SEG - 1; i++) hi.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); hi.push(SEG * 2 - 2, SEG * 2 - 1, SEG * 2);
    hg.setAttribute('aU', new T.BufferAttribute(new Float32Array(aU), 2)); hg.setAttribute('position', new T.BufferAttribute(new Float32Array(aU.length / 2 * 3), 3)); hg.setIndex(hi);
    const H = hairs(g, Q.hair); for (const k in H) hg.setAttribute(k, new T.InstancedBufferAttribute(H[k], H[k].length / Q.hair)); hg.instanceCount = Q.hair;
    const hair = new T.Mesh(hg, SM(HAIR_V, HAIR_F, { side: T.DoubleSide })); hair.frustumCulled = false; bear.add(hair);
    const dg = at(new T.BufferGeometry(), { position: [g.p, 3], aN: [g.n, 3], aA: [g.a, 4] }); dg.setIndex(new T.BufferAttribute(g.idx, 1));
    const caster = new T.Mesh(dg, SM(DEPTH_V, 'void main(){gl_FragColor=vec4(1.);}', { colorWrite: false })); caster.frustumCulled = false; const shScene = new T.Scene(), casterG = new T.Group(); casterG.matrixAutoUpdate = false; casterG.add(caster); shScene.add(casterG);
    // solid skin drawn first: closes the gaps between hairs and hides everything behind the body
    const skin = new T.Mesh(dg, SM(DEPTH_V.replace('+aN*.02', '-aN*.004'), `uniform vec3 uBase; void main(){ gl_FragColor=vec4(uBase*.5,1.); ${OUT} }`)); skin.frustumCulled = false; skin.renderOrder = -2; bear.add(skin);
    const shCam = new T.OrthographicCamera(-1.5, 1.5, 1.5, -1.5, .1, 8);

    // face, ribbon
    const headG = new T.Group(); headG.matrixAutoUpdate = false; bear.add(headG);
    const PM = { eye: new T.MeshPhysicalMaterial({ color: '#050303', roughness: .1, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: .2 }), nose: new T.MeshPhysicalMaterial({ color: '#2b1613', roughness: .42, sheen: .4, envMapIntensity: .4 }), mouth: new T.MeshStandardMaterial({ color: '#2b1613', roughness: .8, envMapIntensity: .5 }), bow: new T.MeshPhysicalMaterial({ color: '#7c1b2d', roughness: .5, sheen: .25, sheenColor: new T.Color('#ff9fb0'), sheenRoughness: .4, envMapIntensity: .8 }) };
    for (const q of M.parts) { const b = at(new T.BufferGeometry(), { position: [pos16(q.p), 3], normal: [dir8(q.n), 3] }); b.setIndex(new T.BufferAttribute(new Uint16Array(bytes(q.i).buffer), 1)); const m = new T.Mesh(b, PM[q.k]); if (q.k === 'bow') m.position.z = .022; (q.k === 'bow' ? bear : headG).add(m); }

    // box, 1.0 x .74 x .84
    const BW = 1, BH = .74, BD = .84, box = new T.Group(); scene.add(box);
    const mk = (tx, o) => new T.MeshStandardMaterial(Object.assign({ map: tx, roughness: .85, envMapIntensity: .55 }, o)), plain = mk(cardTexture(false)), front = mk(cardTexture(true, opt.brand || '')), inner = mk(plain.map, { color: '#b98d62' });
    const slab = (w, h, d, m, x, y, z, par) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); (par || box).add(o); return o; }, th = .014;
    slab(BW, th, BD, inner, 0, th / 2, 0); slab(BW, BH, th, [plain, plain, plain, plain, front, inner], 0, BH / 2, BD / 2); slab(BW, BH, th, inner, 0, BH / 2, -BD / 2); slab(th, BH, BD, [plain, inner, plain, plain, plain, plain], BW / 2, BH / 2, 0); slab(th, BH, BD, [inner, plain, plain, plain, plain, plain], -BW / 2, BH / 2, 0);
    const fl = [[0, BD / 2, 'z', -1], [0, -BD / 2, 'z', 1], [BW / 2, 0, 'x', -1], [-BW / 2, 0, 'x', 1]].map(([x, z, ax, s]) => { const h = new T.Group(); h.position.set(x, BH + (ax === 'z' ? .018 : .003), z); box.add(h); ax === 'z' ? slab(BW, th, BD / 2 - .002, plain, 0, 0, s * BD / 4, h) : slab(BD / 2, th, BD - .02, plain, s * BD / 4, 0, 0, h); return { h, ax, s }; });
    const tapeM = new T.MeshStandardMaterial({ color: '#8e2436', roughness: .35, envMapIntensity: .8 }), tape = new T.Group(); box.add(tape); slab(BW + .006, .004, .1, tapeM, 0, BH + .029, 0, tape); slab(.004, .14, .1, tapeM, BW / 2 + .009, BH - .04, 0, tape); slab(.004, .14, .1, tapeM, -BW / 2 - .009, BH - .04, 0, tape);

    // vacuum bag: two crinkled sheets with a welded rim
    const bag = new T.Group(); scene.add(bag);
    const bagM = new T.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: .26, roughness: .1, metalness: 0, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 2.2, side: T.DoubleSide, depthWrite: false });
    const sheet = s => { const G = new T.PlaneGeometry(1, 1, 60, 60), p = G.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) * 2, y = p.getY(i) * 2, e = Math.max(0, 1 - Math.pow(Math.max(Math.abs(x), Math.abs(y)) / .93, 3.2)), w = Math.sin(x * 9 + Math.sin(y * 13) * 1.8) * Math.sin(y * 11 + x * 6) * .022 + Math.sin(x * 27 - y * 21) * .008; p.setZ(i, s * (Math.sqrt(e) * .2 + w * (e > 0 ? 1 : .35))); } G.computeVertexNormals(); const m = new T.Mesh(G, bagM); const h = new T.Group(); m.position.y = .5; h.position.y = -.5; h.add(m); bag.add(h); return h; };
    const bagF = sheet(1), bagB = sheet(-1);

    // contact shadow
    const sc = document.createElement('canvas'); sc.width = sc.height = 128; { const x = sc.getContext('2d'), q = x.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(60,14,22,.62)'); q.addColorStop(.45, 'rgba(60,14,22,.34)'); q.addColorStop(1, 'rgba(60,14,22,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); }
    const blobM = () => new T.MeshBasicMaterial({ map: new T.CanvasTexture(sc), transparent: true, depthWrite: false, toneMapped: false }), blob = () => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), blobM()); m.rotation.x = -Math.PI / 2; m.renderOrder = -1; scene.add(m); return m; }, sB = blob(), sX = blob();

    const eu = new T.Euler(), tmp = new T.Matrix4(), t2 = new T.Matrix4(), piv = M.piv;
    const setBone = (i, r) => { eu.set(r[0], r[1], r[2], 'ZYX'); const P = piv[i]; bones[i].makeTranslation(P[0], P[1], P[2]).multiply(tmp.makeRotationFromEuler(eu)).multiply(t2.makeTranslation(-P[0], -P[1], -P[2])); };

    /* quality 0..1 thins the hair, drops shells and softens the picture. Nothing is rebuilt, so there is no hitch. */
    let q = 1, thick = 1;
    function quality(v) { q = Math.min(1, Math.max(0, v)); const f = .3 + .7 * q; hg.instanceCount = Math.round(Q.hair * f); thick = Math.pow(1 / f, .45); const n = Math.round(Q.shells * (.55 + .45 * q)); U.uN.value = n; sg.instanceCount = n + 1; }

    /* s: { view:units tall, ground:0..1 from the top, bear:{...}|null, box:{...}|null, bag:{...}|null } */
    function draw(w, h, s) {
      const dpr = Math.min(window.devicePixelRatio || 1, Q.dpr) * (.62 + .38 * q), W = Math.max(2, Math.round(w * dpr)), Hh = Math.max(2, Math.round(h * dpr));
      if (cv.width !== W || cv.height !== Hh) R.setSize(W, Hh, false);
      const view = s.view, dist = view / 2 / Math.tan(cam.fov * Math.PI / 360), pitch = s.pitch == null ? .1 : s.pitch, cy = view * (s.ground - .5);
      cam.aspect = W / Hh; cam.position.set(0, cy + Math.sin(pitch) * dist, Math.cos(pitch) * dist); cam.lookAt(0, cy, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      const b = s.bear; bear.visible = !!b; sB.visible = !!b && !(b.noShadow);
      if (b) {
        const k = b.scale; bear.position.set(b.x || 0, b.y || 0, b.z || 0); bear.rotation.set(b.rx || 0, b.ry || 0, b.rz || 0); bear.scale.set(k * (b.sx || 1), k * (b.sy || 1), k * (b.sz || b.sx || 1));
        setBone(1, b.head || [0, 0, 0]); setBone(2, b.al || [0, 0, .42]); setBone(3, b.ar || [0, 0, -.42]); setBone(4, b.ll || [0, 0, 0]); setBone(5, b.lr || [0, 0, 0]); headG.matrix.copy(bones[1]); headG.matrixWorldNeedsUpdate = true;
        U.uLen.value = .062 * (b.fur == null ? 1 : b.fur); U.uBreath.value = b.breath || 0; U.uPack.value = b.pack || 0; U.uSway.value.set(b.swx || 0, 0, b.swz || 0); U.uBase.value.copy(b.base); U.uPatch.value.copy(b.patch);
        U.uW.value = Math.max(tier === 'hi' ? .0026 : .0046, .70 * view / Hh) * thick;
        PM.bow.color.set(s.bow || '#7c1b2d'); bear.updateMatrixWorld(true);
        { const c = V3(bear.position.x, bear.position.y + .9 * k, bear.position.z), r = 1.45 * k; shCam.left = shCam.bottom = -r; shCam.right = shCam.top = r; shCam.near = .1; shCam.far = 6 * k; shCam.position.copy(c).add(V3(-.52, .72, .62).normalize().multiplyScalar(3 * k)); shCam.lookAt(c); shCam.updateProjectionMatrix(); shCam.updateMatrixWorld(); casterG.matrix.copy(bear.matrixWorld); casterG.matrixWorldNeedsUpdate = true; U.uShM.value.multiplyMatrices(shCam.projectionMatrix, shCam.matrixWorldInverse); U.uSh.value = null; R.setRenderTarget(smRT); R.clear(); R.render(shScene, shCam); R.setRenderTarget(null); U.uSh.value = smRT.depthTexture; }
        const up = Math.max(0, (b.y || 0) - (b.sit ? -.215 * k : 0)), q = 1 / (1 + up * 1.6); sB.position.set(b.x || 0, .002, (b.z || 0) + (b.sit ? .22 : .06) * k); sB.scale.set(k * (b.sit ? 1.75 : 1.5) * (1 + up * .25), k * (b.sit ? 1.7 : 1.05) * (1 + up * .25), 1); sB.material.opacity = q * (b.shadow == null ? 1 : b.shadow);
      }
      const x = s.box; box.visible = !!x; sX.visible = !!x;
      if (x) {
        const k = x.scale; box.position.set(x.x || 0, x.y || 0, x.z || 0); box.rotation.set(x.rx || 0, x.ry || 0, x.rz || 0); box.scale.set(k * (x.sx || 1), k * (x.sy || 1), k * (x.sx || 1));
        const o = x.open || 0, c01 = v => Math.min(1, Math.max(0, v)), ez = v => v * v * (3 - 2 * v), aF = ez(c01(o * 1.8)) * 3.72, aS = ez(c01(o * 1.8 - .8)) * 3.72;
        for (const f of fl) { const A = f.ax === 'z' ? aF : aS; f.ax === 'z' ? f.h.rotation.x = -f.s * A : f.h.rotation.z = f.s * A; }
        tape.visible = o < .02; const up = Math.max(0, x.y || 0); sX.position.set(x.x || 0, .003, x.z || 0); sX.scale.set(k * 1.75, k * 1.45, 1); sX.material.opacity = ((x.y || 0) < -.02 ? 0 : 1) / (1 + up * 2.2) * (x.shadow == null ? 1 : x.shadow);
      }
      const v = s.bag; bag.visible = !!v && v.op > .01;
      if (v) { bag.position.set(v.x || 0, v.y || 0, v.z || 0); bag.rotation.set(0, v.ry || 0, v.rz || 0); bag.scale.set(v.w, v.h, v.d); bagF.rotation.x = v.peel * 1.9; bagB.rotation.x = -v.peel * 1.6; bagM.opacity = .30 * v.op; }
      R.clear(); R.render(scene, cam);
    }
    // copy the last picture into a plain canvas. Call right after draw().
    function snap(out) { if (out.width !== cv.width || out.height !== cv.height) { out.width = cv.width; out.height = cv.height; } const c = out.getContext('2d'); c.clearRect(0, 0, out.width, out.height); c.drawImage(cv, 0, 0); }
    // true cost of a frame on this device, in milliseconds
    function cost(w, h, s) { const g = R.getContext(), px = new Uint8Array(4), run = () => { draw(w, h, s); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); }; run(); const t = performance.now(); run(); run(); return (performance.now() - t) / 2; }
    const engine = { draw, snap, cost, quality, tier, renderer: R, canvas: cv, get q() { return q; }, dispose() { R.dispose(); } };
    return engine;
  }
  window.Teddy3D = { create };
})();
