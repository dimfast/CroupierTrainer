// Draws a picture bet: one cell (no number), grid stubs around it, chips,
// and — only when street / six line bets are present — the outer double
// line on the right with dashed extensions.
//
// Coordinates: the cell spans 100..300 in a 400-high viewBox. Without the
// outer line the viewBox is 400 wide, with it 540 wide; the CSS keeps the
// height fixed so the cell is the same size in both cases.

import { hasOutsideLine } from './payouts.js';

const NS = 'http://www.w3.org/2000/svg';

export const POSITIONS = {
  straight: { '': [200, 200] },
  split: { top: [200, 100], bottom: [200, 300], left: [100, 200], right: [300, 200] },
  corner: { 'top-left': [100, 100], 'top-right': [300, 100], 'bottom-left': [100, 300], 'bottom-right': [300, 300] },
  street: { '': [440, 200] },
  sixline: { top: [440, 100], bottom: [440, 300] },
};

const COLORS = {
  line: 'rgba(255, 255, 255, 0.62)',
  chip: '#c8343b',
  chipEdge: '#9f252c',
  chipMark: '#fbf7ef',
  countText: '#8f1f26',
};

function s(tag, attrs, ...children) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs ?? {})) el.setAttribute(k, String(v));
  for (const c of children) if (c) el.append(c);
  return el;
}

function line(x1, y1, x2, y2, extra) {
  return s('line', { x1, y1, x2, y2, ...extra });
}

function chip(x, y, count) {
  const g = s('g', { transform: `translate(${x} ${y})`, class: 'chip' });
  g.append(s('circle', { cx: 1.5, cy: 4, r: 40, fill: 'rgba(0,0,0,0.28)' }));
  g.append(s('circle', { r: 40, fill: COLORS.chip, stroke: COLORS.chipEdge, 'stroke-width': 1.2 }));
  const marks = s('g', { fill: COLORS.chipMark });
  for (let k = 0; k < 8; k++) {
    marks.append(s('rect', { x: -6.5, y: -39.4, width: 13, height: 10, rx: 2, transform: `rotate(${k * 45})` }));
  }
  g.append(marks);
  g.append(s('circle', { r: 26, fill: 'none', stroke: COLORS.chipMark, 'stroke-width': 2.2, 'stroke-dasharray': '6 4.2' }));
  if (count > 1) {
    g.append(s('circle', { r: 20.5, fill: COLORS.chipMark }));
    const text = s('text', {
      x: 0, y: 1, 'text-anchor': 'middle', 'dominant-baseline': 'central',
      'font-size': count >= 10 ? 22 : 27, 'font-weight': 800, fill: COLORS.countText,
      'font-family': 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    });
    text.textContent = String(count);
    g.append(text);
  } else {
    g.append(s('circle', { r: 20.5, fill: COLORS.chip, stroke: COLORS.chipEdge, 'stroke-width': 1 }));
  }
  return g;
}

/** @param {Array<{bet:string, at:string|null, count:number}>} chips */
export function renderPicture(chips, { label } = {}) {
  const wide = hasOutsideLine(chips);
  const W = wide ? 540 : 400;
  const svg = s('svg', {
    viewBox: `0 0 ${W} 400`, width: W, height: 400,
    class: `picture${wide ? ' picture-wide' : ''}`,
    role: 'img', 'aria-label': label ?? 'Picture bet',
  });

  const base = { stroke: COLORS.line, 'stroke-width': 2.5, 'stroke-linecap': 'round' };
  const grid = s('g', base);
  for (const y of [100, 300]) {
    if (wide) {
      grid.append(line(20, y, 320, y));
      grid.append(line(330, y, 436, y, { 'stroke-dasharray': '9 9', 'stroke-linecap': 'butt' }));
    } else {
      grid.append(line(20, y, 380, y));
    }
  }
  for (const x of [100, 300]) grid.append(line(x, 20, x, 380));
  if (wide) {
    grid.append(line(436, 20, 436, 380));
    grid.append(line(444, 20, 444, 380));
  }
  svg.append(grid);

  for (const c of chips) {
    const [x, y] = POSITIONS[c.bet][c.at ?? ''];
    svg.append(chip(x, y, c.count));
  }
  return svg;
}
