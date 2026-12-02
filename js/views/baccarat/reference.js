// Baccarat reference: short Punto Banco rules and the Banker drawing table.
// The table is generated from rules.js, so it can't drift from the simulation.

import { h } from '../../ui/dom.js';
import { S } from '../../strings.js';
import { bankerDraws } from '../../exercises/baccarat/rules.js';

export const id = 'baccarat-reference';

const R = S.baccarat.ref;

export function render({ node, trail, parentPath, navigate }) {
  const parent = trail[trail.length - 2];
  return {
    el: h('div', { class: 'screen screen-doc' },
      h('header', { class: 'page-head' },
        h('p', { class: 'eyebrow' }, parent?.title ?? S.appTitle),
        h('h1', null, node.title)),

      section(R.valuesTitle,
        pairs(R.values),
        h('p', { class: 'doc-note' }, R.valuesNote)),

      section(R.dealTitle, h('p', null, R.deal)),

      section(R.naturalTitle, h('p', null, R.natural)),

      section(R.playerTitle, pairs(R.playerRules, true)),

      section(R.bankerTitle,
        h('p', null, R.bankerStood),
        h('p', null, R.bankerDrew)),

      section(R.tableTitle, drawTable()),

      section(R.winnerTitle, h('p', null, R.winner)),

      h('div', { class: 'actions actions-sticky' },
        h('button', { class: 'btn btn-secondary', type: 'button', onclick: () => navigate(parentPath) }, S.back))),
  };
}

function section(title, ...content) {
  return h('section', { class: 'doc-card' }, h('h2', null, title), ...content);
}

function pairs(rows, tagged = false) {
  return h('dl', { class: 'doc-pairs' },
    rows.map(([k, v]) => [
      h('dt', null, k),
      h('dd', null, tagged ? h('span', { class: `rule-tag ${v === 'Draw' ? 'is-draw' : 'is-stand'}` }, v) : v),
    ]));
}

function drawTable() {
  const cols = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  const cell = (draw) => h('td', { class: draw ? 'is-draw' : 'is-stand', 'aria-label': draw ? R.legendDraw : R.legendStand },
    draw ? 'D' : '·');

  const head = h('thead', null,
    h('tr', null,
      h('th', { class: 'corner', rowspan: 2 }, R.tableRows),
      h('th', { colspan: cols.length, class: 'group' }, R.tableCols),
      h('th', { rowspan: 2, class: 'stood' }, R.stood)),
    h('tr', null, cols.map((c) => h('th', null, String(c)))));

  const body = h('tbody', null,
    [0, 1, 2, 3, 4, 5, 6, 7].map((b) =>
      h('tr', null,
        h('th', { scope: 'row' }, String(b)),
        cols.map((p3) => cell(bankerDraws(b, p3))),
        h('td', { class: `stood ${bankerDraws(b, null) ? 'is-draw' : 'is-stand'}` }, bankerDraws(b, null) ? 'D' : '·'))),
    h('tr', { class: 'natural-row' },
      h('th', { scope: 'row' }, '8 – 9'),
      h('td', { colspan: cols.length + 1 }, S.baccarat.natural)));

  return h('div', { class: 'doc-table-wrap' },
    h('table', { class: 'draw-table' }, head, body),
    h('div', { class: 'doc-legend' },
      h('span', null, h('span', { class: 'legend-swatch is-draw' }, 'D'), R.legendDraw),
      h('span', null, h('span', { class: 'legend-swatch is-stand' }, '·'), R.legendStand)));
}
