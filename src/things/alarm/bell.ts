import type { Model } from '../../shared/model.ts';
import { show } from './show.ts';
import { type Lean, seen } from './spring.ts';

/** The clapper swings a little further than the bell, that is how it strikes. */
const STRIKES = 0.35;
/** After every stroke some sparks jump up on the brass, one after the other. In seconds. */
const SPARKS = { seconds: 0.55, later: 0.12, size: 0.3 };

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
    draw({ x, z }: Lean, share: number, isFree: boolean, struck: number) {
      bell.rotation.set(-seen(z, share), 0, seen(x, share));
      const strikes = isFree ? STRIKES : 0;
      clapper.rotation.set(bell.rotation.x * strikes, 0, bell.rotation.z * strikes);
      stars.forEach((star, i) => {
        const part = isFree ? (struck - i * SPARKS.later) / SPARKS.seconds : 0;
        show(star, part > 0 && part < 1 ? Math.sin(part * Math.PI) * SPARKS.size : 0);
        star.rotation.z = part;
      });
    },
  };
}
