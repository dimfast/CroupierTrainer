// Exercise: Picture Bets.

import { S } from '../../strings.js';
import { pick, shuffle } from '../../rng.js';
import { breakdown, shuffleChips } from './payouts.js';
import { loadPictureBets } from './picture-bets-data.js';
import { renderPicture } from './table-svg.js';

const T = S.pictureBets;

export const id = 'picture-bets';
export const title = S.menu.pictureBets.title;
export const formats = ['picture-payout', 'picture-name', 'name-payout'];

export const settingsSchema = [
  {
    key: 'format', type: 'choice', display: 'list', label: T.format, default: 'picture-payout',
    options: formats.map((f) => ({ value: f, label: T.formats[f], hint: T.formatHints[f] })),
  },
  {
    key: 'pool', type: 'choice', display: 'segmented', label: T.pool, default: 'basic',
    options: [
      { value: 'basic', label: T.pools.basic },
      { value: 'all', label: T.pools.all },
    ],
  },
  {
    key: 'questions', type: 'number', label: T.questions, default: 10, min: 1, max: 100,
    toggle: { key: 'useAll', label: T.useAll, default: false },
  },
  {
    key: 'time', type: 'number', label: T.time, default: 5, min: 1, max: 120,
    toggle: { key: 'noTimer', label: T.noTimer, default: false },
  },
  {
    key: 'improper', type: 'flag', label: T.improper, hint: T.improperHint, default: false,
    enabledWhen: (s) => s.format === 'picture-payout',
    disabledHint: T.improperOnly,
  },
];

export function selectPool(all, pool) {
  return pool === 'all' ? all : all.filter((b) => b.level === 'basic');
}

export async function createSession(settings, rng, data) {
  let all = data;
  if (!all) {
    try {
      all = await loadPictureBets();
    } catch (err) {
      throw new Error(`${T.loadFailed}\n${err.message}`);
    }
  }
  const pool = selectPool(all, settings.pool);
  if (pool.length === 0) throw new Error(T.poolEmpty);
  if (settings.format === 'picture-name' && pool.length < 4) throw new Error(T.quizTooSmall(pool.length));

  const total = settings.useAll ? pool.length : settings.questions;
  const order = settings.useAll ? shuffle(pool, rng) : null;
  let i = 0;
  let lastId = null;

  function nextBet() {
    if (order) return order[i++];
    let bet;
    do bet = pick(pool, rng);
    while (pool.length > 1 && bet.id === lastId);
    return bet;
  }

  return {
    total,
    nextQuestion() {
      const bet = nextBet();
      lastId = bet.id;
      return buildQuestion(bet, settings, pool, rng);
    },
  };
}

/** Three wrong names, preferring picture bets with close payouts. */
export function quizOptions(bet, pool, rng) {
  const others = pool
    .filter((b) => b.id !== bet.id)
    .map((b) => ({ b, d: Math.abs(b.payout - bet.payout), r: rng() }))
    .sort((x, y) => x.d - y.d || x.r - y.r)
    .slice(0, 6)
    .map((x) => x.b);
  const wrong = shuffle(others, rng).slice(0, 3);
  return shuffle([bet, ...wrong], rng).map((b) => ({ value: b.id, label: b.name }));
}

function buildQuestion(bet, settings, pool, rng) {
  const { format } = settings;
  const improper = format === 'picture-payout' && settings.improper;
  const chips = improper ? shuffleChips(bet.chips, rng) : bet.chips;
  const showsPicture = format !== 'name-payout';
  const names = new Map(pool.map((b) => [b.id, b.name]));

  const answer = format === 'picture-name'
    ? { type: 'choice', options: quizOptions(bet, pool, rng), correct: bet.id }
    : { type: 'number', correct: bet.payout };

  return {
    label: bet.name,
    promptLabel: format === 'picture-name' ? T.promptName : T.promptPayout,
    promptKind: showsPicture ? 'picture' : 'text',
    renderPrompt: () => (showsPicture
      ? renderPicture(chips, { label: T.pictureAlt })
      : renderName(bet.name)),
    renderThumb: () => (showsPicture ? renderPicture(chips, { label: bet.name }) : null),
    answer,
    formatAnswer: (v) => (answer.type === 'choice' ? names.get(v) ?? String(v) : String(v)),
    breakdown: format === 'picture-name' ? `${bet.name}: ${breakdown(chips)}` : breakdown(chips),
  };
}

function renderName(name) {
  const wrap = document.createElement('div');
  wrap.className = 'prompt-name';
  const kicker = document.createElement('span');
  kicker.className = 'prompt-kicker';
  kicker.textContent = T.nameKicker;
  const title = document.createElement('span');
  title.className = 'prompt-title';
  title.textContent = name;
  wrap.append(kicker, title);
  return wrap;
}
