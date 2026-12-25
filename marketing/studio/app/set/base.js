// Materials and the three things in every shot: desk, wall, lamp. Plus the phone and the logo in 3D.
import { THREE, tex, C, asset, clamp } from './studio.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
export { RoundedBoxGeometry };
const shadow = (o, c = true, r = true) => { o.traverse(m => { if (m.isMesh) { m.castShadow = c; m.receiveShadow = r; } }); return o; };
export { shadow };
let M;
export async function materials() {
  if (M) return M;
  const [wa, wr, wb, br, bs, pa, pb, lb, pl] = await Promise.all([tex('walnut.jpg', { srgb: true, repeat: [.9, .9] }), tex('walnut_rough.jpg', { repeat: [.9, .9] }), tex('walnut_bump.jpg', { repeat: [.9, .9] }), tex('brass_rough.jpg'), tex('brush.jpg', { repeat: [1, 2] }), tex('paper.jpg', { srgb: true }), tex('paper_bump.jpg', { repeat: [2, 2] }), tex('leather_bump.jpg', { repeat: [2, 2] }), tex('plaster_bump.jpg', { repeat: [4, 3] })]);
  const P = o => new THREE.MeshPhysicalMaterial(o), St = o => new THREE.MeshStandardMaterial(o); // St is about half the cost: use it for anything that fills the frame
  M = {
    walnut: St({ map: wa, roughnessMap: wr, roughness: .82, color: '#c9d2c8', bumpMap: wb, bumpScale: .55 }),
    brass: St({ color: '#c8924a', metalness: 1, roughness: .62, roughnessMap: br, bumpMap: bs, bumpScale: .12, envMapIntensity: 2.4 }),
    brassPolished: St({ color: '#cf9550', metalness: 1, roughness: .30, envMapIntensity: 1.9 }),
    steel: St({ color: '#b9bcb8', metalness: 1, roughness: .34, envMapIntensity: 2 }),
    paper: St({ map: pa, bumpMap: pb, bumpScale: .35, roughness: .92 }),
    leather: P({ color: '#22463a', bumpMap: lb, bumpScale: 1.6, roughness: .52, clearcoat: .18, clearcoatRoughness: .5 }),
    ceramic: P({ color: '#e9e2d2', roughness: .34, clearcoat: .6, clearcoatRoughness: .22 }),
    black: P({ color: '#15171a', roughness: .5, clearcoat: .3, clearcoatRoughness: .4 }),
    rubber: St({ color: '#1b1d1f', roughness: .72 }),
    glass: P({ color: '#ffffff', roughness: .06, metalness: 0, transmission: 0, transparent: true, opacity: .16, envMapIntensity: 2.2 }),
    greenEnamel: P({ color: '#1f4a39', roughness: .3, clearcoat: .8, clearcoatRoughness: .14 }),
    greenMatte: St({ color: C.green, roughness: .68 }), boneMatte: St({ color: C.bone, roughness: .7 }), brassPaint: P({ color: C.brass, roughness: .5, clearcoat: .25, clearcoatRoughness: .4 }),
    wall: St({ color: '#2c5f49', bumpMap: pl, bumpScale: .5, roughness: .95, envMapIntensity: .5 }),
    std: P, simple: St,
  };
  return M;
}
export async function desk(S) {
  const m = await materials(); const g = new THREE.Group(); const top = new THREE.Mesh(new RoundedBoxGeometry(22, .5, 10, 3, .06), m.walnut); top.position.set(0, -.25, .55); planar(top.geometry, 'xz', 5.2); g.add(top);
  const front = new THREE.Mesh(new THREE.BoxGeometry(21.6, 5, .3), m.walnut); front.position.set(0, -3, 5.6); planar(front.geometry, 'xy', 5.2); g.add(front); shadow(g); top.castShadow = true; S.add(g); return g;
}
export async function wall(S) { const m = await materials(); const w = new THREE.Mesh(new THREE.PlaneGeometry(44, 24), m.wall); w.position.set(0, 7, -4.6); w.receiveShadow = true; S.add(w); return w; }
// planar UVs in world units, so textures keep their real scale. size = units covered by one repeat
export function planar(geo, plane = 'xz', size = 6) { const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = plane === 'xz' ? p.getZ(i) : p.getY(i); uv.setXY(i, a / size, b / size * 2); } uv.needsUpdate = true; }
// points may run either way: they are ordered bottom to top so the surface faces outward
export const lathe = (pts, mat, seg = 72) => new THREE.Mesh(new THREE.LatheGeometry((pts[0][1] > pts[pts.length - 1][1] ? [...pts].reverse() : pts).map(p => new THREE.Vector2(p[0], p[1])), seg), mat);
// smooth lathe profile from control points
export const profile = (pts, n = 60) => new THREE.SplineCurve(pts.map(p => new THREE.Vector2(p[0], p[1]))).getPoints(n).map(p => [Math.max(0, p.x), p.y]);
// extrude a 2D shape with a soft bevelled edge
export function slab(shape, depth, mat, bevel = .015, seg = 5) { const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(.001, depth - 2 * bevel), bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: seg, curveSegments: 24 }); g.translate(0, 0, bevel); return new THREE.Mesh(g, mat); }
export function rrect(w, h, r) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2, h / 2); s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s; }

