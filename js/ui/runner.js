// Generic exercise runner: progress, timer, answer input, feedback.
// Knows nothing about roulette — it only uses the question shape
// documented in exercises/registry.js.

import { h, confirmDialog, closeDialog, isDialogOpen } from './dom.js';
import { icon } from './icons.js';
import { store } from './session.js';
import { S } from '../strings.js';

const FEEDBACK_MS = { correct: 900, wrong: 2200 };
const MAX_DIGITS = 4;

export function renderRunner({ path, navigate }) {
  const run = store.activeRun;
  if (!run) {
    queueMicrotask(() => navigate(path, { replace: true }));
    return { el: h('div', { class: 'screen' }) };
  }

  const { session, settings, exercise } = run;
  const limitMs = settings.noTimer ? 0 : settings.time * 1000;

  const records = [];
  let index = 0;
  let q = null;
  let phase = 'answer'; // 'answer' | 'feedback' | 'done'
  let typed = '';
  let startedAt = 0;
  let pausedAt = 0;
  let raf = 0;
  let feedbackTimer = 0;
  let skipReadyAt = 0;

  // ---- elements ----
  const progressEl = h('div', { class: 'run-progress', 'aria-live': 'polite' });
  const timerText = h('span', { class: 'run-timer-text' });
  const timerEl = h('div', { class: 'run-timer', hidden: !limitMs }, icon('timer'), timerText);
  const exitBtn = h('button', { class: 'icon-btn', type: 'button', 'aria-label': S.exit, onclick: askExit }, icon('close'));
  const fill = h('div', { class: 'track-fill' });
  const track = h('div', { class: 'track', hidden: !limitMs }, fill);
  const stage = h('div', { class: 'stage' });
  const display = h('div', { class: 'answer-display', 'aria-live': 'polite' });
  const detail = h('div', { class: 'feedback-detail', 'aria-live': 'polite' });
  const inputArea = h('div', { class: 'input-area' });

  const keys = [];
  const keypad = h('div', { class: 'keypad' },
    ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => key(d)),
    key('back'), key('0'), key('ok'));

  function key(k) {
    const btn = h('button', {
      type: 'button',
      class: `key${k === 'ok' ? ' key-ok' : ''}${k === 'back' ? ' key-back' : ''}`,
      'aria-label': k === 'back' ? S.run.backspace : k === 'ok' ? S.ok : k,
      onclick: () => press(k),
    }, k === 'back' ? icon('backspace') : k === 'ok' ? S.ok : k);
    keys.push([k, btn]);
    return btn;
  }

  const root = h('div', { class: 'screen screen-run' },
    h('header', { class: 'run-bar' }, exitBtn, progressEl, timerEl),
    track,
    stage,
    display,
    detail,
    inputArea);

  // Tap anywhere (outside the top bar) to skip the feedback pause.
  root.addEventListener('pointerup', (e) => {
    if (phase === 'feedback' && performance.now() > skipReadyAt && !e.target.closest('.run-bar')) advance();
  });

  // ---- flow ----
  function showQuestion() {
    q = session.nextQuestion();
    index += 1;
    phase = 'answer';
    typed = '';

    progressEl.replaceChildren(h('strong', null, String(index)), h('span', null, ` / ${session.total}`));
    stage.className = `stage stage-${q.promptKind}`;
    stage.replaceChildren(q.renderPrompt());
    display.className = 'answer-display';
    detail.className = 'feedback-detail';

    if (q.answer.type === 'number') {
      display.hidden = false;
      detail.replaceChildren();
      renderTyped();
      inputArea.replaceChildren(keypad);
    } else {
      display.hidden = true;
      detail.replaceChildren(h('span', { class: 'prompt-label' }, q.promptLabel));
      inputArea.replaceChildren(choicesFor(q));
    }
    updateKeys();
    startedAt = performance.now();
    if (limitMs) tick();
  }

  function choicesFor(question) {
    return h('div', { class: 'choices' },
      question.answer.options.map((o) =>
        h('button', {
          type: 'button', class: 'choice', 'data-value': o.value,
          onclick: () => submit(o.value),
        }, o.label)));
  }

  function tick() {
    const left = Math.max(0, limitMs - (performance.now() - startedAt));
    const ratio = left / limitMs;
    fill.style.transform = `scaleX(${ratio})`;
    fill.classList.toggle('is-warn', ratio <= 0.5 && ratio > 0.25);
    fill.classList.toggle('is-danger', ratio <= 0.25);
    timerText.textContent = (left / 1000).toFixed(1);
    if (left <= 0) { submit(null, true); return; }
    raf = requestAnimationFrame(tick);
  }

  function renderTyped() {
    if (typed) display.replaceChildren(h('span', { class: 'typed' }, typed));
    else display.replaceChildren(h('span', { class: 'placeholder' }, q.promptLabel));
  }

  function updateKeys() {
    const locked = phase !== 'answer';
    for (const [k, btn] of keys) {
      btn.disabled = locked || (k === 'ok' && !typed) || (k === 'back' && !typed);
    }
  }

  function press(k) {
    if (phase !== 'answer' || q.answer.type !== 'number') return;
    if (k === 'ok') { if (typed) submit(Number(typed)); return; }
    if (k === 'back') typed = typed.slice(0, -1);
    else if (typed.length < MAX_DIGITS) typed = typed === '0' ? k : typed + k;
    renderTyped();
    updateKeys();
  }

  function submit(value, timedOut = false) {
    if (phase !== 'answer') return;
    phase = 'feedback';
    cancelAnimationFrame(raf);
    const elapsed = timedOut ? limitMs : performance.now() - startedAt;
    const timeMs = limitMs ? Math.min(elapsed, limitMs) : elapsed;
    const correct = !timedOut && value === q.answer.correct;
    records.push({ question: q, value, correct, timedOut, timeMs });
    showFeedback(value, correct, timedOut);
    updateKeys();
    skipReadyAt = performance.now() + 250;
    feedbackTimer = setTimeout(advance, correct ? FEEDBACK_MS.correct : FEEDBACK_MS.wrong);
  }

  function showFeedback(value, correct, timedOut) {
    const verdict = correct ? 'is-correct' : 'is-wrong';
    detail.className = `feedback-detail ${verdict}`;
    const lines = [];
    if (correct) {
      lines.push(h('span', { class: 'verdict' }, S.run.correct));
    } else {
      if (timedOut) lines.push(h('span', { class: 'verdict' }, S.run.timeUp));
      lines.push(h('span', null, `${S.run.correctAnswer}: `, h('strong', null, q.formatAnswer(q.answer.correct))));
    }
    lines.push(h('span', { class: 'breakdown' }, q.breakdown));
    detail.replaceChildren(...lines);

    if (q.answer.type === 'number') {
      display.className = `answer-display ${verdict}`;
      display.replaceChildren(h('span', { class: 'typed' }, timedOut ? '—' : String(value)));
    } else {
      for (const btn of inputArea.querySelectorAll('.choice')) {
        const v = btn.dataset.value;
        btn.disabled = true;
        if (v === q.answer.correct) btn.classList.add('is-correct');
        else if (v === value) btn.classList.add('is-wrong');
      }
    }
  }

  function advance() {
    if (phase !== 'feedback') return;
    clearTimeout(feedbackTimer);
    if (index >= session.total) finish();
    else showQuestion();
  }

  function finish() {
    phase = 'done';
    store.lastResults = { exercise, settings, records, total: session.total };
    store.activeRun = null;
    navigate(`${path}/results`, { replace: true });
  }

  async function askExit() {
    if (phase === 'done') return;
    // pause while the dialog is open
    const wasAnswering = phase === 'answer';
    cancelAnimationFrame(raf);
    clearTimeout(feedbackTimer);
    pausedAt = performance.now();
    const leave = await confirmDialog({
      title: S.run.exitTitle, text: S.run.exitText,
      confirmLabel: S.run.exitConfirm, cancelLabel: S.run.exitCancel,
    });
    if (phase === 'done' || !root.isConnected) return;
    if (leave) {
      phase = 'done';
      store.activeRun = null;
      navigate(path, { replace: true });
      return;
    }
    if (wasAnswering) {
      startedAt += performance.now() - pausedAt;
      if (limitMs) tick();
    } else {
      advance();
    }
  }

  function onKey(e) {
    if (isDialogOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { askExit(); return; }
    if (phase === 'feedback' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); advance(); return; }
    if (phase !== 'answer') return;
    if (q.answer.type === 'number') {
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('back');
      else if (e.key === 'Enter') { e.preventDefault(); press('ok'); }
    } else if (/^[1-9]$/.test(e.key)) {
      const opt = q.answer.options[Number(e.key) - 1];
      if (opt) submit(opt.value);
    }
  }
  document.addEventListener('keydown', onKey);

  showQuestion();

  return {
    el: root,
    cleanup() {
      cancelAnimationFrame(raf);
      clearTimeout(feedbackTimer);
      document.removeEventListener('keydown', onKey);
      closeDialog(false);
      if (phase !== 'done' && store.activeRun === run) store.activeRun = null;
    },
  };
}
