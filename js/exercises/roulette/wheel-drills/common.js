// Shared pieces of the Wheel drills (Roulette → Wheel): settings fields,
// a non-repeating number source and the text prompt.

import { S } from '../../../strings.js';
import { WHEEL } from '../wheel.js';
import { shuffle, randInt } from '../../../rng.js';

const T = S.wheel;

export const questionsField = { key: 'questions', type: 'number', label: T.questions, default: 20, min: 1, max: 100 };

export const timeField = {
  key: 'time', type: 'number', label: T.time, default: 10, min: 1, max: 300,
  toggle: { key: 'noTimer', label: T.noTimer, default: false },
};

export const directionField = {
  key: 'direction', type: 'choice', display: 'segmented', label: T.direction, default: 'random',
  options: ['cw', 'ccw', 'random'].map((v) => ({ value: v, label: T.directions[v] })),
};

/** 'cw' | 'ccw' for one question. */
export function resolveDirection(setting, rng) {
  if (setting === 'cw' || setting === 'ccw') return setting;
  return randInt(rng, 2) === 0 ? 'cw' : 'ccw';
}

/**
 * Numbers 0–36 drawn without repeats; after all 37 the wheel is reshuffled
 * (never starting with the number that was just shown).
 */
export function numberDeck(rng) {
  let deck = [];
  let last = null;
  return function next() {
    if (!deck.length) {
      deck = shuffle(WHEEL, rng);
      if (deck[deck.length - 1] === last) deck.unshift(deck.pop());
    }
    last = deck.pop();
    return last;
  };
}

/** Big number on the felt with a small caption above it. */
export function renderNumberPrompt(kicker, number) {
  const wrap = document.createElement('div');
  wrap.className = 'prompt-name';
  const k = document.createElement('span');
  k.className = 'prompt-kicker';
  k.textContent = kicker;
  const n = document.createElement('span');
  n.className = 'prompt-title prompt-number';
  n.textContent = String(number);
  wrap.append(k, n);
  return wrap;
}
