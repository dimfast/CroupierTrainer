// Generates Call Bets tasks. Pure logic (no DOM); everything is counted in chips,
// dollars are only used for the wording. See docs/call-bets.md.

import { pick, randInt } from '../../rng.js';
import {
  SERIES_IDS, seriesBet, neighboursBet, finaleBet, twinsBet, mirrorsBet,
  unitChips, coverage, placedChips, winFor,
} from './call-bets-model.js';

export const CHIP_VALUES = [1, 2, 2.5, 4, 5, 10, 25, 50];
const CASH_STEPS = [5, 10, 20, 25, 50, 100];

export function money(dollars) {
  return Number.isInteger(dollars) ? `$${dollars}` : `$${dollars.toFixed(2)}`;
}

/**
 * Smallest "round" cash amount (in chips) that covers `minChips`.
 * Steps must be a whole number of chips; steps larger than the amount itself
 * are avoided so the number of units stays small.
 */
export function roundCash(minChips, chip, rng) {
  const minDollars = minChips * chip;
  const valid = CASH_STEPS.filter((s) => Number.isInteger(s / chip));
  const fitting = valid.filter((s) => s <= minDollars);
  const steps = fitting.length ? fitting : [valid[0] ?? chip];
  const step = pick(steps, rng);
  let dollars = Math.ceil(minDollars / step) * step;
  if (rng() < 0.3) dollars += step;
  return Math.round(dollars / chip);
}

function randomBet(rng, specials) {
  const r = rng();
  if (specials && r < 0.2) {
    const s = randInt(rng, 12);
    if (s < 10) return finaleBet(s);
    return s === 10 ? twinsBet() : mirrorsBet();
  }
  if (r < 0.6) return seriesBet(pick(SERIES_IDS, rng));
  return neighboursBet(randInt(rng, 37));
}

/** Second bet for Advanced: half the time it overlaps the first one. */
function secondBet(first, rng, specials) {
  if (rng() < 0.5) {
    const candidates = [...coverage(first)].filter((n) => first.kind !== 'neighbours' || n !== first.number);
    return neighboursBet(pick(candidates, rng));
  }
  let bet;
  do bet = randomBet(rng, specials);
  while (bet.id === first.id);
  return bet;
}

/** Amount wording for one bet: none | by | times | on. Returns { units, budgetChips, phrase }. */
function amountForm(form, bet, chip, rng) {
  const unit = unitChips(bet);
  const name = pick(bet.names, rng);
  if (form === 'by') {
    const m = 1 + randInt(rng, 5);
    return { units: m, budgetChips: m * unit, phrase: `${name} by ${money(m * chip)}` };
  }
  if (form === 'times') {
    const m = 2 + randInt(rng, 5);
    return { units: m, budgetChips: m * unit, phrase: `${name} ${m} times` };
  }
  if (form === 'on') {
    const budgetChips = roundCash(unit * (1 + randInt(rng, 4)), chip, rng);
    return { units: Math.floor(budgetChips / unit), budgetChips, phrase: `${money(budgetChips * chip)} on ${name}` };
  }
  return { units: 0, budgetChips: 0, phrase: name };
}

/**
 * @param {{ level: 'basic' | 'advanced', specials: boolean }} settings
 * @returns task: { chip, cashChips, cash, phrase, bets: [{ bet, units }], number, change, win, placed }
 */
export function generateTask(settings, rng) {
  const chip = pick(CHIP_VALUES, rng);
  const first = randomBet(rng, settings.specials);
  const bets = settings.level === 'advanced' ? [first, secondBet(first, rng, settings.specials)] : [first];

  let placed;
  let cashChips;
  let phrase;

  const explicit = settings.level === 'advanced' ? rng() < 0.5 : rng() < 0.6;
  if (explicit) {
    // every bet has its own amount
    const parts = bets.map((bet) => {
      const form = pick(['by', 'times', 'on'], rng);
      return { bet, ...amountForm(form, bet, chip, rng) };
    });
    placed = parts.map(({ bet, units }) => ({ bet, units }));
    const needed = parts.reduce((s, x) => s + x.budgetChips, 0);
    // sometimes the player hands over exactly the named amounts, otherwise a round sum
    cashChips = rng() < 0.4 ? needed : roundCash(needed, chip, rng);
    phrase = parts.map((x) => x.phrase).join(', ');
  } else {
    // no amounts: as many full sets (one unit of every bet) as the cash allows
    const set = bets.reduce((s, b) => s + unitChips(b), 0);
    cashChips = roundCash(set * (1 + randInt(rng, 3)), chip, rng);
    const units = Math.floor(cashChips / set);
    placed = bets.map((bet) => ({ bet, units }));
    phrase = bets.map((b) => pick(b.names, rng)).join(' and ');
  }

  // winning number: covered by the bets; by both of them when they overlap
  const sets = bets.map(coverage);
  const both = [...sets[0]].filter((n) => sets.every((s) => s.has(n)));
  const pool = both.length ? both : [...new Set(sets.flatMap((s) => [...s]))];
  const number = pick(pool.sort((a, b) => a - b), rng);

  const placedCount = placedChips(placed);
  const win = winFor(placed, number);
  return {
    chip,
    cash: cashChips * chip,
    cashChips,
    phrase: phrase.charAt(0).toUpperCase() + phrase.slice(1),
    bets: placed,
    number,
    placed: placedCount,
    change: cashChips - placedCount,
    win: win.total,
    winParts: win.parts,
  };
}
