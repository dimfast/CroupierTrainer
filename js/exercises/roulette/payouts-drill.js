// Exercise: Payouts. A random number of chips (min..max) is scattered around
// one cell — every chip goes to a random position (straight, splits, corners,
// street, six lines). Every position covers the cell, so every chip wins;
// the trainee types the total payout in chips.

import { S } from '../../strings.js';
import { pick, randInt } from '../../rng.js';
import { BETS, BET_ORDER, computePayout, breakdown } from './payouts.js';
import { renderPicture } from './table-svg.js';

const T = S.payouts;

export const id = 'payouts';
export const title = S.menu.payouts.title;
export const formats = ['picture-payout'];

export const settingsSchema = [
  { key: 'minChips', type: 'number', label: T.minChips, default: 10, min: 1, max: 50 },
  { key: 'maxChips', type: 'number', label: T.maxChips, default: 15, min: 1, max: 50 },
  { key: 'questions', type: 'number', label: T.questions, default: 10, min: 1, max: 100 },
  {
    key: 'time', type: 'number', label: T.time, default: 30, min: 1, max: 300,
    toggle: { key: 'noTimer', label: T.noTimer, default: false },
  },
];

/** Every position around a cell: [{ bet, at }]. */
export const ALL_POSITIONS = BET_ORDER.flatMap((bet) => BETS[bet].positions.map((at) => ({ bet, at })));

/** Scatters n chips, each on a uniformly random position. */
export function scatterChips(n, rng) {
  const counts = new Map();
  for (let i = 0; i < n; i++) {
    const p = pick(ALL_POSITIONS, rng);
    const key = `${p.bet}:${p.at ?? ''}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return ALL_POSITIONS
    .filter((p) => counts.has(`${p.bet}:${p.at ?? ''}`))
    .map((p) => ({ bet: p.bet, at: p.at, count: counts.get(`${p.bet}:${p.at ?? ''}`) }));
}

export async function createSession(settings, rng) {
  const lo = Math.min(settings.minChips, settings.maxChips);
  const hi = Math.max(settings.minChips, settings.maxChips);
  return {
    total: settings.questions,
    nextQuestion() {
      const n = lo + randInt(rng, hi - lo + 1);
      const chips = scatterChips(n, rng);
      const payout = computePayout(chips);
      return {
        label: T.label(n),
        promptLabel: T.prompt,
        promptKind: 'picture',
        renderPrompt: () => renderPicture(chips, { label: T.pictureAlt }),
        renderThumb: () => renderPicture(chips, { label: T.label(n) }),
        answer: { type: 'number', correct: payout },
        formatAnswer: (v) => String(v),
        breakdown: breakdown(chips),
      };
    },
  };
}
