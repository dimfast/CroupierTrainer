// Round roulette wheel in SVG, 0 at the top, numbers clockwise.
//
//   outer band  — sectors (Voisins / Tiers / Orphelins), labelled along the arc
//   pockets     — red / black / green with the number
//   inner arc   — Jeu Zéro, dashed, inside the pockets
//   centre      — felt

import { WHEEL, SECTORS, MAIN_SECTORS, colorOf } from './wheel.js';

const NS = 'http://www.w3.org/2000/svg';
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const C = 200;          // centre (viewBox 400 × 400)
const STEP = 360 / WHEEL.length;

const R = {
  bandOut: 198, bandIn: 174,
  pocketOut: 170, pocketIn: 118,
  number: 151,
  zeroArc: 109, zeroText: 96,
};

const POCKET_FILL = { red: '#c8343b', black: '#1d211f', green: '#1f7a49' };

export const SECTOR_COLOURS = {
  voisins: '#2c6a96',
  tiers: '#b8862b',
  orphelins: '#7b4f8e',
  zero: '#e2c27a',
};

function s(tag, attrs, text) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs ?? {})) el.setAttribute(k, String(v));
  if (text != null) el.textContent = text;
  return el;
}

/** Point at angle `deg` (clockwise from the top) and radius r. */
function pt(deg, r) {
  const a = (deg * Math.PI) / 180;
  return [C + r * Math.sin(a), C - r * Math.cos(a)];
}

const f = (n) => n.toFixed(2);

/** Ring segment between angles a0 < a1 and radii rIn < rOut. */
function ringPath(a0, a1, rIn, rOut) {
  const large = a1 - a0 > 180 ? 1 : 0;
  const [x0, y0] = pt(a0, rOut);
  const [x1, y1] = pt(a1, rOut);
  const [x2, y2] = pt(a1, rIn);
  const [x3, y3] = pt(a0, rIn);
  return `M${f(x0)} ${f(y0)}A${rOut} ${rOut} 0 ${large} 1 ${f(x1)} ${f(y1)}`
    + `L${f(x2)} ${f(y2)}A${rIn} ${rIn} 0 ${large} 0 ${f(x3)} ${f(y3)}Z`;
}

/** Open arc for text or strokes; on the lower half it runs right → left so text stays upright. */
function arcPath(a0, a1, r) {
  const mid = (((a0 + a1) / 2) % 360 + 360) % 360;
  const flip = mid > 90 && mid < 270;
  const large = a1 - a0 > 180 ? 1 : 0;
  const [xs, ys] = pt(flip ? a1 : a0, r);
  const [xe, ye] = pt(flip ? a0 : a1, r);
  return `M${f(xs)} ${f(ys)}A${r} ${r} 0 ${large} ${flip ? 0 : 1} ${f(xe)} ${f(ye)}`;
}

/** Start/end angle of a run of consecutive pockets. */
function runAngles(run) {
  const i0 = WHEEL.indexOf(run[0]);
  const a0 = (i0 - 0.5) * STEP;
  return [a0, a0 + run.length * STEP];
}

let uid = 0;

/**
 * @param {object} [opts]
 * @param {string[]} [opts.labels] sector labels by id (no labels if omitted)
 */
export function renderWheel({ labels } = {}) {
  const id = `wheel${++uid}`;
  const svg = s('svg', { viewBox: '0 0 400 400', class: 'wheel', role: 'img', 'aria-label': 'Roulette wheel' });
  const defs = s('defs');
  svg.append(defs);

  // sector band
  for (const sector of MAIN_SECTORS) {
    SECTORS[sector].forEach((run, k) => {
      const [a0, a1] = runAngles(run);
      svg.append(s('path', {
        d: ringPath(a0, a1, R.bandIn, R.bandOut),
        fill: SECTOR_COLOURS[sector], stroke: '#fffdf8', 'stroke-width': 1.5,
      }));
      if (!labels) return;
      const pid = `${id}-${sector}-${k}`;
      defs.append(s('path', { id: pid, d: arcPath(a0, a1, (R.bandIn + R.bandOut) / 2) }));
      const text = s('text', {
        'font-size': 11.5, 'font-weight': 750, 'letter-spacing': 1.2, fill: '#fbf7ef',
        'font-family': FONT, 'dominant-baseline': 'central',
      });
      text.append(s('textPath', { href: `#${pid}`, startOffset: '50%', 'text-anchor': 'middle' },
        labels[sector].toUpperCase()));
      svg.append(text);
    });
  }

  // pockets
  WHEEL.forEach((n, i) => {
    const a0 = (i - 0.5) * STEP;
    svg.append(s('path', {
      d: ringPath(a0, a0 + STEP, R.pocketIn, R.pocketOut),
      fill: POCKET_FILL[colorOf(n)], stroke: '#e6d3a3', 'stroke-width': 1,
    }));
    const [x, y] = pt(i * STEP, R.number);
    svg.append(s('text', {
      x: f(x), y: f(y), transform: `rotate(${f(i * STEP)} ${f(x)} ${f(y)})`,
      'text-anchor': 'middle', 'dominant-baseline': 'central',
      'font-size': 14.5, 'font-weight': 750, fill: '#fbf7ef', 'font-family': FONT,
    }, String(n)));
  });

  // centre
  svg.append(s('circle', { cx: C, cy: C, r: R.pocketIn, fill: '#1f6a43', stroke: '#e6d3a3', 'stroke-width': 2 }));

  // Jeu Zéro: dashed arc inside the pockets
  const [z0, z1] = runAngles(SECTORS.zero[0]);
  svg.append(s('path', {
    d: arcPath(z0 + 1, z1 - 1, R.zeroArc), fill: 'none',
    stroke: SECTOR_COLOURS.zero, 'stroke-width': 3, 'stroke-dasharray': '6 4', 'stroke-linecap': 'round',
  }));
  if (labels) {
    const pid = `${id}-zero`;
    defs.append(s('path', { id: pid, d: arcPath(z0 - 20, z1 + 20, R.zeroText) }));
    const text = s('text', {
      'font-size': 11, 'font-weight': 750, 'letter-spacing': 1, fill: SECTOR_COLOURS.zero,
      'font-family': FONT, 'dominant-baseline': 'central',
    });
    text.append(s('textPath', { href: `#${pid}`, startOffset: '50%', 'text-anchor': 'middle' },
      labels.zero.toUpperCase()));
    svg.append(text);
  }

  return svg;
}
