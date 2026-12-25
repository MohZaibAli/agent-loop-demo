// Paper props: slipPad, slip, spike, envelope, calendar, book. Every setter is a pure function of its arguments.
// Sheets are real bent paper: a grid is run along a curve of constant arc length, then given thickness, so nothing stretches.
import { THREE, C, asset, clamp, lerp, rand } from '../studio.js';
import { materials, shadow, slab, rrect, lathe, profile, RoundedBoxGeometry } from '../base.js';

// ------------------------------------------------------------------ handwriting
// A single-stroke pen alphabet (baseline 0, x-height 50, capitals 95). '/' lifts the pen, '*' is a sharp turn.
const GL = {
  a: [54, '42,40 27,50 9,36 5,14 16,1 31,10 42,42* 42,11 50,1 57,5'], b: [48, '8,98* 6,46 6,6* 10,32 25,48 40,40 42,18 28,1 13,3 6,14'], c: [45, '41,40 29,50 12,41 5,21 14,3 28,1 43,12'],
  d: [56, '41,40 26,49 9,35 6,11 17,0 32,11 42,44 46,98* 43,36 45,6 55,2'], e: [46, '7,24 26,27 40,36 33,49 19,48 7,33 7,13 18,1 32,3 46,14'], f: [34, '41,88 31,99 20,89 17,50 15,0* / 3,47 34,51'],
  g: [51, '42,40 27,50 9,36 6,15 17,2 32,12 43,44* 42,2 35,-34 19,-45 3,-31'], h: [48, '8,98* 6,40 5,0* 9,30 23,48 35,42 37,22 37,6 46,1'], i: [21, '7,48* 6,14 12,1 21,6 / 10,70 12,74'], j: [22, '16,48* 15,0 8,-34 -7,-39 / 19,70 21,74'],
  k: [42, '8,98* 5,0* / 37,47 8,21* 21,15 40,0'], l: [21, '8,98* 5,20 11,1 21,6'], m: [66, '5,48* 5,0* 9,32 21,48 30,40 30,0* 33,30 46,48 55,40 55,8 65,2'], n: [49, '5,48* 5,0* 9,30 23,48 35,42 37,20 38,5 48,2'],
  o: [46, '27,50 9,39 5,17 17,1 33,5 42,26 35,45 22,50 16,47'], p: [47, '7,48* 5,0 2,-44* 6,22 22,49 38,42 42,21 30,2 15,1 6,10'], q: [52, '42,40 27,50 9,36 6,13 19,0 33,12 43,44* 41,0 39,-44 52,-32'], r: [35, '6,48* 6,0* 9,28 21,46 35,46'],
  s: [39, '36,43 24,50 11,43 15,30 29,20 34,9 21,0 3,7'], t: [34, '17,84 13,22 19,2 33,6 / 2,51 33,53'], u: [53, '6,48* 5,16 16,1 32,11 41,47* 40,13 46,1 54,4'], v: [38, '4,48 17,1* 28,30 37,50'], w: [56, '4,48 8,9 18,2 28,38* 32,7 42,2 55,50'],
  x: [41, '4,48 18,24 38,0 / 37,49 2,0'], y: [48, '6,48* 8,17 20,5 34,16 42,48* 36,0 24,-38 5,-41'], z: [43, '5,46 37,47* 4,2* 41,4'],
  A: [60, '2,0 30,95* 57,0 / 12,35 50,38'], B: [55, '9,94* 6,0* / 5,91 34,96 45,77 31,54 11,50* 41,50 53,27 37,3 3,1'], C: [59, '56,80 40,96 16,83 5,46 16,10 38,0 58,15'], D: [63, '11,94* 8,0* / 1,92 36,92 61,62 55,22 30,2 2,1'],
  E: [49, '47,94 10,92* 8,2* 47,3 / 9,49 39,52'], F: [47, '49,94 10,92* 7,0 / 9,49 39,52'], G: [62, '56,80 40,96 16,83 5,46 16,8 38,0 57,13 58,42* 36,41'], H: [61, '9,94* 6,0* / 55,96* 53,0 / 7,47 54,50'], I: [18, '10,94 8,0'],
  J: [43, '37,94* 34,20 21,0 4,12'], K: [54, '9,94* 6,0* / 51,94 9,43* 24,38 54,0'], L: [46, '9,94* 6,3* 46,3'], M: [73, '4,0 11,94* 37,28* 63,94* 69,0'], N: [61, '6,0* 9,94* 51,2* 56,96'], O: [67, '36,96 13,81 5,44 18,6 40,0 60,24 62,63 46,91 28,95'],
  P: [49, '9,94* 6,0* / 3,90 34,96 48,77 38,53 8,46'], Q: [68, '36,96 13,81 5,44 18,6 40,0 60,24 62,63 46,91 28,95 / 40,22 67,-6'], R: [53, '9,94* 6,0* / 3,90 34,96 47,77 35,55 9,48* 25,40 52,0'], S: [51, '46,82 30,96 12,85 16,62 38,45 46,21 28,0 3,12'],
  T: [55, '1,92 56,95 / 29,94* 26,0'], U: [58, '6,94* 6,27 24,0 45,16 53,95'], V: [54, '2,94 24,0* 40,50 54,97'], W: [76, '2,94* 16,0* 37,68* 53,0* 76,97'], X: [52, '4,94 50,0 / 50,96 2,0'], Y: [52, '4,94 27,48* / 53,97 27,48 14,0'], Z: [54, '6,92 48,94* 4,2* 53,4'],
  0: [47, '26,80 9,65 5,31 18,1 36,10 42,46 35,75 20,80'], 1: [30, '6,60 21,81* 18,0'], 2: [47, '6,62 21,81 38,69 32,42 4,2* 45,4'], 3: [47, '8,72 24,82 38,67 19,45* 41,35 37,8 19,0 3,11'], 4: [49, '29,81* 4,27* 47,29 / 35,52* 32,-2'], 5: [47, '41,80 14,78* 10,45* 28,50 42,32 34,6 16,0 3,9'],
  6: [45, '37,81 14,56 5,22 18,0 36,10 36,32 20,41 7,26'], 7: [43, '4,78 42,81* 17,0'], 8: [45, '37,68 22,81 9,66 22,46 38,24 22,0 6,17 19,41 36,61 36,70'], 9: [45, '38,62 24,81 8,67 10,46 24,40 39,61* 36,22 27,0'],
  '.': [15, '5,1 7,3'], ',': [16, '8,5 3,-14'], "'": [12, '7,96 4,78'], '-': [34, '4,31 29,32'], ':': [16, '7,40 8,43 / 6,2 8,5'], '(': [28, '24,104 8,64 8,18 24,-16'], ')': [28, '4,104 20,66 20,20 3,-16'],
  '?': [43, '6,76 21,95 38,81 32,55 20,40 20,24 / 20,1 22,3'], '!': [18, '11,95 8,24 / 7,1 9,3'], '&': [60, '56,2 18,70 24,92 36,82 10,28 14,3 32,2 54,34'], '/': [34, '32,98 2,-6'], '+': [40, '4,32 36,33 / 21,50 19,14'], '"': [22, '6,96 4,78 / 17,96 15,78'], ' ': [31, ''],
};
const splineCache = {};
function glyph(ch) { // -> {w, strokes: [[segment, segment], ...]} where a segment is a smooth run of points
  if (splineCache[ch]) return splineCache[ch]; const d = GL[ch] || GL[ch.toLowerCase()] || GL[' '];
  const strokes = d[1] ? d[1].split('/').map(s => { const runs = [[]]; s.trim().split(/\s+/).forEach((p, i, all) => { const hard = p.endsWith('*'), q = p.replace('*', '').split(',').map(Number); runs[runs.length - 1].push(q); if (hard && i && i < all.length - 1) runs.push([q]); }); return runs.filter(r => r.length > 1); }) : [];
  return splineCache[ch] = { w: d[0], strokes };
}
function spline(P, step, out) { // centripetal-ish Catmull-Rom sampled at about `step`
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], b = P[i + 1], p = P[i - 1] || [2 * a[0] - b[0], 2 * a[1] - b[1]], n = P[i + 2] || [2 * b[0] - a[0], 2 * b[1] - a[1]]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]), lp = Math.hypot(a[0] - p[0], a[1] - p[1]) || 1, ln = Math.hypot(n[0] - b[0], n[1] - b[1]) || 1;
    const ta = [(b[0] - p[0]) / (L + lp) * L, (b[1] - p[1]) / (L + lp) * L], tb = [(n[0] - a[0]) / (L + ln) * L, (n[1] - a[1]) / (L + ln) * L]; const m = Math.max(2, Math.ceil(L / step));
    for (let j = i || out.length ? 1 : 0; j <= m; j++) { const t = j / m, t2 = t * t, t3 = t2 * t, h1 = 2 * t3 - 3 * t2 + 1, h2 = t3 - 2 * t2 + t, h3 = -2 * t3 + 3 * t2, h4 = t3 - t2; out.push([h1 * a[0] + h2 * ta[0] + h3 * b[0] + h4 * tb[0], h1 * a[1] + h2 * ta[1] + h3 * b[1] + h4 * tb[1]]); }
  }
}
export const handWidth = (text, size) => { let w = 0; for (const c of text) w += (glyph(c).w + 7) * size / 100; return w; };
// hand(text, x, y, size) -> pen strokes. size = height of a capital in px, y = baseline, maxW squeezes long entries to fit
export function hand(text, x, y, size, { maxW = 1e9, seed = 1, slant = .13, lean = 0, pen = .08 } = {}) {
  const need = handWidth(text, size); if (need > maxW) size *= maxW / need; const s = size / 100, R = (i, a) => (rand(seed * 17.3 + i) - .5) * 2 * a; const strokes = []; let cx = x, n = 0;
  for (const ch of text) {
    const g = glyph(ch); n += 1; const sx = s * (1 + R(n * 3.1, .06)), sy = s * (1 + R(n * 5.7, .07)), dy = R(n * 7.9, 2.2) * s + Math.sin(n * .55 + seed) * 1.6 * s, rot = R(n * 2.3, .035), sl = slant + R(n * 9.1, .035);
    for (let q = 0; q < g.strokes.length; q++) {
      const pts = []; for (let r = 0; r < g.strokes[q].length; r++) spline(g.strokes[q][r].map((p, i) => [p[0] + R(n * 11 + q * 5 + r * 3 + i, 1.7), p[1] + R(n * 13 + q * 7 + r * 2 + i, 1.7)]), 3.2 / Math.max(s, .15), pts);
      const P = pts.map(([a, b]) => { const u = a + b * (sl + rot), v = b - a * rot; return [cx + u * sx, y - v * sy - dy - (cx - x) * lean]; }); let len = 0; const L = [0]; for (let i = 1; i < P.length; i++) L.push(len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
      const base = size * pen; strokes.push({ P, L, len, w: P.map((p, i) => { const dot = len < size * .16, e = dot ? 1.2 : Math.min(1, L[i] / (size * .05) + .55), f = dot ? 1 : Math.min(1, (len - L[i]) / (size * .12) + .45), down = i ? (p[1] - P[i - 1][1]) / (L[i] - L[i - 1] + .001) : 0; return base * e * f * (.9 + .18 * down + R(n + i * .13, .05)); }) });
    } cx += (g.w + 7 + R(n * 4.3, 2.5)) * sx;
  }
  return strokes;
}
export const penLen = strokes => strokes.reduce((a, s) => a + s.len + LIFT(s), 0); const LIFT = s => 10 + s.len * .06;
// draws the first k (0..1) of the strokes; returns where the pen tip is, in px, and whether it touches the paper
export function ink(ctx, strokes, k = 1, color = '#101c26') {
  const total = penLen(strokes); let left = clamp(k) * total, tip = null, down = false; ctx.strokeStyle = ctx.fillStyle = color; ctx.lineCap = ctx.lineJoin = 'round';
  for (let j = 0; j < strokes.length; j++) {
    const s = strokes[j]; if (left <= 0 && tip) break; if (k <= 0) { tip = s.P[0]; break; }
    for (let i = 1; i < s.P.length; i++) { if (s.L[i - 1] >= left) break; const f = clamp((left - s.L[i - 1]) / (s.L[i] - s.L[i - 1] + 1e-6)), a = s.P[i - 1], b = s.P[i], q = [lerp(a[0], b[0], f), lerp(a[1], b[1], f)]; ctx.lineWidth = (s.w[i - 1] + s.w[i]) / 2; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); tip = q; down = left < s.len; }
    left -= s.len; if (left < LIFT(s) && left > 0 && strokes[j + 1]) { const f = left / LIFT(s), a = s.P[s.P.length - 1], b = strokes[j + 1].P[0]; tip = [lerp(a[0], b[0], f), lerp(a[1], b[1], f)]; down = false; } left -= LIFT(s);
  }
  return { tip: tip || [0, 0], down };
}

