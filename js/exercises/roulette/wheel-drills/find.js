// Wheel drill: a number is shown, tap its cell on a racetrack with closed cells.
// Numbers don't repeat in a run; with Keep found open, every number already asked
// (found or missed) stays visible for the rest of the run.

import { S } from '../../../strings.js';
import { WHEEL } from '../wheel.js';
import { shuffle } from '../../../rng.js';
import { renderTapTrack } from '../racetrack-svg.js';
import { timeFieldWith } from './common.js';

const T = S.wheel;

export const id = 'wheel-find';
export const title = S.menu.wheelFind.title;
export const formats = ['find-on-racetrack'];

export const settingsSchema = [
  {
    key: 'count', type: 'number', label: T.numbers, default: 10, min: 1, max: WHEEL.length,
    toggle: { key: 'wholeWheel', label: T.wholeWheel, default: false },
  },
  { key: 'keepOpen', type: 'flag', label: T.keepOpen, hint: T.keepOpenHint, default: false },
  timeFieldWith(10),
];

/** The numbers asked in one run: distinct, in random order. */
export function findOrder(settings, rng) {
  const n = settings.wholeWheel ? WHEEL.length : Math.min(settings.count, WHEEL.length);
  return shuffle(WHEEL, rng).slice(0, n);
}

export async function createSession(settings, rng) {
  const order = findOrder(settings, rng);
  const found = new Set();
  let index = 0;
  return {
    total: order.length,
    nextQuestion() {
      const n = order[index++];
      let track = null;
      return {
        label: String(n),
        promptLabel: T.findPrompt,
        promptKind: 'track',
        renderPrompt: ({ pick } = {}) => {
          track = renderTapTrack({ open: new Set(found), onTap: pick });
          return renderTrackCard(T.findKicker, n, track.el);
        },
        renderThumb: () => null,
        answer: { type: 'pick', correct: n },
        formatAnswer: (v) => String(v),
        breakdown: '',
        showResult(value, timedOut) {
          if (settings.keepOpen) found.add(n);
          if (!timedOut && value === n) {
            track?.reveal(n, 'found');
            return;
          }
          if (!timedOut && value != null) track?.reveal(value, 'wrong');
          track?.reveal(n, 'answer');
        },
      };
    },
  };
}

/** The felt card: caption, optional big number, racetrack, rotate hint. */
export function renderTrackCard(kicker, n, trackEl) {
  const wrap = document.createElement('div');
  wrap.className = 'find-card';
  const head = document.createElement('div');
  head.className = 'find-head';
  const k = document.createElement('span');
  k.className = 'prompt-kicker';
  k.textContent = kicker;
  head.append(k);
  if (n != null) {
    const num = document.createElement('span');
    num.className = 'find-number';
    num.textContent = String(n);
    head.append(num);
  }
  const hint = document.createElement('span');
  hint.className = 'find-rotate-hint';
  hint.textContent = T.rotateHint;
  wrap.append(head, trackEl, hint);
  return wrap;
}
