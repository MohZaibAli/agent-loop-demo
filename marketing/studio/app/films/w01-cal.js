// Week 1's calendar: the easel from set/props/paper.js with its own pad. Days in big letters, a note at the bottom, and every sheet can be torn on its own.
import { THREE, clamp, lerp, rand } from '../set/studio.js';
import { calendar, hand, ink } from '../set/props/paper.js';
import { sheet, page, setup, stockMat, edgeMat, toTex, canvas, stock, peel, contact, PRINT, F, TH, smooth } from './w01-paper.js';
export const W = 1.12, H = 1.34, LEAN = .24, PW = 1200, PH = 1436, BLUE = '#2b5ae2';
export const dayFace = (day, date) => page(PW, PH, (x, w) => {
  x.fillStyle = PRINT; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.letterSpacing = '-2px'; x.font = F(700, 104); x.fillText(date, w / 2, 318); x.fillRect(92, 376, w - 184, 7);
  x.font = F(800, 452); x.letterSpacing = '-20px'; x.fillText(day, w / 2 - 10, 1000); x.letterSpacing = '0px'; x.fillRect(92, 1226, w - 184, 7);
}, { seed: 70 + date.length + day.charCodeAt(0) % 7 });
// the last page of the pad: no print, a few words in someone else's hand
export const noteFace = lines => { const p = page(PW, PH, () => {}, { seed: 61 }), x = p.tex.image.getContext('2d'); x.globalCompositeOperation = 'multiply'; lines.forEach(([t, a, b, s], i) => ink(x, hand(t, a, b, s, { seed: 41 + i * 7, slant: .20, lean: .035, pen: .098 }), 1, BLUE)); x.globalCompositeOperation = 'source-over'; p.tex.needsUpdate = true; return p; };
export async function padOf(S, opts, faces) { // faces: top sheet first
  const m = await setup(); edgeMat(m); const cal = await calendar(S, { ry: 0, day: 4, weekday: 'Monday', ...opts }), pad = cal.top.parent, old = pad.children.filter(c => c.shape), y0 = old[0].position.y; old.forEach(o => pad.remove(o));
  const bc = canvas(300, 359); stock(bc.getContext('2d'), 300, 359, 9, '#f6f1e6'); const back = stockMat(m, toTex(bc)); const n = faces.length;
  const sheets = faces.map((f, i) => { const s = sheet({ w: W, h: H, nx: 24, nz: 30, front: stockMat(m, f.tex), back }); s.userData.home = new THREE.Vector3((rand(i * 5 + 8) - .5) * .008, y0 + TH * 1.15 * (n - 1 - i), 0); s.position.copy(s.userData.home); s.rotation.order = 'YXZ'; pad.add(s); return s; });
  cal.group.traverse(o => { if (o.isMesh && Math.abs(o.position.x) > .55 && /Lathe|Cylinder/.test(o.geometry.type)) o.castShadow = false; }); // the knobs' tiny shadow lands on the page as a dirty smudge
  return { ...cal, pad, sheets, m, y0 };
}
export const restCurl = (i, k = 1) => ({ phi: .74 + .05 * rand(i + 8), at: .87 * .40, turn: .30 * k, soft: .22 });
// k 0..1: the loose corner rolls toward us and the roll runs up to the bar
export const peelAt = (i, k) => { const R = restCurl(i), a = smooth(0, .45, k), b = smooth(.2, 1, k); return { phi: lerp(lerp(R.phi, .60, a), .10, b), at: lerp(lerp(R.at, .10, a), -H / 2 + .13, b), turn: lerp(lerp(R.turn, 1.35, a), 2.0, b), soft: lerp(.22, .46, a), flop: .55 * b }; };
export { peel };
