// Baccarat simulation screen. Each round is a sequence of decisions:
//   natural:  Natural → winner
//   else:     Player Stand/Draw → Banker Stand/Draw → winner
// All buttons are always active; a wrong press (or timeout) is a mistake —
// the correct action is highlighted and applied automatically.

import { h, confirmDialog, closeModal, isDialogOpen } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { store } from '../../ui/session.js';
import { S } from '../../strings.js';
import { handTotal, reasonFor, cardText } from './rules.js';
import { renderCard } from './cards-svg.js';

const T = S.baccarat;
const NEXT_ROUND_MS = 650;
const WRONG_RESULT_MS = 3000;

export function renderSimulationRunner({ path, navigate }) {
  const run = store.activeRun;
  if (!run) {
    queueMicrotask(() => navigate(path, { replace: true }));
    return { el: h('div', { class: 'screen' }) };
  }

  const { session, settings, exercise } = run;
  const limitMs = settings.noTimer ? 0 : settings.time * 1000;

  const records = [];
  let mistakes = 0;
  let round = null;
  let step = 0;
  let shown = { player: 2, banker: 2 };
  let phase = 'play'; // 'play' | 'pause' | 'done'
  let startedAt = 0;
  let pausedAt = 0;
  let raf = 0;
  let timer = 0;
  let skipReadyAt = 0;

  // ---- top bar ----
  const progressEl = h('div', { class: 'run-progress', 'aria-live': 'polite' });
  const timerText = h('span', { class: 'run-timer-text' });
  const timerEl = h('div', { class: 'run-timer', hidden: !limitMs }, icon('timer'), timerText);
  const exitBtn = h('button', { class: 'icon-btn', type: 'button', 'aria-label': S.exit, onclick: askExit }, icon('close'));
  const fill = h('div', { class: 'track-fill' });
  const track = h('div', { class: 'track', hidden: !limitMs }, fill);

  // ---- table ----
  const hands = {
    player: hand('player', T.player),
    banker: hand('banker', T.banker),
  };
  const verdict = h('div', { class: 'bac-verdict', hidden: true });
  const stage = h('div', { class: 'stage stage-baccarat' }, hands.player.el, hands.banker.el, verdict);
  const msg = h('div', { class: 'bac-msg', 'aria-live': 'polite' });

  function hand(side, label) {
    const total = h('span', { class: 'hand-total', hidden: !settings.showTotals });
    const cards = h('div', { class: 'hand-cards' });
    const third = h('div', { class: 'hand-third' });
    return {
      el: h('div', { class: `hand hand-${side}` }, h('div', { class: 'hand-head' }, h('span', { class: 'hand-name' }, label), total), cards, third),
      total, cards, third,
    };
  }

  // ---- buttons ----
  const buttons = {};
  const btn = (id, label, cls) => {
    buttons[id] = h('button', { type: 'button', class: `bac-btn ${cls}`, onclick: () => press(id) }, label);
    return buttons[id];
  };

  const controls = h('div', { class: 'bac-controls' },
    h('div', { class: 'bac-side bac-side-player' },
      h('span', { class: 'bac-side-label' }, T.player),
      btn('player-stand', T.stand, 'is-player'),
      btn('player-draw', T.draw, 'is-player')),
    btn('natural', T.natural, 'bac-natural'),
    h('div', { class: 'bac-side bac-side-banker' },
      h('span', { class: 'bac-side-label' }, T.banker),
      btn('banker-stand', T.stand, 'is-banker'),
      btn('banker-draw', T.draw, 'is-banker')));

  const results = h('div', { class: 'bac-results' },
    h('span', { class: 'bac-results-label' }, T.winner),
    h('div', { class: 'bac-results-row' },
      btn('win-player', T.player, 'bac-win is-player'),
      btn('tie', T.tie, 'bac-win is-tie'),
      btn('win-banker', T.banker, 'bac-win is-banker')));

  const root = h('div', { class: 'screen screen-run screen-baccarat' },
    h('header', { class: 'run-bar' }, exitBtn, progressEl, timerEl),
    track,
    stage,
    msg,
    h('div', { class: 'bac-pad' }, controls, results));

  root.addEventListener('pointerup', (e) => {
    if (phase === 'pause' && performance.now() > skipReadyAt && !e.target.closest('.run-bar')) nextRound();
  });

  // ---- flow ----
  function nextRound() {
    clearTimeout(timer);
    round = session.nextRound();
    if (!round) { finish(); return; }
    step = 0;
    shown = { player: 2, banker: 2 };
    phase = 'play';
    for (const b of Object.values(buttons)) b.classList.remove('is-done', 'is-wrong', 'is-hint');
    verdict.hidden = true;
    msg.className = 'bac-msg';
    msg.replaceChildren();
    const total = Number.isFinite(session.limit) ? ` / ${session.limit}` : '';
    progressEl.replaceChildren(h('span', null, `${T.round} `), h('strong', null, String(round.index)), h('span', null, total));
    renderHands(true);
    startDecision();
  }

  function renderHands(fresh) {
    for (const side of ['player', 'banker']) {
      const cards = round[side];
      const hd = hands[side];
      if (fresh) {
        hd.cards.replaceChildren(...cards.slice(0, 2).map((c) => renderCard(c)));
        hd.third.replaceChildren();
      }
      if (shown[side] === 3 && !hd.third.firstChild) {
        hd.third.append(renderCard(cards[2], { sideways: true }));
      }
      hd.total.textContent = String(handTotal(cards.slice(0, shown[side])));
    }
  }

  function startDecision() {
    startedAt = performance.now();
    if (limitMs) tick();
  }

  function tick() {
    const left = Math.max(0, limitMs - (performance.now() - startedAt));
    const ratio = left / limitMs;
    fill.style.transform = `scaleX(${ratio})`;
    fill.classList.toggle('is-warn', ratio <= 0.5 && ratio > 0.25);
    fill.classList.toggle('is-danger', ratio <= 0.25);
    timerText.textContent = (left / 1000).toFixed(1);
    if (left <= 0) { press(null, true); return; }
    raf = requestAnimationFrame(tick);
  }

  function press(id, timedOut = false) {
    if (phase !== 'play') return;
    cancelAnimationFrame(raf);
    const expected = round.steps[step];
    const elapsed = performance.now() - startedAt;
    const timeMs = limitMs ? Math.min(elapsed, limitMs) : elapsed;
    const correct = !timedOut && id === expected;
    const reason = reasonFor(round, step);
    records.push({ question: recordQuestion(expected, reason), value: id, correct, timedOut, timeMs });

    const isResult = step === round.steps.length - 1;
    if (correct) {
      buttons[id].classList.add('is-done');
      if (!isResult) msg.replaceChildren();
    } else {
      mistakes += 1;
      if (id) flash(buttons[id]);
      buttons[expected].classList.add('is-done', 'is-hint');
      msg.className = 'bac-msg is-wrong';
      msg.replaceChildren(
        h('strong', null, timedOut ? T.timeUp : T.correctIs(T.actions[expected])),
        h('span', null, reason));
    }

    // apply the (correct) action
    if (expected === 'player-draw') shown.player = 3;
    if (expected === 'banker-draw') shown.banker = 3;
    renderHands(false);
    step += 1;

    if (!isResult) { startDecision(); return; }

    // round over
    phase = 'pause';
    // correct → "✓ Banker wins"; wrong → just the actual result (the message explains)
    verdict.className = `bac-verdict ${correct ? 'is-right' : 'is-neutral'}`;
    const label = h('span', null, T.actions[expected]);
    if (correct) verdict.replaceChildren(icon('check'), label);
    else verdict.replaceChildren(label);
    verdict.hidden = false;
    if (correct) {
      timer = setTimeout(nextRound, NEXT_ROUND_MS);
    } else {
      msg.append(h('span', { class: 'tap-hint' }, S.run.tapToContinue));
      skipReadyAt = performance.now() + 300;
      timer = setTimeout(nextRound, WRONG_RESULT_MS);
    }
  }

  function flash(b) {
    b.classList.remove('is-wrong');
    void b.offsetWidth; // restart the animation
    b.classList.add('is-wrong');
  }

  function recordQuestion(expected, reason) {
    const snap = (side) => round[side].slice(0, shown[side]).map(cardText).join(' ');
    return {
      label: `${T.round} ${round.index} · P ${snap('player')} · B ${snap('banker')}`,
      answer: { type: 'choice', correct: expected },
      formatAnswer: (v) => (v ? T.actions[v] : T.noAnswer),
      breakdown: reason,
      renderThumb: () => null,
    };
  }

  function finish() {
    phase = 'done';
    store.lastResults = {
      exercise, settings, records, total: records.length,
      scoreLabel: T.decisionsCorrect,
      avgLabel: T.avgDecision,
      extraStats: [
        { label: T.statRounds, value: String(session.played) },
        { label: T.statMistakes, value: String(mistakes) },
      ],
    };
    store.activeRun = null;
    navigate(`${path}/results`, { replace: true });
  }

  async function askExit() {
    if (phase === 'done') return;
    const wasPlaying = phase === 'play';
    cancelAnimationFrame(raf);
    clearTimeout(timer);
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
    if (wasPlaying) {
      startedAt += performance.now() - pausedAt;
      if (limitMs) tick();
    } else {
      nextRound();
    }
  }

  function onKey(e) {
    if (isDialogOpen()) return;
    if (e.key === 'Escape') askExit();
    else if (phase === 'pause' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); nextRound(); }
  }
  document.addEventListener('keydown', onKey);

  nextRound();

  return {
    el: root,
    cleanup() {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      document.removeEventListener('keydown', onKey);
      closeModal();
      if (phase !== 'done' && store.activeRun === run) store.activeRun = null;
    },
  };
}
