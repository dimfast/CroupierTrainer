// Generic settings screen built from an exercise's `settingsSchema`.
//
// Field types:
//   choice — { key, label, options: [{value, label, hint?}], default, display: 'list' | 'segmented' }
//   number — { key, label, min, max, default, toggle?: { key, label, default } }
//            the toggle (a checkbox next to the stepper) disables the number when on
//   flag   — { key, label, hint?, default, enabledWhen?(state), disabledHint? }

import { h } from './dom.js';
import { load, save } from '../storage.js';
import { createRng } from '../rng.js';
import { store } from './session.js';
import { S } from '../strings.js';

export function loadSettings(schema, saved) {
  const s = {};
  const src = saved && typeof saved === 'object' ? saved : {};
  for (const f of schema) {
    const v = src[f.key];
    if (f.type === 'choice') {
      s[f.key] = f.options.some((o) => o.value === v) ? v : f.default;
    } else if (f.type === 'number') {
      s[f.key] = Number.isFinite(v) ? clamp(Math.round(v), f.min, f.max) : f.default;
      if (f.toggle) s[f.toggle.key] = typeof src[f.toggle.key] === 'boolean' ? src[f.toggle.key] : f.toggle.default;
    } else if (f.type === 'flag') {
      s[f.key] = typeof v === 'boolean' ? v : f.default;
    }
  }
  return s;
}

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

export function renderSettings({ node, trail, exercise, path, parentPath, navigate }) {
  const storageKey = `settings:${exercise.id}`;
  const state = loadSettings(exercise.settingsSchema, load(storageKey));
  const cleanups = [];

  const views = exercise.settingsSchema.map((f) => {
    if (f.type === 'choice') return choiceField(f, state, onChange);
    if (f.type === 'number') return numberField(f, state, onChange, cleanups);
    return flagField(f, state, onChange);
  });

  function onChange() {
    save(storageKey, state);
    views.forEach((v) => v.update());
    errorEl.hidden = true;
  }

  const errorEl = h('div', { class: 'alert', role: 'alert', hidden: true });
  const startBtn = h('button', { class: 'btn btn-primary', type: 'button', onclick: start }, S.start);

  let alive = true;
  cleanups.push(() => { alive = false; });

  async function start() {
    startBtn.disabled = true;
    startBtn.textContent = S.loading;
    try {
      const settings = { ...state };
      const session = await exercise.createSession(settings, createRng());
      if (!alive) return;
      store.activeRun = { exercise, settings, session };
      navigate(`${path}/run`);
    } catch (err) {
      if (!alive) return;
      errorEl.textContent = err.message;
      errorEl.hidden = false;
      startBtn.disabled = false;
      startBtn.textContent = S.start;
    }
  }

  views.forEach((v) => v.update());

  const parent = trail[trail.length - 2];
  const el = h('div', { class: 'screen screen-settings' },
    h('header', { class: 'page-head' },
      h('p', { class: 'eyebrow' }, parent?.title ?? S.appTitle),
      h('h1', null, node.title)),
    h('div', { class: 'form' }, views.map((v) => v.el)),
    errorEl,
    h('div', { class: 'actions actions-sticky' },
      startBtn,
      h('button', { class: 'btn btn-secondary', type: 'button', onclick: () => navigate(parentPath) }, S.back)));

  return { el, cleanup: () => cleanups.forEach((fn) => fn()) };
}

function fieldShell(label, ...content) {
  return h('section', { class: 'field' }, h('div', { class: 'field-label' }, label), ...content);
}

function choiceField(f, state, onChange) {
  const buttons = f.options.map((o) =>
    h('button', {
      class: f.display === 'segmented' ? 'seg' : 'option',
      type: 'button', role: 'radio',
      onclick: () => { state[f.key] = o.value; onChange(); },
    },
      f.display === 'segmented'
        ? o.label
        : [
            h('span', { class: 'option-dot', 'aria-hidden': 'true' }),
            h('span', { class: 'option-text' },
              h('span', { class: 'option-label' }, o.label),
              o.hint ? h('span', { class: 'option-hint' }, o.hint) : null),
          ]));

  const group = h('div', { class: f.display === 'segmented' ? 'segmented' : 'options-list', role: 'radiogroup', 'aria-label': f.label }, buttons);

  return {
    el: fieldShell(f.label, group),
    update() {
      buttons.forEach((b, i) => b.setAttribute('aria-checked', String(f.options[i].value === state[f.key])));
    },
  };
}