// ------------------------------------------------------------------ paper, print and small helpers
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

// ------------------------------------------------------------------ the bending sheet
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
const place = (S, g, x, z, ry) => { g.position.set(x, 0, z); g.rotation.y = ry; S.add(g); return g; };

// ------------------------------------------------------------------ message slips
const SW = 1.1, SH = 1.4, PW = 1200, PH = 1527, LINES = [962, 1088, 1214, 1340];
export const SLIP_TEXT = { for: 'Tom', from: 'Maya', phone: '(628) 555-0142', time: '9:12 pm', message: 'Broken filling. Can you fit them in tomorrow morning?', tick: 1 };
function printSlip(x, w, h) {
  const L = 84, R = w - 84; x.fillStyle = x.strokeStyle = PRINT; x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.font = F(800, 103); x.letterSpacing = '-3.5px'; x.fillText('While you were out', L - 5, 205); x.letterSpacing = '0px'; x.fillRect(L, 244, R - L, 9);
  const rule = (a, b, y, t = 3) => x.fillRect(a, y, b - a, t), label = (s, a, y) => { x.font = F(800, 40); x.fillText(s, a, y); };
  label('For', L, 372); rule(L, 668, 388); label('Time', 712, 372); rule(712, R, 388); label('From', L, 498); rule(L, R, 514); label('Phone', L, 624); rule(L, R, 640);
  ['Called', 'Please call back', 'Will call again'].forEach((s, i) => { const a = [L, 372, 758][i]; x.lineWidth = 4; x.strokeRect(a + 2, 690, 40, 40); x.font = F(700, 33); x.fillText(s, a + 58, 722); });
  x.fillRect(L, 764, R - L, 5); label('Message', L, 826); LINES.forEach(y => rule(L, R, y)); x.globalAlpha = .8; x.font = F(700, 28); x.fillText('Taken by', L, 1448); rule(L + 136, 520, 1450, 3); x.globalAlpha = 1;
}
const wrap = (text, size, maxW) => { const out = []; text.split('\n').forEach(par => { let l = ''; par.split(' ').forEach(wd => { const t = l ? l + ' ' + wd : wd; if (l && handWidth(t, size) > maxW) { out.push(l); l = wd; } else l = t; }); out.push(l); }); return out; };
function slipPage(text, seed = 1) {
  const p = page(PW, PH, printSlip, { seed }); if (!text) return p; const t = { ...SLIP_TEXT, ...text }, S = [], sz = 88; const put = (s, x, y, maxW, i) => s && S.push(...hand(String(s), x, y, sz, { maxW, seed: seed * 7 + i, lean: .008 * (rand(seed + i) - .3) }));
  put(t.for, 190, 374, 450, 1); put(t.time, 830, 372, 270, 2); put(t.from, 212, 500, 880, 3); put(t.phone, 232, 626, 860, 4);
  if (t.tick !== undefined && t.tick !== null) { const a = [84, 372, 758][t.tick], P = []; spline([[a + 6, 706], [a + 19, 726], [a + 58, 668]], 4, P); const Q = [0]; for (let i = 1; i < P.length; i++) Q.push(Q[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); S.push({ P, L: Q, len: Q[Q.length - 1], w: P.map((_, i) => 7 - 2.5 * i / P.length) }); }
  let m = 96, L = wrap(t.message || '', m, 1010); while (L.length > 4 && m > 50) { m -= 4; L = wrap(t.message, m, 1010); } L.forEach((l, i) => S.push(...hand(l, 96 + 10 * rand(seed + i), LINES[i] - 13, m, { maxW: 1020, seed: seed * 5 + i + 9, lean: .006 * (rand(seed * 2 + i) - .3) }))); p.add(S, 1); p.draw(); return p;
}
const blankSlip = m => once.blank || (once.blank = stockMat(m, slipPage(null, 5).tex, {}));
// the reverse of a printed page: blank stock with the print showing through very faintly
function backOf(m, p, { k = .07, seed = 9 } = {}) { const w = Math.round(p.w * .5), h = Math.round(p.h * .5), c = canvas(w, h), x = c.getContext('2d'); stock(x, w, h, seed, '#fbf7ef'); x.globalCompositeOperation = 'multiply'; x.globalAlpha = k; x.filter = 'blur(1.2px)'; x.translate(w, 0); x.scale(-1, 1); x.drawImage(p.tex.image, 0, 0, w, h); return stockMat(m, toTex(c), {}); }

// A glued block of sheets lying flat, shared by the slip pad and the calendar. The loose corner is the near right one.
function block(m, { w, h, thick, front, under, back, fan = 5, seed = 1, glue = '#2b5a46', n = 5, board = '#8d7b60', lift = 1, clip = 0, away = [.9, 3.6, 1.2] }) {
  const g = new THREE.Group(), lv = leaves(m, { n: Math.round(thick * 34 / .11), seed, repeat: [1, 1 / n] }), lvs = []; const bt = board ? .02 : 0, one = (thick - bt - fan * TH * 1.3) / n; const flat = under || front;
  if (board) { const b = new THREE.Mesh(new RoundedBoxGeometry(w + .008, bt, h + .008, 2, .006), m.simple({ color: board, roughness: .95 })); b.position.y = bt / 2; g.add(b); }
  for (let i = 0; i < n; i++) { const t = lv.clone(); t.map = lv.map.clone(); t.map.offset.set(rand(i + seed), i / n); t.map.needsUpdate = true; const q = new THREE.Mesh(new THREE.BoxGeometry(w - .004 * rand(i * 3 + seed), one, h), [t, t, i === n - 1 ? flat : t, t, t, t]); q.position.set((rand(i + seed * 3) - .5) * .005, bt + one * (i + .5), (rand(i + seed * 5) - .5) * .004); q.rotation.y = (rand(i * 7 + seed) - .5) * .004; g.add(q); lvs.push(q); }
  const gl = new THREE.Mesh(new RoundedBoxGeometry(w + .004, thick - .004, .012, 2, .005), m.simple({ color: glue, roughness: .55 })); gl.position.set(0, thick / 2 - .002, -h / 2 - .003); g.add(gl);
  const top0 = bt + one * n, reach = Math.hypot(w, h) / 2, sheets = []; const rest = i => { const q = (i + 1) / (fan + 1); return { phi: .72 + .05 * rand(i + seed), at: reach * (.52 - .20 * q), turn: (.05 + .40 * q * q) * lift, soft: .22, flop: 0 }; };
  for (let i = 0; i < fan; i++) { const s = sheet({ w, h, nx: i === fan - 1 ? 22 : 12, nz: i === fan - 1 ? 30 : 14, front: i === fan - 1 ? front : flat, back, edge: once.edge }); s.position.set((rand(i * 5 + seed) - .5) * .008, top0 + TH * 1.3 * (i + .5), 0); s.rotation.y = (rand(i * 9 + seed) - .5) * .005; s.shape(peel(w, h, rest(i))); g.add(s); sheets.push(s); }
  const top = sheets[fan - 1], home = top.position.clone(), R0 = rest(fan - 1), ry0 = top.rotation.y; let last = -1;
  // 0 at rest, .55 standing on its glue, .72 torn free, 1 gone to `away`
  const tear = k => { k = clamp(k); if (k === last) return; last = k; const a = smooth(0, .3, k), b = smooth(.12, .62, k), c = smooth(.56, .74, k), d = smooth(.66, 1, k), out = Math.pow(clamp((k - .6) / .4), 2.1);
    const p = { phi: lerp(lerp(R0.phi, .62, a), .0 + .10 * (1 - c), b), at: lerp(lerp(R0.at, reach * .12, a), -h / 2 + .02 + clip, b) - (.022 + clip) * smooth(.5, .7, k), turn: lerp(lerp(lerp(R0.turn, 1.5, a), 2.25, b), .75, d), soft: lerp(lerp(R0.soft, .34, a), .42, b), flop: lerp(0, clip ? .75 : 1.1, b) * (1 - d) + .5 * d };
    if (!clip) { p.start = 1.55 * c * (1 - d); p.turn -= p.start; } // once free of the glue the curl springs out
    const f = peel(w, h, p), tw = clip ? 0 : c * .22 * (1 - .4 * d), slip = clip * 1.35 * c; top.shape((x, z, o) => { f(x, z, o); const e = (x / w + .5); o[1] += tw * e * (1 - (z / h + .5) * .6) * .5; }); // the right end of the glue lets go first
    top.position.set(home.x + away[0] * out, home.y + away[1] * out + (clip ? .004 : .02) * c, home.z + slip + away[2] * out); top.rotation.set(-.55 * d, ry0 - .5 * d, clip ? -.4 * d : -.28 * c - .25 * d); };
  shadow(g); return { group: g, top, sheets, tear, topY: top0 + TH * 1.3 * fan, thick };
}

// slipPad: the glued pad. text = {for, from, phone, time, message, tick: 0|1|2|null}
export async function slipPad(S, { x = 0, z = 0, ry = -.12, text = {}, thick = .13, away = [.9, 3.6, 1.2] } = {}) {
  const m = await setup(); edgeMat(m); const p = slipPage(text, 2), front = stockMat(m, p.tex); const b = block(m, { w: SW, h: SH, thick, front, under: blankSlip(m), back: backOf(m, p), seed: 4, away }), g = new THREE.Group(); g.add(b.group, contact(SW, SH, { k: .62 })); place(S, g, x, z, ry);
  const api = { group: g, top: b.top, text: p, write(k) { p.groups[0].k = k; p.draw(); return api; }, tear(k) { b.tear(k); return api; }, tip() { g.updateMatrixWorld(true); const [a, c] = p.groups[0].tip || [0, 0]; return b.top.at(a / PW, c / PH); }, demo(k) { api.write(clamp(k / .45)); api.tear(clamp((k - .5) / .5)); } }; return api;
}
// slip: one loose sheet. pose y is the height of its lowest point above the desk, so it can never sink in; curl -1 (edges down) .. 1 (edges up)
export async function slip(S, { x = 0, z = 0, ry = 0, text = {}, seed = 3 } = {}) {
  const m = await setup(); edgeMat(m); const p = slipPage(text, seed), s = sheet({ w: SW, h: SH, nx: 18, nz: 24, front: stockMat(m, p.tex), back: backOf(m, p) }), g = new THREE.Group(), sh = contact(SW * .97, SH * .97, { blur: .16, k: .5 }); g.add(s); place(S, g, 0, 0, 0); S.add(sh); const q = new THREE.Quaternion(), e = new THREE.Euler(); const now = { x, y: 0, z, rx: 0, ry, rz: 0, curl: .1 }; let key = '';
  const api = { group: g, mesh: s, shadow: sh, text: p, write(k) { p.groups[0].k = k; p.draw(); return api; },
    pose(o = {}) { Object.assign(now, { x, y: 0, z, rx: 0, ry, rz: 0, curl: .1 }, o); const c = now.curl, kk = c * 1.9, ph = .22 + .2 * (rand(seed) - .5); if (key !== '' + c) { key = '' + c; const cs = Math.cos(ph), sn = Math.sin(ph), up = walk(1, u => kk * u, 24), dn = walk(1, u => kk * u, 24), v = [0, 0]; s.shape((X, Z, o) => { const d = X * sn + Z * cs; (d > 0 ? up : dn)(Math.abs(d), v); const mv = Math.sign(d) * v[0] - d, w = Math.max(0, (X / SW + Z / SH) - .35); o[0] = X + mv * sn; o[1] = v[1] + .05 * w * w + .004 * Math.sin(X * 5 + Z * 3); o[2] = Z + mv * cs; }); }
      e.set(now.rx, now.ry, now.rz, 'YXZ'); q.setFromEuler(e); g.quaternion.copy(q); const lift = -s.lowest(q) + TH / 2 + .0045; g.position.set(now.x, now.y + lift, now.z); const tilt = Math.max(0, Math.cos(now.rx) * Math.cos(now.rz)); sh.position.set(now.x, .003, now.z); sh.rotation.z = now.ry; sh.scale.setScalar(1 + now.y * .5); sh.material.opacity = sh.userData.k * Math.exp(-now.y * 7) * tilt * tilt * (1 - .5 * Math.abs(c)); sh.visible = sh.material.opacity > .004; return api; },
    // lands from above, slides and settles
    demo(k) { const a = clamp(k / .55), d = 1 - a, l = smooth(.5, .85, k), r = k > .55 ? Math.exp(-(k - .55) * 16) * Math.cos((k - .55) * 60) : 0; api.pose({ x: x - 1.5 * d * d + .28 * l - .28, z: z - .25 * d, y: 2.4 * d * d * (1 + .1 * Math.sin(a * 9)), rx: .55 * Math.sin(a * 8) * d + .08 * d, rz: -.6 * Math.cos(a * 7) * d, ry: ry + .9 * d - .15 * l, curl: lerp(.45 * Math.sin(a * 10) * d, .12, smooth(.4, .7, k)) + .12 * r }); } }; api.pose(); s.castShadow = true; return api;
}

// ------------------------------------------------------------------ the bill spike
const NOTES = [{}, { for: 'Tom', from: 'Sam', phone: '(628) 555-0117', time: '11:40', message: 'Asked for prices. Wants a call back today.', tick: 1 }, { for: 'Front desk', from: 'Alex', phone: '(628) 555-0163', time: '4:05 pm', message: 'New patient. Called twice, no answer.', tick: 2 }, { for: 'Tom', from: 'Jo', phone: '(628) 555-0128', time: '6:20 pm', message: 'Toothache. Filled in the form on Sunday.', tick: 1 }];
// spike: iron foot, brass needle, `count` slips pushed on. drop(k) sends one more down (it lands on whatever level(n) shows)
export async function spike(S, { x = 0, z = 0, ry = 0, count = 9, height = 1.95, text = {}, seed = 1 } = {}) {
  const m = await setup(); edgeMat(m); const g = new THREE.Group(); const iron = m.std({ color: '#1a1c1c', roughness: .56, metalness: .35, clearcoat: .25, clearcoatRoughness: .5, bumpMap: m.leather.bumpMap, bumpScale: .5 });
  g.add(lathe(profile([[.50, 0], [.545, .014], [.55, .045], [.53, .075], [.45, .095], [.27, .108], [.13, .125], [.085, .15]], 60), iron, 72)); const cap = lathe([[0, .15], [.085, .15]], iron, 40); g.add(cap);
  g.add(lathe(profile([[.088, .135], [.094, .15], [.084, .168], [.05, .176], [.038, .2], [.026, .215]], 30), satin(m), 40)); const needle = m.simple({ color: '#eab35c', metalness: .78, roughness: .2, envMapIntensity: 4.2 });
  const pts = []; for (let i = 0; i <= 40; i++) { const v = i / 40, y = lerp(.2, height, v); pts.push([Math.max(.0006, .023 * Math.pow(1 - smooth(.35, 1, v) * .97, .8) - (v > .97 ? .003 * (v - .97) / .03 : 0)), y]); } g.add(lathe(pts, needle, 24));
  const pages = NOTES.map((n, i) => slipPage(n, 11 + i)), mats = pages.map(p => stockMat(m, p.tex)), backs = pages.map(p => backOf(m, p)), slips = [], Y0 = .50; const ys = []; let y = Y0; for (let i = 0; i <= count; i++) { ys.push(y); y += .021 + .020 * rand(seed + i * 2.7) + (i > count - 3 ? .016 : 0); }
  // everyone shares the same sag, plus a lifted corner that is never taller than the gap above it
  const make = (i, front, back) => { const s = sheet({ w: SW, h: SH, nx: 12, nz: 16, front, back }); const ang = i === count - 1 ? .10 : (rand(seed * 3 + i * 1.37) - .5) * 1.25 + (i % 4 === 2 ? Math.PI : 0), ox = (rand(i * 5.1 + seed) - .5) * .30, oz = (rand(i * 8.3 + seed) - .5) * .42, dir = rand(i * 2.9) * 6.28; s.userData = { ang, ox, oz, dir }; s.rotation.y = ang; g.add(s); slips.push(s); return s; };
  const lay = (s, up, flap, ph) => { const { ang, ox, oz, dir } = s.userData, ca = Math.cos(ang), sa = Math.sin(ang); s.shape((X, Z, o) => { const a = X + ox, b = Z + oz, R = Math.hypot(a, b), wx = a * ca + b * sa, wz = -a * sa + b * ca, e = Math.max(0, R - .16), lean = Math.cos(Math.atan2(wz, wx) - dir); const sag = -.15 * e * e / (1 + .5 * e) - .012 * (1 - Math.exp(-e * 9)), own = up * Math.pow(Math.max(0, lean), 2) * e * e * 1.5; const fl = flap * e * e * (1 + .25 * Math.sin(ph + 2 * Math.atan2(b, a))); const yy = sag + own + fl, sh = 1 - .45 * Math.min(.5, Math.abs(yy) / (R + .3)) ** 2; o[0] = a * sh; o[1] = yy; o[2] = b * sh; }); };
  for (let i = 0; i < count; i++) { const n = i === count - 1 ? 0 : 1 + i % 3, s = make(i, mats[n], backs[n]); s.position.y = ys[i]; lay(s, (ys[i + 1] - ys[i]) * .8 + (i === count - 1 ? .05 : 0), 0, 0); }
  const extra = slipPage(text, 21), ex = make(count + 40, stockMat(m, extra.tex), backOf(m, extra)); ex.userData.ox *= .5; ex.userData.oz *= .5; ex.userData.ang = -.22; ex.visible = false;
  let shown = count, dk = 0; g.add(contact(.92, .92, { blur: .14, k: .62 })); const shade = contact(1.0, 1.1, { blur: .55, k: .34 }); g.add(shade); shadow(g); g.traverse(o => { if (o.isMesh && o.renderOrder === 1) o.castShadow = o.receiveShadow = false; }); place(S, g, x, z, ry);
  const draw = () => { ex.visible = dk > 0; if (!dk) return; const k = dk, rest = ys[Math.min(shown, count)] + .004, tip = height, a = clamp(k / .34), b = clamp((k - .34) / .36), c = clamp((k - .70) / .30); const start = tip + 1.05; const Y = k < .34 ? lerp(start, tip - .02, a * a) : lerp(tip - .02, rest, b < 1 ? 1 - Math.pow(1 - b, 1.7) * (1 + .0 * b) : 1); const hit = c > 0 ? Math.exp(-c * 6.5) * Math.cos(c * 17) : 0; ex.position.y = Y + (c > 0 ? .012 * Math.exp(-c * 7) * Math.abs(Math.sin(c * 14)) : 0);
    const d = 1 - a; ex.rotation.set(.16 * d * Math.sin(3 + a * 5), ex.userData.ang + .5 * d - .06 * (1 - b), .13 * d * Math.cos(a * 5)); ex.position.x = .05 * d; const flap = k < .34 ? .10 + .16 * a : c > 0 ? .30 * hit * (1 - c) : lerp(.26, .34, b); lay(ex, .05, flap, 1.3 + 2 * k); };
  const api = { group: g, count, height, text: extra, level(n) { shown = clamp(Math.round(n), 0, count); for (let i = 0; i < count; i++) slips[i].visible = i < shown; shade.visible = shown > 0; draw(); return api; }, drop(k) { dk = clamp(k); draw(); return api; }, demo(k) { api.drop(k); } }; api.level(count); return api;
}

// ------------------------------------------------------------------ the envelope
export const LETTER_TEXT = { head: 'The dental office', lines: ['Dear Maya,', 'You are booked in for', 'Tuesday at 10:00.', 'See you then.'], sign: 'Tom' };
// envelope: lies on its face, flap side up. open(k) lifts the flap, slide(k) draws the letter out over it. `address` is written on the front, which shows if you turn the group over (group.rotation.x = Math.PI).
export async function envelope(S, { x = 0, z = 0, ry = .1, letter = {}, address = ['Maya', 'New patient'] } = {}) {
  const m = await setup(); edgeMat(m); const g = new THREE.Group(), W = 1.72, H = 1.2, L = { ...LETTER_TEXT, ...letter }, bone = '#f9f3e7'; const T = .006, seam = m.simple({ color: '#a8977a', roughness: .95, envMapIntensity: .7 }), soft = m.simple({ color: '#d2c6ad', roughness: .95, envMapIntensity: .9 });
  const fill = (X, Z) => { const a = clamp(1 - (2 * X / W) ** 2), b = clamp(1 - (2 * Z / H) ** 2); return .052 * Math.pow(a * (.25 + .75 * b), .62); }; // how far the filled pocket swells
  const env = (w, h, fn, seed) => { const c = canvas(w, h), q = c.getContext('2d'); stock(q, w, h, seed, bone); q.globalCompositeOperation = 'multiply'; if (fn) fn(q, w, h); return toTex(c); }; const mat = (t, o) => stockMat(m, t, { color: '#e9e4d9', through: .2, repeat: [2.4, 2], bump: .6, ...o });
  // front (faces the desk): address and a small printed stamp
  const face = env(1376, 960, (q, w, h) => { address.forEach((s, i) => ink(q, hand(s, 420, 500 + i * 130, 92, { seed: 40 + i, maxW: 860 }), 1)); q.fillStyle = PRINT; q.fillRect(w - 250, 70, 172, 210); q.fillStyle = bone; q.fillRect(w - 238, 82, 148, 186); q.fillStyle = PRINT; q.beginPath(); q.arc(w - 164, 165, 48, 0, 7); q.fill(); q.fillRect(w - 214, 232, 100, 10); }, 31);
  const liner = (q, w, h) => { q.fillStyle = '#24553f'; q.fillRect(0, 0, w, h); q.strokeStyle = 'rgba(243,238,226,.20)'; q.lineWidth = 3; for (let i = -h; i < w; i += 26) { q.beginPath(); q.moveTo(i, h); q.lineTo(i + h, 0); q.stroke(); } };
  const back = sheet({ w: W, h: H, nx: 18, nz: 14, front: mat(env(1376, 960, (q, w, h) => { q.globalCompositeOperation = 'source-over'; q.save(); q.beginPath(); q.rect(36, 0, w - 72, h * .72); q.clip(); liner(q, w, h); q.restore(); }, 32), { through: 0 }), back: mat(face) }); back.shape((X, Z, o) => { o[0] = X; o[1] = .008; o[2] = Z; }); g.add(back);
  // pocket: two side flaps under a lower flap, all following the swell. throat = the shallow V at the top
  const pocket = (h0, half, off, z1, seed, side) => { const hh = h0; const s = sheet({ w: W, h: hh, nx: 26, nz: 20, th: T, front: mat(env(1024, 720, null, seed)), back: mat(env(256, 256, null, seed + 1)), half, edge: soft }); s.shape((X, Z, o) => { const zz = z1 - hh / 2 + Z, e = clamp((W / 2 - Math.abs(X)) / .03), f = clamp((H / 2 - zz) / .03); o[0] = X; o[1] = .008 + lerp(.0065, off, f) + fill(X, zz) * Math.min(1, .1 + .9 * e) * Math.min(1, .1 + .9 * f); o[2] = zz; }); return s; };
  for (const sd of [-1, 1]) { const c = env(900, 720, null, 34 + sd), s = sheet({ w: 1, h: 1, nx: 18, nz: 18, th: T, front: mat(c), back: mat(c), edge: seam }); s.shape((a, b, o) => { const u = a + .5, v = b + .5, reach = (W / 2 + .02) * (1 - .8 * smooth(.62, 1, v)), X = sd * (W / 2 - .003 - (sd > 0 ? 1 - u : u) * reach), top = -H / 2 + .004 + .41 * Math.pow(clamp((W / 2 - sd * X) / (W / 2)), 1.12), zz = lerp(top, H / 2 - .004 - Math.min(.055, .6 * (W / 2 - Math.abs(X))), v), e = clamp((W / 2 - Math.abs(X)) / .035); o[0] = X; o[1] = .008 + .007 + (sd > 0 ? .004 * smooth(.06, -.02, X) : 0) + fill(X, zz) * Math.min(1, .1 + .9 * e); o[2] = zz; }); g.add(s); }
  const lowH = .775, lowHalf = v => { const d = (1 - v) * lowH, t = clamp(1 - (lowH - d) / .10); return Math.max(.0, lerp(W / 2 - .002, .10, Math.pow(d / lowH, .94)) * Math.sqrt(Math.max(.0001, 1 - t * t))); }; g.add(pocket(lowH, lowHalf, .015, H / 2, 36));
  // flap: folds along the far edge. Drawn with its lined side on the back
  const fh = .82, flapHalf = v => { const s = v * fh, t = clamp((s - (fh - .11)) / .11); return Math.max(.0, lerp(W / 2 - .004, .115, Math.pow(s / fh, 1.04)) * Math.sqrt(Math.max(.0001, 1 - t * t))); };
  const flin = env(1376, 656, (q, w, h) => { const mg = .07; q.globalCompositeOperation = 'source-over'; q.save(); q.beginPath(); for (let i = 0; i <= 60; i++) { const v = i / 60 * (1 - mg / fh * 1.3); q.lineTo((.5 + (flapHalf(Math.min(1, v + .02)) - mg) / W) * w, v * h); } for (let i = 60; i >= 0; i--) { const v = i / 60 * (1 - mg / fh * 1.3); q.lineTo((.5 - (flapHalf(Math.min(1, v + .02)) - mg) / W) * w, v * h); } q.clip(); liner(q, w, h); q.restore(); }, 38);
  const flap = sheet({ w: W, h: fh, nx: 24, nz: 26, th: T, front: mat(env(1376, 656, null, 37)), back: mat(flin, { through: .12 }), half: flapHalf, edge: seam }); flap.position.set(0, 0, -H / 2); g.add(flap);
  // letter
  const LW = 1.56, LH = 1.08, lp = page(1500, 1038, (q, w, h) => { q.fillStyle = PRINT; q.textBaseline = 'alphabetic'; q.font = F(800, 62); q.letterSpacing = '-1.5px'; q.fillText(L.head, 96, 140); q.letterSpacing = '0px'; q.fillRect(96, 176, w - 192, 5); }, { seed: 41, tint: '#fffdf8' }); const st = []; const fs = Math.min(112, 560 / Math.max(3, L.lines.length) * .78); L.lines.forEach((s, i) => st.push(...hand(s, 100 + 6 * rand(i), 330 + i * fs * 1.42, fs, { seed: 50 + i, maxW: w0 }))); if (L.sign) st.push(...hand(L.sign, 1090, 930, 118, { seed: 61, maxW: 330 })); lp.add(st, 1); lp.draw();
  const card = sheet({ w: LW, h: LH, nx: 14, nz: 26, th: .009, front: stockMat(m, lp.tex, { color: '#f1eee7', through: .15 }), back: backOf(m, lp, { k: .03 }) }); g.add(card); g.add(contact(W, H, { k: .62 })); const fsh = contact(W * .62, fh * .8, { blur: .22, k: .4 }); fsh.position.z = -H / 2 - .36; g.add(fsh);
  shadow(g); g.traverse(o => { if (o.isMesh && o.renderOrder === 1) o.castShadow = o.receiveShadow = false; }); place(S, g, x, z, ry); let ko = -1, ks = -1; const REST = .085; // the open flap springs back this far from flat
  const openFlap = k => { if (k === ko) return; ko = k; const A = (Math.PI - REST) * k, bow = Math.sin(Math.PI * Math.min(1, k * 1.05)), q = [0, 0], go = walk(fh, s => A * (1 - .55 * Math.exp(-s / .035) * (1 - .85 * k)) + bow * .55 * (s / fh) * (1 - k) - .18 * bow * k * (s / fh)), hug = Math.pow(1 - clamp(k * 3.2), 2); flap.shape((X, Z, o) => { const s = Z + fh / 2; go(s, q); o[0] = X; o[2] = .003 + q[0]; o[1] = .012 + q[1] + (fill(X, -H / 2 + s) + .013 * smooth(0, .10, s)) * hug + .012 * (1 - hug) * smooth(0, .05, s) * (1 - k); }); fsh.material.opacity = fsh.userData.k * smooth(.75, 1, k); fsh.visible = k > .7; };
  const slideCard = k => { if (k === ks) return; ks = k; const out = 1.0 * k; card.shape((X, Z, o) => { const zz = Z + (H - LH) / 2 - .03 - out, d = Math.max(0, -H / 2 + .13 - zz); const lift = .25 * d * d / (d + .07) - .012 * k * Math.cos(X * 2.2); o[0] = X * 1; o[1] = .0165 + Math.min(.02, fill(X, clamp(zz, -H / 2, H / 2)) * .4) + lift; o[2] = zz + .02 * d * d * k; }); };
  const api = { group: g, flap, letter: card, text: lp, open(k) { openFlap(clamp(k)); return api; }, slide(k) { slideCard(clamp(k)); return api; }, demo(k) { api.open(smooth(.04, .46, k)); api.slide(smooth(.46, .95, k)); } }; api.open(0); api.slide(0); return api;
}
const w0 = 1290;

// ------------------------------------------------------------------ the tear-off calendar
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], MLEN = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const nextDay = d => { const mi = MONTHS.indexOf(d.month), over = mi >= 0 && +d.day >= MLEN[mi]; return { day: over ? 1 : +d.day + 1, month: over ? MONTHS[(mi + 1) % 12] : d.month, weekday: DAYS[(DAYS.indexOf(d.weekday) + 1) % 7] }; };
// calendar: day block on a walnut easel under a brass bar. day/month/weekday, and `next` if the day below is not simply tomorrow
export async function calendar(S, { x = 0, z = 0, ry = -.18, day = 12, month = 'January', weekday = 'Tuesday', next, away = [.7, 2.6, -1.6] } = {}) {
  const m = await setup(); edgeMat(m); const g = new THREE.Group(), W = 1.12, H = 1.34, D = .30, lean = .24; const a = { day, month, weekday }, b = next || nextDay(a), c = nextDay(b);
  const face = d => page(1200, 1436, (q, w, h) => { q.fillStyle = PRINT; q.textAlign = 'center'; q.textBaseline = 'alphabetic'; q.font = F(700, 108); q.letterSpacing = '-2px'; q.fillText(d.month, w / 2, 316); q.fillRect(96, 372, w - 192, 7); q.font = F(800, 760); q.letterSpacing = '-46px'; q.fillText(d.day, w / 2 - 23, 1056); q.letterSpacing = '-2px'; q.fillRect(96, 1150, w - 192, 7); q.font = F(700, 116); q.fillText(d.weekday, w / 2, 1300); q.letterSpacing = '0px'; }, { seed: 70 + (+d.day % 9) });
  const A = face(a), B = face(b); const under = stockMat(m, B.tex); const pad = block(m, { w: W, h: H, thick: D, front: stockMat(m, A.tex), under, back: backOf(m, A), fan: 4, seed: 8, n: 7, board: '#7f6d55', lift: .7, clip: .115, away }); // away is in the page's own axes: x right, y toward the viewer, z down the page
  const walnut = m.walnut.clone(); for (const k of ['map', 'bumpMap', 'roughnessMap']) { walnut[k] = m.walnut[k].clone(); walnut[k].repeat.set(.42, .42); walnut[k].rotation = Math.PI / 2; walnut[k].needsUpdate = true; } walnut.color.set('#d8d6cc');
  const wood = (w, h, d, r = .03) => { const o = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), walnut), p = o.geometry.attributes.position, uv = o.geometry.attributes.uv, n = o.geometry.attributes.normal; for (let i = 0; i < p.count; i++) { const side = Math.abs(n.getY(i)) > .7; uv.setXY(i, (side ? p.getZ(i) : p.getY(i)) * .36 + .3, p.getX(i) * .36 + .1); } return o; };
  const foot = wood(1.56, .17, .98, .035); foot.position.set(0, .085, 0); g.add(foot); const easel = new THREE.Group(); easel.position.set(0, .15, .10); easel.rotation.x = -lean; g.add(easel);
  const plate = wood(1.30, 1.58, .075, .025); plate.position.set(0, .77, -.045); easel.add(plate); const ledge = wood(1.30, .055, D + .10, .018); ledge.position.set(0, .055, D / 2 + .02); easel.add(ledge);
  const lie = new THREE.Group(); lie.rotation.x = Math.PI / 2; lie.position.set(0, .085 + H / 2, 0); lie.add(pad.group); easel.add(lie);
  const barY = .085 + H - .058, bar = new THREE.Mesh(new RoundedBoxGeometry(1.26, .105, .056, 6, .027), satin(m)); bar.position.set(0, barY, D + .034); easel.add(bar); for (const s of [-1, 1]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, D, 16), satin(m)); post.rotation.x = Math.PI / 2; post.position.set(s * .592, barY, D / 2); easel.add(post); const kn = lathe(profile([[0, .062], [.03, .06], [.044, .05], [.046, .02], [.05, .008], [.05, 0]], 20), satin(m), 28); kn.rotation.x = Math.PI / 2; kn.position.set(s * .592, barY, D + .055); easel.add(kn); }
  for (const s of [-1, 1]) { const ft = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .012, 20), m.rubber); ft.position.set(s * .66, .006, .36); g.add(ft); } shadow(g); g.add(contact(1.54, .96, { k: .66, blur: .1 })); place(S, g, x, z, ry);
  const api = { group: g, top: pad.top, date: a, next: b, tear(k) { pad.tear(k); return api; }, demo(k) { api.tear(clamp((k - .08) / .84)); } }; return api;
}

