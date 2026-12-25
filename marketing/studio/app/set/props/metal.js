// Metal props: bell, plate, clock, keys, pen, cords, screwdriver. Each is (S, {x, z, ry, ...}) => {group, ...setters, demo(k)}.
// Setters are pure functions, so call them with any time in any order. 1 unit = 10 cm, desk top y = 0.
import { THREE, C, clamp, lerp, ease, seg, rand } from '../studio.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { materials, rrect, shadow, RoundedBoxGeometry } from '../base.js';
const { sin, cos, PI, exp, abs, min, max, sqrt, hypot, atan2 } = Math, V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);

// ---------------------------------------------------------------- shared kit
const canvas = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); fn(x, w, h); return c; };
const texture = (c, srgb = false, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
const F = (w, s) => `${w} ${s}px "Plus Jakarta Sans"`;
// normal map from a grey height canvas (white = high)
function normalMap(c, k = 2) {
  const w = c.width, h = c.height, s = c.getContext('2d').getImageData(0, 0, w, h).data, out = new ImageData(w, h), d = out.data;
  for (let y = 0; y < h; y++) { const u = max(0, y - 1) * w, v = min(h - 1, y + 1) * w, o = y * w; for (let x = 0; x < w; x++) { const l = max(0, x - 1), r = min(w - 1, x + 1); const dx = (s[(o + l) * 4] - s[(o + r) * 4]) * k / 255, dy = (s[(v + x) * 4] - s[(u + x) * 4]) * k / 255, n = 1 / sqrt(dx * dx + dy * dy + 1), i = (o + x) * 4; d[i] = (dx * n * .5 + .5) * 255; d[i + 1] = (dy * n * .5 + .5) * 255; d[i + 2] = (n * .5 + .5) * 255; d[i + 3] = 255; } }
  return canvas(w, h, x => x.putImageData(out, 0, 0));
}
// what the metal sees: the lamp and its pool on the desk, the green wall, a tall soft window, a dim ceiling. All edges are soft, so highlights roll off instead of stopping.
function roomEnv(S, day) {
  const s = new THREE.Scene(), soft = (inner, pw = 1) => texture(canvas(128, 128, (x, w) => { const im = x.createImageData(w, w); for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const a = abs(i - 63.5) / 63.5, b = abs(j - 63.5) / 63.5, f = q => 1 - ease.soft(clamp((q - inner) / (1 - inner))); const v = pow2(f(a) * f(b), pw); im.data.set([v * 255, v * 255, v * 255, 255], (j * w + i) * 4); } x.putImageData(im, 0, 0); }));
  const edge = soft(.55), blob = soft(.0, .8);
  const card = (w, h, x, y, z, col, k, map = edge) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); return m; };
  const sky = new THREE.SphereGeometry(30, 48, 32), p = sky.attributes.position, col = new Float32Array(p.count * 3), top = new THREE.Color(day ? '#8f978c' : '#16241c').multiplyScalar(day ? .34 : 1.1), mid = new THREE.Color(day ? '#46604e' : '#2b4a38').multiplyScalar(day ? .55 : .7), low = new THREE.Color('#54361f').multiplyScalar(day ? .5 : .4), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 30; y > 0 ? c.copy(mid).lerp(top, ease.soft(clamp(y * 1.4))) : c.copy(mid).lerp(low, ease.soft(clamp(-y * 9))); const front = clamp(p.getZ(i) / 30) * .45; c.multiplyScalar(1 - front); c.toArray(col, i * 3); }
  sky.setAttribute('color', new THREE.BufferAttribute(col, 3)); s.add(new THREE.Mesh(sky, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  if (day) { card(16, 13, 13, 9, 3, '#fff0da', 3.6); card(7, 14, -15, 5, 4, '#e6ece4', .9); card(26, 8, 0, 14, 4, '#f1efe4', .8); card(32, 12, 4, 9, -15, '#e9e4d0', .45, blob); card(40, 16, 0, 5, 18, '#fff2df', .26, blob); }
  else { card(13, 7, -9, 8.5, -2, '#ffd9a0', 6.2); card(4, 16, -15, 4, 5, '#ffcf92', 2.2); card(7, 17, 13, 7, 3, '#bcd0d6', 2.4); card(22, 6, 0, 13, 5, '#ffeed2', 1.6); card(26, 17, -8, 6.5, 16, '#ffe0b8', .62, blob); card(30, 11, -5, 8, -15, '#d9b673', .62, blob); card(26, 22, -5, -7, -3, '#e8a873', .42, blob).lookAt(-5, 20, -3); }
  const pm = new THREE.PMREMGenerator(S.renderer), t = pm.fromScene(s, .02).texture; pm.dispose(); return t;
}
const pow2 = (v, p) => Math.pow(v, p);
const kits = new WeakMap();
function kit(S) { if (!kits.has(S)) kits.set(S, makeKit(S)); return kits.get(S); }
async function makeKit(S) {
  const m = await materials(), env = roomEnv(S, false), envDay = roomEnv(S, true), Std = THREE.MeshStandardMaterial, Phy = THREE.MeshPhysicalMaterial;
  // follow(mat, k): give a material the room above; its strength follows the scene's environment light, and it swaps to the daylight room when the lamp is out
  const follow = (q, k = 1) => { q.envMap = env; q.onBeforeRender = (r, sc) => { q.envMap = S.lamp.intensity < 2 ? envDay : env; q.envMapIntensity = k * sc.environmentIntensity; }; return q; };
  const metal = (o, k = 2, T = Std) => follow(new T({ metalness: 1, ...o }), k);
  const smudge = m.brass.roughnessMap, brush = m.brass.bumpMap;
  const K = {
    m, env, follow, metal, smudge, brush, std: (o, k = 1) => follow(new Std(o), k), phy: (o, k = 1) => follow(new Phy(o), k),
    polished: metal({ color: '#d8a24e', roughness: .5, roughnessMap: smudge }, 2.3),
    satin: metal({ color: '#c9944a', roughness: .82, roughnessMap: smudge, bumpMap: brush, bumpScale: .1 }, 2.2),
    bright: metal({ color: '#dcab5c', roughness: .75, roughnessMap: smudge }, 3.6),
    dim: metal({ color: '#a87835', roughness: .95, roughnessMap: smudge }, 1.9),
    nickel: metal({ color: '#b9b6ab', roughness: .62, roughnessMap: smudge }, 2.1),
    iron: metal({ color: '#5f5a52', roughness: 1, roughnessMap: smudge }, 2.0),
    black: follow(new Phy({ color: '#101211', roughness: .42, clearcoat: .55, clearcoatRoughness: .22 }), 1.6),
    under: follow(new Std({ color: '#0b0c0b', roughness: .55 }), .25), // dark parts under an overhang, where the room cannot reach
    enamel: Object.fromEntries([['green', '#17402f'], ['black', '#090a0a'], ['red', '#7a2a22'], ['bone', '#e6dcc6']].map(([n, c]) => [n, follow(new Phy({ color: c, roughness: .36, clearcoat: 1, clearcoatRoughness: .09 }), 1.35)])),
    glass: follow(new Std({ color: '#000', roughness: .05, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 1.6), // adds only reflections, so it never fogs what is behind it
    felt: new Std({ color: '#14261d', roughness: 1 }),
    walnut: follow(new Phy({ map: m.walnut.map, roughnessMap: m.walnut.roughnessMap, bumpMap: m.walnut.bumpMap, bumpScale: .4, roughness: .8, color: '#d8cdbd', specularIntensity: .4 }), 3.4),
  };
  return K;
}
// points run so that the outside is on the right hand: bottom outside first, up, then inward
const lathe = (pts, mat, seg = 72) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), mat);
// lathe from corner points [radius, height, fillet]: every corner gets a small round, flats stay flat
function turned(pts, mat, seg = 64, steps = 4) {
  const out = []; pts.forEach(([r, y, f = 0], i) => { const a = pts[i - 1], b = pts[i + 1]; if (!a || !b || !f) return out.push([r, y]); const ua = [a[0] - r, a[1] - y], ub = [b[0] - r, b[1] - y], la = hypot(...ua), lb = hypot(...ub), t = min(f, la * .48, lb * .48); const A = [r + ua[0] / la * t, y + ua[1] / la * t], B = [r + ub[0] / lb * t, y + ub[1] / lb * t];
    out.push([A[0] + ua[0] / la * t * .06, A[1] + ua[1] / la * t * .06]); for (let j = 0; j <= steps; j++) { const k = j / steps, n = 1 - k; out.push([n * n * A[0] + 2 * n * k * r + k * k * B[0], n * n * A[1] + 2 * n * k * y + k * k * B[1]]); } out.push([B[0] + ub[0] / lb * t * .06, B[1] + ub[1] / lb * t * .06]); });
  return lathe(out.map(p => [max(0, p[0]), p[1]]), mat, seg);
}
// 2D outline from corner points [x, y, fillet]
function outline(pts) { const s = new THREE.Shape(), n = pts.length; pts.forEach(([x, y, f = 0], i) => { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], la = hypot(a[0] - x, a[1] - y), lb = hypot(b[0] - x, b[1] - y), t = min(f, la * .48, lb * .48); const A = [x + (a[0] - x) / la * t, y + (a[1] - y) / la * t], B = [x + (b[0] - x) / lb * t, y + (b[1] - y) / lb * t]; i ? s.lineTo(...A) : s.moveTo(...A); if (t) s.quadraticCurveTo(x, y, ...B); }); s.closePath(); return s; }
// drop zero-area triangles: their normals are undefined and would show as white specks
function clean(q) { if (q.index) q = q.toNonIndexed(); const p = q.attributes.position, keep = [], a = V(), b = V(), c = V(); for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); if (b.cross(c).length() > 1e-9) keep.push(i, i + 1, i + 2); } const o = new THREE.BufferGeometry(); for (const n of ['position', 'uv']) { const at = q.attributes[n], z = at.itemSize, d = new Float32Array(keep.length * z); keep.forEach((k, j) => { for (let e = 0; e < z; e++) d[j * z + e] = at.array[k * z + e]; }); o.setAttribute(n, new THREE.BufferAttribute(d, z)); } return o; }
// extrude with a soft bevel and smooth shading across it; centred on z = 0..depth
function plateGeo(shape, depth, bevel = .008, { curve = 10, steps = 3, crease = .6 } = {}) { let q = new THREE.ExtrudeGeometry(shape, { depth: max(.0005, depth - 2 * bevel), bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: steps, curveSegments: curve }); q.translate(0, 0, bevel); return toCreasedNormals(clean(q), crease); }
// wood on a block: grain runs along x, and each side gets its own picture
function woodUV(q, size = 3.4, off = 0) { const p = q.attributes.position, uv = q.attributes.uv, a = V(), b = V(), c = V(); for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c); const nx = abs(b.x), ny = abs(b.y), nz = abs(b.z); for (let j = i; j < i + 3; j++) { const x = p.getX(j), y = p.getY(j), z = p.getZ(j); nx > ny && nx > nz ? uv.setXY(j, off + z / size * .25, (y + z * .3) / size * 2) : ny > nz ? uv.setXY(j, off + x / size, off + z / size * 2) : uv.setXY(j, off + x / size, off + .31 + y / size * 2); } } return q; }
// the dark where an object meets the desk (light that cannot get in there). shape(ctx, w, h) draws white on black, in pixels of a w by h canvas
function contact(w, d, k = .55, shape, blur = .1) {
  const px = 256, W = w + blur * 6, D = d + blur * 6, s = px / max(W, D), c = canvas(Math.round(W * s), Math.round(D * s), (x, cw, ch) => { x.fillStyle = '#000'; x.fillRect(0, 0, cw, ch); x.filter = `blur(${blur * s}px)`; x.translate(cw / 2, ch / 2); x.scale(s, s); x.fillStyle = '#fff'; shape ? shape(x) : (x.beginPath(), x.ellipse(0, 0, w / 2, d / 2, 0, 0, 7), x.fill()); });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshBasicMaterial({ color: '#0b0502', alphaMap: texture(c), transparent: true, opacity: k, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); q.rotation.x = -PI / 2; q.position.y = .0015; q.userData.flat = true; return q;
}
const place = (S, g, x, z, ry, y = 0) => { shadow(g); g.traverse(o => { if (o.userData.flat) o.castShadow = o.receiveShadow = false; }); g.position.set(x, y, z); g.rotation.y = ry; S.add(g); return g; };

// ---------------------------------------------------------------- 1. reception bell
export async function bell(S, { x = 0, z = 1, ry = 0, rim = 'green', scale = 1 } = {}) {
  const K = await kit(S), g = new THREE.Group();
  g.add(turned([[0, 0], [.41, 0, .004], [.41, .014, .004], [0, .014]], K.felt, 40, 2));
  const base = turned([[.36, .012], [.452, .012, .008], [.466, .026, .01], [.462, .062, .016], [.43, .08, .012], [.375, .086, .004], [.37, .078]], K.enamel[rim] || K.enamel.green, 80); g.add(base);
  g.add(turned([[.376, .076], [.376, .094, .006], [.356, .094, .006], [.354, .05]], K.bright, 72, 3)); // thin brass bead inside the rim
  g.add(turned([[.358, .074], [.32, .07, .02], [.17, .084, .04], [.1, .14, .02], [.082, .145, .008], [.08, .3]], K.under, 48)); // dished black pan up to the hub
  g.add(turned([[.034, .13], [.034, .44], [0, .44]], K.dim, 24));
  const arm = new THREE.Mesh(new RoundedBoxGeometry(.24, .016, .05, 2, .006), K.dim), knob = new THREE.Mesh(new THREE.SphereGeometry(.026, 20, 14), K.dim); arm.position.set(.18, .165, .02); knob.position.set(.31, .165, .02); g.add(arm, knob);
  // dome: one closed skin, outside, rolled lip, inside
  const dome = new THREE.Group(), H = .485, L = .176, sk = [], prof = [[0, H], [.06, H - .001], [.12, H - .008], [.19, H - .026], [.255, H - .058], [.31, H - .102], [.35, H - .152], [.378, H - .208], [.394, H - .256], [.406, L + .02]];
  const sp = new THREE.SplineCurve(prof.map(p => new THREE.Vector2(...p))).getPoints(30).map(p => [max(0, p.x), p.y]); sk.push(...sp);
  const br = .0155, bx = .4185, by = L; for (let i = 0; i <= 10; i++) { const a = lerp(2.35, -2.5, i / 10); sk.push([bx + cos(a) * br, by + sin(a) * br]); } for (let i = sp.length - 3; i >= 0; i -= 3) sk.push([max(0, sp[i][0] - .012), sp[i][1] - .012]);
  const skin = lathe(sk.reverse().map(p => [p[0], p[1] - H]), K.polished, 96); dome.add(skin);
  dome.add(turned([[.1, -.004], [.1, .012, .006], [.07, .02, .006], [.066, .026], [0, .026]], K.satin, 40, 3)); dome.position.y = H; g.add(dome);
  const nut = new THREE.Mesh(new THREE.CylinderGeometry(.052, .054, .026, 6), K.dim); nut.position.y = .034; dome.add(nut);
  const plunger = new THREE.Group(); plunger.add(turned([[.02, -.06], [.02, .062], [.03, .066, .004], [.058, .07, .008], [.066, .082, .01], [.064, .1, .016], [.045, .117, .02], [0, .122]], K.polished, 40, 3)); plunger.position.y = H + .04; g.add(plunger);
  g.add(contact(.91, .91, .62, null, .055)); place(S, g, x, z, ry); g.scale.setScalar(scale);
  const api = {
    group: g, height: .647 * scale, top: V(0, .647 * scale, 0),
    press(k) { plunger.position.y = H + .04 - .046 * clamp(k); return api; },
    ringing(s) { if (s <= 0) { dome.rotation.set(0, 0, 0); dome.position.set(0, H, 0); return api; } const a = exp(-2.6 * s), b = exp(-7 * s); dome.rotation.x = .022 * a * sin(s * 41) + .012 * b * sin(s * 173); dome.rotation.z = .028 * a * sin(s * 47 + .6 * (1 - a)); dome.position.y = H - .006 * b * cos(s * 90); return api; },
    demo(k) { const t = k * 4, h = [.7, 1.15]; let p = 0; h.forEach(a => p = max(p, seg(t, a - .12, .12, ease.in) - seg(t, a + .03, .22, ease.out))); api.press(p); api.ringing(t < h[1] ? t - h[0] : t - h[1]); },
  }; return api.press(0);
}

// ---------------------------------------------------------------- 2. nameplate
// slotted screw head, face toward +z, slot along x at angle 0
function slotted(K, r = .046, mat) {
  const g = new THREE.Group(), m = mat || K.polished, gap = r * .17, a0 = Math.asin(gap / r), sh = new THREE.Shape(); sh.absarc(0, 0, r, a0, PI - a0, false); sh.closePath();
  const q = plateGeo(sh, r * .5, r * .13, { curve: 16, steps: 3, crease: .9 }); for (const f of [0, PI]) { const h = new THREE.Mesh(q, m); h.rotation.z = f; g.add(h); }
  const floor = new THREE.Mesh(new THREE.CircleGeometry(r * .96, 24), K.under); floor.position.z = r * .12; g.add(floor); return g;
}
export async function plate(S, { x = 0, z = 1, ry = 0, text = 'WILL CONTACT', width = 2.1, border = true, size, scale = 1 } = {}) {
  const K = await kit(S), g = new THREE.Group(), W = width, H = .5, T = .036, lean = .23, y0 = .06, z0 = .15, sx = W / 2 - .115;
  // walnut block, cut so the plate stands in a groove against a back rest
  const at = (y, d) => [-(z0 - y * sin(lean) + d * cos(lean)), y0 + y * cos(lean) + d * sin(lean)]; // side view: [-z, y]
  const lip = at(.045, .004), foot = at(-.002, .004), heel = at(-.002, -T - .001), head = at(.4, -T - .001);
  const cut = outline([[-.31, .006, .012], [-.31, .075, .03], [lip[0], lip[1] - .002, .012], [foot[0], foot[1]], [heel[0], heel[1]], [head[0], head[1], .014], [head[0] + .07, head[1] + .008, .03], [.3, .13, .05], [.3, .006, .012]]);
  const len = W + .16, bg = plateGeo(cut, len, .012, { curve: 5, steps: 4 }); bg.translate(0, 0, -len / 2); bg.rotateY(PI / 2); const block = new THREE.Mesh(woodUV(bg, 2.6, .37), K.walnut); g.add(block);
  const pad = new THREE.Mesh(new THREE.BoxGeometry(len - .1, .008, .54), K.felt); pad.position.y = .004; g.add(pad);
  // engraving: one height picture gives the normals, a slightly thinner copy of the letters gets the paint, so a bright cut edge shows around it
  const cw = 4096, ch = Math.round(cw * H / W), u = cw / W; const probe = canvas(8, 8, () => {}).getContext('2d'); let fs = (size || .25) * u; const setFont = x => { x.font = F(700, fs); x.letterSpacing = fs * .085 + 'px'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; };
  setFont(probe); const room = (2 * sx - .3) * u, tw = probe.measureText(text).width; if (tw > room) fs *= room / tw;
  const letters = (x, grow) => { setFont(x); x.lineJoin = 'round'; x.fillText(text, cw / 2 + fs * .04, ch / 2 + fs * .355); if (grow) { x.lineWidth = abs(grow); x.strokeText(text, cw / 2 + fs * .04, ch / 2 + fs * .355); } };
  const frame = (x, lw) => { if (!border) return; const e = .038 * u, r = .02 * u; x.lineWidth = lw; x.beginPath(); x.roundRect(e, e, cw - 2 * e, ch - 2 * e, r); x.stroke(); };
  const only = canvas(cw, ch, x => { x.filter = `blur(${.0028 * u}px)`; x.fillStyle = x.strokeStyle = '#000'; letters(x); x.filter = 'none'; const im = x.getImageData(0, 0, cw, ch), d = im.data; for (let i = 3; i < d.length; i += 4) d[i] = clamp((d[i] / 255 - .8) / .14) * 255; x.putImageData(im, 0, 0); frame(x, .0045 * u); });
  const brushed = (x, a) => { x.globalAlpha = a; for (let i = 0; i < cw; i += 1024) x.drawImage(K.brush.image, i, 0, 1024, ch); x.globalAlpha = 1; };
  const height = canvas(cw, ch, x => { x.fillStyle = '#d0d0d0'; x.fillRect(0, 0, cw, ch); brushed(x, .055); x.filter = `blur(${.0022 * u}px)`; x.fillStyle = x.strokeStyle = '#181818'; letters(x, .001 * u); frame(x, .009 * u); for (const s of [-1, 1]) { x.lineWidth = .008 * u; x.beginPath(); x.arc(cw / 2 + s * sx * u, ch / 2, .052 * u, 0, 7); x.stroke(); } x.filter = 'none'; });
  const color = canvas(cw, ch, x => { x.fillStyle = '#d6a252'; x.fillRect(0, 0, cw, ch); x.globalCompositeOperation = 'multiply'; brushed(x, .16); x.filter = `blur(${.03 * u}px)`; x.strokeStyle = 'rgba(92,58,20,.55)'; x.lineWidth = .035 * u; x.strokeRect(0, 0, cw, ch); x.fillStyle = 'rgba(92,58,20,.5)'; for (const s of [-1, 1]) { x.beginPath(); x.arc(cw / 2 + s * sx * u, ch / 2, .062 * u, 0, 7); x.fill(); } x.filter = `blur(${.004 * u}px)`; x.fillStyle = x.strokeStyle = 'rgba(70,42,14,.3)'; letters(x, .002 * u); x.filter = 'none'; x.globalCompositeOperation = 'source-over'; const ink = canvas(cw, ch, y => { y.drawImage(only, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#0f1914'; y.fillRect(0, 0, cw, ch); }); x.drawImage(ink, 0, 0); });
  const mr = canvas(cw / 2, ch / 2 | 0, (x, w, h) => { x.fillStyle = 'rgb(0,92,255)'; x.fillRect(0, 0, w, h); const sm = canvas(w, h, y => { y.drawImage(K.smudge.image, 0, 0, w, h * 2); y.globalCompositeOperation = 'multiply'; y.fillStyle = 'rgb(0,255,0)'; y.fillRect(0, 0, w, h); }); x.globalCompositeOperation = 'lighter'; x.globalAlpha = .3; x.drawImage(sm, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; const p = canvas(w, h, y => { y.drawImage(only, 0, 0, w, h); y.globalCompositeOperation = 'source-in'; y.fillStyle = 'rgb(0,120,0)'; y.fillRect(0, 0, w, h); }); x.drawImage(p, 0, 0); });
  const mrT = texture(mr), mat = K.metal({ map: texture(color, true), normalMap: texture(normalMap(height, 3.2)), roughnessMap: mrT, metalnessMap: mrT, roughness: 1 }, 4.4), G = { value: -9 }, Gi = { value: 0 };
  mat.onBeforeCompile = q => { q.uniforms.uG = G; q.uniforms.uGi = Gi; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP0;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP0 = position;');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP0; uniform float uG, uGi;').replace('#include <opaque_fragment>', `{ vec3 dn = normal - nonPerturbedNormal; float e = vP0.x * .93 + (vP0.y - .25) * .36 - uG + dn.x * 1.1 + dn.y * .3; outgoingLight += diffuseColor.rgb * uGi * (exp(-e * e / .018) + .22 * exp(-e * e / .16)) * (metalnessFactor * .95 + .05); }\n#include <opaque_fragment>`); };
  const P = new THREE.Group(); P.position.set(0, y0, z0); P.rotation.x = -lean; const pg = plateGeo(rrect(W, H, .028), T, .007, { curve: 6, steps: 3 }); pg.translate(0, H / 2, -T); const pp = pg.attributes.position, uv = pg.attributes.uv; for (let i = 0; i < pp.count; i++) uv.setXY(i, pp.getX(i) / W + .5, pp.getY(i) / H); P.add(new THREE.Mesh(pg, mat)); g.add(P);
  const screws = [-1, 1].map((s, i) => { const q = slotted(K); q.position.set(s * sx, H / 2, 0); P.add(q); q.userData.a = [.62, -.38][i]; return q; });
  g.add(contact(len, .62, .6, null, .05)); g.children[g.children.length - 1].material.alphaMap = contact(len, .62, 1, c => c.fillRect(-len / 2, -.31, len, .62), .05).material.alphaMap;
  place(S, g, x, z, ry); g.scale.setScalar(scale); g.updateMatrixWorld(true);
  const api = {
    group: g, plate: P, screws: screws.map(q => ({ pos: q.localToWorld(V(0, 0, .02)).toArray(), normal: V(0, 0, 1).transformDirection(P.matrixWorld).toArray() })),
    screw(k, i) { k = clamp(k); screws.forEach((q, j) => { if (i !== undefined && i !== j) return; q.rotation.z = q.userData.a + (1 - k) * PI * 3; q.position.z = -.012 + (1 - k) * .06; }); return api; },
    glint(k) { k = clamp(k); G.value = lerp(-W / 2 - .45, W / 2 + .45, k); Gi.value = 1.15 * sin(PI * k) ** .5; return api; },
    demo(k) { api.screw(ease.soft(clamp(k / .5))); api.glint(clamp((k - .5) / .45)); },
  }; return api.screw(1).glint(0);
}

// ---------------------------------------------------------------- 3. clock
export async function clock(S, { mount = 'desk', x = 0, z, y = 3.3, ry = 0, dial = 'numerals', second = 'red', case: shell = 'black', scale = 1 } = {}) {
  const K = await kit(S), g = new THREE.Group(), c = new THREE.Group(), wallMount = mount === 'wall', D = wallMount ? 0 : .12; c.name = 'clock';
  const spun = (pts, mat, seg = 96, st = 4) => { const q = turned(pts, mat, seg, st); q.rotation.x = PI / 2; return q; }; // profile is [radius, distance from the back]
  c.add(spun([[0, .0], [1.06, 0, .03], [1.08, .06 + D, .03], [1.08, .13 + D]], K.enamel[shell] || K.enamel.black, 72, 3));
  c.add(spun([[1.05, .11 + D], [1.17, .11 + D, .02], [1.2, .15 + D, .03], [1.2, .21 + D, .05], [1.145, .285 + D, .05], [1.075, .295 + D, .016], [1.06, .262 + D, .008], [1.03, .256 + D, .01], [1.005, .17 + D]], K.polished, 112, 4));
  // printed face
  const R = 1.03, px = 2048, u = px / 2 / R; const art = canvas(px, px, q => { q.translate(px / 2, px / 2); q.fillStyle = '#ece1c8'; q.fillRect(-px, -px, 2 * px, 2 * px); for (let i = 0; i < 2600; i++) { q.fillStyle = `rgba(110,78,40,${.03 + .07 * rand(i)})`; const a = rand(i + .3) * 7, d = sqrt(rand(i + .7)) * R * u; q.beginPath(); q.arc(cos(a) * d, sin(a) * d, .6 + 1.5 * rand(i + .5), 0, 7); q.fill(); }
    const age = q.createRadialGradient(0, 0, .5 * u, 0, 0, R * u); age.addColorStop(0, 'rgba(120,84,40,0)'); age.addColorStop(.82, 'rgba(120,84,40,.09)'); age.addColorStop(.93, 'rgba(70,44,18,.2)'); age.addColorStop(1, 'rgba(30,18,8,.72)'); q.fillStyle = age; q.fillRect(-px, -px, 2 * px, 2 * px);
    q.fillStyle = q.strokeStyle = '#141b17'; for (let i = 0; i < 60; i++) { q.save(); q.rotate(i * PI / 30); const big = i % 5 === 0; if (dial === 'batons' && big) { const w = (i % 15 ? .05 : .075) * u; q.fillRect(-w / 2, -.93 * u, w, (i % 15 ? .2 : .26) * u); } else { const w = (big ? .022 : .009) * u; q.fillRect(-w / 2, -.93 * u, w, (big ? .062 : .045) * u); } q.restore(); }
    if (dial !== 'batons') { q.lineWidth = .005 * u; q.beginPath(); q.arc(0, 0, .932 * u, 0, 7); q.stroke(); q.font = F(700, .25 * u); q.textAlign = 'center'; q.textBaseline = 'alphabetic'; q.letterSpacing = -.012 * u + 'px'; for (let i = 1; i <= 12; i++) { const a = i * PI / 6; q.fillText(i, sin(a) * .735 * u - .006 * u, -cos(a) * .735 * u + .25 * .355 * u); } } });
  const face = new THREE.Mesh(new THREE.CircleGeometry(R, 72), K.std({ map: texture(art, true), roughness: .78 }, 3.2)); face.position.z = .172 + D; c.add(face); const f0 = .172 + D;
  // hands: real blades over the face, each with a soft shade under it
  const blade = (L, T, w0, w1, r) => outline([[-w0 * .42, -T, w0 * .2], [w0 * .42, -T, w0 * .2], [w0 / 2, 0], [w1 / 2, L, w1 * .3], [-w1 / 2, L, w1 * .3], [-w0 / 2, 0]]);
  const hand = (shape, depth, mat, h, op) => { const q = new THREE.Group(), b = new THREE.Mesh(plateGeo(shape, depth, depth * .3, { curve: 6, steps: 2 }), mat); b.position.z = h; q.add(b); const N = 512, k = N / 2.4, cv = canvas(N, N, v => { v.fillStyle = '#000'; v.fillRect(0, 0, N, N); v.filter = 'blur(6px)'; v.translate(N / 2, N / 2); v.scale(k, -k); v.fillStyle = '#fff'; v.beginPath(); shape.getPoints(6).forEach((e, i) => i ? v.lineTo(e.x, e.y) : v.moveTo(e.x, e.y)); v.fill(); }); const sh = new THREE.Group(), pl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshBasicMaterial({ color: '#1a0e05', alphaMap: texture(cv), transparent: true, opacity: op, depthWrite: false })); pl.userData.flat = true; sh.add(pl); sh.position.set(h * .35, -h * .7, .003 + h * .02); return { q, sh, set(a) { q.rotation.z = sh.rotation.z = -a; } }; };
  const hh = hand(blade(.53, .15, .096, .062), .016, K.black, .03, .5), mh = hand(blade(.86, .17, .07, .038), .014, K.black, .055, .42), hands = [hh, mh]; let sh = null;
  if (second) { const o = outline([[-.012, -.24, .004], [.012, -.24, .004], [.0075, .9, .003], [-.0075, .9, .003]]); sh = hand(o, .008, second === 'brass' ? K.satin : K.enamel.red, .08, .3); const w = new THREE.Mesh(new THREE.CylinderGeometry(.036, .036, .012, 32), second === 'brass' ? K.satin : K.enamel.red); w.rotation.x = PI / 2; w.position.set(0, -.2, .086); sh.q.add(w); hands.push(sh); }
  for (const h of hands) { h.q.position.z = h.sh.position.z += f0; h.q.position.z = f0; c.add(h.sh, h.q); }
  const cap = spun([[.05, 0], [.05, .092, .012], [0, .1]], K.polished, 40); cap.position.z = f0; c.add(cap);
  const dome = []; for (let i = 0; i <= 14; i++) { const a = i / 14; dome.push([1.062 * sin(a * .32) / sin(.32), .262 + D + .165 * (cos(a * .32) - cos(.32)) / (1 - cos(.32))]); } const glass = lathe(dome.reverse(), K.glass, 64); glass.rotation.x = PI / 2; glass.renderOrder = 5; c.add(glass);
  if (wallMount) { const q = contact(2.2, 2.2, .7, null, .11); q.rotation.x = 0; q.position.set(.02, -.05, .004); c.add(q); c.position.set(0, 0, 0); }
  else { const bw = .8, bh = .25, yc = 1.29, a = Math.acos((yc - bh) / 1.203), s = new THREE.Shape(); s.moveTo(-bw + .03, 0); s.lineTo(bw - .03, 0); s.quadraticCurveTo(bw, 0, bw, .03); s.lineTo(bw, bh - .05); s.quadraticCurveTo(bw, bh, bw - .05, bh); s.absarc(0, yc, 1.203, -PI / 2 + a, -PI / 2 - a, true); s.lineTo(-bw + .05, bh); s.quadraticCurveTo(-bw, bh, -bw, bh - .05); s.lineTo(-bw, .03); s.quadraticCurveTo(-bw, 0, -bw + .03, 0);
    const q = woodUV(plateGeo(s, .52, .016, { curve: 14, steps: 4 }), 2.8, .12); q.translate(0, .006, -.26); g.add(new THREE.Mesh(q, K.walnut)); const pad = new THREE.Mesh(new THREE.BoxGeometry(1.5, .01, .44), K.felt); pad.position.y = .005; g.add(pad); c.position.set(0, yc + .006, -.21); const sd = contact(1.6, .54, .6, v => v.fillRect(-.8, -.27, 1.6, .54), .05); g.add(sd); }
  g.add(c); place(S, g, x, z ?? (wallMount ? -4.6 : 1), ry, wallMount ? y : 0); glass.castShadow = glass.receiveShadow = false; g.scale.setScalar(scale);
  const api = {
    group: g, center: [x, wallMount ? y : 1.296 * scale, (z ?? (wallMount ? -4.6 : 1)) + .2 * scale],
    // time(9, 12, 30.5): exact and smooth. With { tick: true } the second hand steps once a second with a tiny rebound, landing within .1 s
    time(h, m = 0, s = 0, { tick = false } = {}) { const T = h * 3600 + m * 60 + s; if (sh) { const f = T - Math.floor(T); sh.set((tick ? Math.floor(T) - exp(-30 * f) * cos(f * 58) : T) % 60 * PI / 30); } mh.set(T % 3600 / 3600 * 2 * PI); hh.set(T % 43200 / 43200 * 2 * PI); return api; },
    // jump(k, 9, 12, 30, 1): the clock sprints from 9:12:30 to one hour later (or any `hours`, minus goes back). The minute hand races round, then overruns by a hair and settles. k 0..1, about 1.2 s feels right
    jump(k, h, m = 0, s = 0, hours = 1) { k = clamp(k); const q = clamp(k / .8), e = q < .5 ? 4 * q ** 3 : 1 - (-2 * q + 2) ** 3 / 2, over = k > .8 ? 45 * Math.sign(hours) * sin((k - .8) / .2 * PI) * exp(-3 * (k - .8) / .2) : 0; api.time(h, m, s); const T = h * 3600 + m * 60 + s + hours * 3600 * e + over; mh.set((T % 3600 + 3600) % 3600 / 3600 * 2 * PI); hh.set((T % 43200 + 43200) % 43200 / 43200 * 2 * PI); return api; },
    demo(k) { k < .45 ? api.time(9, 11, 57.5 + k * 4, { tick: true }) : api.jump((k - .5) / .35, 9, 11, 59); },
  }; return api.time(9, 12, 0);
}

// ---------------------------------------------------------------- 6. switchboard
// a cord of fixed thickness whose points are given again on every update; the weave stays fixed to the far end
function cordMesh(mat, r, N = 84, M = 12, period = .113) {
  const n = (N + 1) * (M + 1), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = []; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); q.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); q.setIndex(idx); const m = new THREE.Mesh(q, mat); m.frustumCulled = false; const T = V(), U = V(1, 0, 0), B = V(), A = V();
  m.userData.set = pts => { U.set(1, 0, 0); let s = 0; for (let i = N; i >= 0; i--) { T.copy(pts[max(0, i - 1)]).sub(pts[min(N, i + 1)]); if (T.lengthSq() < 1e-12) T.set(0, -1, 0); T.normalize(); U.addScaledVector(T, -U.dot(T)); if (U.lengthSq() < 1e-6) U.set(0, 0, 1).addScaledVector(T, -T.z); U.normalize(); B.crossVectors(T, U); if (i < N) s += pts[i].distanceTo(pts[i + 1]); for (let j = 0; j <= M; j++) { const a = j / M * 2 * PI, o = i * (M + 1) + j; A.copy(U).multiplyScalar(cos(a)).addScaledVector(B, sin(a)); A.toArray(nor, o * 3); pos[o * 3] = pts[i].x + A.x * r; pos[o * 3 + 1] = pts[i].y + A.y * r; pos[o * 3 + 2] = pts[i].z + A.z * r; uv[o * 2] = j / M; uv[o * 2 + 1] = s / period; } } for (const a of ['position', 'normal', 'uv']) q.attributes[a].needsUpdate = true; };
  return m;
}
// points at equal steps along a hanging cord of length L from A up or down to B
function catenary(A, B, L, N) {
  const dx = B.x - A.x, dz = B.z - A.z, h = max(.02, hypot(dx, dz)), v = B.y - A.y, d = hypot(h, v); L = max(L, d * 1.0005); const q = sqrt(L * L - v * v) / h; let e = q < 3 ? sqrt(6 * (q - 1)) : Math.log(2 * q) + Math.log(Math.log(2 * q)); for (let i = 0; i < 12; i++) { const f = Math.sinh(e) - q * e; e -= f / (Math.cosh(e) - q); } e = max(e, 1e-3);
  const a = h / (2 * e), x0 = h / 2 - a * Math.atanh(v / L), s0 = Math.sinh(-x0 / a), y0 = a * Math.cosh(x0 / a), out = []; for (let i = 0; i <= N; i++) { const x = x0 + a * Math.asinh(L * i / N / a + s0), k = clamp(x / h); out.push(V(A.x + dx * k, A.y + a * Math.cosh((x - x0) / a) - y0, A.z + dz * k)); } return out;
}
// smooth maximum: the cord comes to rest on a surface instead of passing through it
const rest = (y, floor, e = .03) => .5 * (y + floor + sqrt((y - floor) ** 2 + e * e));
export async function cords(S, { x = 0, z = 0, ry = 0, panel = 'black', to = [1, 4], labels, scale = 1 } = {}) {
  const K = await kit(S), g = new THREE.Group(), PW = 3.24, top = .2, PH = 1.86, zf = -.12, cols = 6, step = .5, rows = [1.62, .86];
  const wood = (w, h, d, X, Y, Z, off, r = .03) => { let q = new RoundedBoxGeometry(w, h, d, 3, r); if (h > w && h > d) { q.rotateZ(PI / 2); woodUV(q, 2.8, off); q.rotateZ(-PI / 2); } else woodUV(q, 2.8, off); const m = new THREE.Mesh(q, K.walnut); m.position.set(X, Y, Z); g.add(m); return m; };
  wood(PW + .34, top - .012, 1.32, 0, .012 + (top - .012) / 2, .1, .2, .035); for (const s of [-1, 1]) wood(.17, PH + .06, .42, s * (PW / 2 + .085), top + PH / 2 + .02, zf - .13, .4 + s * .2); wood(PW + .42, .13, .5, 0, top + PH + .085, zf - .12, .7, .04);
  const pad = new THREE.Mesh(new THREE.BoxGeometry(PW + .2, .014, 1.2), K.felt); pad.position.set(0, .007, .1); g.add(pad);
  // panel with printed numbers next to nothing else
  const at = i => [(i % cols - (cols - 1) / 2) * step, rows[i / cols | 0]], N = cols * rows.length;
  const face = new THREE.Mesh(new RoundedBoxGeometry(PW, PH + .02, .3, 2, .015), panel === 'walnut' ? K.walnut : K.std({ color: '#1c201e', roughness: .9, roughnessMap: K.smudge }, 4)); if (panel === 'walnut') { face.geometry = woodUV(face.geometry, 2.8, .55); } face.position.set(0, top + PH / 2, zf - .15); g.add(face);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const q = slotted(K, .034, K.dim); q.position.set(sx * (PW / 2 - .09), top + PH / 2 + sy * (PH / 2 - .09), zf - .006); q.rotation.z = rand(sx * 3 + sy + 9) * 3; g.add(q); }
  // sockets
  const inst = (q, mat) => { const m = new THREE.InstancedMesh(q, mat, N), M4 = new THREE.Matrix4(); for (let i = 0; i < N; i++) m.setMatrixAt(i, M4.makeRotationX(PI / 2).setPosition(at(i)[0], at(i)[1], zf)); m.userData.inst = true; g.add(m); return m; };
  inst(turned([[.1, 0], [.099, .013, .005], [.082, .017], [.081, .036, .01], [.05, .04, .008], [.044, .028]], K.polished, 26, 1).geometry, K.polished);
  const hole = inst(new THREE.CircleGeometry(.0445, 24).rotateX(-PI / 2), K.under); hole.position.z = .003;
  inst(turned([[.066, 0], [.065, .02, .006], [.05, .03], [.044, .02]], K.dim, 20, 1).geometry, K.dim).position.y = .235;
  const lens = turned([[.047, .006], [.047, .026, .012], [.03, .052, .02], [0, .058]], null, 18, 2).geometry, grad = texture(canvas(4, 128, (q, w, h) => { const f = q.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#ffffff'); f.addColorStop(.45, '#ffcf8c'); f.addColorStop(1, '#a34f14'); q.fillStyle = f; q.fillRect(0, 0, w, h); }), true);
  const halo = texture(canvas(128, 128, q => { const f = q.createRadialGradient(64, 64, 8, 64, 64, 63); f.addColorStop(0, '#fff'); f.addColorStop(.25, '#777'); f.addColorStop(.55, '#222'); f.addColorStop(1, '#000'); q.fillStyle = f; q.fillRect(0, 0, 128, 128); }), true);
  const lamps = Array.from({ length: N }, (_, i) => { const m = K.std({ color: '#5a3a1c', roughness: .22, emissive: '#ffb45a', emissiveMap: grad, emissiveIntensity: 0 }, 1.8), q = new THREE.Mesh(lens, m); q.rotation.x = PI / 2; q.position.set(at(i)[0], at(i)[1] + .235, zf); g.add(q); const sp = new THREE.Mesh(new THREE.PlaneGeometry(.62, .62), new THREE.MeshBasicMaterial({ map: halo, color: '#000', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); sp.position.set(at(i)[0], at(i)[1] + .235, zf + .004); sp.userData.flat = true; sp.visible = false; g.add(sp); return { m, sp }; });
  // designation strips: a brass holder with a paper card, a number (or your own words) under each socket
  rows.forEach((y, j) => { const w = cols * step - .06, h = .15, Y = y - .245; const fr = new THREE.Shape(rrect(w + .05, h + .05, .02).getPoints(5)); fr.holes.push(new THREE.Path(rrect(w - .006, h - .006, .008).getPoints(4).reverse())); const f = new THREE.Mesh(plateGeo(fr, .024, .006, { steps: 2, curve: 3 }), K.satin); f.position.set(0, Y, zf); g.add(f);
    const u = 2880 / w, c = canvas(2880, Math.round(h * u), (q, W, H) => { q.fillStyle = '#e4d6b8'; q.fillRect(0, 0, W, H); q.strokeStyle = 'rgba(60,40,20,.35)'; q.lineWidth = 3; q.fillStyle = '#1b211c'; q.textAlign = 'center'; for (let i = 0; i < cols; i++) { const t = String((labels && labels[j * cols + i]) ?? j * cols + i + 1), X = W / 2 + (i - (cols - 1) / 2) * step * u; let z = .085 * u; q.font = F(700, z); const tw = q.measureText(t).width, mw = step * u * .84; if (tw > mw) { z *= mw / tw; q.font = F(700, z); } q.fillText(t, X, H / 2 + z * .355); if (i) { q.beginPath(); q.moveTo(X - step * u / 2, 0); q.lineTo(X - step * u / 2, H); q.stroke(); } } const e = q.createLinearGradient(0, 0, 0, H); e.addColorStop(0, 'rgba(40,24,8,.45)'); e.addColorStop(.2, 'rgba(40,24,8,0)'); q.fillStyle = e; q.fillRect(0, 0, W, H); });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), K.std({ map: texture(c, true), roughness: .85 }, 2.6)); p.position.set(0, Y, zf + .006); g.add(p); });
  // cords
  const weave = canvas(256, 256, q => { q.fillStyle = '#1d4634'; q.fillRect(0, 0, 256, 256); const n = 8, s = 256 / n; for (let i = -n; i < 2 * n; i++) for (const d of [1, -1]) { q.strokeStyle = d > 0 ? (i % 8 ? '#2b5f47' : '#8f8a62') : '#1a402f'; q.lineWidth = s * .5; for (let j = 0; j < n; j++) { if ((j + (d > 0 ? 0 : 1)) % 2) continue; q.beginPath(); q.moveTo((i + d * j) * s, j * s); q.lineTo((i + d * (j + 1.25)) * s, (j + 1.25) * s); q.stroke(); } } });
  const bump = canvas(256, 256, q => { const n = 8, s = 256 / n; q.fillStyle = '#303030'; q.fillRect(0, 0, 256, 256); q.filter = 'blur(2px)'; for (let i = -n; i < 2 * n; i++) for (const d of [1, -1]) { q.strokeStyle = d > 0 ? '#fff' : '#a0a0a0'; q.lineWidth = s * .5; for (let j = 0; j < n; j++) { if ((j + (d > 0 ? 0 : 1)) % 2) continue; q.beginPath(); q.moveTo((i + d * j) * s, j * s); q.lineTo((i + d * (j + 1.25)) * s, (j + 1.25) * s); q.stroke(); } } });
  const cloth = K.std({ map: texture(weave, true, [2, 1]), bumpMap: texture(bump, false, [2, 1]), bumpScale: .8, roughness: .85 }, 2.6), P = 84, cr = .036;
  const start = [-.24, .24].map(X => V(X, top, .56));
  const plugs = start.map((o, i) => { const q = new THREE.Group(); // tail at y = 0, tip toward +y
    q.add(turned([[0, -.1], [.04, -.1, .008], [.046, -.02], [.046, .01]], K.under, 28, 2)); q.add(turned([[.03, 0], [.058, 0, .012], [.06, .06, .006], [.055, .075, .006], ...[0, 1, 2, 3, 4, 5].flatMap(k => [[.055, .1 + k * .036], [.0595, .106 + k * .036], [.0595, .118 + k * .036], [.055, .124 + k * .036]]), [.055, .33, .006], [.062, .345, .006], [.062, .4, .012], [.04, .425, .006], [.036, .43]], K.satin, 32, 2)); q.add(turned([[.034, .42], [.034, .6], [.034, .602]], K.polished, 24, 1)); q.add(turned([[.0335, .6], [.0335, .625]], K.black, 24, 1)); q.add(turned([[.034, .624], [.034, .652, .004], [.022, .664, .006], [.022, .674, .005], [.033, .694, .014], [.024, .726, .014], [0, .736]], K.polished, 32, 3));
    const gr = turned([[.128, top], [.126, top + .012, .006], [.112, top + .015], [.106, top + .038, .02], [.07, top + .04, .02], [.066, top - .02]], K.satin, 36, 3); gr.position.set(o.x, 0, o.z); const dk = new THREE.Mesh(new THREE.CircleGeometry(.068, 28), K.under); dk.rotation.x = -PI / 2; dk.position.set(o.x, top + .002, o.z); const cord = cordMesh(cloth, cr, P); g.add(q, gr, dk, cord); return { q, cord }; });
  const lampsAt = at, seat = .425, zin = zf + .036, dirIn = V(0, 0, -1), Q = new THREE.Quaternion(), d = V();
  g.add(contact(PW + .34, 1.32, .62, c => c.fillRect(-PW / 2 - .17, -.66, PW + .34, 1.32), .07)); g.children[g.children.length - 1].position.z = .1; place(S, g, x, z, ry); plugs.forEach(p => p.q.traverse(o => { if (o.isMesh) o.castShadow = true; })); g.scale.setScalar(scale); g.updateMatrixWorld(true);
  const api = {
    group: g, sockets: Array.from({ length: N }, (_, i) => g.localToWorld(V(at(i)[0], at(i)[1], zf + .04)).toArray()), lamps: Array.from({ length: N }, (_, i) => g.localToWorld(V(at(i)[0], at(i)[1] + .235, zf + .05)).toArray()),
    // k: 0 standing in the shelf .. .78 in front of the socket .. 1 home. sway (radians) swings a loose cord sideways if you want life in it
    plug(i, k, socket = to[i], sway = 0) { k = clamp(k); const { q, cord } = plugs[i], [sx, sy] = at(socket), A = start[i], F0 = V(sx, sy, zin + seat), W = V(sx, sy, zin + seat + .42), u = ease.soft(clamp(k / .78)), v = clamp((k - .78) / .22), T0 = V(A.x, top + .015, A.z);
      const c1 = V(A.x, top + .75, A.z + .1), c2 = V(lerp(A.x, sx, .8), sy + .02, W.z + .42), n = 1 - u, tail = V().addScaledVector(T0, n ** 3).addScaledVector(c1, 3 * n * n * u).addScaledVector(c2, 3 * n * u * u).addScaledVector(W, u ** 3); const push = v < .72 ? .86 * ease.soft(v / .72) : .86 + .14 * ease.out((v - .72) / .28); if (v > 0) tail.lerpVectors(W, F0, push);
      const w = ease.soft(clamp((u - .22) / .62)), side = (sx - A.x) * .35 * sin(PI * clamp(u)) * (1 - w); d.set(side, cos(w * PI / 2), -sin(w * PI / 2)).normalize(); q.position.copy(tail); q.quaternion.copy(Q.setFromUnitVectors(UP, d)); const end = tail.clone().addScaledVector(d, -.085), H = V(A.x, top - .02, A.z), dist = H.distanceTo(end); cord.visible = dist > .16; if (!cord.visible) return api;
      const slack = .028 * ease.soft(clamp(dist / 1.2)), L = dist * (1 + slack) + .01, pts = catenary(H, end, L, P), back = d.clone().negate(), stiff = min(.8, L * .5), foot = min(.42, L * .28); pts.forEach((p, j) => { const sB = L * (1 - j / P), sA = L * j / P, b = ease.soft(clamp((1 - sB / stiff) * 1.12)), a = ease.soft(clamp(1 - sA / foot)); if (b > 0) p.lerp(V().copy(end).addScaledVector(back, sB), b * .92 + .08 * (sB < 1e-6)); if (a > 0) p.lerp(V(H.x, H.y + sA, H.z), a * .9 + .1 * (sA < 1e-6)); p.x += sway * sin(PI * j / P) * L * .5; if (sA > .2) p.y = rest(p.y, top + cr, .02); }); cord.userData.set(pts); return api; },
    lit(i, k) { const { m, sp } = lamps[i]; k = clamp(k); m.emissiveIntensity = 1.5 * k; sp.visible = k > 0; sp.material.color.set('#ff9a3c').multiplyScalar(.16 * k); return api; },
    demo(k) { api.lit(to[0], seg(k, .03, .02)); api.plug(0, seg(k, .08, .4, ease.linear)); api.lit(to[1], seg(k, .5, .02)); api.plug(1, seg(k, .52, .4, ease.linear)); },
  }; api.plug(0, 0).plug(1, 0); return api;
}

// ---------------------------------------------------------------- 4. keys
export async function keys(S, { x = 0, z = 1, ry = 0, text = 'FRONT\nDOOR', tag = 'leather', scale = 1 } = {}) {
  const K = await kit(S), g = new THREE.Group(), rig = new THREE.Group(), RR = .2, wire = .0125; g.add(rig);
  // every item is built with its hole at the origin, reaching along +x, flat side up (+y)
  const flat = q => q.rotateX(-PI / 2), X0 = -.1, XW = .8, YW = .4, cw = 1536, u = cw / XW;
  const relief = draw => texture(normalMap(canvas(cw, Math.round(YW * u), (q, w, h) => { q.fillStyle = '#c0c0c0'; q.fillRect(0, 0, w, h); q.globalAlpha = .05; q.drawImage(K.brush.image, 0, 0, w, h); q.globalAlpha = 1; q.filter = 'blur(2.5px)'; q.translate(-X0 * u, h / 2); q.fillStyle = q.strokeStyle = '#303030'; draw(q); }), 2.6));
  const mapped = q => { const p = q.attributes.position, uv = q.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - X0) / XW, p.getY(i) / YW + .5); return q; };
  const ringHole = (s, r, cx = 0) => { const h = new THREE.Path(); h.absarc(cx, 0, r, 0, 2 * PI, true); s.holes.push(h); return s; };
  // toothed edge: V cuts with small flats, from the tip back to the shoulder
  const cuts = (s, y0, xs, ds, sg = 1) => xs.forEach((c, i) => { const y = sg * (y0 - ds[i]), w = ds[i] * .85 + .005; s.lineTo(c + sg * w, sg * y0); s.lineTo(c + sg * .005, y); s.lineTo(c - sg * .005, y); s.lineTo(c - sg * w, sg * y0); });
  const items = [];
  { // front door key, cut brass
    const s = new THREE.Shape(), cx = .092, r = .135, a = Math.asin(.062 / r); s.absarc(cx, 0, r, a, 2 * PI - a, false); s.lineTo(.25, -.062); s.lineTo(.255, -.043); s.lineTo(.6, -.043); s.lineTo(.642, -.014); s.lineTo(.642, .002); s.lineTo(.614, .03); cuts(s, .043, [.57, .507, .444, .381, .318], [.03, .014, .034, .021, .011]); s.lineTo(.255, .043); s.lineTo(.25, .062); s.closePath(); ringHole(s, .036);
    const n = relief(q => { q.lineWidth = .011 * u; for (const y of [.006, -.021]) { q.beginPath(); q.moveTo(.2 * u, -y * u); q.lineTo(.63 * u, -y * u); q.stroke(); } q.lineWidth = .006 * u; q.beginPath(); q.arc(cx * u, 0, .112 * u, .62, 2 * PI - .62); q.stroke(); q.font = F(800, .07 * u); q.fillStyle = '#101010'; q.textAlign = 'center'; q.save(); q.translate(.122 * u, 0); q.rotate(PI / 2); q.fillText('114', 0, .025 * u); q.restore(); });
    const t = .024, q = plateGeo(s, t, .005, { curve: 14, steps: 2, crease: .5 }); q.translate(0, 0, -t / 2); items.push({ mesh: new THREE.Mesh(flat(mapped(q)), K.metal({ color: '#d8a552', roughness: .36, normalMap: n }, 3.4)), len: .64, half: t / 2, wide: .135, cx });
  }
  { // cabinet key: nickel blade in a green cap
    const b = new THREE.Shape(); b.moveTo(.16, -.038); cuts(b, .038, [.31, .37, .43, .49], [.016, .008, .02, .012], -1); b.lineTo(.53, -.038); b.lineTo(.565, -.008); b.lineTo(.565, .008); b.lineTo(.53, .038); cuts(b, .038, [.49, .43, .37, .31], [.01, .02, .007, .016]); b.lineTo(.16, .038); b.closePath();
    const n = relief(q => { q.lineWidth = .016 * u; q.beginPath(); q.moveTo(.1 * u, 0); q.lineTo(.54 * u, 0); q.stroke(); }), blade = plateGeo(b, .022, .004, { steps: 2, crease: .5 }); blade.translate(0, 0, -.011);
    const c = outline([[-.055, -.085, .05], [.08, -.125, .06], [.225, -.075, .035], [.225, .075, .035], [.08, .125, .06], [-.055, .085, .05]]); ringHole(c, .038); const cap = plateGeo(c, .05, .014, { curve: 12, steps: 4, crease: .8 }); cap.translate(0, 0, -.025);
    const m = new THREE.Mesh(flat(mapped(blade)), K.metal({ color: '#b4b1a6', roughness: .62, roughnessMap: K.smudge, normalMap: n }, 2.6)); m.add(new THREE.Mesh(flat(cap), K.std({ color: '#1c4634', roughness: .5, bumpMap: K.m.leather.bumpMap, bumpScale: .3 }, 1.8))); items.push({ mesh: m, len: .565, half: .025, wide: .12, cx: .08 });
  }
  { // old cupboard key, dark iron: oval bow, collar, shank, bit
    const m = new THREE.Group(), iron = K.metal({ color: '#7d6a52', roughness: 1, roughnessMap: K.smudge }, 2.8), bow = new THREE.TorusGeometry(.08, .0165, 12, 48); bow.scale(1.22, 1, 1); flat(bow); bow.translate(.066, 0, 0); m.add(new THREE.Mesh(bow, iron));
    const sh = turned([[.026, 0], [.034, .012, .008], [.034, .028, .008], [.022, .036, .006], [.021, .06], [.029, .07, .006], [.029, .084, .006], [.02, .092, .006], [.019, .46], [.017, .505, .012], [0, .508]], iron, 22, 2); sh.rotation.z = -PI / 2; sh.position.x = .168; m.add(sh);
    const f = new THREE.Shape(); f.moveTo(.545, .01); f.lineTo(.545, .125); f.lineTo(.565, .125); f.lineTo(.565, .085); f.lineTo(.578, .085); f.lineTo(.578, .125); f.lineTo(.612, .125); f.lineTo(.612, .07); f.lineTo(.625, .07); f.lineTo(.625, .125); f.lineTo(.648, .125); f.lineTo(.648, .01); f.closePath(); const bit = plateGeo(f, .024, .004, { steps: 2, crease: .5 }); bit.translate(0, 0, -.012); m.add(new THREE.Mesh(flat(bit), iron)); items.push({ mesh: m, len: .676, half: .017, wide: .09, cx: .066, bit: .125 });
  }
  const lines = String(text).split('\n');
  if (tag === 'enamel') { const r = .19, cx = .2, m = new THREE.Group(), s = new THREE.Shape(); s.absarc(cx, 0, r, 0, 2 * PI); const lug = new THREE.Shape(); lug.absarc(0, 0, .05, 0, 2 * PI); ringHole(lug, .028); const back = plateGeo(s, .03, .008, { curve: 40, steps: 3 }); back.translate(0, 0, -.015); m.add(new THREE.Mesh(flat(back), K.satin)); const lg = plateGeo(lug, .024, .006, { curve: 16, steps: 2 }); lg.translate(0, 0, -.012); m.add(new THREE.Mesh(flat(lg), K.satin));
    const art = canvas(1024, 1024, (q, w) => { q.fillStyle = '#1b4a37'; q.fillRect(0, 0, w, w); q.fillStyle = q.strokeStyle = C.bone; q.lineWidth = 14; q.beginPath(); q.arc(w / 2, w / 2, w * .43, 0, 7); q.stroke(); let fz = 440 / lines.length; q.font = F(800, fz); const mw = max(...lines.map(l => q.measureText(l).width)); fz *= min(1, w * .68 / mw); q.font = F(800, fz); q.textAlign = 'center'; q.translate(w / 2, w / 2); lines.forEach((l, i) => q.fillText(l, 0, (i - (lines.length - 1) / 2) * fz * 1.05 + fz * .355)); });
    for (const f of [1, -1]) { const e = new THREE.CircleGeometry(r - .016, 56); e.rotateX(-PI / 2 * f); e.rotateY(PI / 2 * f); const q = new THREE.Mesh(e, K.phy({ map: texture(art, true), roughness: .75, specularIntensity: .3, clearcoat: .45, clearcoatRoughness: .16 }, 1.5)); q.position.set(cx, .0156 * f, 0); m.add(q); } items.push({ mesh: m, len: .39, half: .015, wide: .19, cx });
  } else { const L = .8, W2 = .16, s = outline([[-.065, -.075, .05], [.1, -W2, .06], [L - .07, -W2, .07], [L - .07, W2, .07], [.1, W2, .06], [-.065, .075, .05]]); ringHole(s, .032); const n = 2048, lx = -.1, lw = .9, v = n / lw, hh = Math.round(.4 * v), put = (q, o = 0) => { let fz = .1 * v; q.font = F(800, fz); q.letterSpacing = fz * .06 + 'px'; const mw = max(...lines.map(l => q.measureText(l).width)); fz *= min(1.15, .5 * v / mw); q.font = F(800, fz); q.letterSpacing = fz * .06 + 'px'; q.textAlign = 'center'; q.translate((.42 - lx) * v * 2, hh); q.rotate(PI); lines.forEach((l, i) => q.fillText(l, (.42 - lx) * v, hh / 2 + (i - (lines.length - 1) / 2) * fz * 1.12 + fz * .355)); q.rotate(-PI); q.translate(-(.42 - lx) * v * 2, -hh); };
    const stitch = (q, w, col) => { q.strokeStyle = col; q.lineWidth = w * v; q.lineCap = 'round'; q.setLineDash([.022 * v, .015 * v]); q.beginPath(); const e = .024; q.translate(-lx * v, hh / 2); q.moveTo(.09 * v, -(W2 - e) * v); q.lineTo((L - .09) * v, -(W2 - e) * v); q.arcTo((L - .07 - e) * v, -(W2 - e) * v, (L - .07 - e) * v, 0, .05 * v); q.lineTo((L - .07 - e) * v, .08 * v); q.arcTo((L - .07 - e) * v, (W2 - e) * v, .5 * v, (W2 - e) * v, .05 * v); q.lineTo(.09 * v, (W2 - e) * v); q.stroke(); q.setTransform(1, 0, 0, 1, 0, 0); q.setLineDash([]); };
    const hi = canvas(n, hh, q => { q.fillStyle = '#a0a0a0'; q.fillRect(0, 0, n, hh); q.globalAlpha = .38; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) q.drawImage(K.m.leather.bumpMap.image, i * 520, j * 520, 520, 520); q.globalAlpha = 1; q.filter = 'blur(3px)'; stitch(q, .014, '#383838'); stitch(q, .008, '#f4f4f4'); q.fillStyle = '#404040'; put(q); }), co = canvas(n, hh, q => { q.fillStyle = '#28513f'; q.fillRect(0, 0, n, hh); q.globalAlpha = .3; q.globalCompositeOperation = 'multiply'; q.drawImage(K.m.leather.bumpMap.image, 0, 0, n, n); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; stitch(q, .0085, '#cdbf9c'); q.fillStyle = '#dcae5c'; put(q); }), mm = canvas(n / 2, hh >> 1, (q, w, h) => { q.fillStyle = 'rgb(0,150,0)'; q.fillRect(0, 0, w, h); q.scale(.5, .5); q.fillStyle = 'rgb(0,95,255)'; put(q); });
    const q = plateGeo(s, .034, .009, { curve: 12, steps: 3 }); q.translate(0, 0, -.017); const p = q.attributes.position, uv = q.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - lx) / lw, p.getY(i) / .4 + .5); const mt = texture(mm), m = new THREE.Mesh(flat(q), K.std({ map: texture(co, true), normalMap: texture(normalMap(hi, 2.4)), roughnessMap: mt, metalnessMap: mt, metalness: 1, roughness: 1 }, 2.4));
    const eye = turned([[.03, -.021], [.05, -.021, .004], [.052, -.017]], K.satin, 28, 2), eye2 = turned([[.052, .016], [.05, .022, .004], [.036, .025, .004], [.031, .018], [.031, -.018]], K.satin, 28, 2); m.add(eye, eye2); items.push({ mesh: m, len: .73, half: .017, wide: .16, cx: .3, tag: 1 }); }
  // split ring: two turns of wire
  class Coil extends THREE.Curve { getPoint(t, o = V()) { const a = t * 4 * PI, w = ease.soft(clamp((t - .42) / .16)); return o.set(cos(a) * RR, lerp(-.0118, .0118, w), sin(a) * RR); } }
  const ring = new THREE.Mesh(new THREE.TubeGeometry(new Coil(), 150, wire, 8), K.nickel); for (const t of [0, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(wire, 8, 6), K.nickel); e.position.copy(new Coil().getPoint(t)); ring.add(e); } rig.add(ring);
  const shades = items.map(it => { rig.add(it.mesh); const q = contact(it.len + .04, it.wide * 1.1, .8, null, .024); g.add(q); return q; });
  place(S, g, x, z, ry); g.scale.setScalar(scale);
  // lay-out: th = where on the ring, yaw = which way it points
  const lay = [{ th: 12, yaw: 6, roll: .17 }, { th: 68, yaw: 62, roll: -.16 }, { th: 126, yaw: 131, roll: .1 }, { th: 214, yaw: 206, roll: .1 }].map(o => ({ th: o.th * PI / 180, yaw: o.yaw * PI / 180, roll: o.roll })), tilt = .16; if (tag === 'enamel') { lay.push(lay.splice(2, 1)[0]); lay[3].yaw = 2.0; }
  const Xv = V(), N = V(), Z = V(), M4 = new THREE.Matrix4(), frameQ = (dir, up, roll) => { Xv.copy(dir).normalize(); N.copy(up).addScaledVector(Xv, -up.dot(Xv)).normalize().applyAxisAngle(Xv, roll); Z.crossVectors(Xv, N); return new THREE.Quaternion().setFromRotationMatrix(M4.makeBasis(Xv, N, Z)); };
  const probe = it => [V(-.04, -it.half, 0), V(it.cx, -it.half, it.wide), V(it.cx, -it.half, -it.wide), V(it.len, -it.half, .04), V(it.len, -it.half, -.04), V(-.04, it.half, 0), V(it.cx, it.half, it.wide), V(it.cx, it.half, -it.wide), V(it.len, it.half, 0), ...(it.bit ? [V(it.len, 0, -it.bit)] : []), ...(it.tag ? [V(it.len, -it.half, it.wide), V(it.len, -it.half, -it.wide)] : [])], probes = items.map(probe), tmp = V();
  // s: 0 bunched and falling, 1 fanned out on the desk; h: height of the lowest point
  function set(s, h, spin = 0, off = 0, fan = 1) {
    const rq = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), lerp(1.05, -tilt, s)); ring.quaternion.copy(rq); ring.position.set(0, 0, 0);
    items.forEach((it, i) => { const o = lay[i], j = i - 1.5, f = clamp(s, 0, 1.25) * fan, mid = PI / 2 * .9, th = lerp(mid + j * .16, lerp(mid + j * .3, o.th, fan), clamp(s, 0, 1.2)), p = V(cos(th) * RR, 0, sin(th) * RR).applyQuaternion(rq); const yaw = lerp(mid + j * .1, lerp(mid + j * .3, o.yaw, fan), clamp(s, 0, 1.2)), yc = RR * sin(tilt) + wire + p.y; it.mesh.position.copy(p);
      let drop = Math.asin(clamp((yc - it.half) / it.len, -.6, .6)), rest; for (let n = 0; n < 5; n++) { rest = frameQ(V(cos(yaw) * cos(drop), -sin(drop), sin(yaw) * cos(drop)), UP, o.roll * (it.tag ? .4 : 1)); if (s > 0) { let l = 1e9; probes[i].forEach(q => { l = min(l, tmp.copy(q).applyQuaternion(rest).y); }); drop += (l + yc) / it.len; } } const air = frameQ(V(j * .2, -1, .35 + .12 * (i % 2)), V(.25 * j, .5, 1), j * .3); it.mesh.quaternion.slerpQuaternions(air, rest, clamp(s)); });
    let lo = 1e9; items.forEach((it, i) => probes[i].forEach(p => { lo = min(lo, tmp.copy(p).applyQuaternion(it.mesh.quaternion).add(it.mesh.position).y); })); lo = min(lo, -RR * abs(sin(lerp(1.05, -tilt, s))) - wire);
    rig.position.set(off, h - lo, 0); rig.rotation.set(0, spin, 0); rig.updateMatrix();
    items.forEach((it, i) => { const a = V(it.cx * .2 + it.len * .5, 0, 0).applyQuaternion(it.mesh.quaternion).add(it.mesh.position).applyMatrix4(rig.matrix), d = V(1, 0, 0).applyQuaternion(it.mesh.quaternion).applyAxisAngle(UP, spin); shades[i].position.set(a.x, .0012 + i * .0002, a.z); shades[i].rotation.set(-PI / 2, 0, -atan2(d.z, d.x)); shades[i].material.opacity = .8 * clamp(1 - (a.y - .02) / .22); shades[i].visible = shades[i].material.opacity > .01; });
  }
  const api = {
    group: g,
    // k 0..1 over about .9 s: falls from `from`, touches down at k = .4, one small bounce, the keys slide apart
    drop(k, { from = 2.6 } = {}) { k = clamp(k); const hit = .4; let h = 0; if (k < hit) h = from * (1 - (k / hit) ** 2); else if (k < .7) { const v = (k - hit) / .3; h = .17 * 4 * v * (1 - v); } else if (k < .84) { const v = (k - .7) / .14; h = .018 * 4 * v * (1 - v); } const v = clamp((k - hit) / .6), s = k < hit ? 0 : 1 - exp(-9 * v) * cos(v * 9), e = 1 - exp(-6 * v); set(s * (v < 1 ? 1 : 1), h, lerp(.75, 0, k < hit ? .35 * k / hit : lerp(.35, 1, e)), -.22 * (1 - e)); if (v >= 1) set(1, 0); return api; },
    // on the desk: pose({ at: [x, z], ry, fan: 0..1 }). Hanging from a hook or fingers: pose({ hang: [x, y, z], swing: radians, ry })
    pose({ at, ry: r, fan = 1, hang, swing = 0 } = {}) { if (r !== undefined) g.rotation.y = r; if (hang) { g.position.set(hang[0], 0, hang[2]); rig.rotation.set(0, 0, swing); rig.position.set(0, hang[1] / scale, 0); ring.quaternion.copy(frameQ(V(1, 0, .25), V(0, .12, 1), 0)); ring.position.set(0, -RR + wire, 0); items.forEach((it, i) => { const j = [-.62, .16, .55, -.2][i], th = j * .5; it.mesh.position.set(sin(th) * RR, -RR - cos(th) * RR + wire, (i - 1.5) * .035); it.mesh.quaternion.copy(frameQ(V(sin(j * .55 - swing * .35), -1, 0), V([-.3, .25, .5, -.15][i], 0, 1), 0)); }); shades.forEach(q => { q.visible = false; }); } else { if (at) g.position.set(at[0], 0, at[1]); set(1, 0, 0, 0, fan); } return api; },
    demo(k) { api.drop(clamp((k - .1) / .3)); },
  }; return api.pose();
}

