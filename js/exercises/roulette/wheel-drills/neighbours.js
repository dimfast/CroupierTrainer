// Wheel drill: a number is shown, type K neighbours on each side.
// Fields stand around the number in wheel order: left = counterclockwise, right = clockwise.

import { S } from '../../../strings.js';
import { stepFrom } from '../wheel.js';
import {
  questionsFieldWith, timeFieldWith, numberDeck, renderNumberPrompt, chainAnswer,
} from './common.js';

const T = S.wheel;

export const id = 'wheel-neighbours';
export const title = S.menu.wheelNeighbours.title;
export const formats = ['number-neighbours'];

export const settingsSchema = [
  { key: 'each', type: 'number', label: T.eachSide, default: 2, min: 1, max: 4 },
  questionsFieldWith(10),
  timeFieldWith(20),
];

/** Row items for n with k neighbours: fields at offsets −k…−1, n, 1…k. */
export function neighboursRow(n, k) {
  const items = [];
  const correct = {};
  for (let d = -k; d <= k; d++) {
    if (d === 0) { items.push(n); continue; }
    const key = `d${d}`;
    items.push({ field: key });
    correct[key] = stepFrom(n, d);
  }
  return { items, correct };
}

export async function createSession(settings, rng) {
  const nextNumber = numberDeck(rng);
  const k = settings.each;
  return {
    total: settings.questions,
    nextQuestion() {
      const n = nextNumber();
      const { items, correct } = neighboursRow(n, k);
      const { answer, format } = chainAnswer(items, correct);
      return {
        label: T.neighboursLabel(n, k),
        promptLabel: T.neighboursPrompt,
        promptKind: 'text',
        renderPrompt: () => renderNumberPrompt(T.neighboursKicker(k), n),
        renderThumb: () => null,
        answer,
        formatAnswer: format,
        breakdown: '',
      };
    },
  };
}
