// Exercise: Baccarat Simulation. Uses its own runner screen (renderRunner)
// because a round is a sequence of decisions on a shared table.

import { S } from '../../strings.js';
import { createShoe, dealRound } from './rules.js';
import { renderSimulationRunner } from './simulation-runner.js';

const T = S.baccarat;

export const id = 'baccarat-simulation';
export const title = T.menu.title;
export const formats = ['simulation'];

export const settingsSchema = [
  {
    key: 'decks', type: 'choice', display: 'segmented', label: T.decks, default: '8',
    options: [{ value: '6', label: '6' }, { value: '8', label: '8' }],
  },
  {
    key: 'rounds', type: 'number', label: T.rounds, default: 20, min: 1, max: 100,
    toggle: { key: 'wholeShoe', label: T.wholeShoe, default: false },
  },
  {
    key: 'time', type: 'number', label: T.time, default: 5, min: 1, max: 60,
    toggle: { key: 'noTimer', label: T.noTimer, default: false },
  },
  { key: 'showTotals', type: 'flag', label: T.showTotals, hint: T.showTotalsHint, default: false },
];

export async function createSession(settings, rng) {
  const shoe = createShoe(Number(settings.decks), rng);
  const limit = settings.wholeShoe ? Infinity : settings.rounds;
  let played = 0;
  return {
    limit,
    get played() { return played; },
    nextRound() {
      if (played >= limit) return null;
      const round = dealRound(shoe);
      if (!round) return null;
      played += 1;
      round.index = played;
      return round;
    },
  };
}

export const renderRunner = renderSimulationRunner;
