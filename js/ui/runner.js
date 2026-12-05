// Generic exercise runner: progress, timer, answer input, feedback.
// Knows nothing about roulette — it only uses the question shape
// documented in exercises/registry.js.
//
// Answer types:
//   number  — one value typed on the keypad
//   numbers — several values (e.g. Change and Win); OK moves to the next
//             empty field, the answer is checked once all are filled.
//             Options: `max` — a field is complete as soon as no further digit
//             can fit (then the cursor moves on, and the last field submits);
//             `layout` — fields in a row between fixed items, e.g. `19 [ ] [ ]`;
//             `unordered` — values are compared as a set (any order).
//   choice  — tap one of the options
//   pick    — the prompt itself is tapped: renderPrompt({ pick }) calls pick(value)
// After any answer the runner calls q.showResult?.(value, timedOut), so a prompt
// can mark the result on itself (e.g. open a racetrack cell).

import { h, confirmDialog, closeModal, isDialogOpen } from './dom.js';
import { icon } from './icons.js';
import { store } from './session.js';
import { S } from '../strings.js';

// How long the solution stays on screen (tap skips it).
const FEEDBACK_MS = { correct: 1200, wrong: 3500 };
const FEEDBACK_MS_MULTI = { correct: 2000, wrong: 6000 };
const MAX_DIGITS = 5;

export function isCorrect(answer, value) {
  if (value == null) return false;
  if (answer.type === 'numbers') {
    if (answer.unordered) return fieldVerdicts(answer, value).every(Boolean);
    return answer.fields.every((f) => value[f.key] === answer.correct[f.key]);
  }
  return value === answer.correct;
}

/** Per-field correctness of a `numbers` answer (each correct value matches once if unordered). */
export function fieldVerdicts(answer, value) {
  if (value == null) return answer.fields.map(() => false);
  if (!answer.unordered) return answer.fields.map((f) => value[f.key] === answer.correct[f.key]);
  const pool = answer.fields.map((f) => answer.correct[f.key]);
  return answer.fields.map((f) => {
    const i = pool.indexOf(value[f.key]);
    if (i === -1) return false;
    pool.splice(i, 1);
    return true;
  });
}

