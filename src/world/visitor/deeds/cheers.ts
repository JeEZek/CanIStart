import type { ShowDeed } from './index.ts';
import { tell } from './told.ts';

/** Both arms are up, he hops and looks into the sky. `part` says how happy he is. */
export const cheers: ShowDeed = (pose, { part }, seconds) => {
  const wave = Math.sin(seconds * 13);
  tell(pose, {
    body: { high: 0.05 * Math.abs(Math.sin(seconds * 9)) * part, pack: 0.1 },
    chest: { lean: -0.14, tip: 0.1 * wave * part },
    head: { lean: -0.42, tip: 0.1 * wave * part },
    left: { arm: 2.75 + 0.18 * wave, out: 0.55 + 0.25 * wave, elbow: 0.25, thigh: 0.1, knee: 0.15 },
    right: {
      arm: 2.75 - 0.18 * wave,
      out: 0.55 - 0.25 * wave,
      elbow: 0.25,
      thigh: 0.1,
      knee: 0.15,
    },
  });
};
