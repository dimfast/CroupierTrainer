import { h } from './dom.js';
import { store } from './session.js';
import { createRng } from '../rng.js';
import { S, formatSeconds } from '../strings.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

export function renderResults({ path, navigate }) {
  const res = store.lastResults;
  if (!res) {
    queueMicrotask(() => navigate(path, { replace: true }));
    return { el: h('div', { class: 'screen' }) };
  }

  const { records, exercise, settings } = res;
  const n = records.length;
  const correct = records.filter((r) => r.correct).length;
  const pct = n ? Math.round((correct / n) * 100) : 0;
  const totalMs = records.reduce((s, r) => s + r.timeMs, 0);
  const avgMs = n ? totalMs / n : 0;
  const mistakes = records.filter((r) => !r.correct);

  let alive = true;
  const againBtn = h('button', { class: 'btn btn-primary', type: 'button', onclick: again }, S.again);

  async function again() {
    againBtn.disabled = true;
    try {
      const session = await exercise.createSession(settings, createRng());
      if (!alive) return;
      store.activeRun = { exercise, settings, session };
      navigate(`${path}/run`, { replace: true });
    } catch {
      if (alive) navigate(path);
    }
  }

  const el = h('div', { class: 'screen screen-results' },
    h('header', { class: 'page-head' },
      h('p', { class: 'eyebrow' }, exercise.title),
      h('h1', null, S.results.title)),

    h('section', { class: 'score-card' },
      ring(pct),
      h('div', { class: 'score-text' },
        h('div', { class: 'score-main' }, h('strong', null, String(correct)), h('span', null, ` / ${n}`)),
        h('div', { class: 'score-sub' }, res.scoreLabel ?? S.results.correct))),

    h('section', { class: 'stats' },
      (res.extraStats ?? []).map((x) => stat(x.label, x.value)),
      stat(S.results.totalTime, formatSeconds(totalMs)),
      stat(res.avgLabel ?? S.results.avgTime, formatSeconds(avgMs))),

    h('section', { class: 'mistakes' },
      h('h2', { class: 'section-title' }, S.results.mistakes, mistakes.length ? h('span', { class: 'count-badge' }, String(mistakes.length)) : null),
      mistakes.length
        ? mistakes.map(mistakeRow)
        : h('p', { class: 'empty-note' }, S.results.noMistakes)),

    h('div', { class: 'actions actions-sticky' },
      againBtn,
      h('button', { class: 'btn btn-secondary', type: 'button', onclick: () => navigate(path) }, S.back)));

  return { el, cleanup: () => { alive = false; } };
}

function stat(label, value) {
  return h('div', { class: 'stat' }, h('div', { class: 'stat-value' }, value), h('div', { class: 'stat-label' }, label));
}

function mistakeRow(r) {
  const q = r.question;
  const thumb = q.renderThumb?.();
  return h('div', { class: 'mistake' },
    thumb ? h('div', { class: 'thumb' }, thumb) : null,
    h('div', { class: 'mistake-text' },
      h('div', { class: 'mistake-name' }, q.label),
      h('div', { class: 'mistake-answers' },
        h('span', { class: 'ans-wrong' }, `${S.results.you}: ${r.timedOut ? S.results.timedOut : q.formatAnswer(r.value)}`),
        h('span', { class: 'ans-right' }, `${S.results.answer}: ${q.formatAnswer(q.answer.correct)}`)),
      q.breakdown ? h('div', { class: 'mistake-breakdown' }, q.breakdown) : null));
}

function ring(pct) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const tone = pct >= 80 ? 'good' : pct >= 50 ? 'warn' : 'bad';
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('class', `ring ring-${tone}`);
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `
    <circle class="ring-track" cx="50" cy="50" r="${r}" />
    <circle class="ring-value" cx="50" cy="50" r="${r}"
      stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct / 100)}" transform="rotate(-90 50 50)" />
    <text x="50" y="50" text-anchor="middle" dominant-baseline="central">${pct}%</text>`;
  return svg;
}
