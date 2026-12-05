// European single-zero wheel.

export const WHEEL = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23,
  10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];

const RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

/** 'green' | 'red' | 'black' */
export function colorOf(n) {
  if (n === 0) return 'green';
  return RED.has(n) ? 'red' : 'black';
}

/** n with k neighbours on each side, in wheel order: neighbours(32) → [26, 0, 32, 15, 19] */
export function neighbours(n, k = 2) {
  const i = WHEEL.indexOf(n);
  const out = [];
  for (let d = -k; d <= k; d++) out.push(WHEEL[(i + d + WHEEL.length) % WHEEL.length]);
  return out;
}

/** The number `steps` pockets away; positive = clockwise (0 → 32 → 15 …). */
export function stepFrom(n, steps) {
  const len = WHEEL.length;
  const i = WHEEL.indexOf(n);
  return WHEEL[(((i + steps) % len) + len) % len];
}

// Wheel sectors, each as runs of pockets in clockwise order.
// Voisins + Tiers + Orphelins cover the wheel exactly once; Jeu Zéro lies inside Voisins.
export const SECTORS = {
  voisins: [[22, 18, 29, 7, 28, 12, 35, 3, 26, 0, 32, 15, 19, 4, 21, 2, 25]],
  tiers: [[27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33]],
  orphelins: [[17, 34, 6], [1, 20, 14, 31, 9]],
  zero: [[12, 35, 3, 26, 0, 32, 15]],
};

export const MAIN_SECTORS = ['voisins', 'tiers', 'orphelins'];

/** 'voisins' | 'tiers' | 'orphelins'; with `zero`, Jeu Zéro numbers give 'zero'. */
export function sectorOf(n, { zero = false } = {}) {
  if (zero && SECTORS.zero[0].includes(n)) return 'zero';
  return MAIN_SECTORS.find((id) => SECTORS[id].some((run) => run.includes(n)));
}