// ------------------------------------------------------------------ the appointment book
export const BOOK_ENTRIES = [{ time: '9:00', text: 'Maya, cleaning' }, { time: '10:30', text: 'Sam, broken filling' }, { time: '1:00', text: 'Jo, check-up' }, { time: '3:30', text: 'Alex, new patient' }, { time: '8:30', text: 'Robin, two fillings', page: 'left' }, { time: '11:00', text: 'Lee, cleaning', page: 'left' }, { time: '2:00', text: 'Chris, check-up', page: 'left' }];
const HOURS = [8, 9, 10, 11, 12, 1, 2, 3, 4, 5], BW = 1280, BH = 1768, HY = 300, HS = 141;
const hourY = t => { const [h, mm] = String(t).split(':').map(s => parseInt(s, 10)); const i = HOURS.indexOf(h); return HY + (i < 0 ? 0 : i) * HS + (mm || 0) / 60 * HS; };
const printDay = (d, right) => (x, w, h) => { const L = right ? 118 : 84, R = w - (right ? 84 : 118); x.fillStyle = PRINT; x.textBaseline = 'alphabetic'; x.textAlign = right ? 'right' : 'left'; x.font = F(800, 96); x.letterSpacing = '-3px'; x.fillText(d.weekday, right ? R : L, 158); x.textAlign = right ? 'left' : 'right'; x.font = F(600, 58); x.letterSpacing = '-1px'; x.fillText(`${d.month} ${d.day}`, right ? L : R, 156); x.letterSpacing = '0px'; x.fillRect(L, 196, R - L, 7); x.textAlign = 'right';
  HOURS.forEach((n, i) => { const y = HY + i * HS; x.globalAlpha = 1; x.font = F(700, 46); x.fillText(n, L + 62, y + 58); x.globalAlpha = .62; x.fillRect(L, y + 72 + HS / 2, R - L, 3); x.globalAlpha = .28; x.fillRect(L + 92, y + 72, R - L - 92, 2.5); }); x.globalAlpha = .62; x.fillRect(L + 92, HY - 2, 3, HOURS.length * HS + 6); x.globalAlpha = 1; };