/** True when no further digit can be appended without exceeding max. */
export function isComplete(digits, max) {
  if (max == null || !digits) return false;
  return digits === '0' || digits.length >= String(max).length || Number(`${digits}0`) > max;
}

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
  let fields = [];      // [{ key, label }] for number answers
  let layout = null;    // [{ field: key } | { text }] for a row of fields
  let max = null;       // largest value of one field (auto-advance), or null
  let typed = {};       // key → digits
  let active = 0;
  let fieldEls = [];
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
  const answerArea = h('div', { class: 'answer-area', 'aria-live': 'polite' });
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
    answerArea,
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
    typed = {};
    active = 0;

    progressEl.replaceChildren(h('strong', null, String(index)), h('span', null, ` / ${session.total}`));
    stage.className = `stage stage-${q.promptKind}`;
    stage.replaceChildren(q.renderPrompt({ pick: (v) => submit(v) }));
    detail.className = 'feedback-detail';

    if (q.answer.type === 'choice' || q.answer.type === 'pick') {
      fields = [];
      layout = null;
      answerArea.replaceChildren();
      answerArea.hidden = true;
      detail.replaceChildren(h('span', { class: 'prompt-label' }, q.promptLabel));
      if (q.answer.type === 'choice') inputArea.replaceChildren(choicesFor(q));
      else inputArea.replaceChildren();
    } else {
      fields = q.answer.type === 'numbers' ? q.answer.fields : [{ key: 'value', label: null }];
      layout = q.answer.layout ?? null;
      max = q.answer.max ?? null;
      buildFields();
      answerArea.hidden = false;
      // note: replaceChildren(null) would render the text "null"
      if (fields.length > 1 || layout) detail.replaceChildren(h('span', { class: 'prompt-label' }, q.promptLabel));
      else detail.replaceChildren();
      inputArea.replaceChildren(keypad);
    }
    renderTyped();
    updateKeys();
    startedAt = performance.now();
    if (limitMs) tick();
  }

  function buildFields() {
    if (layout) {
      fieldEls = fields.map((f, i) =>
        h('button', {
          type: 'button', class: 'chain-field', 'aria-label': f.label ?? `${i + 1}`,
          onclick: () => { if (phase === 'answer') { active = i; renderTyped(); updateKeys(); } },
        }));
      const byKey = new Map(fields.map((f, i) => [f.key, fieldEls[i]]));
      answerArea.className = 'answer-area answer-chain';
      answerArea.replaceChildren(...layout.map((item) => (item.field != null
        ? byKey.get(item.field)
        : h('span', { class: 'chain-fixed' }, item.text))));
      return;
    }
    if (fields.length === 1) {
      fieldEls = [h('div', { class: 'answer-display' })];
      answerArea.className = 'answer-area';
    } else {
      fieldEls = fields.map((f, i) =>
        h('button', {
          type: 'button', class: 'answer-field',
          onclick: () => { if (phase === 'answer') { active = i; renderTyped(); updateKeys(); } },
        }));
      answerArea.className = 'answer-area answer-fields';
    }
    answerArea.replaceChildren(...fieldEls);
  }

  function renderTyped() {
    if (!fields.length) return;
    if (layout) {
      fields.forEach((f, i) => {
        fieldEls[i].classList.toggle('is-active', phase === 'answer' && i === active);
        fieldEls[i].replaceChildren(h('span', { class: 'typed' }, typed[f.key] ?? ''));
      });
      return;
    }
    if (fields.length === 1) {
      const v = typed.value;
      fieldEls[0].replaceChildren(v
        ? h('span', { class: 'typed' }, v)
        : h('span', { class: 'placeholder' }, q.promptLabel));
      return;
    }
    fields.forEach((f, i) => {
      const elx = fieldEls[i];
      elx.classList.toggle('is-active', phase === 'answer' && i === active);
      elx.replaceChildren(
        h('span', { class: 'field-name' }, f.label),
        h('span', { class: typed[f.key] ? 'typed' : 'typed is-empty' }, typed[f.key] || '—'));
    });
  }

  function choicesFor(question) {
    return h('div', { class: 'choices' },
      question.answer.options.map((o) =>
        h('button', {
          type: 'button', class: o.tone ? `choice choice-${o.tone}` : 'choice', 'data-value': o.value,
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

  function updateKeys() {
    const locked = phase !== 'answer';
    const cur = fields[active] ? typed[fields[active].key] : '';
    for (const [k, btn] of keys) {
      btn.disabled = locked || (k === 'ok' && !cur) || (k === 'back' && !cur && active === 0);
    }
  }

  function press(k) {
    if (phase !== 'answer' || !fields.length) return;
    const f = fields[active];
    const cur = typed[f.key] ?? '';
    if (k === 'ok') {
      if (!cur) return;
      const next = fields.findIndex((x, i) => i !== active && !typed[x.key]);
      if (next === -1) { submit(collect()); return; }
      active = next;
    } else if (k === 'back') {
      if (cur) typed[f.key] = cur.slice(0, -1);
      else if (active > 0) {
        active -= 1;
        // with auto-advance the previous field is complete: delete into it right away
        const prev = fields[active].key;
        if (max != null && typed[prev]) typed[prev] = typed[prev].slice(0, -1);
      }
    } else if (max != null) {
      // a complete value is replaced by the new digit
      const next = isComplete(cur, max) ? k : cur + k;
      if (Number(next) > max) return;
      typed[f.key] = next;
      if (isComplete(next, max)) {
        const empty = fields.findIndex((x, i) => i > active && !typed[x.key]);
        const any = empty !== -1 ? empty : fields.findIndex((x) => !typed[x.key]);
        if (any === -1) { renderTyped(); submit(collect()); return; }
        active = any;
      }
    } else if (cur.length < MAX_DIGITS) {
      typed[f.key] = cur === '0' ? k : cur + k;
    }
    renderTyped();
    updateKeys();
  }

  function collect() {
    if (q.answer.type !== 'numbers') return Number(typed.value);
    return Object.fromEntries(fields.map((f) => [f.key, Number(typed[f.key])]));
  }

  function submit(value, timedOut = false) {
    if (phase !== 'answer') return;
    phase = 'feedback';
    cancelAnimationFrame(raf);
    const elapsed = timedOut ? limitMs : performance.now() - startedAt;
    const timeMs = limitMs ? Math.min(elapsed, limitMs) : elapsed;
    const correct = !timedOut && isCorrect(q.answer, value);
    records.push({ question: q, value: timedOut ? null : value, correct, timedOut, timeMs });
    showFeedback(value, correct, timedOut);
    updateKeys();
    skipReadyAt = performance.now() + 250;
    const ms = fields.length > 1 || layout ? FEEDBACK_MS_MULTI : FEEDBACK_MS;
    feedbackTimer = setTimeout(advance, correct ? ms.correct : ms.wrong);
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
    if (q.breakdown) lines.push(h('span', { class: 'breakdown' }, q.breakdown));
    if (!correct) lines.push(h('span', { class: 'tap-hint' }, S.run.tapToContinue));
    detail.replaceChildren(...lines);

    q.showResult?.(value, timedOut);
    if (q.answer.type === 'pick') return;

    if (q.answer.type === 'choice') {
      for (const btn of inputArea.querySelectorAll('.choice')) {
        const v = btn.dataset.value;
        btn.disabled = true;
        if (v === q.answer.correct) btn.classList.add('is-correct');
        else if (v === value) btn.classList.add('is-wrong');
      }
      return;
    }

    if (q.answer.type !== 'numbers') {
      fieldEls[0].className = `answer-display ${verdict}`;
      fieldEls[0].replaceChildren(h('span', { class: 'typed' }, timedOut ? '—' : String(value)));
      return;
    }
    renderTyped();
    const verdicts = fieldVerdicts(q.answer, timedOut ? null : value);
    fields.forEach((f, i) => {
      fieldEls[i].classList.add(verdicts[i] ? 'is-correct' : 'is-wrong');
      fieldEls[i].disabled = true;
      // in a row of fields, a wrong positional answer shows the right number under it
      if (layout && !verdicts[i] && !q.answer.unordered) {
        fieldEls[i].append(h('span', { class: 'chain-fix' }, String(q.answer.correct[f.key])));
      }
    });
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
    if (fields.length) {
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('back');
      else if (e.key === 'Enter') { e.preventDefault(); press('ok'); }
      else if (e.key === 'Tab' && fields.length > 1) {
        e.preventDefault();
        active = (active + (e.shiftKey ? fields.length - 1 : 1)) % fields.length;
        renderTyped();
        updateKeys();
      }
    } else if (q.answer.type === 'choice' && /^[1-9]$/.test(e.key)) {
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
      closeModal();
      if (phase !== 'done' && store.activeRun === run) store.activeRun = null;
    },
  };
}
