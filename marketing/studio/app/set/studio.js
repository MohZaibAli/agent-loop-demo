// WillContact studio. One stage every film shares. Units: 1 = 10 cm. Desk top is y = 0, camera looks toward -z, wall at z = -4.6.
import * as THREE from 'three';
export { THREE };
export const C = { green: '#1E3B2E', greenDeep: '#12251D', bone: '#F3EEE2', brass: '#F0B64A', brassInk: '#B07A14', ink: '#16211B' };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const ease = {
  linear: k => k, out: k => 1 - Math.pow(1 - k, 4), in: k => k * k * k, inOut: k => k < .5 ? 8 * k ** 4 : 1 - Math.pow(-2 * k + 2, 4) / 2,
  soft: k => k * k * (3 - 2 * k), back: k => 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2),
};
// progress 0..1 of a move that starts at `start` and lasts `dur` seconds
export const seg = (t, start, dur, e = ease.inOut) => e(clamp((t - start) / dur));
// damped spring: 0 before start, settles on 1. freq in Hz, damp about .15 (loose) to .6 (tight)
export const spring = (t, start, freq = 2.2, damp = .35) => { const x = t - start; if (x <= 0) return 0; const w = freq * 2 * Math.PI, d = damp * w, wd = w * Math.sqrt(1 - damp * damp); return 1 - Math.exp(-d * x) * (Math.cos(wd * x) + d / wd * Math.sin(wd * x)); };
// ringing after a hit: decays to 0
export const ring = (t, start, freq = 8, decay = 6) => t < start ? 0 : Math.sin((t - start) * freq * 2 * Math.PI) * Math.exp(-decay * (t - start));
export const rand = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

const BASE = new URL('..', import.meta.url);
export const asset = p => new URL(p, BASE).href;
const texLoader = new THREE.TextureLoader();
export async function tex(name, { srgb = false, repeat = [1, 1], rot = 0 } = {}) {
  const t = await texLoader.loadAsync(asset('tex/' + name)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.rotation = rot; t.anisotropy = 2;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t;
}
export async function font() { const f = new FontFace('Plus Jakarta Sans', `url(${asset('fonts/PlusJakartaSans_wght.ttf')})`, { weight: '200 800' }); await f.load(); document.fonts.add(f); }

function envScene() { // softboxes in a dark room: what brass and glass reflect
  const s = new THREE.Scene(); const box = (w, h, x, y, z, col, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(30, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color('#0d1a14'), side: THREE.BackSide })));
  box(7, 3, -9, 8, 4, '#ffd9a0', 9); box(2, 12, -14, 3, -3, '#ffca85', 5); box(3, 12, 13, 5, 2, '#a9c4d6', 2.6); box(16, 2, 0, 12, -8, '#fff1d8', 2.2); box(20, 6, 0, 2, 16, '#3b4a40', 1.1); box(6, 3, -2, 14, 2, '#ffe0b0', 2.4);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(26, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color('#3a2214').multiplyScalar(.9) })); floor.rotation.x = -Math.PI / 2; floor.position.y = -3; s.add(floor); return s;
}