// Banker's lamp with a green glass shade and a pull chain. lamp.set(k) turns it on (0..1); lamp.pull(k) moves the chain.
export async function lamp(S, { x = -3.4, z = -1.6, scale = 1 } = {}) {
  const m = await materials(), g = new THREE.Group();
  const base = lathe(profile([[0, .62], [.15, .60], [.19, .48], [.34, .36], [.66, .27], [.95, .20], [1.06, .13], [1.07, .05], [1.05, 0]], 90), m.brassPolished); g.add(base);
  const stem = lathe([[.0, .3], [.13, .3], [.13, .42], [.085, .5], [.075, 1.1], [.12, 1.16], [.12, 1.24], [.075, 1.3], [.07, 3.0], [.11, 3.06], [.11, 3.16], [.06, 3.24], [.06, 4.0], [0, 4.0]], m.brassPolished, 40); g.add(stem);
  const finial = lathe(profile([[0, .26], [.07, .22], [.05, .13], [.12, .08], [.13, 0]], 24), m.brassPolished, 32); finial.position.y = 4.05; g.add(finial);
  const glass = m.std({ color: '#17614a', roughness: .16, clearcoat: 1, clearcoatRoughness: .06, side: THREE.DoubleSide, emissive: '#1d7a55', emissiveIntensity: 0, envMapIntensity: 1.6 }), inner = new THREE.MeshStandardMaterial({ color: '#fff4dc', emissive: '#ffd79a', emissiveIntensity: 0, side: THREE.BackSide, roughness: .6 });
  // half-barrel shade
  const sh = (r, mat) => { const geo = new THREE.CylinderGeometry(r, r * 1.0, 3.3, 64, 1, true, 0, Math.PI); const q = new THREE.Mesh(geo, mat); q.rotation.set(0, 0, Math.PI / 2); return q; };
  const shade = new THREE.Group(), a = sh(.72, glass), b = sh(.69, inner); shade.add(a, b);
  for (const s of [-1, 1]) { const cap = new THREE.Mesh(new THREE.CircleGeometry(.72, 48, 0, Math.PI), glass); cap.position.x = s * 1.65; cap.rotation.y = s * Math.PI / 2; shade.add(cap); }
  for (const s of [-1, 1]) { const rim = new THREE.Mesh(new THREE.BoxGeometry(3.34, .045, .045), m.brassPolished); rim.position.set(0, 0, s * .715); shade.add(rim); }
  const bulb = new THREE.Mesh(new THREE.CapsuleGeometry(.12, 1.3, 8, 20), new THREE.MeshBasicMaterial({ color: '#000' })); bulb.rotation.z = Math.PI / 2; bulb.position.y = .26; shade.add(bulb); shade.position.y = 3.35; shade.rotation.x = -.10; g.add(shade);
  const chain = new THREE.Group(); const bead = new THREE.SphereGeometry(.026, 12, 8); for (let i = 0; i < 17; i++) { const q = new THREE.Mesh(bead, m.brassPolished); q.position.y = -i * .056; chain.add(q); } const drop = new THREE.Mesh(new THREE.SphereGeometry(.07, 20, 14), m.brassPolished); drop.position.y = -1.0; drop.scale.y = 1.25; chain.add(drop); chain.position.set(.75, 3.5, .45); g.add(chain);
  shadow(g); shade.traverse(o => { if (o.isMesh) o.castShadow = false; }); for (const o of [stem, finial]) { o.castShadow = false; o.receiveShadow = false; } g.position.set(x, 0, z); g.scale.setScalar(scale); S.add(g);
  S.lamp.position.set(x, 3.75 * scale, z + .1); S.lamp.target.position.set(x + 1.5, 0, z + 1.9); S.lamp.angle = 1.12; S.lamp.penumbra = .7;
  const glow = new THREE.PointLight('#ffd3a0', 0, 16, 1.35); glow.position.set(x + .2, 4.9 * scale, z - 1.1); S.add(glow);
  const api = { group: g, chain, shade, set(k) { inner.emissiveIntensity = .95 * k; glass.emissiveIntensity = .30 * k; bulb.material.color.set('#ffe2ad').multiplyScalar(.02 + 2.6 * k); S.lamp.intensity = 92 * k; glow.intensity = 12 * k; S.scene.environmentIntensity = .12 + .30 * k; }, pull(k) { chain.position.y = 3.5 - .16 * k; } }; api.set(1); return api;
}