function numberField(f, state, onChange, cleanups) {
  const input = h('input', {
    class: 'step-input', type: 'text', inputmode: 'numeric', pattern: '[0-9]*',
    'aria-label': f.label, autocomplete: 'off',
  });

  const set = (v) => {
    const next = clamp(v, f.min, f.max);
    if (next !== state[f.key]) { state[f.key] = next; onChange(); }
    else input.value = String(state[f.key]);
  };

  input.addEventListener('input', () => { input.value = input.value.replace(/\D/g, '').slice(0, 3); });
  input.addEventListener('change', () => {
    const v = parseInt(input.value, 10);
    set(Number.isFinite(v) ? v : state[f.key]);
  });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });
  input.addEventListener('focus', () => input.select());

  const minus = h('button', { class: 'step-btn', type: 'button', 'aria-label': `Decrease ${f.label}` }, '−');
  const plus = h('button', { class: 'step-btn', type: 'button', 'aria-label': `Increase ${f.label}` }, '+');
  cleanups.push(holdRepeat(minus, () => set(state[f.key] - 1)));
  cleanups.push(holdRepeat(plus, () => set(state[f.key] + 1)));

  const stepper = h('div', { class: 'stepper' }, minus, input, plus);

  let check = null;
  let checkLabel = null;
  if (f.toggle) {
    check = h('input', { type: 'checkbox', onchange: () => { state[f.toggle.key] = check.checked; onChange(); } });
    checkLabel = h('label', { class: 'check' }, check, h('span', null, f.toggle.label));
  }

  return {
    el: fieldShell(f.label, h('div', { class: 'number-row' }, stepper, checkLabel)),
    update() {
      const off = f.toggle ? state[f.toggle.key] : false;
      if (check) check.checked = off;
      if (document.activeElement !== input) input.value = String(state[f.key]);
      stepper.classList.toggle('is-disabled', off);
      input.disabled = off;
      minus.disabled = off || state[f.key] <= f.min;
      plus.disabled = off || state[f.key] >= f.max;
    },
  };
}

function flagField(f, state, onChange) {
  const input = h('input', {
    type: 'checkbox', role: 'switch', class: 'switch',
    onchange: () => { state[f.key] = input.checked; onChange(); },
  });
  const hint = h('span', { class: 'switch-hint' });
  const row = h('label', { class: 'switch-row' },
    h('span', { class: 'switch-text' }, h('span', { class: 'switch-label' }, f.label), hint),
    input);

  return {
    el: h('section', { class: 'field' }, row),
    update() {
      const enabled = f.enabledWhen ? f.enabledWhen(state) : true;
      input.checked = state[f.key];
      input.disabled = !enabled;
      row.classList.toggle('is-disabled', !enabled);
      hint.textContent = enabled ? (f.hint ?? '') : (f.disabledHint ?? f.hint ?? '');
    },
  };
}

/** Press once = one step; hold = repeat. Returns a cleanup function. */
function holdRepeat(btn, fn) {
  let delay = 0;
  let interval = 0;
  const stop = () => { clearTimeout(delay); clearInterval(interval); };
  btn.addEventListener('pointerdown', (e) => {
    if (btn.disabled || e.button !== 0) return;
    e.preventDefault();
    fn();
    delay = setTimeout(() => {
      interval = setInterval(() => { if (btn.disabled) stop(); else fn(); }, 70);
    }, 420);
  });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) btn.addEventListener(ev, stop);
  // keyboard activation (Enter/Space) produces a click with detail 0
  btn.addEventListener('click', (e) => { if (e.detail === 0) fn(); });
  return stop;
}
