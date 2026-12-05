// Wheel reference: the round wheel with its sectors, and the numbers of each sector.
// Everything is drawn from wheel.js, so it can't drift from the drills.

import { h } from '../../ui/dom.js';
import { S } from '../../strings.js';
import { WHEEL, SECTORS, colorOf } from '../../exercises/roulette/wheel.js';
import { renderWheel, SECTOR_COLOURS } from '../../exercises/roulette/wheel-svg.js';

export const id = 'wheel-reference';

const W = S.wheel;
const R = W.ref;

export function render({ node, trail, parentPath, navigate }) {
  const parent = trail[trail.length - 2];
  return {
    el: h('div', { class: 'screen screen-doc' },
      h('header', { class: 'page-head' },
        h('p', { class: 'eyebrow' }, parent?.title ?? S.appTitle),
        h('h1', null, node.title)),

      h('section', { class: 'doc-card wheel-card' },
        h('div', { class: 'wheel-frame' }, renderWheel({ labels: W.sectors })),
        h('p', { class: 'doc-note' }, R.wheelNote)),

      h('section', { class: 'doc-card' },
        h('h2', null, R.sectorsTitle),
        ['voisins', 'zero', 'tiers', 'orphelins'].map(sectorRow)),

      h('section', { class: 'doc-card' },
        h('h2', null, R.orderTitle),
        numberRow(WHEEL)),

      h('div', { class: 'actions actions-sticky' },
        h('button', { class: 'btn btn-secondary', type: 'button', onclick: () => navigate(parentPath) }, S.back))),
  };
}

function sectorRow(sector) {
  const runs = SECTORS[sector];
  const count = runs.reduce((n, r) => n + r.length, 0);
  return h('div', { class: `sector-row${sector === 'zero' ? ' is-sub' : ''}` },
    h('div', { class: 'sector-head' },
      h('span', { class: `sector-swatch${sector === 'zero' ? ' is-dashed' : ''}`, style: `--swatch: ${SECTOR_COLOURS[sector]}` }),
      h('strong', null, W.sectors[sector]),
      h('span', { class: 'sector-count' }, sector === 'zero' ? `${R.count(count)} · ${R.zeroNote}` : R.count(count))),
    h('div', { class: 'sector-runs' }, runs.map(numberRow)));
}

function numberRow(numbers) {
  return h('div', { class: 'num-row' },
    numbers.map((n) => h('span', { class: `num num-${colorOf(n)}` }, String(n))));
}