// book: open (default) shows two days; open: false is the closed book. entries = [{time, text, page: 'left'|'right'}] (page defaults to right), written = how many start on the page already
export async function book(S, { x = 0, z = 0, ry = .06, open = true, day = 12, month = 'January', weekday = 'Tuesday', entries = BOOK_ENTRIES, written, title = 'Appointments', ribbon = '#96651a' } = {}) {
  const m = await setup(); edgeMat(m); const g = new THREE.Group(), W = 2.08, H = 2.84, hide = m.std({ color: '#1c4636', bumpMap: m.leather.bumpMap.clone(), bumpScale: 2.1, roughness: .56, clearcoat: .16, clearcoatRoughness: .45, envMapIntensity: .9 }); hide.bumpMap.repeat.set(1.7, 1.7); hide.bumpMap.needsUpdate = true; const silk = m.simple({ color: ribbon, roughness: .42, side: THREE.DoubleSide, envMapIntensity: 1.2 });
  const strip = (pts, w = .075) => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n = 60, P = [], N = [], I = [], U = []; for (let i = 0; i <= n; i++) { const p = c.getPoint(i / n), t = c.getTangent(i / n), b = new THREE.Vector3(1, 0, 0); b.addScaledVector(t, -b.dot(t)).normalize(); const nn = new THREE.Vector3().crossVectors(t, b).normalize(); if (nn.y < -.01) nn.negate(); const cut = i === n ? .02 : 0; for (const s of [-1, 1]) { P.push(p.x + b.x * s * w / 2, p.y + b.y * s * w / 2, p.z + b.z * s * w / 2 + cut * s); N.push(nn.x, nn.y, nn.z); U.push(s, i / n); } if (i < n) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I); return new THREE.Mesh(q, silk); };
  const paperSide = leaves(m, { n: 46, seed: 5, color: '#e9e2d3' });
  if (!open) return closedBook();
  // resting curve of an opened page: steep out of the gutter, then almost flat and falling a little to the outer edge
  const Y0 = .085, th0 = s => 1.22 * Math.exp(-s / .125) - .062 * (1 - Math.exp(-s / .5)), curve = walk(W, th0, 80), q0 = [0, 0]; const topAt = (s, o) => { curve(s, o); o[1] += Y0; return o; };
  // one half of the page block: fore edge, head and tail follow the curve above them
  const half = sd => { const n = 46, r = 8, P = [], N = [], U = [], I = []; const base = Y0 - .02, spread = f => .10 * (1 - f) * (1 - f) + .012 * (1 - f); const quad = (a, b, c, d, flip) => flip ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c);
    for (const e of [-1, 1]) { const s0 = P.length / 3; for (let j = 0; j <= r; j++) for (let i = 0; i <= n; i++) { const f = j / r; topAt(W * Math.pow(i / n, 1.4), q0); const X = q0[0] + spread(f) * smooth(.6, 1, i / n); P.push(sd * X, base + (q0[1] - base) * f - .003, e * (H / 2 - .004 - .006 * rand(j * 3 + e))); N.push(0, 0, e); U.push(X / 2, f); } for (let j = 0; j < r; j++) for (let i = 0; i < n; i++) { const a = s0 + j * (n + 1) + i; quad(a, a + 1, a + n + 1, a + n + 2, sd * e < 0); } }
    const s0 = P.length / 3; topAt(W, q0); for (let j = 0; j <= r; j++) for (let i = 0; i <= 1; i++) { const f = j / r; P.push(sd * (q0[0] + spread(f)), base + (q0[1] - base) * f - .003, (i ? 1 : -1) * (H / 2 - .004)); N.push(sd * .93, .36, 0); U.push(i * 1.4, f); } for (let j = 0; j < r; j++) { const a = s0 + j * 2; quad(a, a + 1, a + 2, a + 3, sd > 0); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I); return new THREE.Mesh(q, paperSide); };
  g.add(half(-1), half(1));
  // covers and spine
  const board = sd => { const b = slab(rrect(2.24, 3.02, .07), .058, hide, .02, 5); b.rotation.x = -Math.PI / 2; b.position.set(sd * 1.205, .012, 0); b.rotation.y = -sd * .006; return b; }; g.add(board(-1), board(1)); const spine = new THREE.Mesh(new RoundedBoxGeometry(.42, .05, 3.0, 4, .024), hide); spine.position.set(0, .03, 0); g.add(spine);
  // the days
  const d0 = { day, month, weekday }, d1 = nextDay(d0), d2 = nextDay(d1), d3 = nextDay(d2), L0 = page(BW, BH, printDay(d0, false), { seed: 80 }), R0 = page(BW, BH, printDay(d1, true), { seed: 81 }), L1 = page(BW, BH, printDay(d2, false), { seed: 82 }), R1 = page(BW, BH, printDay(d3, true), { seed: 83 });
  const where = entries.map((e, i) => { const left = e.page === 'left', p = left ? L0 : R0, st = hand(e.text, left ? 206 : 240, hourY(e.time) + 56, 84, { seed: 90 + i * 3, maxW: 930, lean: .01 * (rand(i + 3) - .5) }); return { p, i: p.add(st, written === undefined || i < written ? 1 : 0), left }; }); L0.draw(); R0.draw(); L1.draw(); R1.draw();
  const mt = (p, o) => stockMat(m, p.tex, { repeat: [3, 4], bump: .4, ...o }); const mL0 = mt(L0), mR0 = mt(R0), mL1 = mt(L1), mR1 = mt(R1);
  const lie = (sd, off, len, phase) => (X, Z, o) => { const s = (sd * X + W / 2) * len; topAt(s, q0); const e = s / W, zz = Z / H; o[0] = sd * q0[0]; o[1] = q0[1] + off * Math.min(1, s / .1) + .010 * e * Math.sin(zz * 5 + phase) * e + .030 * Math.pow(e, 5) * Math.pow(Math.max(0, zz + .5), 4) * (sd > 0 ? 1 : .5); o[2] = Z * (1 - .001 * phase); };
  const put = (front, back, sd, off, len, phase, nx = 26, nz = 12) => { const s = sheet({ w: W, h: H, nx, nz, th: .0045, front, back }); s.shape(lie(sd, off, len, phase)); g.add(s); return s; };
  const blank = blankSide(); for (const sd of [-1, 1]) for (let i = 0; i < 2; i++) put(blank, blank, sd, -.0125 + i * .0062, 1 + .010 * (1 - i) + .004 * rand(i + sd), i * 2 + sd, 20, 6);
  const left = put(mL0, blank, -1, .0005, 1, .4), right1 = put(mR1, blank, 1, .0005, .998, 1.1), leafPage = put(mR0, mL1, 1, .008, .996, .2, 34, 20);
  function blankSide() { const c = canvas(512, 700); stock(c.getContext('2d'), 512, 700, 12, '#fbf6ec'); return stockMat(m, toTex(c)); }
  // ribbon: out of the tail of the block, over the board, onto the desk
  const rb = strip([[-.30, .17, 1.30], [-.30, .165, 1.42], [-.295, .10, 1.50], [-.285, .055, 1.56], [-.26, .012, 1.66], [-.19, .008, 1.80], [-.12, .008, 1.96], [-.13, .010, 2.12]]); g.add(rb); g.add(contact(4.62, 3.0, { blur: .13, k: .68 })); shadow(g); g.traverse(o => { if (o.isMesh && o.renderOrder === 1) o.castShadow = o.receiveShadow = false; }); place(S, g, x, z, ry); let last = -1;
  const thL = s => Math.PI - th0(s), rest = lie(1, .008, .996, .2), restL = lie(-1, .008, .996, .4), A = [0, 0, 0], B = [0, 0, 0];
  const turn = k => { k = clamp(k); if (k === last) return; last = k; if (k === 0) { leafPage.shape(rest); return; } const kk = k * k * (3 - 2 * k), rows = new Map();
    const row = v => { const key = Math.round(v * 1000); if (rows.has(key)) return rows.get(key); const lead = .10 * (v - .35) * Math.sin(Math.PI * k), c = clamp(kk + lead), amp = Math.sin(Math.PI * c); const go = walk(W * .996, s => { const e = s / W, first = 1 - smooth(.25, .75, c); const p = clamp(c + amp * (first * .34 * (e * e - .38) - (1 - first) * .30 * (e * e - .30))); return lerp(th0(s), thL(s), p * p * (3 - 2 * p)); }, 40); rows.set(key, go); return go; };
    leafPage.shape((X, Z, o) => { const s = (X + W / 2) * .996, v = Z / H + .5; row(v)(s, q0); const up = Math.sin(Math.PI * kk); o[0] = q0[0]; o[1] = Y0 + q0[1] + .010 + .02 * up; o[2] = Z; const a = 1 - smooth(0, .10, k), b = smooth(.92, 1, k); if (a > 0) { rest(X, Z, A); for (let i = 0; i < 3; i++) o[i] = lerp(o[i], A[i], a); } if (b > 0) { restL(-X, Z, B); for (let i = 0; i < 3; i++) o[i] = lerp(o[i], B[i], b); } }); };
  const api = { group: g, page: leafPage, days: [d0, d1, d2, d3], write(k, i = 0) { const w = where[i]; if (w) { w.p.groups[w.i].k = k; w.p.draw(); } return api; }, tip(i = 0) { const w = where[i], [a, b] = w.p.groups[w.i].tip || [0, 0]; g.updateMatrixWorld(true); return (w.left ? left : leafPage).at(a / BW, b / BH); }, turn(k) { turn(k); return api; }, demo(k) { entries.forEach((e, i) => e.page !== 'left' && api.write(clamp((k - .02 - i * .10) / .10), i)); api.turn(clamp((k - .5) / .44)); } }; return api;

  function closedBook() {
    const w = 2.14, h = 3.0, T = .40, bt = .06; const cover = y => { const b = slab(rrect(w, h, .075), bt, hide, .022, 6); b.rotation.x = -Math.PI / 2; b.position.set(.03, y, 0); return b; }; const top = cover(T - bt); g.add(cover(.002), top);
    const sp = new THREE.Shape(); sp.moveTo(0, .016); sp.quadraticCurveTo(-.085, T / 2, 0, T - .012); sp.lineTo(.07, T - .012); sp.lineTo(.07, .016); const sg = new THREE.ExtrudeGeometry(sp, { depth: h - .05, bevelEnabled: true, bevelSize: .012, bevelThickness: .02, bevelSegments: 4, curveSegments: 20 }); sg.translate(-w / 2 + .02, .0, -h / 2 + .025); const spn = new THREE.Mesh(sg, hide); g.add(spn);
    // text block: fore edge slightly hollow, head and tail cut straight
    const bl = new THREE.Shape(), bh = T - 2 * bt + .004, bx = w / 2 - .055; bl.moveTo(-w / 2 + .06, 0); bl.lineTo(bx, 0); bl.quadraticCurveTo(bx - .035, bh / 2, bx, bh); bl.lineTo(-w / 2 + .06, bh); const bg = new THREE.ExtrudeGeometry(bl, { depth: h - .15, bevelEnabled: false, curveSegments: 16 }); const bp = bg.attributes.position, bu = bg.attributes.uv; for (let i = 0; i < bp.count; i++) bu.setXY(i, (bp.getX(i) + bp.getZ(i)) * .6, bp.getY(i) / bh); bg.translate(0, bt - .002, -(h - .15) / 2); g.add(new THREE.Mesh(bg, paperSide));
    // foil title and a blind line pressed into the leather
    const c = canvas(1536, 2150), q = c.getContext('2d'), bump = canvas(1536, 2150), u = bump.getContext('2d'); q.clearRect(0, 0, 1536, 2150); q.fillStyle = '#fff'; q.textAlign = 'center'; q.font = F(800, 150); q.letterSpacing = '-4px'; q.fillText(title, 768, 760); q.fillRect(618, 838, 300, 7); u.fillStyle = '#fff'; u.fillRect(0, 0, 1536, 2150); const al = toTex(c, { srgb: false });
    const foil = new THREE.Mesh(new THREE.PlaneGeometry(w - .1, h - .1), m.simple({ color: '#dba24c', metalness: .55, roughness: .42, envMapIntensity: 2.6, alphaMap: al, transparent: true, depthWrite: false })); foil.rotation.x = -Math.PI / 2; foil.position.set(.03, T + .0035, 0); foil.renderOrder = 2;
    const line = (() => { const o = rrect(w - .26, h - .26, .05), i = rrect(w - .276, h - .276, .045); o.holes.push(i); const k = new THREE.Mesh(new THREE.ShapeGeometry(o, 12), m.simple({ color: '#0d1f18', roughness: .8 })); k.rotation.x = -Math.PI / 2; k.position.set(.03, T + .003, 0); return k; })(); g.add(line, foil);
    const rbn = strip([[-.55, T / 2 + .03, 1.30], [-.55, T / 2 + .02, 1.46], [-.545, .16, 1.545], [-.53, .05, 1.60], [-.50, .010, 1.70], [-.42, .008, 1.86], [-.36, .008, 2.02]]); g.add(rbn); g.add(contact(w + .03, h, { k: .68, blur: .12 })); shadow(g); foil.castShadow = line.castShadow = false; g.traverse(o => { if (o.isMesh && o.renderOrder === 1) o.castShadow = o.receiveShadow = false; }); place(S, g, x, z, ry); const none = () => api; const api = { group: g, open: false, write: none, turn: none, demo: none }; return api;
  }
}
