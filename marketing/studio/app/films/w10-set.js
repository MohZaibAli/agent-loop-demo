// Week 10: the wall clock with a second hand that can come off. Shared by the film and the still.
import { THREE, clamp, lerp } from '../set/studio.js';
import { materials, shadow } from '../set/base.js';
import { clock } from '../set/props/metal.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const HAND = { tip: 1.0, tail: .44 }; // from the pin
export const COLLET = .055; // the little tube on its back that sat on the pin. Lying down, the hand rests on that tube and on its tip
// what the hand reflects: a dim warm room and one long soft light overhead. Turning it (userData.level.turn) makes the reflection run along the metal
function handRoom(S) {
  const s = new THREE.Scene(), sky = new THREE.SphereGeometry(30, 32, 24), p = sky.attributes.position, col = new Float32Array(p.count * 3), a = new THREE.Color('#2a1a0c'), b = new THREE.Color('#8a6a3c'), c = new THREE.Color(); for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 30; c.copy(a).lerp(b, clamp(.35 + y * .75)).multiplyScalar(.95); c.toArray(col, i * 3); } sky.setAttribute('color', new THREE.BufferAttribute(col, 3)); s.add(new THREE.Mesh(sky, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const card = (w, h, x, y, z, cc, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(cc).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  card(2.2, 16, 0, 12, -1.6, '#ffe6bd', 4.6); card(9, 6, -9, 6, 8, '#ffd9a0', 3); card(3, 14, 12, 4, 6, '#cfe0dc', 2); const pm = new THREE.PMREMGenerator(S.renderer), t = pm.fromScene(s, .015).texture; pm.dispose(); return t;
}
// a real second hand: a slim ridged blade, a counterweight on the tail, and an eye with a hole where the pin went through. Its back is z = 0
async function bar(S) {
  const m = await materials(), g = new THREE.Group(), level = { k: 1, turn: 0 };
  const mat = m.simple({ color: '#d9a24e', metalness: 1, roughness: .40, roughnessMap: m.brass.roughnessMap, bumpMap: m.brass.bumpMap, bumpScale: .06 }), env = handRoom(S); mat.envMap = env; mat.onBeforeRender = (r, sc) => { mat.envMapRotation.z = level.turn; mat.envMapIntensity = 3.4 * level.k * sc.environmentIntensity; };
  const edge = mat.clone(); edge.color.set('#8a5c26'); edge.onBeforeRender = (r, sc) => { edge.envMapRotation.z = level.turn; edge.envMapIntensity = 1.7 * level.k * sc.environmentIntensity; };
  const blade = S => { const P = [], push = (...q) => q.forEach(v => P.push(...v)), pt = ([y, w, e = .013]) => [[-w, y, 0], [-w, y, e], [0, y, e + w * .62], [w, y, e], [w, y, 0]]; const quad = (a, b, c, d) => push(a, b, c, a, c, d);
    const side = [], top = []; for (let i = 0; i < S.length - 1; i++) { const a = pt(S[i]), b = pt(S[i + 1]); for (const [k, L] of [[0, side], [1, top], [2, top], [3, side]]) { P.length = 0; quad(a[k], a[k + 1], b[k + 1], b[k]); L.push(...P); } }
    for (const [q, f] of [[pt(S[0]), 1], [pt(S[S.length - 1]), -1]]) for (let k = 1; k < 4; k++) { P.length = 0; f > 0 ? push(q[0], q[k + 1], q[k]) : push(q[0], q[k], q[k + 1]); side.push(...P); }
    for (const [L, mt] of [[side, edge], [top, mat]]) { const q = new THREE.BufferGeometry(), a = new Float32Array(L); q.setAttribute('position', new THREE.BufferAttribute(a, 3)); q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(a.length / 3 * 2).map((_, i) => i % 2 ? a[(i >> 1) * 3 + 1] * .7 : a[(i >> 1) * 3] * 3 + .5), 2)); q.computeVertexNormals(); mt.side = THREE.DoubleSide; g.add(new THREE.Mesh(q, mt)); } };
  blade([[.052, .024], [.90, .0125], [.985, .009], [HAND.tip, .004]]); blade([[-HAND.tail, .022], [-HAND.tail + .012, .029], [-.30, .027], [-.10, .019], [-.052, .020]]);
  const eye = new THREE.Mesh(new THREE.LatheGeometry([[.041, -COLLET], [.050, -COLLET], [.052, -COLLET + .004], [.052, -.004], [.078, 0], [.082, .004], [.082, .024], [.077, .031], [.052, .034], [.043, .029], [.041, .022], [.041, -COLLET]].map(p => new THREE.Vector2(...p)), 56), mat); eye.rotation.x = Math.PI / 2; g.add(eye);
  shadow(g); g.userData = { mat, level }; return g;
}
export async function wallClock(S, { x = 0, y = 2.35, dial = 'numerals', shell = 'black' } = {}) {
  const c = await clock(S, { mount: 'wall', x, y, dial, second: null, case: shell }), body = c.group.children.find(o => o.name === 'clock'); body.children.filter(o => o.isMesh && o.renderOrder === 5).forEach(o => o.visible = false); // no glass: the hand has to be able to fall
  const parts = body.children.filter(o => o.isGroup), hour = [parts[0], parts[1]], minute = [parts[2], parts[3]], h = await bar(S); h.position.set(x, y, -4.6 + .172 + .080); S.add(h);
  return { ...c, body, hand: h, pin: h.position.clone(), hourAt(a) { hour.forEach(o => o.rotation.z = -a); }, minuteAt(a) { minute.forEach(o => o.rotation.z = -a); } };
}
// a straight rod dropped from the pin: two heavy ends and gravity, stored 240 times a second
export function drop({ pin, angle, spin, vx = 0, g = 26, seconds = 3, floor = [.002, .002 + COLLET * (HAND.tip + HAND.tail) / HAND.tip] }) { // angle clockwise from twelve
  const u = [Math.sin(angle), Math.cos(angle)], tip = V(pin.x + u[0] * HAND.tip, pin.y + u[1] * HAND.tip, 0), tail = V(pin.x - u[0] * HAND.tail, pin.y - u[1] * HAND.tail, 0), L = HAND.tip + HAND.tail, hz = 960, dt = 1 / hz, vt = V(u[1], -u[0], 0).multiplyScalar(spin);
  const X = [tip.clone(), tail.clone()], P = [tip.clone().addScaledVector(vt, -HAND.tip * dt), tail.clone().addScaledVector(vt, HAND.tail * dt)], out = []; P.forEach(p => p.x -= vx * dt); let first = null; const hits = [];
  for (let s = 0; s <= seconds * hz; s++) {
    if (s % 4 === 0) out.push([X[0].x, X[0].y, X[1].x, X[1].y]);
    X.forEach((v, i) => { const n = v.clone().multiplyScalar(2).sub(P[i]); n.y -= g * dt * dt; P[i].copy(v); v.copy(n); });
    for (let q = 0; q < 8; q++) { const d = X[1].clone().sub(X[0]), l = d.length(); d.multiplyScalar((l - L) / l / 2); X[0].add(d); X[1].sub(d); }
    X.forEach((v, i) => { if (v.y < floor[i]) { const vy = v.y - P[i].y; if (first === null) first = s * dt; if (vy < -2 * dt) hits.push([+(s * dt).toFixed(3), i, +(-vy * hz).toFixed(1)]); v.y = floor[i]; P[i].y = v.y + vy * .22; P[i].x = v.x - (v.x - P[i].x) * .82; } });
  }
  return { first, hits, at(t) { const f = clamp(t * 240, 0, out.length - 1.001), i = Math.floor(f), k = f - i, a = out[i], b = out[i + 1], e = a.map((v, j) => lerp(v, b[j], k)); return { x0: e[0], y0: e[1], x1: e[2], y1: e[3] }; } };
}
// the dark under the hand where it lies: tight under the tip, wider under the eye. Lies along x, tip toward -x, eye at 0
export function under(w = HAND.tip + HAND.tail + .3, d = .42) { const c = document.createElement('canvas'), u = 640 / w; c.width = 640; c.height = Math.round(d * u); const x = c.getContext('2d'), cy = c.height / 2; x.fillStyle = '#000'; x.fillRect(0, 0, 640, c.height); x.translate((HAND.tip + .15) * u, cy); x.fillStyle = '#fff'; for (const [b, a, k] of [[9, .55, 2.2], [3.5, .8, 1]]) { x.filter = `blur(${b}px)`; x.globalAlpha = a; x.beginPath(); x.moveTo(-HAND.tip * u, -.008 * u); x.lineTo(HAND.tail * u, -.034 * k * u); x.lineTo(HAND.tail * u, .034 * k * u); x.lineTo(-HAND.tip * u, .008 * u); x.fill(); x.beginPath(); x.arc(0, 0, .075 * u * (k > 1 ? 1.25 : 1), 0, 7); x.fill(); }
  const q = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color: '#0b0502', alphaMap: new THREE.CanvasTexture(c), transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); q.geometry.translate((HAND.tail - HAND.tip) / 2, 0, 0); q.rotation.x = -Math.PI / 2; q.position.y = .0015; return q; }
const Y1 = V(0, 1, 0), Z1 = V(0, 0, 1), qa = new THREE.Quaternion();
// flat 0 upright, 1 lying on its back. yaw turns it on the desk
export const layHand = (h, e, z, flat, yaw = 0) => { const a = Math.atan2(e.x0 - e.x1, e.y0 - e.y1), k = HAND.tail / (HAND.tip + HAND.tail); h.position.set(lerp(e.x1, e.x0, k), lerp(e.y1, e.y0, k), z); h.quaternion.setFromAxisAngle(Y1, yaw).multiply(qa.setFromAxisAngle(Z1, -a)).multiply(qa.setFromAxisAngle(Y1, flat * Math.PI / 2)); };
