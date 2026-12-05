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

/** Felt inside the track, sector borders and labels. */
function drawBase(svg) {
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
      'font-family': FONT,
    }, l.text.toUpperCase()));
  }
}

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/** One cell: a rect and its number; `shown` = false draws a closed cell. */
function drawCell(c, shown) {
  const g = s('g', { class: 'rt-cell', 'data-n': c.n });
  const rect = s('rect', { x: c.x + 1, y: c.y + 1, width: c.w - 2, height: c.h - 2, rx: 4, 'stroke-width': 1 });
  const text = s('text', {
    x: c.x + c.w / 2, y: c.y + c.h / 2 + 0.5, 'text-anchor': 'middle', 'dominant-baseline': 'central',
    'font-size': 15, 'font-weight': 700, fill: '#fbf7ef', 'font-family': FONT,
  });
  g.append(rect, text);
  const cell = { c, g, rect, text };
  paintCell(cell, shown);
  return cell;
}

function paintCell({ c, g, rect, text }, shown) {
  rect.setAttribute('fill', shown ? FILL[colorOf(c.n)] : 'rgba(255,255,255,0.07)');
  rect.setAttribute('stroke', shown ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.32)');
  text.textContent = shown ? String(c.n) : '';
  g.setAttribute('aria-label', shown ? String(c.n) : 'Closed cell');
}

function ring(c, stroke) {
  return s('rect', {
    x: c.x - 1, y: c.y - 1, width: c.w + 2, height: c.h + 2, rx: 6,
    fill: 'none', stroke, 'stroke-width': 3.5,
  });
}

export function renderRacetrack({ highlight } = {}) {
  const svg = s('svg', { viewBox: `-3 -3 ${W + 6} ${H + 6}`, class: 'racetrack', role: 'img', 'aria-label': 'Racetrack' });
  drawBase(svg);
  let hi = null;
  for (const c of cells()) {
    svg.append(drawCell(c, true).g);
    if (c.n === highlight) hi = c;
  }
  if (hi) svg.append(ring(hi, '#f1cf72'));
  return svg;
}

const RING = { found: '#7fe0a6', wrong: '#ff8a80', answer: '#f1cf72', target: '#f1cf72' };

/**
 * Racetrack with closed cells (Find / Name on racetrack); open ones show colour and number.
 * @param {object} opts
 * @param {Set<number>} [opts.open] numbers shown from the start
 * @param {(n:number)=>void} [opts.onTap] makes the cells tappable
 * @param {number} [opts.target] a cell marked with a pulsing ring (still closed)
 * @returns {{ el: SVGElement, reveal(n:number, state:'found'|'wrong'|'answer'): void }}
 */
export function renderTapTrack({ open = new Set(), onTap, target } = {}) {
  const svg = s('svg', {
    viewBox: `-3 -3 ${W + 6} ${H + 6}`, class: `racetrack tap-track${onTap ? ' is-tappable' : ''}`,
    role: 'group', 'aria-label': 'Racetrack',
  });
  drawBase(svg);
  const byNumber = new Map();
  for (const c of cells()) {
    const cell = drawCell(c, open.has(c.n));
    if (onTap) {
      cell.g.setAttribute('role', 'button');
      cell.g.addEventListener('click', () => onTap(c.n));
    }
    svg.append(cell.g);
    byNumber.set(c.n, cell);
  }
  let targetRing = null;
  if (target != null && byNumber.has(target)) {
    targetRing = ring(byNumber.get(target).c, RING.target);
    targetRing.setAttribute('class', 'rt-target');
    svg.append(targetRing);
  }
  return {
    el: svg,
    reveal(n, state) {
      const cell = byNumber.get(n);
      if (!cell) return;
      if (n === target) targetRing?.remove();
      paintCell(cell, true);
      svg.append(ring(cell.c, RING[state]));
    },
  };
}
