// Racetrack: the 37 numbers in wheel order around an oval, as printed on the
// table for call bets. Zero sits at the right end; sectors are labelled inside.
//
//   top row (18 cells, left → right):     5 24 16 33 … 3 26
//   right end:                            0
//   bottom row (17 cells, right → left):  32 15 19 … 8 23
//   left end:                             10

import { colorOf } from './wheel.js';

const NS = 'http://www.w3.org/2000/svg';
const W = 540;
const ROW = 34;
const H = ROW * 3;
const TOP = [5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const BOTTOM_FROM_RIGHT = [32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23];
const TOP_W = W / TOP.length;
const BOTTOM_W = W / BOTTOM_FROM_RIGHT.length;

const FILL = { red: '#c8343b', black: '#1d211f', green: '#1f7a49' };

function s(tag, attrs, text) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs ?? {})) el.setAttribute(k, String(v));
  if (text != null) el.textContent = text;
  return el;
}

function cells() {
  const list = TOP.map((n, i) => ({ n, x: i * TOP_W, y: 0, w: TOP_W, h: ROW }));
  list.push({ n: 0, x: W - TOP_W, y: ROW, w: TOP_W, h: ROW });
  BOTTOM_FROM_RIGHT.forEach((n, i) => list.push({ n, x: W - (i + 1) * BOTTOM_W, y: 2 * ROW, w: BOTTOM_W, h: ROW }));
  list.push({ n: 10, x: 0, y: ROW, w: TOP_W, h: ROW });
  return list;
}

// Sector borders inside the track: x on the top edge → x on the bottom edge.
const DIVIDERS = [
  { top: 4 * TOP_W, bottom: W - 10 * BOTTOM_W },                // Tiers | Orphelins
  { top: 9 * TOP_W, bottom: W - 7 * BOTTOM_W },                 // Orphelins | Voisins
  { top: 14 * TOP_W, bottom: W - 2 * BOTTOM_W, dashed: true },  // Voisins | Zero
];

const LABELS = [
  { text: 'Tiers', x: 100 },
  { text: 'Orphelins', x: 232 },
  { text: 'Voisins', x: 371 },
  { text: 'Zero', x: 478 },
];

export function renderRacetrack({ highlight } = {}) {
  const svg = s('svg', { viewBox: `-3 -3 ${W + 6} ${H + 6}`, class: 'racetrack', role: 'img', 'aria-label': 'Racetrack' });

  svg.append(s('rect', { x: TOP_W, y: ROW, width: W - 2 * TOP_W, height: ROW, fill: 'rgba(0,0,0,0.16)' }));
  for (const d of DIVIDERS) {
    svg.append(s('line', {
      x1: d.top, y1: ROW, x2: d.bottom, y2: 2 * ROW,
      stroke: 'rgba(255,255,255,0.45)', 'stroke-width': 1.5,
      'stroke-dasharray': d.dashed ? '4 4' : 'none',
    }));
  }
  for (const l of LABELS) {
    svg.append(s('text', {
      x: l.x, y: ROW * 1.5, 'text-anchor': 'middle', 'dominant-baseline': 'central',
      'font-size': 12, 'font-weight': 700, 'letter-spacing': 1, fill: '#e2c27a',
      'font-family': 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    }, l.text.toUpperCase()));
  }

  let hi = null;
  for (const c of cells()) {
    const g = s('g', { class: 'rt-cell' });
    g.append(s('rect', {
      x: c.x + 1, y: c.y + 1, width: c.w - 2, height: c.h - 2, rx: 4,
      fill: FILL[colorOf(c.n)], stroke: 'rgba(255,255,255,0.28)', 'stroke-width': 1,
    }));
    g.append(s('text', {
      x: c.x + c.w / 2, y: c.y + c.h / 2 + 0.5, 'text-anchor': 'middle', 'dominant-baseline': 'central',
      'font-size': 15, 'font-weight': 700, fill: '#fbf7ef',
      'font-family': 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    }, String(c.n)));
    svg.append(g);
    if (c.n === highlight) hi = c;
  }

  if (hi) {
    svg.append(s('rect', {
      x: hi.x - 1, y: hi.y - 1, width: hi.w + 2, height: hi.h + 2, rx: 6,
      fill: 'none', stroke: '#f1cf72', 'stroke-width': 3.5,
    }));
  }
  return svg;
}
