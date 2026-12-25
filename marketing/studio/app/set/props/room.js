// Room props: mug, window light (night to morning), shop door and the sign that hangs in it.
// Every function is async (S, {x, z, ry, ...}) => {group, setters, demo(k)}. Setters are pure functions of their arguments.
import { THREE, C, clamp, lerp, ease, rand } from '../studio.js';
import { materials, slab, rrect, lathe, profile, planar, shadow, RoundedBoxGeometry } from '../base.js';
const TAU = Math.PI * 2, sm = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const V2 = (x, y) => new THREE.Vector2(x, y), V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- small tools ----------
// tileable fractal noise, 0..1 around .5. px, py = cells of the first octave across the tile
function field(w, h, px, py, oct = 4, seed = 1, gain = .5) {
  const out = new Float32Array(w * h); let amp = 1, sum = 0;
  for (let o = 0; o < oct; o++) {
    const nx = px << o, ny = py << o, lat = new Float32Array(nx * ny); for (let i = 0; i < lat.length; i++) lat[i] = rand(i * 1.37 + seed * 91.7 + o * 1013.3);
    const ix = new Int32Array(w), jx = new Int32Array(w), fx = new Float32Array(w); for (let x = 0; x < w; x++) { const q = x / w * nx, a = Math.floor(q), f = q - a; ix[x] = a % nx; jx[x] = (a + 1) % nx; fx[x] = f * f * (3 - 2 * f); }
    for (let y = 0; y < h; y++) { const q = y / h * ny, a = Math.floor(q), f = q - a, g = f * f * (3 - 2 * f), r0 = (a % ny) * nx, r1 = ((a + 1) % ny) * nx; for (let x = 0; x < w; x++) { const u = fx[x], p = lat[r0 + ix[x]], q2 = lat[r1 + ix[x]]; out[y * w + x] += amp * ((p + (lat[r0 + jx[x]] - p) * u) * (1 - g) + (q2 + (lat[r1 + jx[x]] - q2) * u) * g); } }
    sum += amp; amp *= gain;
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum; return out;
}
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: false })]; };
function pixels(w, h, fn) { const [c, x] = canvas(w, h), d = x.createImageData(w, h), a = d.data, o = [0, 0, 0, 255]; for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i += 4) { o[3] = 255; fn(k, j, o); a[i] = o[0]; a[i + 1] = o[1]; a[i + 2] = o[2]; a[i + 3] = o[3]; } x.putImageData(d, 0, 0); return c; }
function texOf(c, { srgb = false, wrap = true, aniso = 4 } = {}) { const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = aniso; return t; }
const mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
// a grid of points → smooth mesh. fn(u, v) returns [x, y, z]; wrapU closes the seam in u
function surface(nu, nv, fn, mat, { wrapU = false, flip = false } = {}) {
  const p = new Float32Array((nu + 1) * (nv + 1) * 3), uv = new Float32Array((nu + 1) * (nv + 1) * 2), idx = [];
  for (let j = 0, i = 0; j <= nv; j++) for (let k = 0; k <= nu; k++, i++) { const u = k / nu, v = j / nv, q = fn(wrapU && k === nu ? 0 : u, v); p.set(q, i * 3); uv[i * 2] = u; uv[i * 2 + 1] = v; }
  for (let j = 0; j < nv; j++) for (let k = 0; k < nu; k++) { const a = j * (nu + 1) + k, b = a + 1, c = a + nu + 1, d = c + 1; flip ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  if (wrapU) { const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } }
  return new THREE.Mesh(g, mat);
}
// sweep a closed section along a curve without twisting. section(s, a) returns [side, up] offsets for angle a at length s; upHint fixes which way "up" points
function sweep(curve, section, mat, { nu = 20, nv = 48, up = V3(0, 0, 1), caps = true } = {}) {
  const fr = []; for (let j = 0; j <= nv; j++) { const s = j / nv, p = curve.getPointAt(s), t = curve.getTangentAt(s), side = V3().crossVectors(up, t).normalize(), u = V3().crossVectors(t, side).normalize(); fr.push([p, side, u]); }
  const rows = caps ? nv + 4 : nv; const at = (u, v) => { let j = Math.round(v * rows), sc = 1; if (caps) { if (j === 0) { j = 0; sc = 0; } else if (j === 1) { j = 0; sc = 1; } else if (j === rows - 1) { j = nv; sc = 1; } else if (j === rows) { j = nv; sc = 0; } else j = Math.min(nv, Math.max(0, j - 2)); } const [p, side, n] = fr[j], q = section(j / nv, u * TAU); return [p.x + (side.x * q[0] + n.x * q[1]) * sc, p.y + (side.y * q[0] + n.y * q[1]) * sc, p.z + (side.z * q[0] + n.z * q[1]) * sc]; };
  return surface(nu, rows, at, mat, { wrapU: true });
}
const superell = (a, w, h, n = 2.6) => { const c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.pow(Math.abs(c), 2 / n) * w, Math.sign(s) * Math.pow(Math.abs(s), 2 / n) * h]; };
// smooth monotone curve through [k, value] points: no overshoot, no stops at the keys
function track(pts) {
  const n = pts.length, x = pts.map(p => p[0]), y = pts.map(p => p[1]), d = [], m = new Array(n).fill(0); for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (x[i + 1] - x[i]));
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  return k => { if (k <= x[0]) return y[0]; if (k >= x[n - 1]) return y[n - 1]; let i = 0; while (k > x[i + 1]) i++; const h = x[i + 1] - x[i], s = (k - x[i]) / h, s2 = s * s, s3 = s2 * s; return y[i] * (2 * s3 - 3 * s2 + 1) + m[i] * h * (s3 - 2 * s2 + s) + y[i + 1] * (3 * s2 - 2 * s3) + m[i + 1] * h * (s3 - s2); };
}
function colorTrack(pts) { const c = pts.map(p => new THREE.Color(p[1])); const r = track(pts.map((p, i) => [p[0], c[i].r])), g = track(pts.map((p, i) => [p[0], c[i].g])), b = track(pts.map((p, i) => [p[0], c[i].b])); return (k, out) => out.setRGB(r(k), g(k), b(k)); }
// soft dark where a thing meets the desk: a multiply decal, w x d units, sits just above the wood
let contactTex;
function contact(w, d, k = .6) { if (!contactTex) contactTex = texOf(pixels(128, 128, (i, j, o) => { const r = Math.hypot(i - 63.5, j - 63.5) / 63.5; o[0] = o[1] = o[2] = 0; o[3] = 255 * Math.pow(clamp(1 - r), 1.6); }), { wrap: false }); const q = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: contactTex, color: '#000', transparent: true, opacity: k, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); q.rotation.x = -Math.PI / 2; q.position.y = .003; q.renderOrder = 1; return q; }
const place = (S, g, { x = 0, y = 0, z = 0, ry = 0 }) => { g.position.set(x, y, z); g.rotation.y = ry; S.add(g); return g; };

