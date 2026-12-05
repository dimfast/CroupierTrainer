// Wheel drill: a clockwise fragment of the wheel with gaps, type the missing numbers.

import { S } from '../../../strings.js';
import { stepFrom } from '../wheel.js';
import { shuffle } from '../../../rng.js';
import {
  questionsFieldWith, timeFieldWith, numberDeck, renderNumberPrompt, renderDirection, chainAnswer,
} from './common.js';

const T = S.wheel;

export const id = 'wheel-missing';
export const title = S.menu.wheelMissing.title;
export const formats = ['fragment-missing'];

export const GAP_POSITIONS = ['center', 'inside', 'anywhere'];

export const settingsSchema = [
  { key: 'length', type: 'number', label: T.fragmentLength, default: 5, min: 3, max: 10 },
  { key: 'gaps', type: 'number', label: T.gaps, default: 1, min: 1, max: 9 },
  {
    key: 'gapPosition', type: 'choice', display: 'segmented', label: T.gapPosition, default: 'center',
    options: GAP_POSITIONS.map((v) => ({ value: v, label: T.gapPositions[v] })),
  },
  questionsFieldWith(10),
  timeFieldWith(20),
];

/** Gaps that fit: Inside keeps both ends, so at most length − 2; otherwise length − 1. */
export function maxGaps(length, position) {
  return position === 'inside' ? length - 2 : length - 1;
}

/** Sorted gap indexes in a fragment of `length`. */
export function gapIndexes(length, gaps, position, rng) {
  const g = Math.min(gaps, maxGaps(length, position));
  if (position === 'center') {
    const first = Math.floor((length - g) / 2);
    return Array.from({ length: g }, (_, i) => first + i);
  }
  const from = position === 'inside' ? 1 : 0;
  const to = position === 'inside' ? length - 2 : length - 1;
  const pool = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  return shuffle(pool, rng).slice(0, g).sort((a, b) => a - b);
}

/** Row items for a fragment starting at `start`, with fields at `gaps`. */
export function fragmentRow(start, length, gaps) {
  const items = [];
  const correct = {};
  for (let i = 0; i < length; i++) {
    const n = stepFrom(start, i);
    if (gaps.includes(i)) {
      const key = `g${i}`;
      items.push({ field: key });
      correct[key] = n;
    } else items.push(n);
  }
  return { items, correct };
}

export async function createSession(settings, rng) {
  const nextStart = numberDeck(rng);
  return {
    total: settings.questions,
    nextQuestion() {
      const start = nextStart();
      const gaps = gapIndexes(settings.length, settings.gaps, settings.gapPosition, rng);
      const { items, correct } = fragmentRow(start, settings.length, gaps);
      const { answer, format } = chainAnswer(items, correct);
      const shown = items.map((x) => (typeof x === 'object' ? '?' : x)).join(' – ');
      return {
        label: shown,
        promptLabel: T.missingPrompt,
        promptKind: 'text',
        renderPrompt: () => renderNumberPrompt(T.missingKicker, null, renderDirection('cw')),
        renderThumb: () => null,
        answer,
        formatAnswer: format,
        breakdown: '',
      };
    },
  };
}