// ---------------------------------------------------------------- 5. pen or pencil. Built with the writing point at the origin and the body going up +y; the nib's face and the clip look toward -x, which is up once the pen leans.
export async function pen(S, { x = 0, z = 1, ry = 0, kind = 'pen', color = 'green', stamp = 'HB', scale = 1 } = {}) {
  const K = await kit(S), g = new THREE.Group(), body = new THREE.Group(), pencil = kind === 'pencil'; g.add(body); let len, low;
  if (!pencil) {
    const lac = K.enamel[color] || K.enamel.green; len = 1.62;
    // nib: a leaf of gold rolled round the pen's axis, with slit, breather hole and a scribed border
    const NL = .235, nu = 20, nv = 30, pos = [], uv = [], idx = [], hw = v => .0045 + .041 * sin(min(1, v * 1.5) * PI / 2) ** 1.25 - .012 * ease.soft(clamp((v - .7) / .3)); for (let j = 0; j <= nv; j++) { const v = j / nv, r = lerp(.016, .046, v ** .6), tp = -.0405 * v ** .85 - .002; for (let i = 0; i <= nu; i++) { const q = i / nu * 2 - 1, th = q * hw(v) / r; pos.push(tp + r - r * cos(th), v * NL, r * sin(th)); uv.push(.5 + q * hw(v) / .1, v); } } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const nq = new THREE.BufferGeometry(); nq.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); nq.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); nq.setIndex(idx); nq.computeVertexNormals(); const NW = 512, NH = 1200, sy = NH / NL, sx = NW / .1;
    const engrave = (q, a) => { q.strokeStyle = q.fillStyle = a; q.lineWidth = .0022 * sx; q.beginPath(); q.moveTo(NW / 2, NH); q.lineTo(NW / 2, NH - .125 * sy); q.stroke(); q.beginPath(); q.ellipse(NW / 2, NH - .13 * sy, .0052 * sx, .0052 * sy, 0, 0, 7); q.fill(); }, border = (q, a, e) => { q.strokeStyle = a; q.lineWidth = .0014 * sx; q.beginPath(); for (const m of [-1, 1]) for (let j = 6; j <= nv; j++) { const X = NW / 2 + m * (hw(j / nv) - e) * sx, Y = NH - j / nv * NH; j === 6 ? q.moveTo(X, Y) : q.lineTo(X, Y); } q.stroke(); };
    const nibH = canvas(NW, NH, q => { q.fillStyle = '#ccc'; q.fillRect(0, 0, NW, NH); q.filter = 'blur(1.5px)'; engrave(q, '#222'); border(q, '#555', .008); }), nibC = canvas(NW, NH, q => { q.fillStyle = '#e0b05e'; q.fillRect(0, 0, NW, NH); engrave(q, '#120c06'); border(q, 'rgba(90,56,16,.6)', .008); });
    body.add(new THREE.Mesh(nq, K.metal({ map: texture(nibC, true), normalMap: texture(normalMap(nibH, 2)), roughness: .55, roughnessMap: K.smudge, side: THREE.DoubleSide }, 2.8))); const pt = new THREE.Mesh(new THREE.SphereGeometry(.0062, 14, 10), K.nickel); pt.position.set(.001, .0062, 0); body.add(pt);
    const feed = turned([[0, .05], [.012, .055, .004], [.026, .12], [.03, .21], [.03, .24]], K.black, 24, 2); feed.scale.set(.8, 1, 1); feed.position.x = .008; body.add(feed);
    body.add(turned([[.03, .188], [.05, .192, .008], [.0535, .206, .008], [.0475, .235, .03], [.049, .33, .05], [.056, .43]], K.black, 48, 4)); body.add(turned([[.054, .426], [.0605, .43, .004], [.0605, .452, .004], [.056, .456]], K.polished, 48, 2));
    body.add(turned([[.056, .452], [.0615, .458, .006], [.0635, .6, .1], [.058, 1.1], [.05, 1.2]], lac, 56, 4)); // barrel
    body.add(turned([[.06, .985], [.0705, .985, .004], [.0715, 1.0, .005], [.0715, 1.05, .005], [.07, 1.056]], K.polished, 56, 2)); body.add(turned([[.069, 1.054], [.0705, 1.2, .06], [.064, 1.53, .08], [.06, 1.56]], lac, 56, 4)); body.add(turned([[.069, 1.074], [.0725, 1.0745, .002], [.0725, 1.082, .002], [.069, 1.0825]], K.polished, 56, 1));
    body.add(turned([[.058, 1.555], [.0635, 1.558, .004], [.0635, 1.574, .004], [.055, 1.58, .006], [.044, 1.606, .02], [0, 1.618]], K.polished, 48, 3));
    const cl = plateGeo(outline([[-.011, 0, .006], [.011, 0, .006], [.017, .4, .01], [-.017, .4, .01]]), .012, .004, { steps: 2 }), clip = new THREE.Mesh(cl, K.polished); clip.rotation.set(0, -PI / 2, 0); clip.position.set(-.0755, 1.168, 0); clip.rotation.z = 0; const cg = new THREE.Group(); cg.add(clip); const ball = new THREE.Mesh(new THREE.SphereGeometry(.0125, 20, 14), K.polished); ball.scale.y = 1.5; ball.position.set(-.079, 1.178, 0); cg.add(ball); body.add(cg);
    low = { lean: PI / 2 - .0235, h: .0495, roll: .55 };
  } else {
    len = 1.76; const ri = .0355, tan = .182, Y1 = .27, nu = 96, nv = 72, hex = a => { const m = ((a % (PI / 3)) + PI / 3) % (PI / 3) - PI / 6, r = ri / cos(m), soft = ri * 1.105; return r < soft ? r : soft + (r - soft) * .25; }, rad = (a, y) => min(hex(a), .0035 + max(0, y - .002) * tan), pos = [], uv = [], idx = []; for (let j = 0; j <= nv; j++) { const y = Y1 * (j / nv) ** 1.0; for (let i = 0; i <= nu; i++) { const a = i / nu * 2 * PI, r = j ? rad(a, y) : 0; pos.push(cos(a) * r, y, sin(a) * r); uv.push(i / nu, y / Y1); } } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(idx); q.computeVertexNormals(); const nn = q.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, n = V().fromBufferAttribute(nn, a).add(V().fromBufferAttribute(nn, b)).normalize(); nn.setXYZ(a, n.x, n.y, n.z); nn.setXYZ(b, n.x, n.y, n.z); }
    const paint = { green: '#1d4a38', black: '#141615', red: '#7a2a22', bone: '#e6dcc6' }[color] || '#1d4a38', art = canvas(1024, 1024, (x2, w, h) => { const im = x2.createImageData(w, h), pc = [0, 2, 4].map(i => parseInt(paint.slice(1 + i, 3 + i), 16)); for (let i = 0; i < w; i++) { const a = i / w * 2 * PI, edge = (hex(a) - .0035) / tan + .002 + .0016 * sin(a * 23) * sin(a * 7 + 1), lead = .062 + .0012 * sin(a * 11 + 2); for (let j = 0; j < h; j++) { const y = (1 - j / h) * Y1, o = (j * w + i) * 4, gr = rand(Math.floor(i / 5) * .37) * .16 + rand(Math.floor(i / 2) + Math.floor(j / 90) * 7.3) * .08; let c; if (y < lead) c = [48, 47, 46].map(v => v + gr * 50); else if (y < edge) c = [214, 172, 122].map((v, n) => v * (.86 + gr) * (n ? 1 - .03 * n : 1)); else c = pc; im.data.set([c[0], c[1], c[2], 255], o); } } x2.putImageData(im, 0, 0); }), rr = canvas(512, 512, (x2, w, h) => { const im = x2.createImageData(w, h); for (let i = 0; i < w; i++) { const e = (hex(i / w * 2 * PI) - .0035) / tan; for (let j = 0; j < h; j++) { const y = (1 - j / h) * Y1; im.data.set([0, y < .062 ? 115 : y < e ? 225 : 97, 0, 255], (j * w + i) * 4); } } x2.putImageData(im, 0, 0); });
    body.add(new THREE.Mesh(q, K.std({ map: texture(art, true), roughnessMap: texture(rr), roughness: 1 }, 1.8)));
    const hs = new THREE.Shape(); for (let i = 0; i < 96; i++) { const a = i / 96 * 2 * PI, r = hex(a); i ? hs.lineTo(cos(a) * r, sin(a) * r) : hs.moveTo(cos(a) * r, sin(a) * r); } let bq = new THREE.ExtrudeGeometry(hs, { depth: 1.33, bevelEnabled: false, curveSegments: 1 }); bq = toCreasedNormals(bq, .5); bq.rotateX(PI / 2); bq.translate(0, Y1 + 1.33, 0); body.add(new THREE.Mesh(bq, K.std({ color: paint, roughness: .38 }, 1.8)));
    if (stamp) { const c = canvas(1024, 128, x2 => { x2.fillStyle = '#e2b565'; x2.font = F(800, 84); x2.textBaseline = 'middle'; x2.letterSpacing = '8px'; x2.textAlign = 'right'; x2.fillText(stamp, 1010, 68); }), m = new THREE.Mesh(new THREE.PlaneGeometry(.36, .045), K.metal({ map: texture(c, true), transparent: true, roughness: .4, polygonOffset: true, polygonOffsetFactor: -2 }, 3)); m.rotation.set(0, -PI / 2, PI / 2, 'YXZ'); m.position.set(-ri - .0006, 1.36, 0); m.userData.flat = true; const hold = new THREE.Group(); hold.add(m); hold.rotation.y = PI / 6 * 0; body.add(hold); }
    body.add(turned([[.036, 1.585], [.0405, 1.585, .002], [.0405, 1.6], [.043, 1.604, .002], [.043, 1.612, .002], [.0405, 1.616], [.0405, 1.636], [.043, 1.64, .002], [.043, 1.648, .002], [.0405, 1.652], [.0405, 1.69, .003], [.036, 1.69]], K.satin, 40, 2)); body.add(turned([[.0385, 1.68], [.0385, 1.75, .016], [0, 1.757]], K.std({ color: '#8d4a3c', roughness: .9 }, 1), 32, 4));
    low = { lean: PI / 2, h: ri + .0005, roll: 0 };
  }
  const under = contact(len * .96, .1, .75, null, .02); g.add(under); const dot = contact(.09, .07, .6, null, .02); g.add(dot); place(S, g, x, z, ry); g.scale.setScalar(scale); body.rotation.order = 'YZX'; const spin = new THREE.Group(); while (body.children.length) spin.add(body.children[0]); body.add(spin);
  const api = {
    group: g, length: len * scale,
    // writing: tip = [x, y, z] in the scene. lean = angle from upright (about .75 in a hand). tip is a point on the paper; lift raises the pen above it while its shade stays on the paper.
    // turn = where the top points: 0 right, -PI/2 toward the camera, PI/2 away. roll spins it on its own axis
    pose({ tip = [x, 0, z], lift = 0, lean = .75, turn = -.6, roll = 0 } = {}) { g.position.set(tip[0], tip[1] + lift, tip[2]); g.rotation.y = 0; body.position.set(0, 0, 0); body.rotation.set(0, turn, -lean); spin.rotation.y = roll; under.visible = false; dot.visible = lift < .3; dot.position.set(cos(turn) * .025, .0015 - lift / scale, -sin(turn) * .025); dot.material.opacity = .62 * (1 - clamp(lift / .3)) ** 2; return api; },
    // lying on the desk: at = [x, z] of the point, ry = 0 lies to the right. rolling = distance rolled sideways, the barrel turns to match
    rest({ at = [x - len * scale / 2, z], ry: a = ry, rolling = 0 } = {}) { const n = V(sin(a), 0, cos(a)); g.position.set(at[0] + n.x * rolling, 0, at[1] + n.z * rolling); g.rotation.y = a; body.position.set(0, low.h, 0); body.rotation.set(0, 0, -low.lean); spin.rotation.y = low.roll - rolling / (scale * .07); under.visible = true; dot.visible = false; under.position.set(len / 2, .0015, 0); return api; },
    demo(k) { const a = k * 9; api.pose({ tip: [x - .8 + k * 1.6, .001, z + .06 * sin(a * 5)], lift: .2 * clamp(sin(a * 2.2) - .85), lean: .78 + .04 * sin(a * 5 + 1), turn: -.65 + .04 * sin(a * 3), roll: .1 }); },
  }; return api.rest();
}
