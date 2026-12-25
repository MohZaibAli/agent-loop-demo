// Week 5 only: walnut seen from above, a phone that looks like glass and metal, the light its screen throws on the wood, and the product's screens.
import { THREE, C, clamp, lerp, tex, rand } from '../set/studio.js';
import { rrect } from '../set/base.js';
export const EX = 1.12, LV = 1.8;
// the light value that the film grade turns into exactly this colour
const ungrade = (hex, ex) => { const A = [[.59719, .35458, .04823], [.07600, .90834, .01566], [.02840, .13383, .83777]], B = [[1.60475, -.53108, -.07367], [-.10208, 1.10813, -.00605], [-.00327, -.07276, 1.07602]], mul = (M, v) => M.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]); const g = c => mul(B, mul(A, c.map(v => v * ex * 1.65)).map(x => (x * (x + .0245786) - .000090537) / (x * (.983729 * x + .432951) + .238081))); const to = new THREE.Color(hex).toArray(); let c = to.slice(); for (let i = 0; i < 300; i++) { const o = g(c); c = c.map((v, j) => Math.max(1e-5, v * Math.pow(to[j] / Math.max(1e-5, o[j]), .6))); } return new THREE.Color(...c); };
const paint = h => '#' + ungrade(h, EX * 1.05 * LV).getHexString(), F = (w, s) => `${w} ${s}px "Plus Jakarta Sans"`;
export const INKS = { green: paint('#1B372A'), brass: paint(C.brass), bone: paint(C.bone), ink: paint('#12291e'), dimOnGreen: paint('#9DB3A6'), dimOnBone: paint('#42584c'), lineOnGreen: paint('#36564a'), lineOnBone: paint('#cfc8b6') };

