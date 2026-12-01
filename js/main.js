// Entry point: hash router.
//   #/                         → root menu
//   #/roulette                 → submenu
//   #/roulette/picture-bets/practice              → exercise settings
//   #/roulette/picture-bets/practice/run, /results → runner, results
//   #/roulette/picture-bets/reference             → view

import { menu } from './menu.js';
import { getExercise } from './exercises/registry.js';
import { getView } from './views/registry.js';
import { S } from './strings.js';
import { h } from './ui/dom.js';
import { renderMenu } from './ui/menu-screen.js';
import { renderSettings } from './ui/settings-screen.js';
import { renderRunner } from './ui/runner.js';
import { renderResults } from './ui/results-screen.js';

const app = document.getElementById('app');
let cleanup = null;

export function navigate(path, { replace = false } = {}) {
  const hash = `#/${path}`;
  if (location.hash === hash) { route(); return; }
  if (replace) location.replace(hash);
  else location.hash = hash;
}

function resolve(segments) {
  let node = menu;
  const trail = [menu];
  let i = 0;
  for (; i < segments.length && node.children; i++) {
    const child = node.children?.find((c) => c.id === segments[i]);
    if (!child) return null;
    node = child;
    trail.push(child);
  }
  return { node, trail, rest: segments.slice(i) };
}

function route() {
  const segments = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const r = resolve(segments);
  if (!r) { navigate('', { replace: true }); return; }

  const { node, trail, rest } = r;
  const path = trail.slice(1).map((n) => n.id).join('/');
  const parentPath = trail.slice(1, -1).map((n) => n.id).join('/');
  const ctx = { node, trail, path, parentPath, navigate };

  let screen;
  if (node.exercise) {
    const exercise = getExercise(node.exercise);
    const sub = rest[0] ?? '';
    if (!exercise) screen = notFound(ctx);
    else if (rest.length > 1 || !['', 'run', 'results'].includes(sub)) { navigate(path, { replace: true }); return; }
    else if (sub === 'run') screen = (exercise.renderRunner ?? renderRunner)({ ...ctx, exercise });
    else if (sub === 'results') screen = renderResults({ ...ctx, exercise });
    else screen = renderSettings({ ...ctx, exercise });
  } else if (node.view) {
    const view = getView(node.view);
    if (rest.length) { navigate(path, { replace: true }); return; }
    screen = view ? view.render(ctx) : notFound(ctx);
  } else {
    if (rest.length) { navigate(path, { replace: true }); return; }
    screen = renderMenu(ctx);
  }

  mount(screen, node);
}

function mount(screen, node) {
  cleanup?.();
  cleanup = screen.cleanup ?? null;
  app.replaceChildren(screen.el);
  document.title = node === menu ? S.appTitle : `${node.title} · ${S.appTitle}`;
  window.scrollTo(0, 0);
}

function notFound({ navigate: nav }) {
  return {
    el: h('div', { class: 'screen' },
      h('p', { class: 'alert' }, S.errors.notFound),
      h('button', { class: 'btn btn-secondary', type: 'button', onclick: () => nav('') }, S.back)),
  };
}

window.addEventListener('hashchange', route);
route();
