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
// simply there, 'light' no sheet at all: the logo stands on the green wall, so dim or empty the scene yourself first. The logo comes from logos/current.
// The word arrives with its switch off, then the switch snaps up and the brass comes on. CLICK is when, in seconds after `at`: put switch_on.wav there
// (its snap is .072 s into the file) and end_chord.wav right behind it.
export const CLICK = .88;
const IX = 507.53, R = 54, ON = 54, OFF = 330, SEAM = 30; // the i in the logo's own units: centre, radius, dot when on, dot when off, gap under the dot
const pill = 'M' + (IX - R) + ' ' + ON + 'A' + R + ' ' + R + ' 0 0 1 ' + (IX + R) + ' ' + ON + 'V' + OFF + 'A' + R + ' ' + R + ' 0 0 1 ' + (IX - R) + ' ' + OFF + 'Z';
// the brass below a dot at height y: a pill's end, cut by a circle around the dot
function brass(y) {
  const d = OFF - y, RR = R + SEAM; if (d < SEAM + 2) return ''; const side = Math.sqrt(RR * RR - R * R); let x = R, yy = y + side;
  if (yy > OFF) { const a = (RR * RR - R * R + d * d) / (2 * d); yy = y + a; x = Math.sqrt(Math.max(0, RR * RR - a * a)); }
  return yy <= OFF ? `M${IX - R} ${yy}A${RR} ${RR} 0 0 0 ${IX + R} ${yy}V${OFF}A${R} ${R} 0 0 1 ${IX - R} ${OFF}Z` : `M${IX - x} ${yy}A${RR} ${RR} 0 0 0 ${IX + x} ${yy}A${R} ${R} 0 0 1 ${IX - x} ${yy}Z`;
}
export async function endcard(S, { at, line = '', from = 'up' } = {}) {
  const W = S.w, H = S.h, tall = H > W, logo = `logos/current/${tall ? 'stacked' : 'lockup'}-dark.svg`; const d = document.createElement('div'); d.style.cssText = `position:absolute;inset:0;background:${from === 'light' ? 'transparent' : C.green};z-index:9;opacity:.999;visibility:hidden;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;padding:0 ${tall ? 84 : 150}px;box-sizing:border-box`;
  const m = document.createElement('div'); m.style.cssText = 'overflow:hidden;padding:12px 0'; const svg = await (await fetch(asset(logo))).text(); m.innerHTML = svg; const s = m.querySelector('svg'); const vb = s.getAttribute('viewBox').split(/[ ,]+/).map(Number); const maxW = tall ? 760 : 940, maxH = tall ? 400 : 260; const k = Math.min(maxW / vb[2], maxH / vb[3]); s.setAttribute('width', vb[2] * k); s.setAttribute('height', vb[3] * k); s.style.display = 'block'; d.append(m);
  const disc = s.querySelector('#disc'), strip = s.querySelector('#strip'), lit = strip.getAttribute('d'); const well = document.createElementNS('http://www.w3.org/2000/svg', 'path'); well.setAttribute('d', pill); well.setAttribute('fill', '#050B08'); strip.before(well);
  const l = document.createElement('div'); l.textContent = line; l.style.cssText = `font:600 ${tall ? 46 : 44}px/1.3 "Plus Jakarta Sans",sans-serif;letter-spacing:-.015em;color:${C.bone};margin-top:${tall ? 44 : 38}px;max-width:${tall ? W - 168 : 1100}px`; d.append(l); root().append(d);
  if (from === 'up') S.hideFrom = at + .6; else if (from === 'cut') S.hideFrom = at + .05;
  S.dom.push(t => { const on = t >= at; d.style.visibility = on ? 'visible' : 'hidden'; if (!on) return; const a = seg(t, at, .55, ease.inOut); d.style.transform = from !== 'up' ? 'none' : `translateY(${(1 - a) * 100}%)`; s.style.transform = `translateY(${(1 - seg(t, at + .32, .46, ease.out)) * 115}%)`;
    // it leans, it resists, it goes: 90 ms from first give to the stop, then a rebound the eye barely catches
    const c = at + CLICK, lean = .10 * seg(t, c - .16, .11, ease.soft), snap = Math.pow(clamp((t - (c - .05)) / .09), 2); const go = t < c - .05 ? lean : .10 + .90 * snap, back = t > c + .04 ? Math.sin((t - c - .04) * 2 * Math.PI * 9) * Math.exp(-(t - c - .04) * 20) * .035 : 0; const u = clamp(go - Math.abs(back)), y = OFF + (ON - OFF) * u;
    disc.setAttribute('transform', `translate(0 ${y - ON})`); strip.setAttribute('d', u > .999 ? lit : brass(y) || 'M0 0'); well.setAttribute('opacity', .42 * (1 - seg(t, c, .16, ease.soft)));
    const b = seg(t, c + .16, .4, ease.out); l.style.opacity = b; l.style.transform = `translateY(${(1 - b) * 18}px)`; });
}
