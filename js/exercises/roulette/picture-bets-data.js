// Loads and validates data/roulette/picture-bets.json.
// The file is edited by hand, so validation reports every problem with the
// entry id to make typos easy to find.

import { BETS, computePayout } from './payouts.js';

const DATA_URL = new URL('../../../data/roulette/picture-bets.json', import.meta.url);
const LEVELS = ['basic', 'advanced'];
const ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

let cache = null;

export function loadPictureBets() {
  cache ??= fetch(DATA_URL, { cache: 'no-cache' })
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${DATA_URL.pathname}`);
      return res.json();
    })
    .then(validatePictureBets)
    .catch((err) => {
      cache = null; // allow retry
      throw err;
    });
  return cache;
}

/** Returns normalized entries or throws an Error listing all problems. */
export function validatePictureBets(json) {
  const errors = [];
  const list = json?.pictureBets;
  if (!Array.isArray(list)) throw new Error('"pictureBets" must be an array');

  const ids = new Set();
  const result = [];

  list.forEach((entry, i) => {
    const where = typeof entry?.id === 'string' ? `"${entry.id}"` : `#${i + 1}`;
    const err = (msg) => errors.push(`${where}: ${msg}`);

    if (typeof entry?.id !== 'string' || !ID_RE.test(entry.id)) err('id must be kebab-case latin, e.g. "corner-pocket"');
    else if (ids.has(entry.id)) err('duplicate id');
    else ids.add(entry.id);

    if (typeof entry?.name !== 'string' || !entry.name.trim()) err('name is required');
    if (!LEVELS.includes(entry?.level)) err(`level must be one of ${LEVELS.join(', ')}`);
    if (!Number.isInteger(entry?.payout)) err('payout must be an integer');
    if (!Array.isArray(entry?.chips) || entry.chips.length === 0) {
      err('chips must be a non-empty array');
      return;
    }

    const chips = [];
    const seen = new Set();
    let chipsOk = true;
    entry.chips.forEach((c, j) => {
      const cerr = (msg) => { chipsOk = false; err(`chip ${j + 1}: ${msg}`); };
      const def = BETS[c?.bet];
      if (!def) return cerr(`unknown bet "${c?.bet}" (allowed: ${Object.keys(BETS).join(', ')})`);
      const single = def.positions[0] === null;
      if (single && c.at !== undefined) return cerr(`"${c.bet}" has no "at" field`);
      if (!single && !def.positions.includes(c.at)) {
        return cerr(`"at" for ${c.bet} must be one of ${def.positions.join(', ')} (got "${c.at}")`);
      }
      if (!Number.isInteger(c.count) || c.count < 1) return cerr('count must be an integer ≥ 1');
      const key = `${c.bet}:${c.at ?? ''}`;
      if (seen.has(key)) return cerr(`position ${c.bet}${c.at ? ' ' + c.at : ''} is listed twice`);
      seen.add(key);
      chips.push({ bet: c.bet, at: c.at ?? null, count: c.count });
    });

    if (chipsOk && Number.isInteger(entry.payout)) {
      const computed = computePayout(chips);
      if (computed !== entry.payout) err(`payout is ${entry.payout} but chips add up to ${computed}`);
    }

    result.push({ id: entry?.id, name: entry?.name, level: entry?.level, payout: entry?.payout, chips });
  });

  if (errors.length) throw new Error(`Invalid picture-bets.json:\n${errors.join('\n')}`);
  return result;
}