// ---- the desk. light from the screen is worked out here: it hugs the phone's outline and falls to black, and reach() lets it run out over the wood
export async function wood(S, { w = 5.6, at = [0, 0], rot = 0, spread = .30 } = {}) {
  const [map, bump] = await Promise.all([tex('w05_walnut.jpg', { srgb: true }), tex('w05_walnut_bump.jpg')]); map.anisotropy = 8;
  const u = { uC: { value: new THREE.Vector4(0, 0, 1, 0) }, uK: { value: new THREE.Color(0, 0, 0) }, uR: { value: 9 }, uS: { value: spread } }, m = new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: .5, roughness: .80, color: '#c4cfc6', envMapIntensity: 0 }); m.envMap = S.scene.environment;
  m.onBeforeCompile = q => { Object.assign(q.uniforms, u); q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz;');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform vec4 uC; uniform vec3 uK; uniform float uR, uS;')
      .replace('#include <opaque_fragment>', '{ vec2 p = vW.xz - uC.xy; p = vec2(p.x * uC.z - p.y * uC.w, p.x * uC.w + p.y * uC.z); vec2 q = abs(p) - vec2(.265, .685); float d = max(0., length(max(q, 0.)) - .125); float f = (.92 * exp(-d / .13) + uS * exp(-d / .38)) * smoothstep(0., .045, d + .012) * smoothstep(uR, uR - .30, d); outgoingLight += diffuseColor.rgb * uK * f * (.86 + .14 * normal.z); }\n#include <opaque_fragment>'); };
  const q = new THREE.Mesh(new THREE.PlaneGeometry(w, w), m); q.rotation.set(-Math.PI / 2, 0, rot); q.position.set(at[0], 0, at[1]); q.receiveShadow = true; S.add(q);
  return { mesh: q, glow(col, k, reach) { u.uK.value.set(col).multiplyScalar(k); u.uR.value = reach; }, follow(p) { const r = p.group.rotation.y; u.uC.value.set(p.group.position.x, p.group.position.z, Math.cos(r), Math.sin(r)); } };
}
// street light through a window, thrown across the desk: it shows where things are when the screen is off
export function moon(S, { pos = [-3.4, 7.4, -2.6], aim = [.2, 0, .8] } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 512, 512); x.filter = 'blur(5px)'; x.translate(256, 256); x.rotate(.62); x.fillStyle = '#fff'; for (const i of [0, 1]) for (const j of [-1.5, -.5, .5, 1.5]) x.fillRect(-46 + i * 49, j * 82 - 37, 43, 74); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace;
  const l = S.lamp; l.map = t; l.color.set('#a9c0cc'); l.position.set(...pos); l.target.position.set(...aim); l.angle = .27; l.penumbra = .3; l.decay = 0; S.lampSize = .10; return k => { l.intensity = 5 * k; };
}
// what the metal band sees: a dark room with a few long soft lights, so every side of it catches something
function bandEnv(S) {
  const s = new THREE.Scene(), box = (w, h, x, y, z, col, k) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); o.position.set(x, y, z); o.lookAt(0, 0, 0); s.add(o); }; s.add(new THREE.Mesh(new THREE.SphereGeometry(30, 16, 12), new THREE.MeshBasicMaterial({ color: '#1a1712', side: THREE.BackSide })));
  box(4, 16, -14, 5, 2, '#ffe3b8', 4); box(14, 3.2, 1, 5.5, 14, '#ffe9cc', 2.6); box(3, 14, 14, 4, -1, '#c4d6de', 2.4); box(16, 3, 0, 6, -14, '#cfdde2', 1.6); box(15, 7, 0, 14, -6, '#efe6d6', 1.25); const pm = new THREE.PMREMGenerator(S.renderer), t = pm.fromScene(s, .03, .1, 60, { size: 128 }).texture; pm.dispose(); return t;
}
// the shared phone, made of better stuff: a bright metal band, black glass, a soft window lying across it
export function dress(S, p) {
  const [frame, face, scr] = p.body.children, band = frame.material; band.color.set('#c2bcae'); band.metalness = 1; band.roughness = .40; band.envMap = bandEnv(S);
  Object.assign(face.material, { specularIntensity: 0, clearcoat: 0, envMapIntensity: 0 }); face.material.color.set('#020303'); face.material.envMap = S.scene.environment; face.scale.set(.984, .992, 1);
  const c = document.createElement('canvas'); c.width = 360; c.height = 760; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 360, 760); x.filter = 'blur(5px)'; x.translate(250, 170); x.transform(1, -.34, .20, 1, 0, 0); for (const i of [0, 1]) for (const j of [0, 1, 2]) { const g = x.createLinearGradient(0, -120, 0, 330); g.addColorStop(0, '#fff'); g.addColorStop(1, '#3a3a3a'); x.fillStyle = g; x.fillRect(-92 + i * 98, -120 + j * 150, 90, 141); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; const W = .78 - .03, H = 1.62 - .03, sg = new THREE.ShapeGeometry(rrect(W, H, .11), 24), P = sg.attributes.position, uv = sg.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / W + .5, P.getY(i) / H + .5);
  const glass = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: t, color: '#c9d8dc', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); glass.position.z = scr.position.z + .0012; glass.renderOrder = 3; p.body.add(glass);
  // k: how much light there is to catch the edge; r: how strong the window lies on the glass; slide moves it as the camera moves
  return { set(k, r, slide = 0) { band.envMapIntensity = k; glass.material.opacity = r; t.offset.set(-slide, slide * .6); } };
}
// ---- the product, drawn the way it looks: clock, one big line, and the form it is about
export function chrome(x, w, h, { clock, on, row = 1, name = true }) {
  const dim = on ? INKS.dimOnBone : INKS.dimOnGreen, main = on ? INKS.ink : INKS.bone, line = on ? INKS.lineOnBone : INKS.lineOnGreen, L = 62, B = on ? 150 : 0; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; // dark type on a lit screen looks thinner: B makes up for it
  x.fillStyle = main; x.font = F(Math.min(800, 700 + B), 38); x.letterSpacing = '-.5px'; x.fillText(clock, L + 6, 92); x.lineWidth = 3.5; x.strokeStyle = main; x.beginPath(); x.roundRect(w - 126, 64, 54, 28, 8); x.stroke(); x.beginPath(); x.roundRect(w - 121, 69, 33, 18, 4); x.fill(); x.beginPath(); x.roundRect(w - 69, 72, 5, 12, 2); x.fill();
  x.fillStyle = '#000'; x.beginPath(); x.arc(w / 2, 78, 19, 0, 7); x.fill();
  const Y = h - 452; x.globalAlpha = row; x.fillStyle = line; x.fillRect(L, Y, w - 2 * L, 3); x.fillStyle = dim; x.font = F(600 + B, 37); x.fillText('Contact form', L, Y + 76); x.textAlign = 'right'; x.fillText('7:48 pm', w - L, Y + 76); x.textAlign = 'left'; x.fillStyle = main; x.font = F(Math.min(800, 700 + B), 56); x.letterSpacing = '-1.6px'; x.fillText('Maya', L, Y + 158); x.fillStyle = dim; x.font = F(500 + B, 41); x.letterSpacing = '-.6px'; x.fillText('I chipped a tooth. Can', L, Y + 226); x.fillText('somebody call me?', L, Y + 280); x.globalAlpha = 1;
  x.fillStyle = main; x.globalAlpha = .55; x.beginPath(); x.roundRect(w / 2 - 105, h - 34, 210, 9, 5); x.fill(); x.globalAlpha = 1;
}
// a tick made with a soft pencil: presses in, lifts out, and the paper grain shows through
export function pencilTick(x, X, Y, s, k, col) {
  if (k <= 0) return; const P = [[0, .50], [.10, .60], [.30, .92], [.335, .96], [.44, .74], [.68, .36], [1.02, -.06]], seg = [], N = 90; const cv = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(p[0], p[1], 0)), false, 'centripetal'); x.save(); x.fillStyle = col;
  const c = cv.getSpacedPoints(N); for (let i = 0; i < N * k; i++) { const u = i / N, p = c[i], q = c[Math.min(N, i + 1)], a = Math.atan2(q.y - p.y, q.x - p.x), press = u < .36 ? lerp(.55, 1.15, Math.min(1, u / .12)) : lerp(1.0, .40, Math.pow((u - .36) / .64, 1.4)), W = s * .118 * press;
    for (let j = 0; j < 30; j++) { const v = rand(i * 31 + j * 7.7) * 2 - 1, e = 1 - Math.pow(Math.abs(v), 4), al = (.30 + .70 * rand(i * 3.1 + j * 13.3)) * e * (.55 + .45 * press), d = rand(i * 5.9 + j * 2.3) * s * .016; x.globalAlpha = al * (rand(j * 91.7 + Math.floor(i / 3) * 17.1) > .10 ? .95 : .30); x.beginPath(); x.ellipse(X + p.x * s - Math.sin(a) * v * W / 2 + Math.cos(a) * d, Y + p.y * s + Math.cos(a) * v * W / 2 + Math.sin(a) * d, s * .013, s * .0075, a, 0, 7); x.fill(); } } x.restore();
}
export { F, paint };

