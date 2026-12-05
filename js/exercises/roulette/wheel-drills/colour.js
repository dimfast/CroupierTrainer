// Wheel drill: a number is shown, pick its colour.

import { S } from '../../../strings.js';
import { colorOf } from '../wheel.js';
import { questionsField, timeField, numberDeck, renderNumberPrompt } from './common.js';

const T = S.wheel;
const COLOURS = ['red', 'black', 'green'];

export const id = 'wheel-colour';
export const title = S.menu.wheelColour.title;
export const formats = ['number-colour'];

export const settingsSchema = [questionsField, timeField];

export async function createSession(settings, rng) {
  const nextNumber = numberDeck(rng);
  return {
    total: settings.questions,
    nextQuestion() {
      const n = nextNumber();
      const colour = colorOf(n);
      return {
        label: String(n),
        promptLabel: T.colourPrompt,
        promptKind: 'text',
        renderPrompt: () => renderNumberPrompt(T.numberKicker, n),
        renderThumb: () => null,
        answer: {
          type: 'choice',
          options: COLOURS.map((c) => ({ value: c, label: T.colours[c], tone: c })),
          correct: colour,
        },
        formatAnswer: (v) => T.colours[v] ?? String(v),
        breakdown: T.colourLine(n, T.colours[colour]),
      };
    },
  };
}