// The phone. screen.draw(key, (ctx, w, h) => {...}) repaints only when key changes. lay(): flat on the desk; stand(): upright.
export async function phone(S, { x = 0, z = 1, ry = 0, upright = false } = {}) { // upright: true if it ever stands or lifts, so its screen can light the scene
  const m = await materials(), g = new THREE.Group(), body = new THREE.Group(); const W = .78, H = 1.62, D = .085, R = .125;
  const frame = slab(rrect(W, H, R), D, m.std({ color: '#2a2c2e', metalness: .9, roughness: .32, envMapIntensity: 1.6 }), .018, 6); body.add(frame);
  const face = new THREE.Mesh(new THREE.ShapeGeometry(rrect(W - .022, H - .022, R - .011), 24), m.std({ color: '#030404', roughness: .09, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.1 })); face.position.z = D + .001; body.add(face);
  const cw = 720, ch = Math.round(720 * (H - .07) / (W - .07)); const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const ctx = cv.getContext('2d'); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  const sg = new THREE.ShapeGeometry(rrect(W - .07, H - .07, R - .035), 24); const p = sg.attributes.position, uv = sg.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (W - .07) + .5, p.getY(i) / (H - .07) + .5);
  const lit = new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); const scr = new THREE.Mesh(sg, lit); scr.position.z = D + .0025; body.add(scr);
  for (const [yy, hh] of [[.36, .1], [.18, .16], [-.02, .16]]) { const b = new THREE.Mesh(new RoundedBoxGeometry(.018, hh, .035, 2, .008), frame.material); b.position.set(-W / 2 - .004, yy + .2, D / 2); body.add(b); }
  const lightUp = new THREE.PointLight('#fff2da', 0, 5, 2); lightUp.position.set(0, 0, .55); lightUp.visible = upright; body.add(lightUp);
  shadow(body); scr.castShadow = scr.receiveShadow = false; face.castShadow = false; g.add(body); g.position.set(x, 0, z); g.rotation.y = ry; S.add(g); let key = null, level = 1;
  const api = {
    group: g, body, ctx, cw, ch, lay() { body.rotation.x = -Math.PI / 2; body.position.set(0, 0, 0); return api; }, stand(tilt = -.2, y = .82) { body.rotation.x = tilt; body.position.y = y; return api; },
    draw(k, fn) { if (k !== key) { key = k; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cw, ch); if (fn) fn(ctx, cw, ch); t.needsUpdate = true; } return api; },
    // brightness 0..1 and how much light the screen throws on the desk
    bright(k, col) { level = k; lit.color.setScalar(1.05 * k); lightUp.intensity = body.rotation.x < -1.3 ? 0 : 1.2 * k; if (col) lightUp.color.set(col); return api; },
  }; api.lay().draw('off').bright(0); return api;
}
// the product's own screens, drawn the same way in every film
const F = (w, s) => `${w} ${s}px "Plus Jakarta Sans"`;
const SB = '#e9961c'; // brass as painted on the phone: the film grade turns this into our #F0B64A
export const screens = {
  text: (biz, lines) => (x, w, h) => { x.fillStyle = '#0c1712'; x.fillRect(0, 0, w, h); x.fillStyle = '#9fb5a8'; x.font = F(600, 38); x.textAlign = 'center'; x.fillText(biz, w / 2, 170); x.fillStyle = C.bone; const lh = 62, bh = lines.length * lh + 76; x.beginPath(); x.roundRect(48, 240, w - 150, bh, 46); x.fill(); x.fillStyle = C.ink; x.textAlign = 'left'; x.font = F(600, 46); lines.forEach((l, i) => x.fillText(l, 94, 318 + i * lh)); },
  ringing: (biz, sub = 'is calling') => (x, w, h) => { x.fillStyle = '#12251d'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.fillStyle = C.bone; x.font = F(700, 74); biz.split('\n').forEach((l, i) => x.fillText(l, w / 2, 360 + i * 88)); x.fillStyle = '#a9bfb2'; x.font = F(500, 44); x.fillText(sub, w / 2, 372 + biz.split('\n').length * 88); x.fillStyle = SB; x.beginPath(); x.roundRect(96, h - 400, w - 192, 150, 75); x.fill(); x.fillStyle = C.ink; x.font = F(700, 52); x.fillText('Answer', w / 2, h - 306); },
  oncall: (biz, time) => (x, w, h) => { x.fillStyle = '#12251d'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.fillStyle = C.bone; x.font = F(700, 74); biz.split('\n').forEach((l, i) => x.fillText(l, w / 2, 360 + i * 88)); x.fillStyle = SB; x.font = F(600, 60); x.fillText(time, w / 2, 392 + biz.split('\n').length * 88); },
  booked: (big, small) => (x, w, h) => { x.fillStyle = C.bone; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.fillStyle = C.green; x.font = F(800, 92); big.split('\n').forEach((l, i) => x.fillText(l, w / 2, h / 2 - 60 + i * 104)); x.font = F(600, 44); x.fillText(small, w / 2, h / 2 + 20 + big.split('\n').length * 104); },
};
// Extruded logo from a flat SVG. Returns {group, parts:{id: mesh}} centred, `height` units tall, facing +z.
export async function logo3d(file, { height = 1, depth = .16, bevel = .02, mat } = {}) {
  const m = await materials(); const txt = await (await fetch(asset(file))).text(); const d = new SVGLoader().parse(txt); const vb = (txt.match(/viewBox="([^"]+)"/) || [])[1].split(/[ ,]+/).map(Number); const k = height / vb[3]; const g = new THREE.Group(), parts = {};
  d.paths.forEach((p, i) => { const fill = (p.userData.style.fill || '#000'); if (fill === 'none') return; const col = fill.toLowerCase(); const mm = mat ? mat(col, p.userData.node.id) : (col === C.brass.toLowerCase() || col === '#f0b64a' ? m.brass : col === C.bone.toLowerCase() ? m.boneMatte : m.greenEnamel);
    const q = new THREE.Group(); SVGLoader.createShapes(p).forEach(s => { const geo = new THREE.ExtrudeGeometry(s, { depth: (depth - 2 * bevel) / k, bevelEnabled: true, bevelSize: bevel / k, bevelThickness: bevel / k, bevelOffset: -bevel / k, bevelSegments: 5, curveSegments: 20 }); geo.scale(k, -k, k); const idx = geo.index; if (!idx) { const a = geo.attributes; for (const n of ['position', 'normal', 'uv']) { const at = a[n], z = at.itemSize; for (let j = 0; j < at.count; j += 3) for (let e = 0; e < z; e++) { const o = at.array[(j + 1) * z + e]; at.array[(j + 1) * z + e] = at.array[(j + 2) * z + e]; at.array[(j + 2) * z + e] = o; } } } geo.computeVertexNormals(); geo.translate(-(vb[0] + vb[2] / 2) * k, (vb[1] + vb[3] / 2) * k, bevel); q.add(new THREE.Mesh(geo, mm)); }); g.add(q); parts[p.userData.node.id || 'p' + i] = q; });
  shadow(g); return { group: g, parts, width: vb[2] * k, height };
}