// ---------- 1. mug ----------
// mug(S, {x, z, ry, level, scale}) → {group, level(k), steam(k, t), demo(k)}
// marks the fingers left while the wall was pulled up: a loose spiral, uneven, fading in and out. -1..1
const throwing = (y, u) => { const q = y * 11 + u, a = .5 + .5 * Math.sin(y * 9.1 + 1.2) * Math.sin(y * 23 + .4); return (.75 * Math.sin((q + .16 * Math.sin(y * 17)) * TAU) + .35 * Math.sin((q * 2.31 + .3) * TAU)) * (.25 + .75 * a); };
let mugMats;
async function mugMaterials() {
  if (mugMats) return mugMats; const m = await materials();
  // profile: raw foot, glazed wall, bare rim, glazed inside. v runs along it
  const pts = [[0, .035], [.26, .035], [.285, .004], [.315, 0], [.335, .012], [.343, .05], [.352, .085], [.385, .125], [.408, .20], [.418, .34], [.414, .52], [.407, .70], [.404, .84], [.402, .905], [.390, .928], [.374, .918], [.366, .88], [.368, .70], [.374, .45], [.372, .26], [.345, .15], [.27, .098], [.12, .082], [0, .080]];
  const curve = new THREE.CatmullRomCurve3(pts.map(p => V3(p[0], p[1], 0)), false, 'catmullrom', .5); curve.arcLengthDivisions = 600; const at = v => { const p = curve.getPointAt(clamp(v)); return [Math.max(0, p.x), p.y]; };
  let vRim = 0, best = 0; for (let i = 0; i <= 800; i++) { const p = at(i / 800); if (p[1] > best) { best = p[1]; vRim = i / 800; } }
  const vAt = y => { let lo = .15, hi = vRim; for (let i = 0; i < 24; i++) { const q = (lo + hi) / 2; at(q)[1] < y ? lo = q : hi = q; } return lo; };
  const inner = y => { let lo = vRim, hi = 1; for (let i = 0; i < 22; i++) { const q = (lo + hi) / 2; at(q)[1] > y ? lo = q : hi = q; } return at(lo)[0]; };
  const N = 1024, big = field(N, N, 4, 3, 4, 3), mid = field(N, N, 14, 10, 3, 5), fine = field(N, N, 90, 90, 2, 9, .7), warp = field(N, N, 9, 2, 3, 12);
  const yOf = new Float32Array(N), sOf = new Float32Array(N); for (let j = 0; j < N; j++) { const v = 1 - (j + .5) / N; yOf[j] = at(v)[1]; sOf[j] = v; } // canvas row 0 is v = 1
  const L = curve.getLength(), bone = [225, 214, 189], milk = [236, 229, 211], tan = [176, 143, 101], iron = [92, 54, 30], clay = [122, 80, 50], clayD = [92, 58, 36], stain = [120, 84, 52];
  const mask = (i, j) => { // 0 raw clay foot, 1 glaze; r = 1 at the bare rim
    const k = j * N + i, w = (warp[k] - .5), v = sOf[j], out = v < vRim, foot = out ? sm(.093 + w * .05, .101 + w * .05, yOf[j]) : 1, dr = (vRim - v) * L; // distance from the rim along the wall, + outside
    const reach = (dr > 0 ? .030 : .022) + w * .05 + (mid[k] - .5) * .03, rim = 1 - sm(reach * .35, Math.max(.012, reach), Math.abs(dr)); return [foot, rim, out, w, k]; };
  const col = pixels(N, N, (i, j, o) => { const [foot, rim, out, , k] = mask(i, j), ring = throwing(yOf[j], i / N) * .5 + .5; let c = mix3(bone, milk, sm(.38, .66, big[k])); c = mix3(c, tan, clamp(.17 * sm(.45, .95, ring) * (out ? 1 : .5) + .30 * sm(.50, .78, mid[k] * .6 + big[k] * .4)));
    const nearFoot = out ? 1 - sm(.10, .20, yOf[j]) : 0; c = mix3(c, tan, .55 * nearFoot * (.5 + mid[k])); if (!out) c = mix3(c, stain, .30 * Math.exp(-(((yOf[j] - .155 - .01 * (mid[k] - .5)) / .008) ** 2)));
    c = mix3(c, [168, 118, 72], clamp(rim * 1.9)); c = mix3(c, iron, clamp(rim * 1.55 - .45)); const cl = mix3(clayD, clay, clamp(fine[k] * 1.3 - .1 + (mid[k] - .5))); c = mix3(cl, c, foot); const g = 1 + (fine[k] - .5) * .05; o[0] = c[0] * g; o[1] = c[1] * g; o[2] = c[2] * g; });
  const orm = pixels(N, N, (i, j, o) => { const [foot, rim, , , k] = mask(i, j); o[0] = 255 * clamp(foot * (1 - .75 * rim)); o[1] = 255 * clamp(lerp(.90, lerp(.25 + (mid[k] - .5) * .16 + (fine[k] - .5) * .06, .58, rim), foot)); o[2] = 0; });
  const bmp = pixels(N, N, (i, j, o) => { const [foot, rim, out, , k] = mask(i, j), ring = throwing(yOf[j], i / N), h = lerp(.30 + (fine[k] - .5) * .5, .56 + .022 * ring * (out ? 1 : .6) + (big[k] - .5) * .10 + (fine[k] - .5) * .035 - rim * .05, foot); o[0] = o[1] = o[2] = 255 * clamp(h); });
  const up = c => { const [d, x] = canvas(2048, 2048); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, 2048, 2048); return [d, x]; };
  const [cc, cx] = up(col), [bc, bx] = up(bmp); // iron speckle, crisp, on top; each one is also a tiny pit
  const v0 = vAt(.13), v1 = vAt(.90); for (let n = 0; n < 1500; n++) { const inside = n % 4 === 0, v = inside ? lerp(vRim + .02, .97, rand(n * 3.1)) : lerp(v0, v1, rand(n * 3.1)), px = rand(n * 7.7 + 2) * 2048, py = (1 - v) * 2048, q = rand(n * 1.9 + 5), r = .7 + 2.6 * q ** 5; cx.fillStyle = `rgba(${88 + 40 * q | 0},${56 + 26 * q | 0},${32 + 12 * q | 0},${.18 + .5 * rand(n * 5.3)})`; cx.beginPath(); cx.ellipse(px, py, r * (1 + .5 * rand(n)), r, rand(n + 9) * 3, 0, TAU); cx.fill(); if (r > 1.4) { bx.fillStyle = 'rgba(70,70,70,.35)'; bx.beginPath(); bx.arc(px, py, r, 0, TAU); bx.fill(); } }
  const map = texOf(cc, { srgb: true }), ormT = texOf(orm), bump = texOf(bc); const glaze = { map, roughnessMap: ormT, roughness: 1, clearcoatMap: ormT, clearcoat: .8, clearcoatRoughness: .16, bumpMap: bump, bumpScale: 1.1, envMapIntensity: 1.3 };
  mugMats = { at, inner, vRim, vAt, wall: m.std(glaze), handle: m.std({ ...glaze, vertexColors: true }) };
  return mugMats;
}
export async function mug(S, { x = 0, z = 0, ry = 0, y = 0, scale = 1, level = .82 } = {}) {
  const q = await mugMaterials(), g = new THREE.Group(), { at, vRim } = q;
  const wob = th => .0045 * Math.cos(2 * th + .8) + .0025 * Math.cos(3 * th - 1.1); // nobody throws a perfect circle
  const body = surface(88, 104, (u, w) => { const v = w < .62 ? w / .62 * vRim : vRim + (w - .62) / .38 * (1 - vRim), [r, yy] = at(v), th = u * TAU, up = sm(.08, .5, yy); const ring = v < vRim ? .0011 * throwing(yy, u) * sm(.12, .22, yy) * (1 - sm(.84, .9, yy)) : 0; const R = r + (r > .05 ? wob(th) * (.35 + up) + ring : 0); return [Math.cos(th) * R, yy + .007 * Math.cos(th * 2 + 2.2) * sm(.55, .93, yy), -Math.sin(th) * R]; }, q.wall, { wrapU: true });
  { const uv = body.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) { const w = uv.getY(i); uv.setY(i, w < .62 ? w / .62 * vRim : vRim + (w - .62) / .38 * (1 - vRim)); } }
  g.add(body);
  // pulled strap handle: wide and flat, flares where it was pressed on
  const path = new THREE.CatmullRomCurve3([V3(.388, .770, 0), V3(.44, .792, 0), V3(.53, .797, .001), V3(.622, .752, .003), V3(.668, .650, .004), V3(.662, .530, .004), V3(.612, .418, .002), V3(.535, .335, 0), V3(.455, .284, 0), V3(.396, .262, 0)], false, 'centripetal');
  const hd = sweep(path, (s, a) => { const e0 = Math.pow(1 - clamp(s / .13), 2.2), e1 = Math.pow(1 - clamp((1 - s) / .15), 2.2), w = lerp(.092, .074, s) * (1 + .22 * e0 + .42 * e1), t = lerp(.033, .027, s) + .020 * e0 + .030 * e1, [p, n] = superell(a, w, t, 2.2); return [n - .006 * Math.exp(-((p / (w * .5)) ** 2)) * Math.sign(n), p]; }, q.handle, { nu: 24, nv: 48, up: V3(0, 0, 1) });
  { const uv = hd.geometry.attributes.uv, n = uv.count, c = new Float32Array(n * 3), lo = q.vAt(.24), hi = q.vAt(.80); for (let i = 0; i < n; i++) { const u = uv.getX(i), s = uv.getY(i), e = Math.pow(Math.abs(Math.cos(u * TAU)), 6) * .62 * (.75 + .25 * Math.sin(s * 21) * Math.sin(s * 9 + 1)); c.set([1 - .22 * e, 1 - .42 * e, 1 - .62 * e], i * 3); uv.setXY(i, .31 + u * .17, lerp(hi, lo, s)); } hd.geometry.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  g.add(hd); shadow(g);
  // coffee, with the rim of the liquid climbing the wall a little
  const m = await materials(), R0 = .36; const cm = pixels(256, 256, (i, j, o) => { const r = Math.hypot(i - 127.5, j - 127.5) / 127.5, e = sm(.90, 1.0, r), c = mix3([20, 10, 5], [74, 38, 17], e); o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; });
  const cof = lathe([[0, 0], [.18, 0], [.30, 0], [.335, .0006], [.350, .003], [.3575, .008], [.361, .017]], m.std({ map: texOf(cm, { srgb: true, wrap: false }), roughness: .07, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.3 }), 64);
  { const p = cof.geometry.attributes.position, uv = cof.geometry.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / R0 * .5 + .5, p.getZ(i) / R0 * .5 + .5); const ix = cof.geometry.index.array; cof.geometry.computeVertexNormals(); if (cof.geometry.attributes.normal.getY(2) < 0) { for (let i = 0; i < ix.length; i += 3) { const a = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = a; } cof.geometry.computeVertexNormals(); } }
  cof.receiveShadow = true; g.add(cof, contact(1.02, 1.02, .85));
  const st = steamWisp(S); st.mesh.position.set(0, .8, 0); g.add(st.mesh); g.scale.setScalar(scale); place(S, g, { x, y, z, ry });
  let lv = level;
  const api = { group: g, coffee: cof, level(k) { lv = clamp(k); const yy = lerp(.084, .80, lv); cof.visible = lv > .004; cof.position.y = yy; const r = q.inner(yy + .01) / R0; cof.scale.set(r, 1, r); st.mesh.position.y = yy + .01; return api; }, steam(k, t = 0) { st.set(k, t); return api; }, demo(k) { api.level(.82).steam(1, k * 4); } };
  api.level(level).steam(0, 0); return api;
}
// one very thin wisp on a card that turns to the camera around the vertical axis
let steamTex;
function steamWisp(S) {
  if (!steamTex) { const a = field(256, 256, 4, 4, 4, 31), b = field(256, 256, 5, 5, 4, 47); steamTex = texOf(pixels(256, 256, (i, j, o) => { const k = j * 256 + i; o[0] = a[k] * 255; o[1] = b[k] * 255; o[2] = 0; })); }
  const u = { n: { value: steamTex }, t: { value: 0 }, k: { value: 0 }, col: { value: new THREE.Color(1, 1, 1) } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    vertexShader: `varying vec2 v; uniform float k; void main(){ v=uv; vec3 c=(modelMatrix*vec4(0.,0.,0.,1.)).xyz; vec2 d=normalize(cameraPosition.xz-c.xz); vec3 side=vec3(d.y,0.,-d.x); float s=length(modelMatrix[0].xyz); vec3 p=c+(side*position.x+vec3(0.,position.y,0.))*s; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `varying vec2 v; uniform sampler2D n; uniform float t,k; uniform vec3 col;
      // a strand is a thin folded sheet: its centre line drifts more the higher it gets, and it is bright only where it folds over itself
      float strand(vec2 p,float s,float w){ float y=p.y, a=texture2D(n,vec2(s,y*.34-t*.060+s*3.)).r-.5, b=texture2D(n,vec2(s+.37,y*.80-t*.115+s)).g-.5, c=texture2D(n,vec2(s+.71,y*.62-t*.095)).r-.5;
        float x=p.x-(a*1.7*smoothstep(0.,.8,y)+b*.75*smoothstep(.04,.6,y))-(s-.5)*.62*(1.-.75*y), ww=w*(.9+2.0*y)*(1.+1.6*c), q=x/ww; float edge=exp(-q*q*1.4)*.45+exp(-pow(abs(q)-.75,2.)*9.)*.55; float gap=smoothstep(.34,.66,texture2D(n,vec2(x*.7+s,y*.7-t*.13)).g); return edge*gap/(1.+2.2*y); }
      void main(){ vec2 p=vec2((v.x-.5)*2.,v.y); float d=strand(p,.21,.085)+.85*strand(p,.58,.06)+.5*strand(p,.86,.13); float rise=smoothstep(.01,.26,v.y)*pow(1.-smoothstep(.16,.95,v.y),1.25)*smoothstep(1.,.55,abs(p.x)); float a=1.-exp(-d*rise*.20*k); gl_FragColor=vec4(col*a,a*.4); }`,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const geo = new THREE.PlaneGeometry(1.5, 1.9, 1, 1); geo.translate(0, .95, 0); const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.castShadow = mesh.receiveShadow = false; const w = new THREE.Color(), lp = V3(), mp = V3();
  mesh.onBeforeRender = () => { // steam is only as bright as the light that is there
    mesh.getWorldPosition(mp); lp.setFromMatrixPosition(S.lamp.matrixWorld); const dl = Math.max(1, lp.distanceTo(mp)); const L = S.lamp.intensity / Math.pow(dl, 1.6) * .10; u.col.value.copy(S.lamp.color).multiplyScalar(L); w.copy(S.win.color).multiplyScalar(S.win.intensity * .10); u.col.value.add(w); w.copy(S.hemi.color).multiplyScalar(S.hemi.intensity * .16 + .015); u.col.value.add(w); mat.uniformsNeedUpdate = true; };
  return { mesh, set(k, t) { u.k.value = clamp(k); u.t.value = t; mesh.visible = k > .002; } };
}

// ---------- 3. window light: night → blue dawn → morning ----------
// windowLight(S, {lamp, aim: [x, z], from: 1|-1, panes: [cols, rows], pane: [w, h], lampOff, sun, leaves}) → {group, daybreak(k), breeze(t), demo(k)}
// Call it after lamp(); then call daybreak(k) every frame and nothing else that touches the lights. aim = the spot on the desk the sun has reached at k = 1.
// How it works: S.win is first the moon, then the soft blue sky, then the sun, always through a real window frame that only the light can see. Once the lamp is off
// its light moves to the window and becomes the soft sky fill. So no light is ever added.
export async function windowLight(S, { lamp = null, aim = [-.1, 1.0], from = 1, panes = [3, 5], pane = [1.5, 1.45], bar = .25, lampOff = .50, sun = 1, leaves = true, x = 0, z = 0 } = {}) {
  const g = new THREE.Group(); S.add(g); const A = V3(aim[0] + x, 0, aim[1] + z);
  const dirOf = (el, az) => V3(from * Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)); // az from the side toward the camera
  const D = 17, endDir = dirOf(.62, .68), WC = A.clone().addScaledVector(endDir, D); // where the window is: the last sun reaches `aim` through its middle
  // the caster: a wall with a window in it, on layer 1, seen only by S.win's shadow camera
  const caster = new THREE.Group(), black = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), W = panes[0] * pane[0] + (panes[0] - 1) * bar, H = panes[1] * pane[1] + (panes[1] - 1) * bar;
  const block = (w, h, y, zz, d = .12, xx = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(d, h, w), black); b.position.set(xx, y, zz); caster.add(b); return b; };
  block(60, 30, H / 2 + 15, 0); block(60, 30, -H / 2 - 15, 0); block(30, H + .2, 0, W / 2 + 15); block(30, H + .2, 0, -W / 2 - 15);
  for (let i = 1; i < panes[0]; i++) block(bar, H, 0, -W / 2 + i * (pane[0] + bar) - bar / 2, .10); for (let i = 1; i < panes[1]; i++) block(W, i === panes[1] >> 1 ? bar * 1.9 : bar, -H / 2 + i * (pane[1] + bar) - bar / 2, 0, .10);
  // a branch outside, so the light is never quite still
  const twigs = new THREE.Group(); if (leaves) { const lg = new THREE.ShapeGeometry((() => { const q = new THREE.Shape(); q.moveTo(0, 0); q.bezierCurveTo(.20, .12, .20, .42, 0, .72); q.bezierCurveTo(-.20, .42, -.20, .12, 0, 0); return q; })(), 5); const n = 46, im = new THREE.InstancedMesh(lg, black, n), o = new THREE.Object3D(); for (let i = 0; i < n; i++) { const b = i % 6, s = rand(i * 3.3), a = -.5 + b * .16; o.position.set((rand(i + 50) - .5) * 1.6, 2.6 - b * .95 + Math.sin(a) * s * 5 - s * s * 1.2 + (rand(i + 8) - .5) * .5, 5.8 - s * (4.6 + 2 * rand(b + 70)) + (rand(i + 4) - .5) * .4); o.rotation.set(rand(i + 1) * 6, rand(i + 2) * 6, rand(i + 3) * 6); o.scale.setScalar(.75 + .7 * rand(i + 5)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.frustumCulled = false; twigs.add(im);
    for (let b = 0; b < 6; b++) { const a = -.5 + b * .16, c = new THREE.QuadraticBezierCurve3(V3(0, 2.6 - b * .95, 5.8), V3(0, 2.6 - b * .95 + Math.sin(a) * 2.5, 3.4), V3(0, 2.6 - b * .95 + Math.sin(a) * 5 - 1.2, .6)); twigs.add(new THREE.Mesh(new THREE.TubeGeometry(c, 10, .035, 5), black)); } twigs.position.x = 3.2; caster.add(twigs); }
  caster.position.copy(WC); caster.rotation.y = from > 0 ? 0 : Math.PI; caster.traverse(o => { o.layers.set(1); o.castShadow = !!o.isMesh; o.receiveShadow = false; }); g.add(caster);
  const win = S.win, sl = S.lamp; win.shadow.camera.layers.enable(1); win.shadow.mapSize.set(2048, 2048); Object.assign(win.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 4, far: 80 }); win.shadow.camera.updateProjectionMatrix(); win.shadow.bias = -.0006; win.shadow.normalBias = .03;
  // what brass, glass and glaze see by day: one tall bright window on that side and a dim room
  const day = (() => { const s = new THREE.Scene(), q = (w, h, p, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); return m; };
    s.add(new THREE.Mesh(new THREE.SphereGeometry(30, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color('#3d5248').multiplyScalar(.62), side: THREE.BackSide }))); q(60, 26, [0, 4, -24], '#2c5f49', .55); q(40, 40, [0, 26, 0], '#e8e4da', .55);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) q(3.3, 3.0, [from * 13, 2.6 + j * 3.4, 1.5 + i * 3.7], j ? '#eaf3fb' : '#dfe9e0', 10 - j); q(4, 8, [-from * 14, 4, 5], '#fff0d8', 1.1);
    const f = new THREE.Mesh(new THREE.CircleGeometry(26, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color('#5a3822') })); f.rotation.x = -Math.PI / 2; f.position.y = -3; s.add(f); const pm = new THREE.PMREMGenerator(S.renderer), t = pm.fromScene(s, .02).texture; return t; })(), nightEnv = S.scene.environment;
  const home = { p: sl.position.clone(), t: sl.target.position.clone(), a: sl.angle, n: sl.penumbra, d: sl.decay, c: sl.color.clone(), r: sl.shadow.radius, s: S.lampSize };
  const foot = contact(2.7, 2.7, 0); if (lamp) { foot.position.set(lamp.group.position.x, .004, lamp.group.position.z); foot.scale.setScalar(lamp.group.scale.x); S.add(foot); }
  const lampParts = []; if (lamp) lamp.group.traverse(o => { if (o.isMesh) lampParts.push([o, o.castShadow]); });
  // --- the hours. k → value ---
  const off0 = lampOff - .012, off1 = lampOff + .028, sky0 = lampOff + .03, rise = lampOff + .09; // the lamp clicks off; the sky takes over; then the sun clears the roofs
  const exposure = track([[0, 1.12], [.25, 1.08], [lampOff, .98], [rise, 1.04], [.78, .98], [1, .94]]), hemiI = track([[0, .16], [.15, .45], [lampOff, 2.4], [rise, 2.1], [.78, 1.6], [1, 1.55]]), hemiC = colorTrack([[0, '#5d7a6a'], [.15, '#5a7698'], [lampOff, '#b3bfcd'], [.78, '#cdd0cb'], [1, '#ece4d0']]), gndC = colorTrack([[0, '#3a2415'], [.3, '#262a33'], [lampOff, '#4a5564'], [.8, '#45382c'], [1, '#4e3a28']]);
  const winC = colorTrack([[0, '#8fb0c6'], [.18, '#7fa4cc'], [.42, '#7aa6da'], [rise - .02, '#86aede']]), sunC = colorTrack([[rise, '#ff9a55'], [rise + .12, '#ffb377'], [.82, '#ffd8b0'], [1, '#fff0dc']]);
  const moonI = track([[0, .42], [.20, .20], [.30, .5], [.46, 1.7], [sky0, 1.8], [rise - .005, 0]]), sunI = track([[rise, 0], [rise + .08, 3.5], [.80, 12], [1, 19]]), skyI = track([[sky0, 0], [rise, 2.9], [.85, 3.0], [1, 3.0]]), skyC = colorTrack([[sky0, '#8fb0d8'], [.78, '#c6d3da'], [1, '#f0ebdc']]);
  const dayEnv = track([[lampOff + .008, .30], [rise, .55], [.8, .8], [1, .95]]), vig = track([[0, .38], [lampOff, .36], [1, .26]]), warm = track([[0, 0], [.3, -.35], [lampOff, -.45], [rise + .1, -.05], [.85, .22], [1, .06]]);
  // the patch of light travels: high on the back wall at sunrise, down the wall, onto the desk
  const wallZ = -4.6, P0 = V3(A.x - from * 3.4, 3.4, wallZ), P1 = V3(A.x - from * 1.5, .1, lerp(wallZ, A.z, .30)), path = new THREE.QuadraticBezierCurve3(P0, P1, A), P = V3(), d = V3(), L = 34;
  const api = { group: g, caster, target: A,
    daybreak(k) {
      k = clamp(k); const on = 1 - sm(off0, off1, k), day1 = k > lampOff + .008; if (lamp) lamp.set(on * lerp(1, .8, sm(.1, lampOff, k))); // the switch; everything below overrides what set() did to the room
      const envI = day1 ? dayEnv(k) : (.12 + .30 * on) * (1 - .30 * sm(.1, lampOff, k)); S.scene.environment = day1 ? day : nightEnv; S.scene.environmentIntensity = envI;
      hemiC(k, S.hemi.color); gndC(k, S.hemi.groundColor); S.hemi.intensity = hemiI(k); Object.assign(S.look, { exposure: exposure(k), vignette: vig(k), warmth: warm(k) });
      const s = clamp((k - rise) / (1 - rise)), isSun = k >= rise, q = 1 - Math.pow(1 - s, 1.9); // the sun slows as it climbs into place
      if (isSun) path.getPoint(q, P); else P.set(A.x + from * lerp(.5, -.4, sm(0, .5, k)), 0, A.z + lerp(-.7, .1, sm(0, .5, k))); // moonlight creeps too
      if (isSun) d.copy(WC).sub(P).normalize(); else d.copy(WC).add(V3(0, 1.4, 0)).sub(P).normalize(); win.target.position.copy(P); win.position.copy(P).addScaledVector(d, L);
      if (isSun) sunC(k, win.color); else winC(k, win.color); win.intensity = isSun ? sunI(k) * sun : moonI(k); const sky = isSun ? 0 : sm(.16, .40, k); S.winSize = isSun ? lerp(.9, .40, s) : lerp(.7, 5, sky); win.shadow.radius = isSun ? lerp(7, 4.5, s) : lerp(5, 16, sky);
      const fill = k > sky0; if (fill) { sl.position.set(A.x + from * 7.6, 8.4, A.z + 4.4); sl.target.position.set(A.x - from * 2.2, 0, A.z - 1.2); sl.angle = 1.0; sl.penumbra = 1; sl.decay = .6; skyC(k, sl.color); sl.intensity = 5 * skyI(k); S.lampSize = 2.6; sl.shadow.radius = 9; }
      else { sl.position.copy(home.p); sl.target.position.copy(home.t); sl.angle = home.a; sl.penumbra = home.n; sl.decay = home.d; sl.color.copy(home.c); S.lampSize = home.s; sl.shadow.radius = home.r; if (!lamp) sl.intensity = 62 * on; }
      foot.material.opacity = .75 * sm(sky0 - .03, sky0 + .05, k); const cast = k > sky0; for (const [o, c] of lampParts) if (!c) o.castShadow = cast; return api; },
    breeze(t) { twigs.rotation.x = .035 * Math.sin(t * 1.1) + .02 * Math.sin(t * 1.9 + 1); twigs.position.y = .10 * Math.sin(t * .8 + .5); twigs.position.z = .08 * Math.sin(t * 1.3); return api; }, demo(k) { api.daybreak(k); } };
  return api;
}

// ---------- 2. shop door and the sign in it ----------
// The front (local +z) is the street, the back (local -z) is the room, so with ry = 0 the usual desk() and lamp() stand behind the door.
// The street is one blurred panorama wrapped round the front; the same picture is what the glass reflects from outside.
const STREET = { span: 3.7, lo: -.46, hi: 1.05, W: 3072, H: 1024 };
let streetTex;
function streetPicture() {
  if (streetTex) return streetTex; const { W, H, lo, hi } = STREET, [c, x] = canvas(W, H), Y = e => H * (1 - (e - lo) / (hi - lo)), g = x.createLinearGradient(0, 0, 0, H), h0 = Y(0) / H;
  g.addColorStop(0, '#0a121b'); g.addColorStop(h0 * .55, '#13212f'); g.addColorStop(h0 * .97, '#2d475e'); g.addColorStop(h0, '#22384b'); g.addColorStop(lerp(h0, 1, .35), '#16242f'); g.addColorStop(1, '#0c141b'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.filter = 'blur(13px)'; let px = -60, i = 0; while (px < W + 60) { const w = 150 + 210 * rand(i + 3), top = .20 + .34 * rand(i + 40), q = rand(i + 11); x.fillStyle = `rgb(${13 + 9 * q | 0},${23 + 13 * q | 0},${33 + 17 * q | 0})`; x.fillRect(px, Y(top), w, Y(-.015) - Y(top)); // houses over the road, a few people still up
    for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) if (rand(i * 31 + r * 7 + k * 3) > .80) { x.fillStyle = `rgba(${212 + 30 * rand(i + r) | 0},${146 + 20 * rand(k) | 0},76,${.28 + .35 * rand(i + r + k)})`; x.fillRect(px + w * (.14 + k * .28), Y(top - .055 - r * .085), w * .13, 34); } px += w + 10 * rand(i); i++; }
  x.fillStyle = 'rgba(226,160,92,.42)'; x.fillRect(W * .335, Y(.105), 210, 56); x.fillStyle = 'rgba(190,212,226,.25)'; x.fillRect(W * .70, Y(.10), 160, 50); // two shop windows left on
  // lamps: soft discs, brighter at the rim the way a lens draws them, and their long shine on the wet road
  const lights = [[.055, .27, 40, 0], [.082, .050, 15, 1], [.108, .092, 23, 0], [.155, .20, 27, 1], [.245, .31, 44, 0], [.305, .13, 18, 1], [.405, .225, 30, 0], [.462, .125, 17, 1], [.545, .33, 47, 1], [.612, .155, 22, 0], [.668, .22, 29, 0], [.775, .29, 41, 1], [.845, .15, 21, 0], [.93, .25, 36, 0]], cool = '196,222,242', amber = '255,190,112';
  for (const [u, e, r, w] of lights) { const cx = u * W, cy = Y(e), col = w ? amber : cool; x.filter = 'blur(30px)'; x.fillStyle = `rgba(${col},.16)`; x.beginPath(); x.arc(cx, cy, r * 3.4, 0, TAU); x.fill(); x.filter = 'blur(11px)'; x.fillStyle = `rgba(${col},.20)`; x.beginPath(); x.ellipse(cx, Y(-.05 - e * .55), r * .55, 95 + r * 1.6, 0, 0, TAU); x.fill(); x.filter = 'blur(2.6px)'; x.fillStyle = `rgba(${col},.62)`; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); x.strokeStyle = `rgba(${col},.30)`; x.lineWidth = 4; x.beginPath(); x.arc(cx, cy, r - 2, 0, TAU); x.stroke(); }
  x.filter = 'none'; streetTex = texOf(c, { srgb: true, wrap: false }); return streetTex;
}
const STREET_GLSL = `uniform sampler2D street; vec3 streetAt(vec3 d){ float u=.5+atan(d.x,d.z)/${STREET.span.toFixed(3)}, e=d.y/max(.001,length(d.xz)), v=(e-(${STREET.lo.toFixed(3)}))/${(STREET.hi - STREET.lo).toFixed(3)}; vec3 c=texture2D(street,vec2(clamp(u,0.,1.),clamp(v,0.,1.))).rgb; float l=max(c.r,max(c.g,c.b)); return c*(1.+2.6*smoothstep(.22,.75,l)); }`;
function envFrom(S, base, cards, blur = .03) { const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(30, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(base), side: THREE.BackSide }))); for (const [w, h, p, c, k] of cards) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); } return new THREE.PMREMGenerator(S.renderer).fromScene(s, blur).texture; }

// door(S, {x, y, z, ry, width, orbit, side, lamp}) → {group, hook, light(cold, warm), demo(k)}
// width: glass width of a normal door (5.6). orbit: if a camera circles the sign at this radius, the door becomes a wide shop window it can pass through.
// Call it after desk(), wall(), lamp() and whatever stands on the desk: the room is photographed once for its reflection in the glass.
export async function door(S, { x = 0, y = 0, z = 8.5, ry = 0, width = 5.6, orbit = 0, side = -9, lamp = null, room = true } = {}) {
  const m = await materials(), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; const wide = orbit > 0, L = wide ? side : -width / 2, R = wide ? orbit + 3.5 : width / 2, yb = -1.7, yt = 4.42, top = 7.4;
  // brushed gloss paint: faint strokes along the grain, a little orange-peel
  const pb = field(512, 512, 3, 70, 3, 77), pn = field(512, 512, 20, 20, 3, 78), bump = texOf(pixels(512, 512, (i, j, o) => { const k = j * 512 + i; o[0] = o[1] = o[2] = 255 * (.35 * pb[k] + .3 * pn[k] + .2); })); const paint = m.simple({ color: '#1b4231', roughness: .42, bumpMap: bump, bumpScale: .35, envMapIntensity: 1.0 });
  const box = (w, h, d, px, py, pz = 0, r = .045) => { const q = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), paint); q.position.set(px, py, pz); const uv = q.geometry.attributes.uv, p = q.geometry.attributes.position, tall = h > w; for (let i = 0; i < p.count; i++) { const a = p.getX(i) + p.getZ(i) * .7, b = p.getY(i) + p.getZ(i) * .3; tall ? uv.setXY(i, b / 3 + px, a / 3) : uv.setXY(i, a / 3 + py, b / 3); } g.add(q); return q; };
  const cx = (L + R) / 2, W = R - L; const post = (px, w = 1.15) => box(w, 16, .46, px, .5);
  post(L - .575); post(R + .575); box(W, .40, .52, cx, yt + .2, 0, .06); box(W, .16, .62, cx, yt + .045, 0, .05); box(W, .5, .46, cx, yb - .25, 0, .06); box(W + .3, .12, .82, cx, yb - .02, 0, .045); box(W, .5, .46, cx, top + .25); box(60, 9, .4, 0, top + 5, .02);
  for (const s of [L + .035, R - .035]) box(.07, yt - yb, .22, s, (yt + yb) / 2, 0, .03); if (wide) { for (let q = L + 5.2; q < R - 2; q += 5.2) box(.16, top - yt - .4, .3, q, (top + yt + .4) / 2); }
  box(W, 5.4, .16, cx, yb - 3.2, -.02); box(W - .9, 3.6, .30, cx, yb - 2.75, 0, .09); for (const s of [-1, 1]) box(24, 18, .36, s < 0 ? L - 13.1 : R + 13.1, 0, -.05); // panel below, shop front beside
  if (!wide) { for (const s of [-1, 1]) { const pl = slab(rrect(.30, 1.5, .06), .05, m.brass, .014, 3); pl.position.set(R + .56, 2.2, s * .225); if (s < 0) pl.rotation.y = Math.PI; g.add(pl); const kn = lathe(profile([[0, .42], [.12, .41], [.205, .33], [.20, .24], [.10, .16], [.075, .08], [.12, 0]], 40), m.brassPolished, 40); kn.rotation.x = s * Math.PI / 2; kn.position.set(R + .56, 2.35, s * .27); g.add(kn); } }
  shadow(g);
  if (wide && room) { const w = new THREE.Mesh(new THREE.PlaneGeometry(z + 4.6, 22), m.simple({ color: '#cdb88f', bumpMap: m.wall.bumpMap, bumpScale: .4, roughness: .95, envMapIntensity: .5 })); w.rotation.y = Math.PI / 2; w.position.set(L - .02, 4, -(z + 4.6) / 2); w.receiveShadow = true; g.add(w); }
  S.add(g); g.updateMatrixWorld(true);
  // street panorama
  const st = { street: { value: streetPicture() }, amt: { value: 1 } }, VS = 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
  const RC = 27, eye = 2.3, cyl = new THREE.Mesh(new THREE.CylinderGeometry(RC, RC, 44, 64, 1, true, -STREET.span / 2, STREET.span), new THREE.ShaderMaterial({ uniforms: st, side: THREE.BackSide, toneMapped: false, vertexShader: VS, fragmentShader: `varying vec3 p; uniform float amt; ${STREET_GLSL} void main(){ gl_FragColor=vec4(streetAt(p)*amt,1.); }` }));
  cyl.position.set(0, eye, .3); cyl.frustumCulled = false; g.add(cyl);
  // photograph the lit room once, for the reflection you see in dark glass from inside
  let bake = null; if (room) { const r = S.renderer, cam = new THREE.PerspectiveCamera(78, 1.5, .3, 60); cam.position.set(0, eye, -.6).applyMatrix4(g.matrixWorld); cam.lookAt(V3(0, eye - .2, -10).applyMatrix4(g.matrixWorld)); bake = new THREE.WebGLRenderTarget(384, 256, { type: THREE.HalfFloatType, colorSpace: THREE.LinearSRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); g.visible = false; const old = r.getRenderTarget(); r.setRenderTarget(bake); r.render(S.scene, cam); r.setRenderTarget(old); g.visible = true; }
  const gm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { ...st, room: { value: bake ? bake.texture : null }, warm: { value: 1 }, dust: { value: texOf(pixels(256, 256, (() => { const a = field(256, 256, 5, 4, 5, 5); return (i, j, o) => { o[0] = o[1] = o[2] = 255 * a[j * 256 + i]; }; })())) }, eye: { value: V3() } },
    vertexShader: VS, fragmentShader: `varying vec3 p; uniform sampler2D room,dust; uniform float amt,warm; uniform vec3 eye; ${STREET_GLSL}
      void main(){ vec3 v=normalize(p-eye); float out_=step(0.,eye.z), c=abs(v.z), f=min(.30,.075+.75*pow(1.-c,5.)); vec3 r=vec3(v.x,v.y,-v.z); vec3 col;
        float d=texture2D(dust,p.xy*.16).r, s=texture2D(dust,p.xy*vec2(.9,.22)+.3).r; r.xy+=(d-.5)*.018;
        if(out_>.5) col=streetAt(vec3(r.x,r.y,max(r.z,.02)))*amt*f; else { vec2 h=(p.xy-vec2(0.,${eye.toFixed(2)})+r.xy/max(.05,-r.z)*10.)/10./tan(radians(39.)); vec2 uv=vec2(h.x/1.5,h.y)*.5+.5; vec2 e=smoothstep(vec2(0.),vec2(.12),uv)*smoothstep(vec2(0.),vec2(.12),1.-uv); col=min(texture2D(room,uv,1.9).rgb,vec3(1.6))*warm*f*1.6*e.x*e.y; }
        float haze=smoothstep(.52,.80,s*.6+d*.4)*.010*smoothstep(.12,.5,c); col+=haze*mix(vec3(1.,.75,.45)*warm,vec3(.55,.75,.95)*amt,out_); gl_FragColor=vec4(col,f*.6); }` });
  const pane = (h, yy) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(W, h), gm); q.geometry.translate(cx, yy, 0); q.renderOrder = 3; q.onBeforeRender = (r, s, cam) => { gm.uniforms.eye.value.setFromMatrixPosition(cam.matrixWorld); g.worldToLocal(gm.uniforms.eye.value); gm.uniformsNeedUpdate = true; }; g.add(q); return q; };
  pane(yt - yb, (yt + yb) / 2); pane(top - yt - .4, (top + yt + .4) / 2);
  // cold in front, warm behind: also in what paint and brass reflect
  const env = envFrom(S, '#0b1216', [[60, 40, [0, 6, 26], '#2b4660', .85], [5, 5, [-7, 11, 12], '#cfe3f2', 13], [3, 9, [13, 5, 9], '#b9d4ea', 4], [2.5, 2.5, [5, 6, 17], '#ffbf7a', 7], [60, 40, [0, 4, -26], '#23382a', .75], [7, 4, [-7, 7, -11], '#ffcf94', 13], [16, 5, [2, -4, -12], '#8a4d26', 1.6], [3, 8, [12, 4, -10], '#ffdfb4', 2.4]]);
  const win = S.win; win.shadow.mapSize.set(2048, 2048); Object.assign(win.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 50 }); win.shadow.camera.updateProjectionMatrix(); win.shadow.bias = -.0005; win.shadow.normalBias = .02;
  const to = (o, a, b, c) => o.set(a, b, c).applyMatrix4(g.matrixWorld), base = S.lamp.position.clone();
  const api = { group: g, hook: V3(0, yt + .06, -.26), centre: V3(x, y + 1.95, z - .95), wide,
    // cold = the street lamp outside and everything behind the glass, warm = the desk lamp; both 0..1
    light(cold = 1, warm = 1) { if (lamp) lamp.set(warm); S.scene.environment = env; S.scene.environmentIntensity = .10 + .22 * cold + .22 * warm; st.amt.value = gm.uniforms.amt.value = .03 + .97 * cold; gm.uniforms.warm.value = warm; win.color.set('#a9cbe8'); win.intensity = 3.1 * cold; to(win.position, -7.5, 15, 16); to(win.target.position, 0, 1.9, -.9); S.winSize = 1.0; win.shadow.radius = 5;
      S.lamp.intensity = 105 * warm; S.lamp.position.copy(base); to(S.lamp.target.position, -1.6, .8, -1.6); S.lamp.angle = 1.08; S.lamp.penumbra = .55; S.hemi.color.set('#46627c'); S.hemi.groundColor.set('#3a2616'); S.hemi.intensity = .05 + .13 * (cold + warm) / 2; Object.assign(S.look, { exposure: 1.1, vignette: .36, warmth: 0 }); return api; }, demo(k) { api.light(1 - k * .9, 1); } };
  api.light(1, 1); return api;
}

// shopSign(S, {x, y, z, ry, front, back, size, on, drop}) → {group, board, flip(k), swing(t, amount), knock(t, strength), demo(k)}
// on: a door() api, then the sign hangs from its hook. front faces the street (+z), back faces the room. Both are painted, one dark, one light.
export async function shopSign(S, { x = 0, y = 4.4, z = 0, ry = 0, front = 'Closed', back = 'Open', size = [2.75, 1.72], on = null, drop = 1.42, arm = .92 } = {}) {
  const m = await materials(), g = new THREE.Group(), [w, h] = size, th = .125, bv = .035, PW = 2048, PH = Math.round(PW * h / w);
  // --- the painted faces ---
  const n1 = field(512, 512, 6, 5, 4, 101), n2 = field(512, 512, 40, 34, 2, 103), br = field(512, 512, 3, 90, 3, 107), at = (f, i, j) => f[(j & 511) * 512 + (i & 511)];
  const bil = (f, i, j) => { const a = Math.floor(i), b = Math.floor(j), u = i - a, v = j - b; return (at(f, a, b) * (1 - u) + at(f, a + 1, b) * u) * (1 - v) + (at(f, a, b + 1) * (1 - u) + at(f, a + 1, b + 1) * u) * v; };
  const face = (text, ground, letter, seed) => {
    const [mc, mx] = canvas(PW, PH); mx.fillStyle = '#000'; mx.fillRect(0, 0, PW, PH); mx.fillStyle = mx.strokeStyle = '#fff'; const u = PW / w, path = (inset, r) => { mx.beginPath(); mx.roundRect(inset, inset, PW - 2 * inset, PH - 2 * inset, r); }; path(.15 * u, .13 * u); mx.lineWidth = .026 * u; mx.stroke();
    let fs = 700; mx.font = `800 ${fs}px "Plus Jakarta Sans"`; mx.letterSpacing = (-.022 * fs) + 'px'; const wd = mx.measureText(text).width; fs = Math.min(fs * PW * .715 / wd, PH * .60); mx.font = `800 ${fs}px "Plus Jakarta Sans"`; mx.letterSpacing = (-.022 * fs) + 'px'; mx.textAlign = 'left'; const b = mx.measureText(text), tw = b.actualBoundingBoxRight + b.actualBoundingBoxLeft; const x0 = (PW - tw) / 2 + b.actualBoundingBoxLeft, cap = mx.measureText('H').actualBoundingBoxAscent, desc = /[gjpqy]/.test(text) ? b.actualBoundingBoxDescent : 0; mx.fillText(text, x0, PH / 2 + cap / 2 - desc * .36);
    const src = mx.getImageData(0, 0, PW, PH).data, A = new THREE.Color(ground), B = new THREE.Color(letter), hex = c => [c >> 16 & 255, c >> 8 & 255, c & 255], ga = hex(A.getHex()), gb = hex(B.getHex()), wood = [128, 108, 84];
    const cd = new ImageData(PW, PH), bd = new ImageData(PW, PH), od = new ImageData(PW, PH); for (let j = 0, i = 0; j < PH; j++) for (let k = 0; k < PW; k++, i += 4) {
      const a = bil(n1, k * .25 + seed * 173, j * .25 + seed * 211), f = at(n2, k + seed * 97, j + seed * 61), s = bil(br, k * .22 + seed * 60, j * .5), dx = Math.round((bil(n1, k * .5 + 90, j * .5 + seed * 70) - .5) * 9), dy = Math.round((bil(n1, k * .5 + 300, j * .5 + 200) - .5) * 9); // the brush never quite follows the pencil line
      const kk = Math.min(PW - 1, Math.max(0, k + dx)), jj = Math.min(PH - 1, Math.max(0, j + dy)), t = src[(jj * PW + kk) * 4] / 255; const e = Math.min(k, j, PW - 1 - k, PH - 1 - j) / u, cr = Math.hypot(Math.max(0, .34 - Math.min(k, PW - 1 - k) / u), Math.max(0, .34 - Math.min(j, PH - 1 - j) / u)), wear = sm(.70, .73, a * .66 + f * .34 + .10 * Math.exp(-e * 60) + .06 * sm(.18, .40, cr)) * (1 - sm(.03, .07, e - .03 * sm(.18, .40, cr))); // worn only at the edges
      const v = 1 + (s - .5) * (t > .5 ? .10 : .05) + (a - .5) * .12; let c0 = ga[0] + (gb[0] - ga[0]) * t, c1 = ga[1] + (gb[1] - ga[1]) * t, c2 = ga[2] + (gb[2] - ga[2]) * t; c0 *= v; c1 *= v; c2 *= v; const wv = .75 + .5 * s; cd.data[i] = c0 + (wood[0] * wv - c0) * wear; cd.data[i + 1] = c1 + (wood[1] * wv - c1) * wear; cd.data[i + 2] = c2 + (wood[2] * wv - c2) * wear; cd.data[i + 3] = 255;
      const hh = .36 + (s - .5) * .085 + (a - .5) * .12 + (f - .5) * .03 + t * .24 - wear * .28; bd.data[i] = bd.data[i + 1] = bd.data[i + 2] = 255 * clamp(hh); bd.data[i + 3] = 255; od.data[i] = 255 * (1 - wear); od.data[i + 1] = 255 * clamp(.52 + (a - .5) * .24 + (s - .5) * .08 - t * .04 + wear * .4); od.data[i + 3] = 255; }
    const T = (d, srgb) => { const [c, q] = canvas(PW, PH); q.putImageData(d, 0, 0); return texOf(c, { srgb, wrap: false }); }; const orm = T(od); return m.std({ map: T(cd, true), bumpMap: T(bd), bumpScale: 1.6, roughnessMap: orm, roughness: 1, specularIntensity: .32, clearcoat: .10, clearcoatRoughness: .30, envMapIntensity: 1.0 }); };
  const DARK = '#1f4a38', LIGHT = '#efe7d3', fA = face(front, DARK, '#f0e8d6', 1), fB = face(back, LIGHT, '#1f4735', 2);
  // --- the board ---
  const board = new THREE.Group(), core = slab(rrect(w, h, .17), th, m.simple({ color: '#fff', vertexColors: true, roughness: .5 }), bv, 5); core.position.z = -th / 2; { const p = core.geometry.attributes.position, c = new Float32Array(p.count * 3), a = new THREE.Color(DARK), b = new THREE.Color(LIGHT), wd = new THREE.Color('#a87a4a'), q = new THREE.Color(); for (let i = 0; i < p.count; i++) { const zz = p.getZ(i) / th, nn = (rand(Math.round(p.getX(i) * 40) + Math.round(p.getY(i) * 40) * 91) - .5) * .10; q.copy(zz + nn > .80 ? a : zz + nn < .20 ? b : wd); if (zz + nn >= .2 && zz + nn <= .8) q.multiplyScalar(.80 + .35 * rand(Math.round((p.getX(i) + p.getY(i)) * 25))); c.set([q.r, q.g, q.b], i * 3); } core.geometry.setAttribute('color', new THREE.BufferAttribute(c, 3)); } board.add(core);
  for (const s of [1, -1]) { const q = new THREE.Mesh(new THREE.ShapeGeometry(rrect(w - 2 * bv + .012, h - 2 * bv + .012, .15), 20), s > 0 ? fA : fB), p = q.geometry.attributes.position, uv = q.geometry.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); q.position.z = s * (th / 2 + .0012); if (s < 0) q.rotation.y = Math.PI; board.add(q); }
  // screw eyes, chain, ring, hook
  const ex = w * .355, eye = new THREE.TorusGeometry(.062, .0155, 10, 24); for (const s of [-1, 1]) { const e = new THREE.Mesh(eye, m.brassPolished); e.position.set(s * ex, h / 2 + .075, 0); board.add(e); const sh = lathe([[.0, .0], [.032, .0], [.032, .014], [.017, .02], [.017, .035]], m.brassPolished, 20); sh.position.set(s * ex, h / 2 - .004, 0); board.add(sh); }
  board.position.y = -h / 2 - .115; const pivot = new THREE.Group(); pivot.add(board); pivot.position.y = -drop; const hang = new THREE.Group(); hang.add(pivot);
  const link = new THREE.TorusGeometry(.036, .0115, 8, 18); link.scale(1, 1.42, 1); const len = Math.hypot(ex, drop - .04), pitch = .0800, nl = Math.round((len - .07) / pitch), im = new THREE.InstancedMesh(link, m.brassPolished, nl * 2), o = new THREE.Object3D(); let ii = 0; for (const s of [-1, 1]) for (let i = 0; i < nl; i++) { const k = (i + .5) / nl, sag = -.018 * Math.sin(Math.PI * k); o.position.set(s * ex * k, -.05 - (drop - .08) * k + sag, 0); o.rotation.set(0, 0, 0); o.rotateZ(Math.atan2(s * ex, drop - .08)); o.rotateY((i % 2 ? Math.PI / 2 : 0) + .35 + .22 * (rand(ii) - .5)); o.scale.set(1, (len - .07) / nl / pitch, 1); o.updateMatrix(); im.setMatrixAt(ii++, o.matrix); } hang.add(im);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.075, .015, 10, 28), m.brassPolished); ring.position.y = -.01; hang.add(ring); hang.position.z = -arm; g.add(hang);
  const hk = new THREE.CatmullRomCurve3([V3(0, .10, 0), V3(0, .10, -arm * .45), V3(0, .09, -arm + .15), V3(0, .055, -arm + .05), V3(0, .052, -arm - .03), V3(0, .10, -arm - .095), V3(0, .175, -arm - .105)]), hook = new THREE.Mesh(new THREE.TubeGeometry(hk, 40, .024, 12), m.brassPolished), tip = new THREE.Mesh(new THREE.SphereGeometry(.036, 16, 12), m.brassPolished); tip.position.set(0, .185, -arm - .105); const rose = lathe(profile([[0, .06], [.06, .055], [.13, .03], [.155, .012], [.155, 0]], 24), m.brassPolished, 36); rose.rotation.x = -Math.PI / 2; rose.position.set(0, .10, .004); g.add(hook, tip, rose);
  shadow(g); if (on) { g.position.copy(on.hook); on.group.add(g); } else place(S, g, { x, y, z, ry });
  let f = 0, sw = [0, 0, 0, 0], kn = [0, 0, 0, 0]; const pose = () => { hang.rotation.set(sw[0] + kn[0] + .13 * Math.sin(Math.PI * clamp(f)), Math.PI * f + sw[1] + kn[1], sw[2] + kn[2]); pivot.rotation.x = sw[3] + kn[3]; };
  const api = { group: g, board, hang,
    // half a turn by an unseen hand: quick, past the mark, back, still
    flip(k) { k = clamp(k); const T = k * 2.2, z0 = .56, w0 = 1.12 * TAU, d = z0 * w0, wd = w0 * Math.sqrt(1 - z0 * z0), s = 1 - Math.exp(-d * T) * (Math.cos(wd * T) + d / wd * Math.sin(wd * T)) + .045 * sm(.45, .8, T) * Math.exp(-1.5 * T) * Math.sin(TAU * .95 * (T - .45)) * 3; f = lerp(s, 1, sm(.62, 1, k)); if (k === 0) f = 0; pose(); return api; },
    // a draught under the door
    swing(t, amount = 1) { const a = amount; sw = [a * (.012 * Math.sin(t * 1.62) + .006 * Math.sin(t * 2.7 + 1)), a * (.050 * Math.sin(t * .83 + .6) + .022 * Math.sin(t * 1.37 + 2)), a * .004 * Math.sin(t * 1.1 + 2), a * .006 * Math.sin(t * 1.62 - 1)]; pose(); return api; },
    // the door was pulled shut at t = 0: it swings off the glass, twists, rattles and settles in about 3 s
    knock(t, strength = 1) { if (t <= 0) kn = [0, 0, 0, 0]; else { const a = strength, e = Math.exp(-t * .95), e2 = Math.exp(-t * .75), on2 = sm(0, .05, t), P = TAU / 1.04; kn = [a * (.25 * e * Math.sin(P * t) + .010 * ring01(t, 9, 6)), a * .36 * e2 * Math.sin(TAU * .72 * t + .25) * on2, a * .050 * e * Math.sin(TAU * 1.18 * t + .5) * on2, a * (.13 * Math.exp(-t * 1.5) * Math.sin(P * 2.1 * t - .5) * on2)]; } pose(); return api; }, demo(k) { api.flip(k).swing(k * 4); } };
  api.flip(0); return api;
}
const ring01 = (t, f, d) => Math.sin(t * f * TAU) * Math.exp(-d * t);
