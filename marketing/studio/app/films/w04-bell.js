// Week 4 only: the hero bell's mirror finish (the empty waiting room bent into the dome), the shiver when it is struck, and dust for the still.
import { THREE, C, lerp, rand } from '../set/studio.js';
import { RoundedBoxGeometry, planar, shadow } from '../set/base.js';
// what the dome sees: the empty waiting room on the visitor's side of the desk: a back wall, one chair, a window and the patch it throws on the floor.
// A dome this low only sees what is high up, so the whole room is tipped up until its floor line sits a third of the way up the brass
const SIZE = 512, TILT = -.80;
function emptyRoom(S, studio) { // studio: for the still, darker sides and two tall soft lights, so the dome reads as metal at once
  const s = new THREE.Scene(), r = new THREE.Group(); r.rotation.x = TILT; s.add(r); const c = (h, k) => new THREE.Color(h).multiplyScalar(k), side = THREE.DoubleSide, F = -5.4, Z = 19;
  const box = (w, h, d, x, y, z, col, k = 1, g = r) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: c(col, k) })); q.position.set(x, y, z); g.add(q); return q; };
  // a sheet with a brightness for each point: f(u, v) with u, v in -.5 .. .5
  const sheet = (w, h, col, f, put, n = 40, g = r) => { const q = new THREE.PlaneGeometry(w, h, n, n), p = q.attributes.position, a = []; for (let i = 0; i < p.count; i++) c(col, f(p.getX(i) / w, p.getY(i) / h)).toArray(a, i * 3); q.setAttribute('color', new THREE.Float32BufferAttribute(a, 3)); const o = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ vertexColors: true, side })); put(o); g.add(o); return o; };
  const bump = (x, y, a, b) => Math.exp(-(x * x) / (a * a) - (y * y) / (b * b));
  sheet(60, 24, '#e8c79a', (u, v) => .30 + 1.15 * bump(u - .06, v + .10, .24, .55), o => { o.position.set(0, F + 12, Z); o.rotation.y = Math.PI; }); // back wall, lit in the middle
  for (const k of [-1, 1]) sheet(50, 24, '#d0b080', (u, v) => (.22 + .12 * v) * (studio ? .25 : 1), o => { o.position.set(k * 22, F + 12, Z - 25); o.rotation.y = -k * Math.PI / 2; });
  sheet(60, 60, '#c09a6c', (u, v) => .16 + .62 * bump(u - .02, v - .10, .22, .16), o => { o.rotation.x = -Math.PI / 2; o.rotation.z = Math.PI; o.position.set(0, F, Z - 30); }, 60); // floor boards
  sheet(60, 60, '#d9bf92', (u, v) => (.06 + .16 * (v + .5)) * (studio ? .5 : 1) + (studio ? .34 : .62) * Math.exp(-(v - .5) * (v - .5) / .045), o => { o.rotation.x = Math.PI / 2; o.position.set(0, F + 24, Z - 30); });
  box(60, 1.1, .3, 0, F + .55, Z - .2, '#2a170c', .35); // skirting: the line where the floor ends
  // window, left of the chair, and its light on the floor
  const wx = 7.6, wy = 3.4; box(8.6, 11.6, .3, wx, wy, Z - .3, '#3a2415', .30); for (const i of [-1, 1]) for (const j of [-1, 0, 1]) box(3.5, 3.1, .3, wx + i * 1.95, wy + j * 3.55, Z - .6, '#eef3ee', 3.1 + j * .5); box(9.6, .5, 1.2, wx, wy - 6.1, Z - .8, '#caa273', .9);
  { const g = new THREE.BufferGeometry(), y = F + .05; g.setAttribute('position', new THREE.Float32BufferAttribute([11, y, Z - 3, 4.6, y, Z - 3, 1.6, y, Z - 7.8, 9.2, y, Z - 7.8], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); r.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c('#f3e2bf', 1.25), side }))); }
  // the one chair, nobody in it
  const ch = new THREE.Group(), dk = (w, h, d, x, y, z, k = .16) => box(w, h, d, x, y, z, '#4a2410', k, ch); dk(4.6, .6, 4.0, 0, 3.3, 0, .55); for (const x of [-2, 2]) { dk(.42, 3.2, .42, x, 1.6, -1.7); dk(.42, 3.2, .42, x, 1.6, 1.7); dk(.42, 4.6, .42, x, 5.6, 1.8); } dk(4.4, 1.3, .35, 0, 7.2, 1.85, .2); dk(4.4, .5, .35, 0, 5.2, 1.85, .2); ch.position.set(-3.6, F, Z - 4.2); ch.rotation.y = -.42; r.add(ch);
  // the lamp overhead, small and soft
  const lampQ = sheet(5, 5, '#ffdca6', (u, v) => 3.2 * Math.pow(Math.max(0, 1 - Math.hypot(u, v) * 2), 1.7), o => { o.position.set(-3.6, 13.5, 3.2); o.lookAt(0, 0, 0); o.material.blending = THREE.AdditiveBlending; o.material.transparent = true; }, 30, s);
  // a thin light far behind the bell: it draws the edge of the brass against the dark
  sheet(56, 4.4, '#ffbf66', (u, v) => 6.5 * Math.pow(Math.cos(Math.PI * v), 2) * Math.pow(Math.max(0, Math.cos(Math.PI * u)), .5), o => { o.position.set(0, 1.9, -24); o.lookAt(0, 0, 0); }, 30, s);
  // the desk under it
  sheet(22, 10, '#8a7354', (u, v) => { const q = Math.hypot(u * 22, v * 10 + .7); return .03 + .85 * Math.exp(-q * q / 3.2); }, o => { o.rotation.x = -Math.PI / 2; o.position.set(0, -.28, -.7); }, 60, s);
  if (studio) { s.add(new THREE.Mesh(new THREE.SphereGeometry(60, 24, 16), new THREE.MeshBasicMaterial({ color: '#120a04', side: THREE.BackSide }))); const soft = (w, h, x, y, z, k) => sheet(w, h, '#fff0d6', (u, v) => k * Math.min(1, (.5 - Math.abs(u)) * 7) * Math.min(1, (.5 - Math.abs(v)) * 5), o => { o.position.set(x, y, z); o.lookAt(0, 0, 0); }, 30, s); soft(3.2, 17, -13, 8.5, 4.5, 6); soft(2.2, 14, 14.5, 8, 1.5, 3.2); }
  const pm = new THREE.PMREMGenerator(S.renderer), t = pm.fromScene(s, 0, .1, 100, { size: SIZE }).texture; pm.dispose(); return t;
}
// let the page breathe between heavy steps, or the renderer thinks the script is stuck
export const breathe = S => { const gl = S.renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); };
const biggestLathe = g => { let d; g.traverse(o => { if (o.isMesh && o.geometry.type === 'LatheGeometry' && (!d || o.geometry.attributes.position.count > d.geometry.attributes.position.count)) d = o; }); return d; };
export function polish(S, m, b, studio = false) {
  const sh = { value: 0 }, ph = { value: 0 }, dome = biggestLathe(b.group), old = dome.material;
  const mirror = m.simple({ color: '#eaa845', metalness: 1, roughness: .10, envMap: emptyRoom(S, studio), envMapIntensity: 1 }); b.group.traverse(o => { if (o.material === old) o.material = mirror; });
  // close up the shared button and collar show their facets, so here they are turned again, smoother
  const turn = (pts, n) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))).getPoints(n), 128); b.group.traverse(o => { if (!o.isMesh || o.geometry.type !== 'LatheGeometry') return; const P = o.geometry.parameters.points, top = Math.max(...P.map(p => p.y)), r = Math.max(...P.map(p => p.x));
    if (o.material === mirror && Math.abs(top - .122) < .001) o.geometry = turn([[.02, -.06], [.02, -.03], [.02, .02], [.0202, .05], [.024, .0615], [.034, .0665], [.049, .0695], [.0605, .0755], [.066, .087], [.0635, .0995], [.054, .1105], [.038, .1180], [.019, .1212], [0, .122]], 90);
    else if (Math.abs(top - .026) < .001 && Math.abs(r - .1) < .002) o.geometry = turn([[.099, -.004], [.1005, .002], [.0985, .0095], [.090, .0135], [.078, .0165], [.0705, .0200], [.066, .0245], [.058, .0265], [.035, .0268], [0, .0268]], 80); });
  mirror.onBeforeCompile = q => { q.uniforms.uS = sh; q.uniforms.uP = ph; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position;');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; uniform float uS, uP;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ float a = atan(vO.z, vO.x); normal = normalize(normal + uS * vec3(sin(a * 7. + vO.y * 34. + uP), cos(vO.y * 46. - uP * 1.3 + a * 3.), 0.)); }'); };
  return { mirror, sh, ph, dome };
}
// dust: settled on top, thinner down the sides, with a few hairs of lint. The button stays clean: people keep pressing it
export function dust(m, dome) {
  const w = 2048, h = 1024, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
  // v runs along the skin: find the part that is the outside of the dome, from the lip (low) to the crown (high)
  const p = dome.geometry.attributes.position, n = dome.geometry.attributes.normal, uv = dome.geometry.attributes.uv; let v0 = 1, v1 = 0; for (let i = 0; i < p.count; i++) if (n.getY(i) > .08) { v0 = Math.min(v0, uv.getY(i)); v1 = Math.max(v1, uv.getY(i)); }
  const crownHigh = (() => { let a = 0, b = 0; for (let i = 0; i < p.count; i++) { if (Math.abs(uv.getY(i) - v0) < .02) a = Math.max(a, p.getY(i)); if (Math.abs(uv.getY(i) - v1) < .02) b = Math.max(b, p.getY(i)); } return b >= a; })();
  for (let j = 0; j < 40; j++) { const k = j / 40, v = crownHigh ? lerp(v1, v0, k) : lerp(v0, v1, k); x.fillStyle = `rgba(255,255,255,${.05 * Math.pow(1 - k, 1.6)})`; x.fillRect(0, (1 - v) * h - 9, w, 18); }
  for (let i = 0; i < 17000; i++) { const k = Math.pow(rand(i * 1.7), 1.25), v = crownHigh ? lerp(v1, v0, k) : lerp(v0, v1, k), X = rand(i * 3.1 + 7) * w, r = .38 + 1.25 * Math.pow(rand(i * 5.3 + 1), 9); x.fillStyle = `rgba(255,255,255,${.10 + .42 * Math.pow(rand(i * 2.9 + 3), 1.6)})`; x.beginPath(); x.ellipse(X, (1 - v) * h, r / Math.max(.25, Math.sin(k * 1.5)), r, 0, 0, 7); x.fill(); }
  x.lineCap = 'round'; for (let i = 0; i < 11; i++) { const k = .2 + .6 * rand(i * 9.1), v = crownHigh ? lerp(v1, v0, k) : lerp(v0, v1, k), X = rand(i * 4.7 + 2) * w, Y = (1 - v) * h, a = rand(i * 6.1) * 6; x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + 24 * Math.cos(a), Y + 9 * Math.sin(a), X + 34 * Math.cos(a + .9), Y + 13 * Math.sin(a + .9)); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; const q = new THREE.Mesh(dome.geometry, m.simple({ color: '#e9dcc0', roughness: 1, alphaMap: t, transparent: true, depthWrite: false })); q.scale.setScalar(1.0035); q.position.y = .0012; dome.parent.add(q); return q;
}

