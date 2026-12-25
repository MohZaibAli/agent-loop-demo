// Paper tools for weeks 1 and 8: the bending sheet, print stock and materials copied from set/props/paper.js (they are not exported there), so films can bend their own sheets.
import { THREE, C, asset, clamp, lerp, rand } from '../set/studio.js';
import { materials, shadow, slab, rrect, lathe, profile, RoundedBoxGeometry } from '../set/base.js';
import { hand, handWidth, penLen, ink } from '../set/props/paper.js';
const PAPER = '#f3f0e8', EDGE = '#dcd5c6', INK = '#101c26', PRINT = '#1c4c39', F = (w, s) => `${w} ${s}px "Plus Jakarta Sans", sans-serif`;
let paperImg; const once = {}; const loadImg = src => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = src; });
async function setup() { paperImg = paperImg || await loadImg(asset('tex/paper.jpg')); return materials(); }
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function toTex(cv, { aniso = 4, srgb = true } = {}) { const t = new THREE.CanvasTexture(cv); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = aniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }
// blank stock with a faint tone drift so a page is never one flat value
function stock(x, w, h, seed = 1, tint = '#fdfaf4') { x.globalCompositeOperation = 'source-over'; x.fillStyle = tint; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'multiply'; const s = 1024 * (.9 + rand(seed)); for (let a = -rand(seed + 3) * 300; a < w; a += s) for (let b = -rand(seed + 5) * 300; b < h; b += s) x.drawImage(paperImg, a, b, s + 1, s + 1);
  const g = x.createLinearGradient(0, 0, w * .7, h); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#f7f1e6'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over'; }
// a printed picture with optional handwriting on top. page.write(k) redraws only when the visible amount changes
function page(w, h, print, { seed = 1, tint, steps = 260 } = {}) {
  const base = canvas(w, h), b = base.getContext('2d'); stock(b, w, h, seed, tint); b.globalCompositeOperation = 'multiply'; print(b, w, h); b.globalCompositeOperation = 'source-over';
  const cv = canvas(w, h), x = cv.getContext('2d'); x.drawImage(base, 0, 0); const t = toTex(cv); let key = ''; const p = { tex: t, w, h, groups: [], lastTip: [w / 2, h / 2], down: false,
    add(strokes, k = 1) { p.groups.push({ strokes, k }); return p.groups.length - 1; },
    draw() { const now = p.groups.map(g => Math.round(clamp(g.k) * steps)).join(); if (now === key) return; key = now; x.drawImage(base, 0, 0); x.globalCompositeOperation = 'multiply'; p.groups.forEach(g => { const q = Math.round(clamp(g.k) * steps) / steps; if (q > 0) { const r = ink(x, g.strokes, q, INK); g.tip = r.tip; g.down = r.down && q < 1; } else g.tip = g.strokes[0]?.P[0]; }); x.globalCompositeOperation = 'source-over'; t.needsUpdate = true; } };
  return p;
}
// matte paper that lets a little lamplight through when it is lit from behind
function stockMat(m, map, { color = PAPER, through = .5, bump = .5, rough = .93, repeat = [1.6, 2], side } = {}) {
  const bm = m.paper.bumpMap.clone(); bm.repeat.set(...repeat); bm.needsUpdate = true; const t = m.simple({ map, color, bumpMap: bm, bumpScale: bump, roughness: rough, envMapIntensity: .8 }); if (side) t.side = side;
  t.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
    material.specularColorBlended *= .45; material.specularF90 = .22; // uncoated stock: no sheen at a low angle, so print stays dark
    `).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    { vec3 thru = vec3(0.);
    #if NUM_SPOT_LIGHTS > 0
      getSpotLightInfo(spotLights[0], geometryPosition, directLight); thru += directLight.color * saturate(-dot(geometryNormal, directLight.direction));
    #endif
    #if NUM_DIR_LIGHTS > 0
      getDirectionalLightInfo(directionalLights[0], directLight); thru += directLight.color * saturate(-dot(geometryNormal, directLight.direction));
    #endif
      reflectedLight.directDiffuse += thru * vec3(1., .96, .89) * BRDF_Lambert(material.diffuseColor) * ${through.toFixed(3)}; }`); }; t.customProgramCacheKey = () => 'thru' + through;
  return t;
}
const edgeMat = m => once.edge || (once.edge = m.simple({ color: EDGE, roughness: .95, envMapIntensity: .7 }));
// stack of page edges seen from the side: fine uneven lines
function leaves(m, { n = 60, color = '#e6dfcf', seed = 3, repeat = [1, 1], vertical = false } = {}) {
  const c = canvas(512, 512), x = c.getContext('2d'); x.fillStyle = '#f1ebdd'; x.fillRect(0, 0, 512, 512); let y = 0, i = 0; while (y < 512) { const h = 512 / n * (.6 + .8 * rand(seed + i)); const d = rand(seed + i * 3.3), v = Math.round(236 - 44 * d * d); x.fillStyle = `rgb(${v},${v - 6},${v - 22})`; x.fillRect(0, y, 512, h); x.fillStyle = `rgba(74,58,36,${.16 + .34 * rand(seed + i * 7.7)})`; x.fillRect(0, y + h - 1.4, 512, 1.4); y += h; i++; }
  for (let j = 0; j < 260; j++) { x.fillStyle = `rgba(90,70,44,${.05 * rand(j)})`; x.fillRect(rand(j + .3) * 512, rand(j + .6) * 512, 30 + 160 * rand(j + .9), 2); } // small nicks along the cut
  const t = toTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); if (vertical) t.rotation = Math.PI / 2; return m.simple({ map: t, color, roughness: .95, envMapIntensity: 1.9 });
}
// soft dark patch where something rests on the desk; the shadow maps are too coarse for paper-thin gaps
function contact(w, d, { blur = .12, k = .5 } = {}) {
  const c = canvas(256, 256), x = c.getContext('2d'), W = w + 2 * blur, D = d + 2 * blur; x.filter = `blur(${blur * .42 / Math.max(W, D) * 256}px)`; x.fillStyle = '#000'; x.fillRect(blur / W * 256, blur / D * 256, w / W * 256, d / D * 256); const t = toTex(c, { aniso: 1 });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshBasicMaterial({ map: t, color: '#050301', transparent: true, opacity: k, depthWrite: false, toneMapped: false })); q.rotation.x = -Math.PI / 2; q.position.y = .003; q.renderOrder = 1; q.userData.k = k; return q;
}
// Lies in x/z with its top edge at -z and the printed side up. shape(fn): fn(x, z, out) gives the middle surface for a flat point x, z.
const TH = .0055;
function sheet({ w, h, nx = 14, nz = 18, th = TH, front, back, edge, half }) { // half(v): half width at v (0 top .. 1 bottom), for flaps
  const A = nx + 1, B = nz + 1, N = A * B, ring = []; for (let i = 0; i < nx; i++) ring.push(i); for (let j = 0; j < nz; j++) ring.push(j * A + nx); for (let i = nx; i > 0; i--) ring.push(nz * A + i); for (let j = nz; j > 0; j--) ring.push(j * A); const E = ring.length;
  const total = 2 * N + 2 * (E + 1), pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), uv = new Float32Array(total * 2), rest = new Float32Array(N * 2), mid = new Float32Array(N * 3), idx = [];
  for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const n = j * A + i, v = j / nz, hw = half ? half(v) : w / 2, x = lerp(-hw, hw, i / nx), z = (v - .5) * h; rest[n * 2] = x; rest[n * 2 + 1] = z; uv.set([x / w + .5, 1 - v], n * 2); uv.set([.5 - x / w, 1 - v], (N + n) * 2); }
  for (let e = 0; e <= E; e++) { uv.set([e / 8, 0], (2 * N + e) * 2); uv.set([e / 8, 1], (2 * N + E + 1 + e) * 2); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * A + i, b = a + 1, c = a + A, d = c + 1; idx.push(a, c, b, b, c, d); } const c0 = idx.length; for (let i = 0; i < c0; i += 3) idx.push(idx[i] + N, idx[i + 2] + N, idx[i + 1] + N); const c1 = idx.length;
  for (let e = 0; e < E; e++) { const a = 2 * N + e, b = a + 1, c = a + E + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.addGroup(0, c0, 0); g.addGroup(c0, c0, 1); g.addGroup(c1, idx.length - c1, 2);
  const mesh = new THREE.Mesh(g, [front, back || front, edge || once.edge]); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; const o = [0, 0, 0], M = mid;
  mesh.shape = fn => {
    for (let n = 0; n < N; n++) { fn(rest[n * 2], rest[n * 2 + 1], o); M[n * 3] = o[0]; M[n * 3 + 1] = o[1]; M[n * 3 + 2] = o[2]; }
    for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) {
      const n = j * A + i, l = (j * A + Math.max(0, i - 1)) * 3, r = (j * A + Math.min(nx, i + 1)) * 3, u = (Math.max(0, j - 1) * A + i) * 3, d = (Math.min(nz, j + 1) * A + i) * 3; let ax = M[r] - M[l], ay = M[r + 1] - M[l + 1], az = M[r + 2] - M[l + 2]; const bx = M[d] - M[u], by = M[d + 1] - M[u + 1], bz = M[d + 2] - M[u + 2];
      let X = by * az - bz * ay, Y = bz * ax - bx * az, Z = bx * ay - by * ax; let L = Math.hypot(X, Y, Z); if (L < 1e-9) { X = 0; Y = 1; Z = 0; L = 1; } X /= L; Y /= L; Z /= L; const q = n * 3, p = (N + n) * 3, t = th / 2;
      pos[q] = M[q] + X * t; pos[q + 1] = M[q + 1] + Y * t; pos[q + 2] = M[q + 2] + Z * t; pos[p] = M[q] - X * t; pos[p + 1] = M[q + 1] - Y * t; pos[p + 2] = M[q + 2] - Z * t; nor[q] = X; nor[q + 1] = Y; nor[q + 2] = Z; nor[p] = -X; nor[p + 1] = -Y; nor[p + 2] = -Z;
    }
    for (let e = 0; e <= E; e++) { const n = ring[e % E], i = n % A, j = (n - i) / A, inn = ((j === 0 ? 1 : j === nz ? nz - 1 : j) * A + (i === 0 ? 1 : i === nx ? nx - 1 : i)) * 3; let X = M[n * 3] - M[inn], Y = M[n * 3 + 1] - M[inn + 1], Z = M[n * 3 + 2] - M[inn + 2]; const L = Math.hypot(X, Y, Z) || 1;
      for (const [k, s] of [[2 * N + e, n], [2 * N + E + 1 + e, N + n]]) { pos[k * 3] = pos[s * 3]; pos[k * 3 + 1] = pos[s * 3 + 1]; pos[k * 3 + 2] = pos[s * 3 + 2]; nor[k * 3] = X / L; nor[k * 3 + 1] = Y / L; nor[k * 3 + 2] = Z / L; } }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; return mesh;
  };
  mesh.at = (u, v) => { const i = clamp(Math.round(u * nx), 0, nx), j = clamp(Math.round(v * nz), 0, nz), n = (j * A + i) * 3; return new THREE.Vector3(pos[n], pos[n + 1], pos[n + 2]).applyMatrix4(mesh.matrixWorld); };
  mesh.lowest = q => { let y = 1e9; const v = new THREE.Vector3(); for (let n = 0; n < N; n++) { v.set(M[n * 3], M[n * 3 + 1], M[n * 3 + 2]).applyQuaternion(q); if (v.y < y) y = v.y; } return y; };
  mesh.shape((x, z, o) => { o[0] = x; o[1] = 0; o[2] = z; }); return mesh;
}
// a curve of angle theta(u) walked at constant speed: returns (u, out) => out[0] forward, out[1] up
const walk = (len, theta, n = 40) => { const X = [0], Y = [0], d = len / n; for (let i = 0; i < n; i++) { const a = theta((i + .5) * d); X.push(X[i] + Math.cos(a) * d); Y.push(Y[i] + Math.sin(a) * d); } return (u, o) => { const f = clamp(u / d, 0, n - 1e-6), i = Math.floor(f), t = f - i; o[0] = lerp(X[i], X[i + 1], t); o[1] = lerp(Y[i], Y[i + 1], t); }; };
// Peel: everything past the line `at` (measured along a direction turned `phi` from the sheet's length) rolls upward by `turn` radians, easing in over `soft`.
// flop bends the free end back down again, the way a held page sags.
function peel(w, h, { phi = 0, at = 0, turn = 0, soft = .3, flop = 0, base = 0, start = 0 }) {
  const c = Math.cos(phi), s = Math.sin(phi), far = Math.abs(w / 2 * s) + h / 2 * c + .001, len = Math.max(.02, far - at), go = walk(len, u => start + turn * (1 - Math.exp(-u / soft)) - flop * (u / h) * (u / h)), q = [0, 0];
  return (x, z, o) => { const d = x * s + z * c; if (d <= at) { o[0] = x; o[1] = base; o[2] = z; } else { go(d - at, q); const m = at + q[0] - d; o[0] = x + m * s; o[1] = base + q[1]; o[2] = z + m * c; } };
}
// brass that still reads as brass when the room behind the camera is dark: part of its colour is diffuse
const satin = m => once.satin || (once.satin = m.simple({ color: '#dda650', metalness: .82, roughness: .30, envMapIntensity: 3.2, bumpMap: m.brass.bumpMap, bumpScale: .06 }));
const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export { PAPER, EDGE, INK, PRINT, F, setup, canvas, toTex, stock, page, stockMat, edgeMat, leaves, contact, TH, sheet, walk, peel, satin, smooth, loadImg };
