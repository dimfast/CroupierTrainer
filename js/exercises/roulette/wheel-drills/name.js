// Wheel drill (the reverse of Find on racetrack): a closed cell is marked on the
// racetrack, type its number. Same settings as Find: count or whole wheel, no repeats,
// optional Keep found open (every asked number stays open).

import { S } from '../../../strings.js';
import { renderTapTrack } from '../racetrack-svg.js';
import { chainAnswer } from './common.js';
import { findOrder, renderTrackCard, settingsSchema as findSchema } from './find.js';

const T = S.wheel;

export const id = 'wheel-name';
export const title = S.menu.wheelName.title;
export const formats = ['name-on-racetrack'];

export const settingsSchema = findSchema;

export async function createSession(settings, rng) {
  const order = findOrder(settings, rng);
  const asked = new Set();
  let index = 0;
  return {
    total: order.length,
    nextQuestion() {
      const n = order[index++];
      let track = null;
      const { answer } = chainAnswer([{ field: 'n' }], { n });
      return {
        label: String(n),
        promptLabel: T.namePrompt,
        promptKind: 'track',
        renderPrompt: () => {
          track = renderTapTrack({ open: new Set(asked), target: n });
          return renderTrackCard(T.nameKicker, null, track.el);
        },
        renderThumb: () => null,
        answer,
        formatAnswer: (v) => String(v.n),
        breakdown: '',
        showResult(value, timedOut) {
          if (settings.keepOpen) asked.add(n);
          const typed = timedOut ? null : value?.n;
          // a wrong number is shown where it really is
          if (typed != null && typed !== n) track?.reveal(typed, 'wrong');
          track?.reveal(n, typed === n ? 'found' : 'answer');
        },
      };
    },
  };
}
