// Exercise registry: id → exercise module.
//
// Exercise module contract:
//   id, title
//   settingsSchema   — fields for the generic settings screen (see ui/settings-screen.js)
//   formats          — supported format ids
//   createSession(settings, rng) → Promise<{ total, nextQuestion() }>
//       throws Error with a user-facing message if the run can't start.
//   renderRunner?    — optional own run screen (e.g. Baccarat simulation); it must
//       put { records, … } into store.lastResults like ui/runner.js does.
//
// Question shape (returned by nextQuestion):
//   label            — short text for the mistakes list (e.g. picture bet name)
//   promptLabel      — what is asked ("Payout?")
//   renderPrompt(ctx) — element shown in the stage; ctx = { pick } (used by 'pick' answers)
//   promptKind       — 'picture' | 'text' | other (→ class `stage-<kind>`)
//   renderThumb()    — small element for the results list, or null
//   answer           — { type: 'number', correct }
//                    | { type: 'numbers', fields: [{key, label}], correct: {key: number},
//                        max?, layout?, unordered? }   (see ui/runner.js)
//                    | { type: 'choice', options: [{value, label, tone?}], correct }
//                      (tone → extra class `choice-<tone>` on the button, e.g. a colour swatch)
//                    | { type: 'pick', correct }   — tap on the prompt: renderPrompt({ pick })
//   showResult?(value, timedOut) — called after any answer to mark the result on the prompt
//   formatAnswer(v)  — display text for an answer value
//   breakdown        — explanation shown in feedback, may contain "\n"; '' = none

import * as pictureBets from './roulette/picture-bets.js';
import * as callBets from './roulette/call-bets.js';
import * as payouts from './roulette/payouts-drill.js';
import * as wheelColour from './roulette/wheel-drills/colour.js';
import * as wheelSector from './roulette/wheel-drills/sector.js';
import * as wheelNeighbour from './roulette/wheel-drills/neighbour.js';
import * as wheelOpposite from './roulette/wheel-drills/opposite.js';
import * as wheelNeighbours from './roulette/wheel-drills/neighbours.js';
import * as wheelSequence from './roulette/wheel-drills/sequence.js';
import * as wheelMissing from './roulette/wheel-drills/missing.js';
import * as wheelFind from './roulette/wheel-drills/find.js';
import * as wheelName from './roulette/wheel-drills/name.js';
import * as baccaratSimulation from './baccarat/simulation.js';

const all = [pictureBets, callBets, payouts, wheelColour, wheelSector, wheelNeighbour,
  wheelOpposite, wheelNeighbours, wheelSequence, wheelMissing, wheelFind, wheelName, baccaratSimulation];

export const exercises = new Map(all.map((e) => [e.id, e]));

export function getExercise(id) {
  return exercises.get(id) ?? null;
}
