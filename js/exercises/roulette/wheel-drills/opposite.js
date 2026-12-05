// Wheel drill: a number is shown, type the two numbers opposite it.
// 37 pockets: opposite a number lies the border between the pockets 18 and 19 away.

import { S } from '../../../strings.js';
import { stepFrom } from '../wheel.js';
import {
  questionsFieldWith, timeFieldWith, numberDeck, renderNumberPrompt, chainAnswer,
} from './common.js';

const T = S.wheel;

export const id = 'wheel-opposite';
export const title = S.menu.wheelOpposite.title;
export const formats = ['number-opposite'];

export const settingsSchema = [questionsFieldWith(10), timeFieldWith(15)];

/** The two numbers opposite n, clockwise order: opposite(0) → [10, 5]. */
export function opposite(n) {
  return [stepFrom(n, 18), stepFrom(n, 19)];
}

export async function createSession(settings, rng) {
  const nextNumber = numberDeck(rng);
  return {
    total: settings.questions,
    nextQuestion() {
      const n = nextNumber();
      const [a, b] = opposite(n);
      const { answer } = chainAnswer([{ field: 'a' }, { field: 'b' }], { a, b }, { unordered: true });
      return {
        label: String(n),
        promptLabel: T.oppositePrompt,
        promptKind: 'text',
        renderPrompt: () => renderNumberPrompt(T.oppositeKicker, n),
        renderThumb: () => null,
        answer,
        formatAnswer: (v) => `${v.a} / ${v.b}`,
        breakdown: '',
      };
    },
  };
}
