// Week 2: the shop sign from set/props/room.js with its worn edges tidied, and one door stile with a pull handle, so you know which side of the glass you are on.
import { THREE, rand } from '../set/studio.js';
import { materials, lathe, profile, shadow, RoundedBoxGeometry } from '../set/base.js';
// The prop's paint wear lands in rows along the top and bottom edge and reads as tiny scrambled letters. Paint those two strips over, then chip the paint where a sign
// really gets knocked: the corners and round the two screw eyes, every chip a different size.
export function mend(sign, seed = 1) {
  sign.board.traverse(o => { const m = o.isMesh && o.material; if (!m || !m.map || !m.map.image || m.map.image.width !== 2048) return; const PW = 2048, PH = m.map.image.height, dark = o.position.z > 0 ? 1 : 2;
    for (const [t, col] of [[m.map, '#7d6850'], [m.bumpMap, '#383838'], [m.roughnessMap, '#00eb00']]) { const c = t.image, x = c.getContext('2d'), k = document.createElement('canvas'); k.width = PW; k.height = PH; k.getContext('2d').drawImage(c, 0, 0);
      const a = 150, b = PW - 150; for (const y of [0, 14, 28]) x.drawImage(k, a, 62, b - a, 34, a, y, b - a, 34); for (const y of [0, 14, 28]) x.drawImage(k, a, PH - 96, b - a, 34, a, PH - 34 - y, b - a, 34);
      x.fillStyle = col; const chip = (cx, cy, r, s, i) => { x.beginPath(); for (let j = 0; j < 15; j++) { const q = j / 15 * 6.283, rr = r * (.55 + .75 * rand(i * 31 + j + seed * 7 + dark * 13)); x.lineTo(cx + Math.cos(q) * rr * s, cy + Math.sin(q) * rr); } x.closePath(); x.fill(); };
      const e = PW * .355; chip(PW / 2 - e - 26, 2, 13, 2.1, 1); chip(PW / 2 - e + 40, 0, 7, 1.6, 2); chip(PW / 2 + e + 18, 1, 17, 1.5, 3); chip(120, 22, 10, 1.5, 4); chip(PW - 104, 30, 15, 1.2, 5); chip(PW - 170, 6, 8, 2.4, 6); chip(92, PH - 40, 16, 1.3, 7); chip(210, PH - 3, 9, 2.6, 8); chip(PW - 126, PH - 18, 12, 1.9, 9); t.needsUpdate = true; } });
  return sign;
}
// one upright of the door in the plane of the glass, with a brass pull on both faces
export async function stile(d, { x = -2.0, w = .5, y0 = -1.7, y1 = 4.5, hy = .25, len = 1.5 } = {}) {
  const m = await materials(), g = new THREE.Group(); let paint; d.group.traverse(o => { if (!paint && o.isMesh && o.material.bumpMap && o.material.color && o.material.color.getHexString() === '1b4231') paint = o.material; });
  const q = new THREE.Mesh(new RoundedBoxGeometry(w, y1 - y0, .44, 3, .05), paint || m.greenEnamel); q.position.set(x, (y0 + y1) / 2, 0); { const uv = q.geometry.attributes.uv, p = q.geometry.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getY(i) / 3 + .3, (p.getX(i) + p.getZ(i) * .7) / 3); } g.add(q);
  for (const s of [-1, 1]) { const bar = new THREE.Mesh(new THREE.CapsuleGeometry(.055, len, 8, 24), m.brassPolished); bar.position.set(x, hy, s * .50); g.add(bar); for (const e of [-1, 1]) { const f = lathe(profile([[.045, .30], [.04, .12], [.06, .05], [.12, .03], [.125, 0]], 24), m.brassPolished, 28); f.rotation.x = s * Math.PI / 2; f.position.set(x, hy + e * len * .40, s * .22); g.add(f); } }
  shadow(g, false); d.group.add(g); return g; // no shadow: it would fall across the sign
}
