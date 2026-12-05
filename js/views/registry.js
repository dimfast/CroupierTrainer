// View registry: id → view module.
//
// View module contract (read-only screens such as references):
//   id
//   render(ctx) → { el, cleanup? }
//     ctx = { node, trail, path, parentPath, navigate }

import * as pictureBetsReference from './roulette/picture-bets-reference.js';
import * as wheelReference from './roulette/wheel-reference.js';
import * as baccaratReference from './baccarat/reference.js';
import * as comingSoon from './coming-soon.js';

const all = [pictureBetsReference, wheelReference, baccaratReference, comingSoon];

export const views = new Map(all.map((v) => [v.id, v]));

export function getView(id) {
  return views.get(id) ?? null;
}
