// Wheel drill: a start number and a direction are shown, type the next N numbers.

import { S } from '../../../strings.js';
import { stepFrom } from '../wheel.js';
import {
  questionsFieldWith, timeFieldWith, directionField, resolveDirection, numberDeck,
  renderNumberPrompt, renderDirection, chainAnswer,
} from './common.js';

const T = S.wheel;

export const id = 'wheel-sequence';
export const title = S.menu.wheelSequence.title;
export const formats = ['number-sequence'];

export const settingsSchema = [
  { key: 'length', type: 'number', label: T.length, default: 5, min: 3, max: 10 },
  directionField,
  questionsFieldWith(10),
  timeFieldWith(30),
];

/** Row items: start number, then `length` fields going in `dir`. */
export function sequenceRow(start, length, dir) {
  const step = dir === 'cw' ? 1 : -1;
  const items = [start];
  const correct = {};
  for (let i = 1; i <= length; i++) {
    const key = `s${i}`;
    items.push({ field: key });
    correct[key] = stepFrom(start, i * step);
  }
  return { items, correct };
}

export async function createSession(settings, rng) {
  const nextNumber = numberDeck(rng);
  return {
    total: settings.questions,
    nextQuestion() {
      const n = nextNumber();
      const dir = resolveDirection(settings.direction, rng);
      const { items, correct } = sequenceRow(n, settings.length, dir);
      const { answer, format } = chainAnswer(items, correct);
      return {
        label: T.neighbourLabel(n, T.directionWords[dir]),
        promptLabel: T.sequencePrompt(settings.length),
        promptKind: 'text',
        renderPrompt: () => renderNumberPrompt(T.sequenceKicker, n, renderDirection(dir)),
        renderThumb: () => null,
        answer,
        formatAnswer: format,
        breakdown: '',
      };
    },
  };
}
