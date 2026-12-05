// Minimal in-browser test runner. Open tests/index.html via a local server.

import { BETS, computePayout, breakdown, shuffleChips, chipsPerBet, hasOutsideLine } from '../js/exercises/roulette/payouts.js';
import { validatePictureBets, loadPictureBets } from '../js/exercises/roulette/picture-bets-data.js';
import { createSession, quizOptions, selectPool, settingsSchema } from '../js/exercises/roulette/picture-bets.js';
import { loadSettings } from '../js/ui/settings-screen.js';
import { createRng } from '../js/rng.js';
import { WHEEL, neighbours, stepFrom, SECTORS, MAIN_SECTORS, sectorOf, colorOf } from '../js/exercises/roulette/wheel.js';
import { numberDeck, resolveDirection } from '../js/exercises/roulette/wheel-drills/common.js';
import { createSession as createColourSession } from '../js/exercises/roulette/wheel-drills/colour.js';
import { createSession as createSectorSession } from '../js/exercises/roulette/wheel-drills/sector.js';
import { createSession as createNeighbourSession } from '../js/exercises/roulette/wheel-drills/neighbour.js';
import { opposite, createSession as createOppositeSession } from '../js/exercises/roulette/wheel-drills/opposite.js';
import { neighboursRow, createSession as createNeighboursSession } from '../js/exercises/roulette/wheel-drills/neighbours.js';
import { sequenceRow, createSession as createSequenceSession } from '../js/exercises/roulette/wheel-drills/sequence.js';
import { findOrder, createSession as createFindSession } from '../js/exercises/roulette/wheel-drills/find.js';
import { createSession as createNameSession } from '../js/exercises/roulette/wheel-drills/name.js';
import {
  gapIndexes, maxGaps, fragmentRow, createSession as createMissingSession,
} from '../js/exercises/roulette/wheel-drills/missing.js';
import {
  seriesBet, neighboursBet, finaleBet, twinsBet, mirrorsBet,
  unitChips, coverage, placedChips, winFor,
} from '../js/exercises/roulette/call-bets-model.js';
import { generateTask, CHIP_VALUES } from '../js/exercises/roulette/call-bets-generator.js';
import { isCorrect, fieldVerdicts, isComplete } from '../js/ui/runner.js';
import {
  cardValue, handTotal, bankerDraws, createShoe, dealRound, reasonFor, CUT_CARD_FROM_END,
} from '../js/exercises/baccarat/rules.js';
import { createSession as createBaccaratSession } from '../js/exercises/baccarat/simulation.js';
import { createSession as createPayoutsSession, scatterChips, ALL_POSITIONS } from '../js/exercises/roulette/payouts-drill.js';

const tests = [];
const test = (name, fn) => tests.push({ name, fn });

