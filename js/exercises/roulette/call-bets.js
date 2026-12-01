// Exercise: Call Bets. The player hands over cash and calls bets; the trainee
// answers the change and the win (both in chips) for the winning number.

import { S } from '../../strings.js';
import { generateTask, money } from './call-bets-generator.js';
import { colorOf } from './wheel.js';
import { renderRacetrack } from './racetrack-svg.js';
import { icon } from '../../ui/icons.js';

const T = S.callBets;

export const id = 'call-bets';
export const title = S.menu.callBets.title;
export const formats = ['change-win'];

export const settingsSchema = [
  {
    key: 'level', type: 'choice', display: 'list', label: T.level, default: 'basic',
    options: ['basic', 'advanced'].map((v) => ({ value: v, label: T.levels[v], hint: T.levelHints[v] })),
  },
  { key: 'questions', type: 'number', label: T.questions, default: 10, min: 1, max: 100 },
  {
    key: 'time', type: 'number', label: T.time, default: 30, min: 5, max: 300,
    toggle: { key: 'noTimer', label: T.noTimer, default: false },
  },
  { key: 'specials', type: 'flag', label: T.specials, hint: T.specialsHint, default: false },
  { key: 'racetrack', type: 'flag', label: T.racetrack, hint: T.racetrackHint, default: false },
];

export async function createSession(settings, rng) {
  let last = null;
  return {
    total: settings.questions,
    nextQuestion() {
      let task;
      do task = generateTask(settings, rng);
      while (last && task.phrase === last.phrase && task.number === last.number);
      last = task;
      return buildQuestion(task, settings);
    },
  };
}

export function buildQuestion(task, settings) {
  return {
    label: `“${task.phrase}” · ${money(task.cash)} · chip ${money(task.chip)} · ${task.number}`,
    promptLabel: T.promptLabel,
    promptKind: 'call',
    renderPrompt: () => renderTask(task, settings.racetrack),
    renderThumb: () => null,
    answer: {
      type: 'numbers',
      fields: [{ key: 'change', label: T.change }, { key: 'win', label: T.win }],
      correct: { change: task.change, win: task.win },
    },
    formatAnswer: (v) => (v ? T.answer(v.change, v.win) : '—'),
    breakdown: [
      T.changeLine(task.cashChips, task.placed, task.change),
      T.winLine(task.number, task.winParts, task.win),
    ].join('\n'),
    task,
  };
}

function el(tag, cls, ...children) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const c of children) if (c != null) e.append(c);
  return e;
}

function renderTask(task, withRacetrack) {
  const chipIcon = icon('chip');
  return el('div', 'call-card',
    el('div', 'call-facts',
      el('div', 'call-fact',
        el('span', 'call-fact-label', T.chip),
        el('span', 'call-fact-value', el('span', 'call-chip', chipIcon), `= ${money(task.chip)}`)),
      el('div', 'call-fact',
        el('span', 'call-fact-label', T.cash),
        el('span', 'call-fact-value', money(task.cash))),
      el('div', 'call-fact',
        el('span', 'call-fact-label', T.number),
        el('span', `ball ball-${colorOf(task.number)}`, String(task.number)))),
    el('p', 'call-phrase', `“${task.phrase}”`),
    withRacetrack ? el('div', 'call-racetrack', renderRacetrack({ highlight: task.number })) : null,
  );
}