// what our bell sees once its own lamp is out: nothing but the lit doorway behind it
export function doorEnv(S) {
  const s = new THREE.Scene(), q = (w, h, x, y, z, col, k) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); o.position.set(x, y, z); o.lookAt(0, 0, 0); s.add(o); };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(40, 16, 12), new THREE.MeshBasicMaterial({ color: '#030504', side: THREE.BackSide }))); q(9, 15, 7, 6, -18, '#ffd49a', 5); q(16, 4, 4, -4, -14, '#c98a4c', .8);
  const pm = new THREE.PMREMGenerator(S.renderer), t = pm.fromScene(s, .02, .1, 100, { size: 256 }).texture; pm.dispose(); return t;
}
// next door: a doorway in the dark, somebody else's desk inside it. Everything outside the opening is a black wall, so the light really comes through a hole.
export function doorway(m, { w, h, depth = .9 }) {
  const g = new THREE.Group(), black = new THREE.MeshBasicMaterial({ color: '#010302' }), add = (geo, mat, x, y, z, p = g) => { const q = new THREE.Mesh(geo, mat); q.position.set(x, y, z); p.add(q); return q; };
  const box = (a, b, c, r = .03) => new RoundedBoxGeometry(a, b, c, 2, r);
  // the wall it is cut in
  for (const k of [-1, 1]) add(new THREE.BoxGeometry(20, 30, .3), black, k * (w / 2 + 10), 15, -.16); add(new THREE.BoxGeometry(w + 1, 20, .3), black, 0, h + 10, -.16);
  // painted frame: linings, casing, threshold
  const paint = m.simple({ color: '#2f6650', roughness: .55, envMapIntensity: .15 }), wood = m.simple({ map: m.walnut.map, roughness: .7, color: '#cdbfae', envMapIntensity: .1 });
  const lining = m.simple({ color: '#1d4838', roughness: .75, envMapIntensity: 0 }); for (const k of [-1, 1]) { add(box(.16, h, depth), lining, k * (w / 2 + .02), h / 2, -depth / 2 + .1); add(box(.36, h + .30, .12), paint, k * (w / 2 + .20), h / 2 + .15, .1); } add(box(w, .16, depth), paint, 0, h + .02, -depth / 2 + .1); add(box(w + .76, .36, .12), paint, 0, h + .2, .1); add(box(w, .08, depth + .25), wood, 0, .02, -depth / 2 + .15);
  // the room behind: floor, back wall with a rail
  const fl = add(new THREE.PlaneGeometry(16, 9), wood, 0, 0, -4.5); fl.rotation.x = -Math.PI / 2; planar(fl.geometry, 'xy', 5.2); const back = add(new THREE.PlaneGeometry(16, 14), m.wall, 0, 7, -7.2); add(box(16, .42, .12), paint, 0, .21, -7.1);
  shadow(g); g.traverse(o => { if (o.material === black) o.receiveShadow = false; }); back.castShadow = false;
  // the floor on our side
  const street = add(new THREE.PlaneGeometry(26, 16), new THREE.MeshBasicMaterial({ color: '#010302' }), 0, -.02, 8); street.rotation.x = -Math.PI / 2; 
  // the light that comes out through the opening and dies on the floor before it reaches us
  const sc = document.createElement('canvas'); sc.width = 128; sc.height = 128; { const x = sc.getContext('2d'), im = x.createImageData(128, 128); for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const a = j / 127, k = Math.abs(i - 63.5) / 63.5, half = lerp(.46, .95, a), e = Math.pow(1 - a, 1.7) * Math.min(1, Math.max(0, (half - k) / lerp(.03, .35, a))); im.data.set([255, 255, 255, 255 * e], (j * 128 + i) * 4); } x.putImageData(im, 0, 0); }
  const sT = new THREE.CanvasTexture(sc), spill = add(new THREE.PlaneGeometry(w * 2.1, 7), new THREE.MeshBasicMaterial({ color: '#c98d54', map: sT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), .25, .012, 3.55); spill.rotation.x = -Math.PI / 2;
  // the door itself, standing open towards us
  const leaf = new THREE.Group(), D = .16, panel = m.simple({ color: '#234f3e', roughness: 1, envMapIntensity: 0 }); add(box(w, h - .06, D), paint, w / 2, h / 2, 0, leaf); for (const [y, hh] of [[h * .27, h * .36], [h * .72, h * .40]]) { add(box(w * .66, hh, .05, .012), panel, w / 2, y, -D / 2 - .008, leaf); add(box(w * .56, hh - w * .1, .05, .012), panel, w / 2, y, -D / 2 - .03, leaf); }
  leaf.children.slice(1).forEach(o => { o.userData.nocast = true; }); const knob = add(new THREE.SphereGeometry(.13, 24, 16), m.brassPolished, w - .26, h * .47, -D / 2 - .2, leaf); add(new THREE.CylinderGeometry(.05, .05, .2, 12), m.brassPolished, w - .26, h * .47, -D / 2 - .08, leaf).rotation.x = Math.PI / 2; add(new THREE.CylinderGeometry(.12, .12, .03, 20), m.brassPolished, w - .26, h * .47, -D / 2 - .02, leaf).rotation.x = Math.PI / 2;
  shadow(leaf); leaf.traverse(o => { if (o.userData.nocast) o.castShadow = false; }); leaf.position.set(-w / 2 - .16, 0, .22); g.add(leaf); spill.castShadow = spill.receiveShadow = false; return { group: g, leaf, street, knob, spill };
}
// a small side table
export function table(m, { w = 3, d = 2.2, h = 4 }) {
  const g = new THREE.Group(), wood = m.walnut, top = new THREE.Mesh(new RoundedBoxGeometry(w, .2, d, 3, .06), wood); top.position.y = -.1; planar(top.geometry, 'xz', 5.2); g.add(top); const ap = new THREE.Mesh(new RoundedBoxGeometry(w - .35, .62, d - .35, 2, .03), wood); ap.position.y = -.48; planar(ap.geometry, 'xy', 5.2); g.add(ap);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const l = new THREE.Mesh(new RoundedBoxGeometry(.24, h - .2, .24, 2, .04), wood); l.position.set(x * (w / 2 - .26), -.2 - (h - .2) / 2, z * (d / 2 - .26)); planar(l.geometry, 'xy', 5.2); g.add(l); } return shadow(g);
}
