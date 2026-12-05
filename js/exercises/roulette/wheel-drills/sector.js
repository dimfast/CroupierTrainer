// Wheel drill: a number is shown, pick its sector (Voisins / Tiers / Orphelins,
// optionally Jeu Zéro — then the 7 Jeu Zéro numbers answer Jeu Zéro).

import { S } from '../../../strings.js';
import { SECTORS, MAIN_SECTORS, sectorOf } from '../wheel.js';
import { questionsField, timeField, numberDeck, renderNumberPrompt } from './common.js';

const T = S.wheel;

export const id = 'wheel-sector';
export const title = S.menu.wheelSector.title;
export const formats = ['number-sector'];

export const settingsSchema = [
  { key: 'jeuZero', type: 'flag', label: T.includeZero, hint: T.includeZeroHint, default: false },
  questionsField,
  timeField,
];

/** "Orphelins: 17 34 6 · 1 20 14 31 9" */
export function sectorLine(sector) {
  return `${T.sectors[sector]}: ${SECTORS[sector].map((run) => run.join(' ')).join(' · ')}`;
}

export async function createSession(settings, rng) {
  const nextNumber = numberDeck(rng);
  const ids = settings.jeuZero ? [...MAIN_SECTORS, 'zero'] : MAIN_SECTORS;
  return {
    total: settings.questions,
    nextQuestion() {
      const n = nextNumber();
      const sector = sectorOf(n, { zero: settings.jeuZero });
      return {
        label: String(n),
        promptLabel: T.sectorPrompt,
        promptKind: 'text',
        renderPrompt: () => renderNumberPrompt(T.numberKicker, n),
        renderThumb: () => null,
        answer: {
          type: 'choice',
          options: ids.map((s) => ({ value: s, label: T.sectors[s] })),
          correct: sector,
        },
        formatAnswer: (v) => T.sectors[v] ?? String(v),
        breakdown: sectorLine(sector),
      };
    },
  };
}
