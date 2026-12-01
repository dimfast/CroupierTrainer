// Exercise registry: id → exercise module.
//
// Exercise module contract:
//   id, title
//   settingsSchema   — fields for the generic settings screen (see ui/settings-screen.js)
//   formats          — supported format ids
//   createSession(settings, rng) → Promise<{ total, nextQuestion() }>
//       throws Error with a user-facing message if the run can't start.
//
// Question shape (returned by nextQuestion):
//   label            — short text for the mistakes list (e.g. picture bet name)
//   promptLabel      — what is asked ("Payout?")
//   renderPrompt()   — element shown in the stage
//   promptKind       — 'picture' | 'text'
//   renderThumb()    — small element for the results list, or null
//   answer           — { type: 'number', correct } | { type: 'choice', options: [{value,label}], correct }
//   formatAnswer(v)  — display text for an answer value
//   breakdown        — explanation shown in feedback (e.g. "1×35 + 2×17 = 69")

import * as pictureBets from './roulette/picture-bets.js';

const all = [pictureBets];

export const exercises = new Map(all.map((e) => [e.id, e]));

export function getExercise(id) {
  return exercises.get(id) ?? null;
}
