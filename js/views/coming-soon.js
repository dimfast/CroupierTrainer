// Placeholder view for sections that are not ready yet.

import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { S } from '../strings.js';

export const id = 'coming-soon';

export function render({ node, trail, parentPath, navigate }) {
  const parent = trail[trail.length - 2];
  return {
    el: h('div', { class: 'screen' },
      h('header', { class: 'page-head' },
        h('p', { class: 'eyebrow' }, parent?.title ?? S.appTitle),
        h('h1', null, node.title)),
      h('section', { class: 'placeholder-card' },
        h('div', { class: 'placeholder-icon' }, icon('hourglass')),
        h('h2', null, S.comingSoon.title),
        h('p', null, S.comingSoon.text)),
      h('div', { class: 'actions' },
        h('button', { class: 'btn btn-secondary', type: 'button', onclick: () => navigate(parentPath) }, S.back))),
  };
}