function eq(actual, expected, msg = '') {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${msg}\n  expected: ${e}\n  actual:   ${a}`);
}
function ok(cond, msg = 'expected true') {
  if (!cond) throw new Error(msg);
}
function throws(fn, re) {
  try { fn(); } catch (e) {
    if (re && !re.test(e.message)) throw new Error(`error message did not match ${re}:\n${e.message}`);
    return;
  }
  throw new Error('expected an error');
}

const entry = (over = {}) => ({
  id: 'box', name: 'Box', level: 'basic', payout: 77,
  chips: [
    { bet: 'straight', count: 1 },
    { bet: 'split', at: 'top', count: 1 },
    { bet: 'split', at: 'right', count: 1 },
    { bet: 'corner', at: 'top-right', count: 1 },
  ],
  ...over,
});

// ---------- payouts ----------

test('bet payouts per chip', () => {
  eq(Object.fromEntries(Object.entries(BETS).map(([k, v]) => [k, v.payout])),
    { straight: 35, split: 17, corner: 8, street: 11, sixline: 5 });
});

test('computePayout and breakdown (pi = 314)', () => {
  const chips = [
    { bet: 'straight', at: null, count: 6 },
    { bet: 'split', at: 'right', count: 2 },
    { bet: 'corner', at: 'top-right', count: 1 },
    { bet: 'corner', at: 'bottom-right', count: 1 },
    { bet: 'street', at: null, count: 4 },
    { bet: 'sixline', at: 'top', count: 1 },
    { bet: 'sixline', at: 'bottom', count: 1 },
  ];
  eq(computePayout(chips), 314);
  eq(breakdown(chips), '6×35 + 2×17 + 2×8 + 4×11 + 2×5 = 314');
  ok(hasOutsideLine(chips));
});

// ---------- data file ----------

test('data file: every picture bet is valid and payouts match', async () => {
  const list = await loadPictureBets();
  ok(list.length > 0, 'no picture bets');
  for (const b of list) eq(computePayout(b.chips), b.payout, b.id);
});

test('validator accepts a correct entry and normalizes "at"', () => {
  const [b] = validatePictureBets({ pictureBets: [entry()] });
  eq(b.chips[0], { bet: 'straight', at: null, count: 1 });
});

test('validator: wrong payout', () => {
  throws(() => validatePictureBets({ pictureBets: [entry({ payout: 70 })] }), /"box": payout is 70 but chips add up to 77/);
});

test('validator: unknown bet, bad position, "at" on straight', () => {
  throws(() => validatePictureBets({ pictureBets: [entry({ chips: [{ bet: 'trio', count: 1 }] })] }), /unknown bet "trio"/);
  throws(() => validatePictureBets({ pictureBets: [entry({ chips: [{ bet: 'split', at: 'top-left', count: 1 }] })] }), /"at" for split/);
  throws(() => validatePictureBets({ pictureBets: [entry({ chips: [{ bet: 'straight', at: 'center', count: 1 }] })] }), /"straight" has no "at"/);
});

test('validator: duplicate position, bad count, duplicate id, bad level', () => {
  throws(() => validatePictureBets({ pictureBets: [entry({ payout: 34, chips: [{ bet: 'split', at: 'top', count: 1 }, { bet: 'split', at: 'top', count: 1 }] })] }), /listed twice/);
  throws(() => validatePictureBets({ pictureBets: [entry({ chips: [{ bet: 'straight', count: 0 }] })] }), /count must be/);
  throws(() => validatePictureBets({ pictureBets: [entry(), entry()] }), /duplicate id/);
  throws(() => validatePictureBets({ pictureBets: [entry({ level: 'pro' })] }), /level must be/);
});

// ---------- improper bets ----------

test('shuffleChips keeps chip count per bet type and payout', () => {
  const rng = createRng(42);
  const chips = validatePictureBets({ pictureBets: [entry({
    id: 'frame', payout: 100,
    chips: ['top', 'bottom', 'left', 'right'].map((at) => ({ bet: 'split', at, count: 1 }))
      .concat(['top-left', 'top-right', 'bottom-left', 'bottom-right'].map((at) => ({ bet: 'corner', at, count: 1 }))),
  })] })[0].chips;
  for (let i = 0; i < 200; i++) {
    const s = shuffleChips(chips, rng);
    eq(chipsPerBet(s), chipsPerBet(chips));
    eq(computePayout(s), 100);
    for (const c of s) ok(BETS[c.bet].positions.includes(c.at), `bad position ${c.bet} ${c.at}`);
    eq(new Set(s.map((c) => `${c.bet}:${c.at}`)).size, s.length, 'duplicate position');
  }
});

test('shuffleChips can both merge and split stacks', () => {
  const rng = createRng(7);
  const chips = [{ bet: 'corner', at: 'top-left', count: 3 }, { bet: 'corner', at: 'top-right', count: 3 }];
  let merged = false;
  let split = false;
  for (let i = 0; i < 300; i++) {
    const s = shuffleChips(chips, rng);
    if (s.length === 1) merged = true;
    if (s.length >= 3) split = true;
  }
  ok(merged && split, 'expected merged and split layouts');
});

// ---------- sessions ----------

const sample = validatePictureBets({ pictureBets: [
  entry({ id: 'a', name: 'A' }),
  entry({ id: 'b', name: 'B' }),
  entry({ id: 'c', name: 'C' }),
  entry({ id: 'd', name: 'D' }),
  entry({ id: 'e', name: 'E', level: 'advanced' }),
] });
const base = { format: 'picture-payout', pool: 'basic', questions: 50, useAll: false, time: 5, noTimer: false, improper: false };

test('pool filter: basic only vs basic + advanced', () => {
  eq(selectPool(sample, 'basic').map((b) => b.id), ['a', 'b', 'c', 'd']);
  eq(selectPool(sample, 'all').length, 5);
});

test('no picture repeats twice in a row', async () => {
  const s = await createSession(base, createRng(1), sample);
  let prev = null;
  for (let i = 0; i < s.total; i++) {
    const q = s.nextQuestion();
    ok(q.label !== prev, `repeat at ${i}`);
    prev = q.label;
  }
});

test('use all: every picture exactly once', async () => {
  const s = await createSession({ ...base, useAll: true, pool: 'all' }, createRng(3), sample);
  eq(s.total, 5);
  const labels = Array.from({ length: s.total }, () => s.nextQuestion().label).sort();
  eq(labels, ['A', 'B', 'C', 'D', 'E']);
});

test('quiz: 4 unique options including the correct one', async () => {
  const s = await createSession({ ...base, format: 'picture-name' }, createRng(5), sample);
  for (let i = 0; i < 20; i++) {
    const q = s.nextQuestion();
    eq(q.answer.type, 'choice');
    eq(q.answer.options.length, 4);
    eq(new Set(q.answer.options.map((o) => o.value)).size, 4);
    ok(q.answer.options.some((o) => o.value === q.answer.correct));
  }
});

test('quiz needs at least 4 picture bets', async () => {
  let err = null;
  try { await createSession({ ...base, format: 'picture-name' }, createRng(1), sample.slice(0, 3)); } catch (e) { err = e; }
  ok(err && /at least 4/.test(err.message));
});

test('quizOptions prefers close payouts', () => {
  const bets = [10, 11, 12, 13, 100, 200, 300, 400].map((p, i) => ({ id: `x${i}`, name: `X${i}`, payout: p }));
  const opts = quizOptions(bets[0], bets, createRng(9));
  // wrong options come from the 6 closest payouts, so the farthest (x7) never appears
  ok(!opts.some((o) => o.value === 'x7'), JSON.stringify(opts));
  ok(opts.some((o) => o.value === 'x0'));
});

// ---------- settings ----------

test('loadSettings: defaults, clamping and bad stored values', () => {
  const d = loadSettings(settingsSchema, null);
  eq(d, { format: 'picture-payout', pool: 'basic', questions: 10, useAll: false, time: 5, noTimer: false, improper: false });
  const s = loadSettings(settingsSchema, { format: 'nope', questions: 999, time: 0, useAll: 'yes', improper: true });
  eq([s.format, s.questions, s.time, s.useAll, s.improper], ['picture-payout', 100, 1, false, true]);
});

// ---------- call bets: model ----------

test('wheel has 37 unique numbers; neighbours of 32', () => {
  eq(new Set(WHEEL).size, 37);
  eq(neighbours(32), [26, 0, 32, 15, 19]);
  eq(neighbours(26), [35, 3, 26, 0, 32]);
});

test('call bet sizes: chips per unit and numbers covered', () => {
  const sizes = (b) => [unitChips(b), coverage(b).size];
  eq(sizes(seriesBet('voisins')), [9, 17]);
  eq(sizes(seriesBet('tiers')), [6, 12]);
  eq(sizes(seriesBet('orphelins')), [5, 8]);
  eq(sizes(seriesBet('zero')), [4, 7]);
  eq(sizes(neighboursBet(17)), [5, 5]);
  eq(sizes(finaleBet(4)), [4, 4]);
  eq(sizes(finaleBet(7)), [3, 3]);
  eq(sizes(twinsBet()), [3, 3]);
  eq(sizes(mirrorsBet()), [6, 6]);
});

test('series cover the whole wheel exactly once (Voisins + Tiers + Orphelins)', () => {
  const all = [...coverage(seriesBet('voisins')), ...coverage(seriesBet('tiers')), ...coverage(seriesBet('orphelins'))];
  eq(all.length, 37);
  eq(new Set(all).size, 37);
});

test('docs example 1: Voisins, $100, chip $5, number 0', () => {
  const cashChips = 100 / 5;
  const units = Math.floor(cashChips / 9);
  const placed = [{ bet: seriesBet('voisins'), units }];
  eq(cashChips - placedChips(placed), 2);
  eq(winFor(placed, 0).total, 44);
});

test('docs example 2: Voisins and 32 and the neighbours, $200, number 0', () => {
  const units = Math.floor(40 / (9 + 5));
  const placed = [{ bet: seriesBet('voisins'), units }, { bet: neighboursBet(32), units }];
  eq(40 - placedChips(placed), 12);
  const w = winFor(placed, 0);
  eq(w.total, 114);
  eq(w.parts, [{ payout: 35, chips: 2 }, { payout: 11, chips: 4 }]);
});

test('docs example 3: $50 on Voisins, $150 on 32 and the neighbours, number 0', () => {
  const placed = [{ bet: seriesBet('voisins'), units: Math.floor(10 / 9) }, { bet: neighboursBet(32), units: 30 / 5 }];
  eq(40 - placedChips(placed), 1);
  eq(winFor(placed, 0).total, 232);
});

// ---------- call bets: generator ----------

function checkTasks(settings, seed, n = 400) {
  const rng = createRng(seed);
  for (let i = 0; i < n; i++) {
    const t = generateTask(settings, rng);
    const tag = `#${i} "${t.phrase}"`;
    ok(CHIP_VALUES.includes(t.chip), `${tag} chip ${t.chip}`);
    ok(!/^[a-z]/.test(t.phrase) && !/[“”"]/.test(t.phrase), `${tag} capital letter, no quotes`);
    ok(Number.isInteger(t.cashChips) && t.cashChips > 0, `${tag} cash chips`);
    ok(Math.abs(t.cash - t.cashChips * t.chip) < 1e-9, `${tag} cash`);
    ok(t.change >= 0, `${tag} negative change`);
    eq(t.placed, placedChips(t.bets), tag);
    for (const b of t.bets) ok(b.units >= 1, `${tag} units`);
    eq(t.bets.length, settings.level === 'advanced' ? 2 : 1, tag);
    const covered = t.bets.map((b) => coverage(b.bet));
    ok(covered.some((c) => c.has(t.number)), `${tag} number ${t.number} not covered`);
    if (covered.length === 2) {
      const overlap = [...covered[0]].some((x) => covered[1].has(x));
      if (overlap) ok(covered.every((c) => c.has(t.number)), `${tag} should hit both bets`);
    }
    eq(t.win, winFor(t.bets, t.number).total, tag);
    ok(t.win > 0, `${tag} win`);
    if (!settings.specials) ok(t.bets.every((b) => b.bet.kind !== 'special'), `${tag} special without flag`);
  }
}

test('generator invariants: Basic', () => checkTasks({ level: 'basic', specials: false }, 11));
test('generator invariants: Basic with specials', () => checkTasks({ level: 'basic', specials: true }, 12));
test('generator invariants: Advanced', () => checkTasks({ level: 'advanced', specials: true }, 13));

test('isCorrect for numbers answers', () => {
  const a = { type: 'numbers', fields: [{ key: 'change' }, { key: 'win' }], correct: { change: 2, win: 44 } };
  ok(isCorrect(a, { change: 2, win: 44 }));
  ok(!isCorrect(a, { change: 2, win: 45 }));
  ok(!isCorrect(a, null));
});

// ---------- payouts ----------

test('payouts: 12 positions around a cell', () => {
  eq(ALL_POSITIONS.length, 12);
});

test('payouts: scattered chips keep the count, positions are valid and unique', () => {
  const rng = createRng(31);
  for (let i = 0; i < 300; i++) {
    const n = 1 + (i % 50);
    const chips = scatterChips(n, rng);
    eq(chips.reduce((s, c) => s + c.count, 0), n);
    for (const c of chips) ok(BETS[c.bet].positions.includes(c.at), `${c.bet} ${c.at}`);
    eq(new Set(chips.map((c) => `${c.bet}:${c.at}`)).size, chips.length, 'duplicate position');
  }
});

test('payouts: chip count stays in range (min/max swapped too)', async () => {
  const s = await createPayoutsSession({ minChips: 15, maxChips: 10, questions: 200, time: 30 }, createRng(4));
  const seen = new Set();
  for (let i = 0; i < 200; i++) {
    const q = s.nextQuestion();
    const n = Number(q.label.split(' ')[0]);
    ok(n >= 10 && n <= 15, `n=${n}`);
    seen.add(n);
    ok(q.breakdown.endsWith(`= ${q.answer.correct}`), q.breakdown);
  }
  eq(seen.size, 6);
});

// ---------- baccarat ----------

const card = (rank, suit = '♠') => ({ rank, suit });

test('baccarat card values and totals', () => {
  eq(['A', '2', '9', '10', 'J', 'Q', 'K'].map((r) => cardValue(card(r))), [1, 2, 9, 0, 0, 0, 0]);
  eq(handTotal([card('7'), card('8')]), 5);
  eq(handTotal([card('K'), card('9')]), 9);
});

test('banker drawing table', () => {
  // total → set of P3 values where the banker draws
  const expected = {
    0: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 1: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 2: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    3: [0, 1, 2, 3, 4, 5, 6, 7, 9], 4: [2, 3, 4, 5, 6, 7], 5: [4, 5, 6, 7], 6: [6, 7], 7: [],
  };
  for (const [t, draws] of Object.entries(expected)) {
    const got = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((p3) => bankerDraws(Number(t), p3));
    eq(got, draws, `banker ${t}`);
  }
  eq([0, 1, 2, 3, 4, 5, 6, 7].map((t) => bankerDraws(t, null)), [true, true, true, true, true, true, false, false]);
});

function shoeFrom(cards) {
  // no burn, cut far away
  return { cards, pos: 0, cut: cards.length };
}

test('dealRound: natural, player stands, both draw', () => {
  // P K 9 (natural 9) vs B 2 3
  let r = dealRound(shoeFrom([card('K'), card('2'), card('9'), card('3')]));
  eq(r.steps, ['natural', 'win-player']);
  // P 3 3 (6, stands) vs B 2 2 (4) → banker draws 5 → 9
  r = dealRound(shoeFrom([card('3'), card('2'), card('3'), card('2'), card('5')]));
  eq(r.steps, ['player-stand', 'banker-draw', 'win-banker']);
  eq(r.totals, { player: 6, banker: 9 });
  // P 2 3 (5, draws 8) vs B 3 K (3) → P3 = 8 → banker stands
  r = dealRound(shoeFrom([card('2'), card('3'), card('3'), card('K'), card('8')]));
  eq(r.steps, ['player-draw', 'banker-stand', 'tie']);
  ok(/third card is 8: stands/.test(reasonFor(r, 1)), reasonFor(r, 1));
});

test('shoe: decks, burn and cut card', () => {
  for (const decks of [6, 8]) {
    const shoe = createShoe(decks, createRng(decks));
    eq(shoe.cards.length, decks * 52);
    const burn = cardValue(shoe.cards[0]) || 10;
    eq(shoe.pos, 1 + burn);
    eq(shoe.cut, decks * 52 - CUT_CARD_FROM_END);
  }
});

test('whole shoe simulation stops at the cut card; steps are consistent', async () => {
  const s = await createBaccaratSession({ decks: '8', wholeShoe: true, rounds: 20 }, createRng(21));
  let rounds = 0;
  let r;
  while ((r = s.nextRound())) {
    rounds++;
    ok(r.steps.length === (r.natural ? 2 : 3), 'steps length');
    ok(['win-player', 'win-banker', 'tie'].includes(r.steps.at(-1)));
    ok(r.player.length >= 2 && r.player.length <= 3 && r.banker.length <= 3);
  }
  ok(rounds > 60 && rounds < 100, `rounds ${rounds}`);
  eq(s.played, rounds);
});

test('round limit is respected', async () => {
  const s = await createBaccaratSession({ decks: '6', wholeShoe: false, rounds: 5 }, createRng(2));
  let n = 0;
  while (s.nextRound()) n++;
  eq(n, 5);
});

// ---------- wheel drills ----------

test('stepFrom: clockwise and counterclockwise, wrapping around 0', () => {
  eq(stepFrom(0, 1), 32);
  eq(stepFrom(0, -1), 26);
  eq(stepFrom(26, 1), 0);
  eq(stepFrom(17, 1), 34);
  eq(stepFrom(17, -1), 25);
  eq(stepFrom(5, 37), 5);
});

test('sectors: runs are consecutive on the wheel, main sectors cover it once', () => {
  for (const runs of Object.values(SECTORS)) {
    for (const run of runs) run.forEach((n, i) => { if (i) eq(stepFrom(run[i - 1], 1), n, `${run}`); });
  }
  const all = MAIN_SECTORS.flatMap((id) => SECTORS[id].flat());
  eq(all.length, 37);
  eq(new Set(all).size, 37);
  ok(SECTORS.zero[0].every((n) => sectorOf(n) === 'voisins'), 'Jeu Zéro lies inside Voisins');
});

test('sectorOf with and without Jeu Zéro', () => {
  eq(sectorOf(0), 'voisins');
  eq(sectorOf(0, { zero: true }), 'zero');
  eq(sectorOf(22, { zero: true }), 'voisins');
  eq(sectorOf(27), 'tiers');
  eq(sectorOf(33), 'tiers');
  eq(sectorOf(17), 'orphelins');
  eq(sectorOf(9), 'orphelins');
});

test('numberDeck: every 37 draws are all numbers, no back-to-back repeat', () => {
  const next = numberDeck(createRng(3));
  const seq = Array.from({ length: 37 * 5 }, next);
  for (let k = 0; k < 5; k++) eq(new Set(seq.slice(k * 37, k * 37 + 37)).size, 37);
  for (let i = 1; i < seq.length; i++) ok(seq[i] !== seq[i - 1], `repeat at ${i}`);
});

test('resolveDirection: fixed or random', () => {
  eq(resolveDirection('cw', createRng(1)), 'cw');
  eq(resolveDirection('ccw', createRng(1)), 'ccw');
  const rng = createRng(7);
  const seen = new Set(Array.from({ length: 40 }, () => resolveDirection('random', rng)));
  eq([...seen].sort(), ['ccw', 'cw']);
});

test('colour drill: answer matches colorOf', async () => {
  const s = await createColourSession({ questions: 37 }, createRng(5));
  eq(s.total, 37);
  for (let i = 0; i < 37; i++) {
    const q = s.nextQuestion();
    const n = Number(q.label);
    eq(q.answer.correct, colorOf(n));
    eq(q.answer.options.map((o) => o.value), ['red', 'black', 'green']);
  }
});

test('sector drill: Jeu Zéro option only with the flag', async () => {
  const plain = await createSectorSession({ questions: 37, jeuZero: false }, createRng(5));
  const withZero = await createSectorSession({ questions: 37, jeuZero: true }, createRng(5));
  for (let i = 0; i < 37; i++) {
    const a = plain.nextQuestion();
    const b = withZero.nextQuestion();
    eq(a.answer.options.length, 3);
    eq(b.answer.options.length, 4);
    eq(a.answer.correct, sectorOf(Number(a.label)));
    eq(b.answer.correct, sectorOf(Number(b.label), { zero: true }));
  }
});

test('neighbour drill: answer is one pocket in the asked direction', async () => {
  for (const direction of ['cw', 'ccw']) {
    const s = await createNeighbourSession({ questions: 37, direction }, createRng(9));
    for (let i = 0; i < 37; i++) {
      const q = s.nextQuestion();
      const n = Number(q.label.split(',')[0]);
      eq(q.answer.correct, stepFrom(n, direction === 'cw' ? 1 : -1));
    }
  }
});

// ---------- wheel drills: several numbers ----------

test('isComplete: wheel numbers auto-advance', () => {
  for (const d of ['0', '4', '9', '10', '36', '29']) ok(isComplete(d, 36), d);
  for (const d of ['', '1', '2', '3']) ok(!isComplete(d, 36), d);
  ok(!isComplete('3', null), 'no max → never complete');
});

test('unordered numbers: any order, each value counts once', () => {
  const answer = { type: 'numbers', fields: [{ key: 'a' }, { key: 'b' }], correct: { a: 10, b: 5 }, unordered: true };
  ok(isCorrect(answer, { a: 5, b: 10 }));
  ok(isCorrect(answer, { a: 10, b: 5 }));
  ok(!isCorrect(answer, { a: 10, b: 10 }));
  eq(fieldVerdicts(answer, { a: 10, b: 10 }), [true, false]);
  eq(fieldVerdicts(answer, null), [false, false]);
});

test('opposite: 0 → 10 and 5; every pair is 18/19 pockets away', () => {
  eq(opposite(0), [10, 5]);
  eq(opposite(5), [0, 32]);
  eq(opposite(10), [26, 0]);
  for (const n of WHEEL) {
    const [a, b] = opposite(n);
    eq(stepFrom(a, 1), b);
    eq(stepFrom(n, 18), a);
  }
});

test('neighbours row: fields around the number in wheel order', () => {
  const { items, correct } = neighboursRow(32, 2);
  eq(items, [{ field: 'd-2' }, { field: 'd-1' }, 32, { field: 'd1' }, { field: 'd2' }]);
  eq(correct, { 'd-2': 26, 'd-1': 0, d1: 15, d2: 19 });
});

test('sequence row: clockwise and counterclockwise', () => {
  eq(Object.values(sequenceRow(19, 3, 'cw').correct), [4, 21, 2]);
  eq(Object.values(sequenceRow(0, 3, 'ccw').correct), [26, 3, 35]);
  eq(sequenceRow(19, 3, 'cw').items[0], 19);
});

test('missing: gap positions per mode', () => {
  eq(gapIndexes(5, 1, 'center', createRng(1)), [2]);
  eq(gapIndexes(5, 2, 'center', createRng(1)), [1, 2]);
  eq(gapIndexes(6, 2, 'center', createRng(1)), [2, 3]);
  eq(maxGaps(5, 'inside'), 3);
  eq(maxGaps(5, 'anywhere'), 4);
  eq(gapIndexes(5, 9, 'center', createRng(1)).length, 4, 'gaps clamp to length − 1');
  const rng = createRng(4);
  for (let i = 0; i < 200; i++) {
    const inside = gapIndexes(6, 3, 'inside', rng);
    eq(inside.length, 3);
    ok(inside.every((x) => x > 0 && x < 5), `inside keeps the ends: ${inside}`);
    eq(new Set(inside).size, 3);
    const any = gapIndexes(4, 3, 'anywhere', rng);
    ok(any.every((x) => x >= 0 && x < 4) && new Set(any).size === 3, `${any}`);
  }
});

test('missing: fragment row is a clockwise piece of the wheel', () => {
  const { items, correct } = fragmentRow(19, 5, [2]);
  eq(items, [19, 4, { field: 'g2' }, 2, 25]);
  eq(correct, { g2: 21 });
});

test('stage 2 sessions build valid numbers answers', async () => {
  const sessions = [
    await createOppositeSession({ questions: 5 }, createRng(1)),
    await createNeighboursSession({ questions: 5, each: 4 }, createRng(1)),
    await createSequenceSession({ questions: 5, length: 10, direction: 'random' }, createRng(1)),
    await createMissingSession({ questions: 5, length: 7, gaps: 3, gapPosition: 'anywhere' }, createRng(1)),
  ];
  for (const s of sessions) {
    for (let i = 0; i < 5; i++) {
      const q = s.nextQuestion();
      eq(q.answer.type, 'numbers');
      eq(q.answer.max, 36);
      const keys = q.answer.fields.map((f) => f.key);
      eq(q.answer.layout.filter((x) => x.field).map((x) => x.field), keys);
      ok(keys.every((k) => WHEEL.includes(q.answer.correct[k])), 'correct values are wheel numbers');
      ok(isCorrect(q.answer, q.answer.correct), 'correct answer is accepted');
      ok(typeof q.formatAnswer(q.answer.correct) === 'string');
    }
  }
});

// ---------- wheel drills: find on racetrack ----------

test('find: distinct numbers, count or whole wheel', () => {
  const ten = findOrder({ count: 10, wholeWheel: false }, createRng(1));
  eq(ten.length, 10);
  eq(new Set(ten).size, 10);
  const all = findOrder({ count: 10, wholeWheel: true }, createRng(1));
  eq([...all].sort((a, b) => a - b), [...WHEEL].sort((a, b) => a - b));
});

test('find: keep found open keeps every asked number open, found or missed', async () => {
  const openCells = (el) => [...el.querySelectorAll('.rt-cell')].filter((g) => g.getAttribute('aria-label') !== 'Closed cell').length;
  for (const keepOpen of [true, false]) {
    const s = await createFindSession({ count: 3, wholeWheel: false, keepOpen }, createRng(2));
    eq(s.total, 3);
    const q1 = s.nextQuestion();
    q1.renderPrompt({});
    q1.showResult(q1.answer.correct, false);
    const q2 = s.nextQuestion();
    eq(openCells(q2.renderPrompt({})), keepOpen ? 1 : 0);
    q2.showResult(q2.answer.correct === 0 ? 1 : 0, false); // wrong
    const q3 = s.nextQuestion();
    eq(openCells(q3.renderPrompt({})), keepOpen ? 2 : 0);
    q3.showResult(null, true); // timed out
    eq(s.total, 3);
  }
});

test('find: racetrack has 37 cells, tapping reports the number', () => {
  let tapped = null;
  const s = createFindSession({ count: 1, wholeWheel: false, keepOpen: false }, createRng(3));
  return s.then((sess) => {
    const q = sess.nextQuestion();
    const el = q.renderPrompt({ pick: (v) => { tapped = v; } });
    const cells = el.querySelectorAll('.rt-cell');
    eq(cells.length, 37);
    el.querySelector('.rt-cell[data-n="17"]').dispatchEvent(new MouseEvent('click'));
    eq(tapped, 17);
  });
});

test('name on racetrack: marked cell, number answer, keep open', async () => {
  const openCells = (el) => [...el.querySelectorAll('.rt-cell')].filter((g) => g.getAttribute('aria-label') !== 'Closed cell').length;
  const s = await createNameSession({ count: 37, wholeWheel: true, keepOpen: true }, createRng(6));
  eq(s.total, 37);
  const seen = new Set();
  for (let i = 0; i < 37; i++) {
    const q = s.nextQuestion();
    const n = q.answer.correct.n;
    seen.add(n);
    eq(q.answer.max, 36);
    const el = q.renderPrompt({});
    eq(openCells(el), i, 'asked numbers stay open');
    ok(el.querySelector('.rt-target'), 'target ring');
    ok(isCorrect(q.answer, { n }));
    q.showResult(i % 2 ? { n } : { n: n === 0 ? 1 : 0 }, false);
  }
  eq(seen.size, 37);
});

// ---------- run ----------

const resultsEl = document.getElementById('results');
const summaryEl = document.getElementById('summary');
let failed = 0;
for (const t of tests) {
  const li = document.createElement('li');
  try {
    await t.fn();
    li.className = 'pass';
    li.textContent = `✓ ${t.name}`;
  } catch (e) {
    failed++;
    li.className = 'fail';
    li.textContent = `✗ ${t.name}`;
    const pre = document.createElement('pre');
    pre.textContent = e.message;
    li.append(pre);
  }
  resultsEl.append(li);
}
summaryEl.className = failed ? 'fail' : 'pass';
summaryEl.textContent = failed ? `${failed} of ${tests.length} failed` : `All ${tests.length} tests passed`;
document.title = failed ? `FAIL (${failed})` : 'PASS';
