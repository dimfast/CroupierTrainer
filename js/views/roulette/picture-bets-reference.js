// Reference: every picture bet with its name and payout.
// Tap a card to see it large with the payout composition.

import { h, openModal, closeModal, segmented } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { S } from '../../strings.js';
import { load, save } from '../../storage.js';
import { loadPictureBets } from '../../exercises/roulette/picture-bets-data.js';
import { renderPicture } from '../../exercises/roulette/table-svg.js';
import { BETS, BET_ORDER, chipsPerBet, computePayout } from '../../exercises/roulette/payouts.js';

export const id = 'picture-bets-reference';

const R = S.reference;
const POOLS = ['basic', 'advanced', 'all'];
const SORTS = ['name', 'payout'];

const comparators = {
  name: (a, b) => a.name.localeCompare(b.name),
  payout: (a, b) => a.payout - b.payout || a.name.localeCompare(b.name),
};

export function render({ node, trail, parentPath, navigate }) {
  const storageKey = `view:${id}`;
  const saved = load(storageKey) ?? {};
  const state = {
    pool: POOLS.includes(saved.pool) ? saved.pool : 'all',
    sort: SORTS.includes(saved.sort) ? saved.sort : 'name',
  };

  let all = null;
  let alive = true;

  const poolCtl = segmented({
    label: R.show,
    options: POOLS.map((v) => ({ value: v, label: R.pools[v] })),
    get: () => state.pool,
    set: (v) => { state.pool = v; changed(); },
  });
  const sortCtl = segmented({
    label: R.sort,
    options: SORTS.map((v) => ({ value: v, label: R.sorts[v] })),
    get: () => state.sort,
    set: (v) => { state.sort = v; changed(); },
  });

  const countEl = h('p', { class: 'ref-count' }, S.loading);
  const grid = h('div', { class: 'ref-grid' });
  const errorEl = h('p', { class: 'alert', role: 'alert', hidden: true });

  function changed() {
    save(storageKey, state);
    poolCtl.update();
    sortCtl.update();
    renderGrid();
  }

  function visible() {
    const list = state.pool === 'all' ? all.slice() : all.filter((b) => b.level === state.pool);
    return list.sort(comparators[state.sort]);
  }

  function renderGrid() {
    if (!all) return;
    const list = visible();
    countEl.textContent = R.count(list.length);
    grid.replaceChildren(...(list.length
      ? list.map((b, i) => card(b, () => showDetail(list, i)))
      : [h('p', { class: 'empty-note is-muted' }, R.empty)]));
  }

  function card(b, onclick) {
    return h('button', { class: 'ref-card', type: 'button', onclick, 'aria-label': `${b.name}, ${b.payout}` },
      h('span', { class: 'ref-thumb' }, renderPicture(b.chips, { label: b.name })),
      h('span', { class: 'ref-meta' },
        h('span', { class: 'ref-name' },
          b.name,
          b.level === 'advanced' && state.pool === 'all' ? h('span', { class: 'tag' }, R.advanced) : null),
        h('span', { class: 'ref-payout' }, String(b.payout))));
  }

  poolCtl.update();
  sortCtl.update();

  loadPictureBets()
    .then((list) => { if (alive) { all = list; renderGrid(); } })
    .catch((err) => {
      if (!alive) return;
      countEl.hidden = true;
      errorEl.textContent = `${S.pictureBets.loadFailed}\n${err.message}`;
      errorEl.hidden = false;
    });

  const parent = trail[trail.length - 2];
  const el = h('div', { class: 'screen screen-reference' },
    h('header', { class: 'page-head' },
      h('p', { class: 'eyebrow' }, parent?.title ?? S.appTitle),
      h('h1', null, node.title)),
    h('div', { class: 'ref-controls' },
      h('div', { class: 'ref-filter' }, h('span', { class: 'ref-filter-label' }, R.show), poolCtl.el),
      h('div', { class: 'ref-filter' }, h('span', { class: 'ref-filter-label' }, R.sort), sortCtl.el)),
    countEl,
    errorEl,
    grid,
    h('div', { class: 'actions actions-sticky' },
      h('button', { class: 'btn btn-secondary', type: 'button', onclick: () => navigate(parentPath) }, S.back)));

  return {
    el,
    cleanup() {
      alive = false;
      closeModal();
    },
  };
}

// ---- detail sheet ----

function showDetail(list, start) {
  let i = start;
  const body = h('div', { class: 'ref-detail' });
  const prevBtn = h('button', { class: 'icon-btn', type: 'button', 'aria-label': R.prev, onclick: () => go(-1) }, icon('chevronLeft'));
  const nextBtn = h('button', { class: 'icon-btn', type: 'button', 'aria-label': R.next, onclick: () => go(1) }, icon('chevronRight'));
  const posEl = h('span', { class: 'ref-pos' });
  const closeBtn = h('button', { class: 'btn btn-secondary', type: 'button', onclick: () => closeModal() }, R.close);

  function go(step) {
    i = (i + step + list.length) % list.length;
    draw();
  }

  function draw() {
    const b = list[i];
    body.replaceChildren(
      h('div', { class: 'stage stage-picture' }, renderPicture(b.chips, { label: b.name })),
      h('div', { class: 'ref-detail-head' },
        h('h2', null, b.name),
        h('span', { class: 'ref-detail-payout' }, String(b.payout))),
      composition(b.chips),
    );
    posEl.textContent = `${i + 1} / ${list.length}`;
  }

  const onKey = (e) => {
    if (e.key === 'ArrowLeft') go(-1);
    else if (e.key === 'ArrowRight') go(1);
  };
  document.addEventListener('keydown', onKey);

  draw();
  openModal([
    body,
    h('div', { class: 'ref-nav' }, prevBtn, posEl, nextBtn),
    closeBtn,
  ], {
    label: list[i].name,
    className: 'modal-detail',
    onClose: () => document.removeEventListener('keydown', onKey),
  });
  closeBtn.focus();
}

function composition(chips) {
  const totals = chipsPerBet(chips);
  const rows = BET_ORDER.filter((b) => totals[b]).map((b) =>
    h('tr', null,
      h('td', null, S.betNames[b]),
      h('td', { class: 'comp-calc' }, `${totals[b]} × ${BETS[b].payout}`),
      h('td', { class: 'comp-sum' }, String(totals[b] * BETS[b].payout))));
  return h('table', { class: 'comp' },
    h('tbody', null, rows),
    h('tfoot', null, h('tr', null,
      h('td', { colspan: 2 }, R.payout),
      h('td', { class: 'comp-sum' }, String(computePayout(chips))))));
}
