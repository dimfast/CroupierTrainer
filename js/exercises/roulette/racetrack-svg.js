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

// Sector borders inside the track: cells before the border in TOP (from the left)
// and in BOTTOM_FROM_RIGHT (from the right).
const BORDERS = [
  { top: 4, bottom: 10 },               // Tiers | Orphelins
  { top: 9, bottom: 7 },                // Orphelins | Voisins
  { top: 14, bottom: 2, dashed: true }, // Voisins | Zero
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
  for (const d of BORDERS) {
    svg.append(s('line', {
      x1: d.top * TOP_W, y1: ROW, x2: W - d.bottom * BOTTOM_W, y2: 2 * ROW,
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

// ---------- vertical racetrack for tapping (Find on racetrack) ----------
//
// The same track turned a quarter counterclockwise: 0 at the top, clockwise order
// runs 26 → 0 → 32 down the right column → 10 at the bottom → 5 up the left column.

const VW = 300;
const VH = 540;
const COL = 104;
const LEFT = TOP.slice().reverse();                 // 26 3 35 … 5, top → bottom
const LEFT_H = VH / LEFT.length;
const RIGHT_H = VH / BOTTOM_FROM_RIGHT.length;      // 32 15 … 23, top → bottom
const V_LABELS = [
  { text: 'Tiers', y: 440 },
  { text: 'Orphelins', y: 306 },
  { text: 'Voisins', y: 172 },
  { text: 'Zero', y: 58 },
];

function verticalCells() {
  const list = LEFT.map((n, i) => ({ n, x: 0, y: i * LEFT_H, w: COL, h: LEFT_H }));
  list.push({ n: 0, x: COL, y: 0, w: VW - 2 * COL, h: LEFT_H });
  BOTTOM_FROM_RIGHT.forEach((n, j) => list.push({ n, x: VW - COL, y: j * RIGHT_H, w: COL, h: RIGHT_H }));
  list.push({ n: 10, x: COL, y: VH - LEFT_H, w: VW - 2 * COL, h: LEFT_H });
  return list;
}

const RING = { found: '#7fe0a6', wrong: '#ff8a80', answer: '#f1cf72' };

/**
 * Tap racetrack: closed cells, open ones show colour and number.
 * @param {object} opts
 * @param {Set<number>} [opts.open] numbers shown from the start
 * @param {(n:number)=>void} [opts.onTap]
 * @returns {{ el: SVGElement, reveal(n:number, state:'found'|'wrong'|'answer'): void }}
 */
export function renderTapTrack({ open = new Set(), onTap } = {}) {
  const svg = s('svg', { viewBox: `-2 -2 ${VW + 4} ${VH + 4}`, class: 'tap-track', role: 'group', 'aria-label': 'Racetrack' });

  svg.append(s('rect', { x: COL, y: LEFT_H, width: VW - 2 * COL, height: VH - 2 * LEFT_H, fill: 'rgba(0,0,0,0.16)' }));
  for (const d of BORDERS) {
    svg.append(s('line', {
      x1: COL, y1: VH - d.top * LEFT_H, x2: VW - COL, y2: d.bottom * RIGHT_H,
      stroke: 'rgba(255,255,255,0.45)', 'stroke-width': 1.5,
      'stroke-dasharray': d.dashed ? '4 4' : 'none',
    }));
  }
  for (const l of V_LABELS) {
    svg.append(s('text', {
      x: VW / 2, y: l.y, 'text-anchor': 'middle', 'dominant-baseline': 'central',
      'font-size': 11, 'font-weight': 700, 'letter-spacing': 1, fill: '#e2c27a',
      'font-family': 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    }, l.text.toUpperCase()));
  }

  const byNumber = new Map();
  for (const c of verticalCells()) {
    const g = s('g', { class: 'tt-cell', 'data-n': c.n, role: 'button', 'aria-label': open.has(c.n) ? String(c.n) : 'Closed cell' });
    const rect = s('rect', { x: c.x + 1.5, y: c.y + 1.5, width: c.w - 3, height: c.h - 3, rx: 5 });
    const text = s('text', {
      x: c.x + c.w / 2, y: c.y + c.h / 2 + 0.5, 'text-anchor': 'middle', 'dominant-baseline': 'central',
      'font-size': 16, 'font-weight': 700, fill: '#fbf7ef',
      'font-family': 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    });
    g.append(rect, text);
    svg.append(g);
    const cell = { c, g, rect, text };
    byNumber.set(c.n, cell);
    paint(cell, open.has(c.n));
    if (onTap) g.addEventListener('click', () => onTap(c.n));
  }

  function paint({ c, rect, text }, shown) {
    rect.setAttribute('fill', shown ? FILL[colorOf(c.n)] : 'rgba(255,255,255,0.07)');
    rect.setAttribute('stroke', shown ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.32)');
    rect.setAttribute('stroke-width', 1);
    text.textContent = shown ? String(c.n) : '';
  }

  return {
    el: svg,
    reveal(n, state) {
      const cell = byNumber.get(n);
      if (!cell) return;
      paint(cell, true);
      const { c } = cell;
      svg.append(s('rect', {
        x: c.x - 0.5, y: c.y - 0.5, width: c.w + 1, height: c.h + 1, rx: 6,
        fill: 'none', stroke: RING[state], 'stroke-width': 3.5, class: `tt-ring is-${state}`,
      }));
    },
  };
}
