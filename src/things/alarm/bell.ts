import { STEP_SECONDS } from '../../core/steps.ts';
import type { Model } from '../../shared/model.ts';
import { show } from './show.ts';

/** The heavy bell swings less than the rope. */
const HEAVY = 0.6;
/** So far its mouth is below the point where it hangs. */
export const MOUTH = 1.4;
/** The clapper swings a little further than the bell, that is how it strikes. */
const STRIKES = 0.35;
/** After every stroke some sparks jump up on the brass, one after the other. In seconds. */
const SPARKS = { seconds: 0.55, later: 0.12, size: 0.3 };

/** How far the bell hangs aside between two steps, in radians. */
export const leanOf = ({ angle, speed }: { angle: number; speed: number }, share: number) =>
  (angle + speed * share * STEP_SECONDS) * HEAVY;

/** The bell of brass. Nobody hears it while there is a sock in it. */
export function createBell(model: Model) {
  const { bell, clapper, star0, star1, star2 } = model.parts([
    'bell',
    'clapper',
    'star0',
    'star1',
    'star2',
  ]);
  const stars = [star0, star1, star2];
  return {
    /** `struck` counts the seconds since it was heard, only when it is free. */
    draw(lean: number, isFree: boolean, struck: number) {
      bell.rotation.z = lean;
      clapper.rotation.z = isFree ? lean * STRIKES : 0;
      stars.forEach((star, i) => {
        const part = isFree ? (struck - i * SPARKS.later) / SPARKS.seconds : 0;
        show(star, part > 0 && part < 1 ? Math.sin(part * Math.PI) * SPARKS.size : 0);
        star.rotation.z = part;
      });
    },
  };
}
