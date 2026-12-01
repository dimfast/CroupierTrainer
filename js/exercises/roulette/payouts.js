// Roulette bet types, their payouts (per chip) and the positions each bet
// can take around a single cell. `null` = the bet has a single position
// and the data file omits `at`.

import { pick } from '../../rng.js';

export const BETS = {
  straight: { payout: 35, positions: [null] },
  split: { payout: 17, positions: ['top', 'bottom', 'left', 'right'] },
  corner: { payout: 8, positions: ['top-left', 'top-right', 'bottom-left', 'bottom-right'] },
  street: { payout: 11, positions: [null] },
  sixline: { payout: 5, positions: ['top', 'bottom'] },
};

export const BET_ORDER = Object.keys(BETS);

/** @typedef {{ bet: string, at: string|null, count: number }} Chip */

export function computePayout(chips) {
  return chips.reduce((sum, c) => sum + BETS[c.bet].payout * c.count, 0);
}

export function chipsPerBet(chips) {
  const totals = {};
  for (const c of chips) totals[c.bet] = (totals[c.bet] ?? 0) + c.count;
  return totals;
}

/** "1×35 + 2×17 + 1×8 = 77" */
export function breakdown(chips) {
  const totals = chipsPerBet(chips);
  const parts = BET_ORDER.filter((b) => totals[b]).map((b) => `${totals[b]}×${BETS[b].payout}`);
  return `${parts.join(' + ')} = ${computePayout(chips)}`;
}

/** Street / six line chips need the outer double line drawn on the right. */
export function hasOutsideLine(chips) {
  return chips.some((c) => c.bet === 'street' || c.bet === 'sixline');
}

/**
 * Improper bets: every chip is independently moved to a random position of
 * its own bet type. Chip count per bet type (and so the payout) is preserved;
 * stacks can merge or split.
 */
export function shuffleChips(chips, rng) {
  const totals = chipsPerBet(chips);
  const result = [];
  for (const bet of BET_ORDER) {
    const n = totals[bet];
    if (!n) continue;
    const counts = new Map();
    for (let i = 0; i < n; i++) {
      const at = pick(BETS[bet].positions, rng);
      counts.set(at, (counts.get(at) ?? 0) + 1);
    }
    for (const at of BETS[bet].positions) {
      if (counts.has(at)) result.push({ bet, at, count: counts.get(at) });
    }
  }
  return result;
}