const QUAD_VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
export class Studio {
  constructor(canvas, { w, h, samples = 1, fps = 30, shutter = .5, scale = 1 } = {}) {
    Object.assign(this, { w, h, samples, fps, shutter }); const W = Math.round(w * scale), H = Math.round(h * scale); this.W = W; this.H = H;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    r.setPixelRatio(1); r.setSize(W, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.SRGBColorSpace; r.autoClear = true;
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#050b08');
    this.camera = new THREE.PerspectiveCamera(30, w / h, .1, 80); this.cam = { pos: [0, 3, 9], look: [0, .4, 0], fov: 30, focus: null, aperture: .05, roll: 0 };
    const pm = new THREE.PMREMGenerator(r); this.scene.environment = pm.fromScene(envScene(), .03).texture; this.scene.environmentIntensity = .35;
    // light rig: lamp (warm, soft shadow), moon/window (cool), sun (morning, hard-ish), bounce
    const lamp = this.lamp = new THREE.SpotLight('#ffdcb4', 0, 0, .95, .85, 1.6); lamp.position.set(-3.2, 4.4, .2); lamp.target.position.set(-1.0, 0, .6); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.camera.near = .5; lamp.shadow.camera.far = 24; lamp.shadow.bias = -.0006; lamp.shadow.normalBias = .035; lamp.shadow.radius = 3; this.lampSize = .55;
    const win = this.win = new THREE.DirectionalLight('#9db9cc', 0); win.position.set(7, 7, 3); win.target.position.set(0, 0, 0); win.castShadow = true; win.shadow.mapSize.set(1024, 1024); Object.assign(win.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 }); win.shadow.bias = -.0008; win.shadow.normalBias = .03; win.shadow.radius = 4; this.winSize = 1.1;
    const hemi = this.hemi = new THREE.HemisphereLight('#5d7a6a', '#3a2415', .25); this.scene.add(lamp, lamp.target, win, win.target, hemi);
    this.look = { exposure: 1.0, vignette: .38, grain: .013, bloom: .035, warmth: 0, lift: .0 }; this.night();
    const hf = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, colorSpace: THREE.LinearSRGBColorSpace, depthBuffer: true, generateMipmaps: false };
    this.rt = new THREE.WebGLRenderTarget(W, H, { ...hf, samples: samples > 3 ? 0 : 4 }); this.acc = new THREE.WebGLRenderTarget(W, H, { ...hf, depthBuffer: false });
    this.b1 = new THREE.WebGLRenderTarget(W >> 3, H >> 3, { ...hf, depthBuffer: false }); this.b2 = this.b1.clone();
    this.qs = new THREE.Scene(); this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.qs.add(this.q);
    const mat = (fs, u, o = {}) => new THREE.ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, ...o });
    this.mAdd = mat('varying vec2 v; uniform sampler2D a; uniform float k; void main(){ vec4 c=texture2D(a,v); gl_FragColor=vec4(min(c.rgb,vec3(24.))*k,1.); }', { a: { value: this.rt.texture }, k: { value: 1 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, transparent: true });
    this.mBright = mat('varying vec2 v; uniform sampler2D a; void main(){ vec3 c=texture2D(a,v).rgb; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(1.4,3.2,l),1.); }', { a: { value: this.acc.texture } });
    this.mBlur = mat('varying vec2 v; uniform sampler2D a; uniform vec2 d; void main(){ vec3 s=vec3(0.); float n=0.; for(int i=-9;i<=9;i++){ float g=exp(-float(i*i)/32.); s+=texture2D(a,v+d*float(i)).rgb*g; n+=g; } gl_FragColor=vec4(s/n,1.); }', { a: { value: null }, d: { value: new THREE.Vector2() } });
    this.mOut = mat(`varying vec2 v; uniform sampler2D a,b; uniform float ex,vg,gr,bl,wm,lf,seed; uniform vec2 px;
      vec3 aces(vec3 x){ const mat3 A=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777); const mat3 B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); x=A*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081); return clamp(B*x,0.,1.); }
      float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      void main(){ vec3 c=texture2D(a,v).rgb+texture2D(b,v).rgb*bl; vec2 p=(v-.5)*vec2(px.x/px.y>1.?1.:px.x/px.y*1.25,1.); float d=dot(p,p); c*=1.-vg*smoothstep(.05,.62,d);
      c*=ex*1.65; c*=vec3(1.+wm*.10,1.,1.-wm*.12); c=aces(c); c=mix(c,vec3(.075,.13,.10),lf*(1.-smoothstep(0.,.25,dot(c,vec3(.33)))));
      c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c)); float g=h(floor(v*px)+seed*vec2(17.3,9.1))+h(floor(v*px)+seed*vec2(5.7,31.9)+7.)-1.; c+=g*gr*(1.-.6*dot(c,vec3(.33))); gl_FragColor=vec4(c,1.); }`,
      { a: { value: this.acc.texture }, b: { value: this.b1.texture }, ex: { value: 1 }, vg: { value: .4 }, gr: { value: .02 }, bl: { value: .1 }, wm: { value: 0 }, lf: { value: 0 }, seed: { value: 0 }, px: { value: new THREE.Vector2(W, H) } });
    this.update = () => {}; this.last = null; this.dom = []; // dom: functions (t) that move HTML over the picture
  }
  // light presets. each value can also be set per frame in update(t)
  night(lampOn = 1, moon = 1) { this.lamp.intensity = 62 * lampOn; this.win.color.set('#8fb0c6'); this.win.intensity = .28 * moon; this.hemi.intensity = .16; this.scene.environmentIntensity = .10 + .24 * lampOn; this.look.exposure = 1.12; }
  morning(k = 1) { this.lamp.intensity = 0; this.win.color.set('#ffe9cf'); this.win.intensity = 3.4 * k; this.hemi.color.set('#cfe0dc'); this.hemi.intensity = .95 * k; this.scene.environmentIntensity = .75 * k; this.look.exposure = .95; }
  add(...o) { this.scene.add(...o); return o[0]; }
  _frame(i, n) {
    const c = this.cam, k = this.camera, u = halton(i + 1, 2), v = halton(i + 1, 3), a = 2 * Math.PI * u, rr = Math.sqrt(v), one = n < 4;
    k.fov = c.fov; k.position.set(...c.pos); k.up.set(Math.sin(c.roll), Math.cos(c.roll), 0); k.lookAt(...c.look); k.updateMatrixWorld(); k.updateProjectionMatrix();
    const f = c.focus ? new THREE.Vector3(...c.focus).applyMatrix4(k.matrixWorldInverse).z * -1 : k.position.distanceTo(new THREE.Vector3(...c.look)); const ap = one ? 0 : c.aperture; const dx = Math.cos(a) * rr * ap, dy = Math.sin(a) * rr * ap;
    k.translateX(dx); k.translateY(dy); k.updateMatrixWorld(); const e = k.projectionMatrix.elements; e[8] = -e[0] * dx / f; e[9] = -e[5] * dy / f; if (!one) { e[8] += (halton(i + 1, 5) - .5) * 2 / this.W; e[9] += (halton(i + 1, 7) - .5) * 2 / this.H; } k.projectionMatrixInverse.copy(k.projectionMatrix).invert();
    if (!one) { const b = a * 1.618 + 1.3, q = Math.sqrt(halton(i + 1, 11)); this._lp = this.lamp.position.clone(); this.lamp.position.x += Math.cos(b) * q * this.lampSize; this.lamp.position.z += Math.sin(b) * q * this.lampSize; this._wp = this.win.position.clone(); this.win.position.x += Math.cos(b) * q * this.winSize; this.win.position.y += Math.sin(b) * q * this.winSize; }
  }
  _pass(m, target, clear) { this.q.material = m; const r = this.renderer; r.setRenderTarget(target); r.autoClear = clear; r.render(this.qs, this.qc); }
  // hideFrom: set it to the second from which an opaque card covers the whole picture; the 3D is then skipped and renders go much faster
  render(t) {
    if (this.hideFrom != null && t > this.hideFrom && this.drawn) return; this.drawn = true;
    const r = this.renderer, n = this.samples; r.setRenderTarget(this.acc); r.setClearColor(0, 0); r.clear(); this.mAdd.uniforms.k.value = 1 / n;
    for (let i = 0; i < n; i++) {
      const ts = n < 4 ? t : Math.max(0, t + ((i + .5) / n - .5) * this.shutter / this.fps); this.update(ts, t); this._frame(i, n);
      r.setRenderTarget(this.rt); r.autoClear = true; r.render(this.scene, this.camera); if (n >= 4) { this.lamp.position.copy(this._lp); this.win.position.copy(this._wp); }
      this._pass(this.mAdd, this.acc, false);
    }
    this._pass(this.mBright, this.b1, true); for (let s = 0; s < 2; s++) { this.mBlur.uniforms.a.value = this.b1.texture; this.mBlur.uniforms.d.value.set((1 + s) / this.b1.width, 0); this._pass(this.mBlur, this.b2, true); this.mBlur.uniforms.a.value = this.b2.texture; this.mBlur.uniforms.d.value.set(0, (1 + s) / this.b1.height); this._pass(this.mBlur, this.b1, true); }
    const u = this.mOut.uniforms, l = this.look; u.ex.value = l.exposure; u.vg.value = l.vignette; u.gr.value = l.grain; u.bl.value = l.bloom * 6; u.wm.value = l.warmth; u.lf.value = l.lift; u.seed.value = Math.round(t * this.fps) % 97; this._pass(this.mOut, null, true);
  }
}
// wires a film into HyperFrames. build(studio) sets the scene up and returns update(t).
export async function film(id, { w = 1080, h = 1920, duration, build, fps = 30 }) {
  const vars = (window.__hyperframes && window.__hyperframes.getVariables && window.__hyperframes.getVariables()) || {}; const canvas = document.querySelector('canvas[data-stage]');
  const q = new URLSearchParams(location.search); const samples = +(q.get('samples') || vars.samples || 1), scale = +(q.get('scale') || vars.scale || 1);
  window.__hf = window.__hf || {}; window.__hf.buildReady = window.__hf.buildReady || {}; let S, done; window.__hf.buildReady[id] = new Promise(r => done = r);
  const draw = t => { if (S && S.last !== t) { S.last = t; S.render(t); S.dom.forEach(f => f(t)); } };
  window.addEventListener('hf-seek', e => { e.detail.waitUntil ? e.detail.waitUntil(Promise.resolve(window.__hf.buildReady[id]).then(() => draw(e.detail.time))) : draw(e.detail.time); });
  await font(); S = new Studio(canvas, { w, h, samples, scale, fps }); S.duration = duration; S.vars = vars; S.update = await build(S); S.renderer.compile(S.scene, S.camera); S.render(0); S.dom.forEach(f => f(0)); S.last = 0; const gl = S.renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); window.__studio = S; window.seek = t => { S.last = t; S.render(t); S.dom.forEach(f => f(t)); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); }; done(); return S;
}
