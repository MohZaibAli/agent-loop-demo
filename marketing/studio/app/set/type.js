// Words over the picture, and the shared end card. Pure functions of time, no GSAP needed.
import { C, seg, ease, clamp, asset } from './studio.js';
const root = () => document.getElementById('root');
// say(S, [{ at, out, text: 'one\ntwo', y: 'top'|'low'|number(px), x, size, color, align }]) . Each line slides up from behind its own baseline.
export function say(S, items) {
  const W = S.w, H = S.h, tall = H > W;
  items.forEach(it => { const d = document.createElement('div'); const size = it.size || (tall ? 104 : 96), pad = tall ? 84 : 110; const y = it.y === undefined || it.y === 'top' ? (tall ? 210 : 100) : it.y === 'low' ? null : it.y;
    d.style.cssText = `position:absolute;left:${it.x ?? pad}px;${it.align === 'center' ? `left:0;width:${W}px;text-align:center;` : `max-width:${W - 2 * pad}px;`}${y === null ? `bottom:${tall ? 300 : 110}px` : `top:${y}px`};font:800 ${size}px/1.04 "Plus Jakarta Sans",sans-serif;letter-spacing:-.035em;color:${it.color || C.bone};z-index:5;visibility:hidden`;
    const spans = it.text.split('\n').map(l => { const m = document.createElement('div'); m.style.cssText = 'overflow:hidden;padding:.06em 0 .16em;margin-bottom:-.16em;white-space:nowrap'; const q = document.createElement('div'); q.textContent = l; q.style.cssText = 'will-change:transform'; m.append(q); d.append(m); return q; }); root().append(d);
    S.dom.push(t => { const on = t >= it.at && t < it.out; d.style.visibility = on ? 'visible' : 'hidden'; if (!on) return; spans.forEach((q, i) => { q.style.transform = `translateY(${(1 - seg(t, it.at + i * .07, .42, ease.out)) * 118}%)`; }); d.style.opacity = 1 - seg(t, it.out - .18, .18, ease.linear); }); });
}
// endcard(S, { at, line, from }): the closing logo with one line under it. from: 'up' a flat green sheet rises over the picture, 'cut' the green is
// simply there, 'light' no sheet at all: the logo stands on the green wall, so dim or empty the scene yourself first. The logo comes from logos/current, so changing the logo changes every film.
export async function endcard(S, { at, line = '', logo = 'logos/current/lockup-dark.svg', from = 'up' } = {}) {
  const W = S.w, H = S.h, tall = H > W; const d = document.createElement('div'); d.style.cssText = `position:absolute;inset:0;background:${from === 'light' ? 'transparent' : C.green};z-index:9;opacity:.999;visibility:hidden;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;padding:0 ${tall ? 84 : 150}px;box-sizing:border-box`;
  const m = document.createElement('div'); m.style.cssText = 'overflow:hidden;padding:12px 0'; const svg = await (await fetch(asset(logo))).text(); m.innerHTML = svg; const s = m.querySelector('svg'); const vb = s.getAttribute('viewBox').split(/[ ,]+/).map(Number); const maxW = tall ? W - 168 : 940, maxH = tall ? 300 : 260; const k = Math.min(maxW / vb[2], maxH / vb[3]); s.setAttribute('width', vb[2] * k); s.setAttribute('height', vb[3] * k); s.style.display = 'block'; d.append(m);
  const l = document.createElement('div'); l.textContent = line; l.style.cssText = `font:600 ${tall ? 46 : 44}px/1.3 "Plus Jakarta Sans",sans-serif;letter-spacing:-.015em;color:${C.bone};margin-top:${tall ? 44 : 38}px;max-width:${tall ? W - 168 : 1100}px`; d.append(l); root().append(d);
  if (from === 'up') S.hideFrom = at + .6; else if (from === 'cut') S.hideFrom = at + .05;
  S.dom.push(t => { const on = t >= at; d.style.visibility = on ? 'visible' : 'hidden'; if (!on) return; const a = seg(t, at, .55, ease.inOut); d.style.transform = from !== 'up' ? 'none' : `translateY(${(1 - a) * 100}%)`; s.style.transform = `translateY(${(1 - seg(t, at + .38, .5, ease.out)) * 115}%)`; const b = seg(t, at + .72, .4, ease.out); l.style.opacity = b; l.style.transform = `translateY(${(1 - b) * 18}px)`; });
}
