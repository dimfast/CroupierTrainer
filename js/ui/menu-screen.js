import { h } from './dom.js';
import { icon } from './icons.js';
import { S } from '../strings.js';

export function renderMenu({ node, path, parentPath, navigate }) {
  const isRoot = path === '';

  const header = isRoot
    ? h('header', { class: 'hero' },
        h('div', { class: 'hero-logo' }, icon('chip')),
        h('h1', null, S.appTitle),
        h('p', { class: 'hero-tagline' }, S.appTagline))
    : h('header', { class: 'page-head' },
        h('p', { class: 'eyebrow' }, S.appTitle),
        h('h1', null, node.title));

  const list = h('nav', { class: 'menu-list' },
    (node.children ?? []).map((child) => {
      const childPath = path ? `${path}/${child.id}` : child.id;
      return h('button', { class: 'menu-item', type: 'button', onclick: () => navigate(childPath) },
        h('span', { class: `menu-icon menu-icon-${child.icon ?? 'default'}` }, child.icon ? icon(child.icon) : null),
        h('span', { class: 'menu-text' },
          h('span', { class: 'menu-title' }, child.title),
          child.description ? h('span', { class: 'menu-desc' }, child.description) : null),
        h('span', { class: 'menu-chevron' }, icon('chevronRight')));
    }));

  const actions = isRoot
    ? null
    : h('div', { class: 'actions' },
        h('button', { class: 'btn btn-secondary', type: 'button', onclick: () => navigate(parentPath) }, S.back));

  return { el: h('div', { class: `screen screen-menu${isRoot ? ' is-root' : ''}` }, header, list, actions) };
}
