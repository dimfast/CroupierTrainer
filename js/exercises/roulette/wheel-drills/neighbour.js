// Wheel drill: a number and a direction are shown, type the nearest neighbour.

import { S } from '../../../strings.js';
import { stepFrom } from '../wheel.js';
import {
  questionsField, timeField, directionField, resolveDirection, numberDeck, renderNumberPrompt, renderDirection,
} from './common.js';

const T = S.wheel;

export const id = 'wheel-neighbour';
export const title = S.menu.wheelNeighbour.title;
export const formats = ['number-neighbour'];

export const settingsSchema = [directionField, questionsField, timeField];

export async function createSession(settings, rng) {
  const nextNumber = numberDeck(rng);
  return {
    total: settings.questions,
    nextQuestion() {
      const n = nextNumber();
      const dir = resolveDirection(settings.direction, rng);
      const answer = stepFrom(n, dir === 'cw' ? 1 : -1);
      return {
        label: T.neighbourLabel(n, T.directionWords[dir]),
        promptLabel: T.neighbourPrompt,
        promptKind: 'text',
        renderPrompt: () => renderNumberPrompt(T.neighbourKicker, n, renderDirection(dir)),
        renderThumb: () => null,
        answer: { type: 'number', correct: answer },
        formatAnswer: (v) => String(v),
        breakdown: T.wheelLine([stepFrom(n, -1), n, stepFrom(n, 1)]),
      };
    },
  };
}
