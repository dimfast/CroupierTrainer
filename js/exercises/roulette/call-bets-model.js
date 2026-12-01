// Call bets: definitions, chip placement and settlement (all in chips).
// Rules and examples: docs/call-bets.md.

import { neighbours } from './wheel.js';

/** Payout per chip by how many numbers a position covers. */
const PAYOUT_BY_SIZE = { 1: 35, 2: 17, 3: 11, 4: 8 };

const p = (numbers, chips = 1) => ({ numbers, chips });

const SERIES = {
  voisins: {
    names: ['Voisins', 'Voisins du Zéro', 'Neighbours of zero'],
    pieces: [p([0, 2, 3], 2), p([4, 7]), p([12, 15]), p([18, 21]), p([19, 22]), p([32, 35]), p([25, 26, 28, 29], 2)],
  },
  tiers: {
    names: ['Tiers', 'Tier', 'Tiers du Cylindre'],
    pieces: [p([5, 8]), p([10, 11]), p([13, 16]), p([23, 24]), p([27, 30]), p([33, 36])],
  },
  orphelins: {
    names: ['Orphelins', 'Orphans'],
    pieces: [p([1]), p([6, 9]), p([14, 17]), p([17, 20]), p([31, 34])],
  },
  zero: {
    names: ['Zero', 'Jeu Zéro', 'Zero Spiel'],
    pieces: [p([0, 3]), p([12, 15]), p([32, 35]), p([26])],
  },
};

export const SERIES_IDS = Object.keys(SERIES);

/**
 * A bet definition: { id, kind, names, pieces: [{ numbers, chips }] }.
 * `chips` is per unit (Voisins has two double positions).
 */
export function seriesBet(id) {
  const s = SERIES[id];
  return { id, kind: 'series', names: s.names, pieces: s.pieces };
}

export function neighboursBet(n) {
  return {
    id: `neighbours-${n}`, kind: 'neighbours', number: n,
    names: [`${n} and the neighbours`, `neighbours of ${n}`, `${n} with neighbours`],
    pieces: neighbours(n).map((x) => p([x])),
  };
}

export function finaleBet(d) {
  const nums = [];
  for (let x = d; x <= 36; x += 10) nums.push(x);
  return { id: `finale-${d}`, kind: 'special', names: [`Finale ${d}`, `Final ${d}`], pieces: nums.map((x) => p([x])) };
}

export function twinsBet() {
  return { id: 'twins', kind: 'special', names: ['The twins', 'Twins'], pieces: [11, 22, 33].map((x) => p([x])) };
}

export function mirrorsBet() {
  return { id: 'mirrors', kind: 'special', names: ['The mirrors', 'Mirrors'], pieces: [12, 21, 13, 31, 23, 32].map((x) => p([x])) };
}

export function unitChips(bet) {
  return bet.pieces.reduce((s, x) => s + x.chips, 0);
}

export function coverage(bet) {
  return new Set(bet.pieces.flatMap((x) => x.numbers));
}

export function payoutOf(piece) {
  return PAYOUT_BY_SIZE[piece.numbers.length];
}

/** Chips placed on the table for [{ bet, units }]. */
export function placedChips(placed) {
  return placed.reduce((s, { bet, units }) => s + unitChips(bet) * units, 0);
}

/**
 * Winnings (payout only) for a winning number.
 * Returns { total, parts: [{ payout, chips }] } with chips grouped by payout, highest first.
 */
export function winFor(placed, number) {
  const byPayout = new Map();
  for (const { bet, units } of placed) {
    for (const piece of bet.pieces) {
      if (!piece.numbers.includes(number)) continue;
      const pay = payoutOf(piece);
      byPayout.set(pay, (byPayout.get(pay) ?? 0) + piece.chips * units);
    }
  }
  const parts = [...byPayout.entries()].sort((a, b) => b[0] - a[0]).map(([payout, chips]) => ({ payout, chips }));
  return { total: parts.reduce((s, x) => s + x.payout * x.chips, 0), parts };
}
