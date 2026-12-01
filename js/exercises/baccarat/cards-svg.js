// Playing card drawn in SVG. Sideways cards (third cards) are rotated 90°.

const NS = 'http://www.w3.org/2000/svg';
const W = 60;
const H = 84;
const RED = '#c8343b';
const BLACK = '#1d211f';
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

function s(tag, attrs, text) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs ?? {})) el.setAttribute(k, String(v));
  if (text != null) el.textContent = text;
  return el;
}

export function renderCard(card, { sideways = false } = {}) {
  const color = card.suit === '♥' || card.suit === '♦' ? RED : BLACK;
  const svg = s('svg', {
    viewBox: sideways ? `0 0 ${H} ${W}` : `0 0 ${W} ${H}`,
    class: `card${sideways ? ' card-sideways' : ''}`,
    role: 'img', 'aria-label': `${card.rank}${card.suit}`,
  });
  const g = s('g', sideways ? { transform: `translate(${H} 0) rotate(90)` } : {});
  g.append(s('rect', { x: 0.75, y: 0.75, width: W - 1.5, height: H - 1.5, rx: 5, fill: '#fffdf8', stroke: '#d6cfbf', 'stroke-width': 1.5 }));
  const corner = (x, y, rotate) => {
    const c = s('g', { transform: `translate(${x} ${y})${rotate ? ' rotate(180)' : ''}`, fill: color, 'font-family': FONT });
    c.append(s('text', { x: 0, y: 0, 'text-anchor': 'middle', 'font-size': card.rank === '10' ? 14 : 16, 'font-weight': 800 }, card.rank));
    c.append(s('text', { x: 0, y: 13, 'text-anchor': 'middle', 'font-size': 12 }, card.suit));
    return c;
  };
  g.append(corner(10, 17, false));
  g.append(corner(W - 10, H - 17, true));
  g.append(s('text', {
    x: W / 2, y: H / 2 + 1, 'text-anchor': 'middle', 'dominant-baseline': 'central',
    'font-size': 32, fill: color, 'font-family': FONT,
  }, card.suit));
  svg.append(g);
  return svg;
}
