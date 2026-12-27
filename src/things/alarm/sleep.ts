import { arc } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';
import { JUMPS } from './man.ts';
import { BEDS } from './places.ts';
import { show } from './show.ts';

/** A sleeper breathes: how fast, and how much his quilt goes up. */
const BREATH = { pace: 1.8, high: 0.05 };
/**
 * When he jumps up, the quilt flies up as well and falls back on the empty bed, a little closer to its foot.
 * It only rocks on its way, because it has no lower side.
 */
const FLIGHT = { seconds: 1.5, high: 2.4, aside: 0.25, rocks: 0.35, flat: 0.45 };
/** The letters float up over his head: how high they begin and how far they go, and how often in a second. */
const LETTERS = { x: 0.7, from: 1.4, way: 1.3, pace: 0.4, sways: 0.15 };

/** What belongs to the sleep of the firemen: their quilts, the boots beside the beds, and the letters. */
export function createSleep(model: Model) {
  const parts = model.parts([
    ...(['quilt1', 'quilt2', 'boots1', 'boots2'] as const),
    ...(['zed0', 'zed1', 'zed2', 'zed3'] as const),
  ]);
  const { quilt1, quilt2, boots1, boots2, zed0, zed1, zed2, zed3 } = parts;
  const sleepers = [
    { quilt: quilt1, boots: boots1, letters: [zed0, zed1], bed: BEDS[0] },
    { quilt: quilt2, boots: boots2, letters: [zed2, zed3], bed: BEDS[1] },
  ].map((one) => ({ ...one, home: one.quilt.position.clone() }));
  return {
    /** `since` counts the seconds after the repair, `shake` and `sleeps` say how much the bell disturbs them. */
    draw(now: number, since: number, shake: number, sleeps: number) {
      const fly = Math.min(1, since / FLIGHT.seconds);
      for (const { quilt, boots, letters, bed, home } of sleepers) {
        const { x, z, side } = bed;
        const breath = Math.sin(now * BREATH.pace + side) * BREATH.high * (1 - fly) + shake * 0.25;
        quilt.position.copy(home);
        quilt.position.x -= side * FLIGHT.aside * fly;
        quilt.position.y += FLIGHT.high * arc(fly);
        quilt.rotation.x = Math.sin(fly * Math.PI * 2) * FLIGHT.rocks;
        quilt.rotation.z = Math.sin(fly * Math.PI * 3) * FLIGHT.rocks * side * 0.7;
        quilt.scale.y = 1 + breath - fly * FLIGHT.flat;
        // He has them on his feet when he lands.
        show(boots, 1 - since / JUMPS);
        letters.forEach((letter, i) => {
          const part = (now * LETTERS.pace + i / 2) % 1;
          const sway = Math.sin(part * 5) * LETTERS.sways;
          letter.position.set(x + side * LETTERS.x + sway, LETTERS.from + part * LETTERS.way, z);
          letter.rotation.z = Math.sin(part * 5 + 1) * 0.2;
          const grown = (0.6 + part * 0.7) * Math.min(1, part * 8, (1 - part) * 5);
          show(letter, since > 0 ? 0 : grown * sleeps);
        });
      }
    },
  };
}