// the ring a mug left: dark where it dried last, thin where it lifted, broken on one side, with a second half ring where it was put down again
export function mugRing(R = .40) {
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N), px = N * .40, n1 = (a, f, s) => .5 + .5 * Math.sin(a * f + s), sm = (e0, e1, v) => { const k = clamp((v - e0) / (e1 - e0)); return k * k * (3 - 2 * k); };
  const cell = (i, j) => rand(i * 57.3 + j * 131.7), vn = (u, v) => { const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return lerp(lerp(cell(i, j), cell(i + 1, j), a), lerp(cell(i, j + 1), cell(i + 1, j + 1), a), b); };
  const ringAt = (X, Y, ox, oy, from, to, amt) => { const dx = X - ox, dy = Y - oy, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx), wob = 5 * Math.sin(a * 2 + 1) + 2.5 * Math.sin(a * 5 + 2) + 9 * (vn(dx / 46 + 40, dy / 46 + 40) - .5), d = r - px - wob; if (d > 14 || d < -64) return 0;
    let da = a - from; while (da < 0) da += 2 * Math.PI; const len = to - from, pres = sm(0, .30, da) * (1 - sm(len - .55, len, da)) * (da < len ? 1 : 0); if (!pres) return 0; const w = lerp(20, 44, n1(a, 1, .8) * .6 + .4 * n1(a, 3, 2)), dens = .35 + .65 * vn(dx / 70 + 9, dy / 70 + 9), g = .72 + .56 * (vn(X / 3.1, Y / 3.1) - .5) + .5 * (vn(X / 17, Y / 17) - .5);
    const edge = Math.exp(-(d * d) / (2 * lerp(3.6, 8.5, dens) ** 2)) * lerp(.55, 1, dens), film = d < 0 && d > -w ? .46 * dens * sm(-w - 1, -w + 9, d) : 0, inner = Math.exp(-((d + w) ** 2) / 20) * .60 * n1(a, 2, 4); return amt * pres * g * Math.max(edge, film, inner); };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const X = i - N / 2, Y = j - N / 2; let v = Math.max(ringAt(X, Y, 0, 0, -.55, 4.95, 1), ringAt(X, Y, -30, 22, 2.0, 3.9, .38));
    for (const [X0, Y0, r] of [[455, -96, 7], [474, -40, 3.6], [-300, 344, 3], [438, -160, 2.6]]) { const d = Math.hypot(X - X0, Y - Y0) - r; if (d < 3) v = Math.max(v, (1 - sm(-1.5, 2, d)) * .8); }
    im.data.set([16, 6, 2, 255 * clamp(v * 1.0)], (j * N + i) * 4); }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const q = new THREE.Mesh(new THREE.PlaneGeometry(R / .40, R / .40), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); q.rotation.x = -Math.PI / 2; q.position.y = .002; return q;
}
