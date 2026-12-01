// Punto Banco rules, shoe and round planning. Pure logic (no DOM).
// See docs/baccarat.md.

import { shuffle } from '../../rng.js';

export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const SUITS = ['♠', '♥', '♦', '♣'];
export const CUT_CARD_FROM_END = 14;

export function cardValue(card) {
  if (card.rank === 'A') return 1;
  if (['10', 'J', 'Q', 'K'].includes(card.rank)) return 0;
  return Number(card.rank);
}

export function handTotal(cards) {
  return cards.reduce((s, c) => s + cardValue(c), 0) % 10;
}

export const playerDraws = (total) => total <= 5;

/** p3 = value of the Player's third card, or null if the Player stood. */
export function bankerDraws(total, p3) {
  if (p3 == null) return total <= 5;
  if (total <= 2) return true;
  if (total === 3) return p3 !== 8;
  if (total === 4) return p3 >= 2 && p3 <= 7;
  if (total === 5) return p3 >= 4 && p3 <= 7;
  if (total === 6) return p3 === 6 || p3 === 7;
  return false;
}

export function createShoe(decks, rng) {
  const cards = [];
  for (let d = 0; d < decks; d++) for (const suit of SUITS) for (const rank of RANKS) cards.push({ rank, suit });
  const shuffled = shuffle(cards, rng);
  // burn: first card shows how many more to discard (10 for tens and faces)
  const burn = cardValue(shuffled[0]) || 10;
  return { cards: shuffled, pos: 1 + burn, cut: shuffled.length - CUT_CARD_FROM_END, decks };
}

/**
 * Deals the next round from the shoe, or returns null when the cut card is reached.
 * Round: { player, banker, natural, steps: [button ids in order], winner, totals }.
 * Button ids: natural, player-stand, player-draw, banker-stand, banker-draw,
 * win-player, win-banker, tie.
 */
export function dealRound(shoe) {
  if (shoe.pos >= shoe.cut) return null;
  const take = () => shoe.cards[shoe.pos++];
  const player = [take()];
  const banker = [take()];
  player.push(take());
  banker.push(take());

  const steps = [];
  const pt0 = handTotal(player);
  const bt0 = handTotal(banker);
  const natural = pt0 >= 8 || bt0 >= 8;

  if (natural) {
    steps.push('natural');
  } else {
    const pDraw = playerDraws(pt0);
    steps.push(pDraw ? 'player-draw' : 'player-stand');
    if (pDraw) player.push(take());
    const bDraw = bankerDraws(bt0, pDraw ? cardValue(player[2]) : null);
    steps.push(bDraw ? 'banker-draw' : 'banker-stand');
    if (bDraw) banker.push(take());
  }

  const pt = handTotal(player);
  const bt = handTotal(banker);
  const winner = pt > bt ? 'player' : bt > pt ? 'banker' : 'tie';
  steps.push(winner === 'tie' ? 'tie' : `win-${winner}`);
  return { player, banker, natural, steps, winner, totals: { player: pt, banker: bt } };
}

/** Why `expected` is the right action at step `stepIndex` of the round. */
export function reasonFor(round, stepIndex) {
  const id = round.steps[stepIndex];
  const p2 = handTotal(round.player.slice(0, 2));
  const b2 = handTotal(round.banker.slice(0, 2));
  if (id === 'natural') {
    const who = p2 >= 8 && b2 >= 8 ? `Player ${p2}, Banker ${b2}` : p2 >= 8 ? `Player has ${p2}` : `Banker has ${b2}`;
    return `Natural: ${who}`;
  }
  if (id.startsWith('win-') || id === 'tie') {
    const result = id === 'tie' ? 'Tie' : id === 'win-player' ? 'Player wins' : 'Banker wins';
    return `${result}: Player ${round.totals.player}, Banker ${round.totals.banker}`;
  }
  if (id.startsWith('player')) {
    return id === 'player-draw' ? `Player has ${p2}: draws on 0–5` : `Player has ${p2}: stands on 6–7`;
  }
  // banker
  const playerDrew = round.steps[0] === 'player-draw';
  if (!playerDrew) {
    return id === 'banker-draw' ? `Banker has ${b2}, Player stood: draws on 0–5` : `Banker has ${b2}, Player stood: stands on 6–7`;
  }
  const p3 = cardValue(round.player[2]);
  return `Banker has ${b2}, Player's third card is ${p3}: ${id === 'banker-draw' ? 'draws' : 'stands'}`;
}

export function cardText(c) {
  return `${c.rank}${c.suit}`;
}
