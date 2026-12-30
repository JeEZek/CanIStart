import { hill, hush, whoosh } from './air.ts';
import type { Drawing } from './drawing.ts';
import { bar, cork, knock, thump, tone } from './tones.ts';
import { together } from './wave.ts';

/** What one hears when everything is checked: the copies, the card, the paper plane, and the robot who comes and goes. */
export const ENDING = {
  stamp: {
    db: 6,
    takes: 4,
    changes: 0.03,
    draw(dice) {
      const wood = knock(
        [
          [305, 0.6, 0.02],
          [495, 0.3, 0.013],
        ],
        0.002,
        dice,
      );
      const air = hush(dice, { seconds: 0.05, above: 300, below: 1300, shape: hill(0.12, 2.4) });
      return together(0.3, [thump(180, 108, 0.032)], [wood, 0, 0.8], [air, 0, 0.4]);
    },
  },
  card: {
    db: 6,
    draw: (dice) =>
      together(
        1.6,
        [thump(220, 140, 0.026), 0, 0.6],
        [hush(dice, { seconds: 0.09, above: 360, below: 1700, shape: hill(0.06, 2.8) }), 0, 0.8],
        [bar(698.46, 0.28), 0.12, 0.5],
        [bar(1046.5, 0.34), 0.24, 0.5],
      ),
  },
  /** It comes from far away, and its wings flutter. */
  plane: {
    db: 4,
    draw: (dice) =>
      hush(dice, {
        seconds: 1.75,
        above: 300,
        below: (part) => 800 + 380 * Math.sin(part * 9),
        shape: (part) => Math.sin(part * Math.PI) ** 1.3 * (0.75 + 0.25 * Math.sin(part * 38)),
      }),
  },
  /** First one foot, then the other. */
  'robot-lands': {
    db: 6,
    takes: 2,
    draw(dice) {
      const first = knock(
        [
          [392, 0.5, 0.024],
          [634, 0.24, 0.016],
        ],
        0.003,
        dice,
      );
      const second = knock(
        [
          [430, 0.4, 0.018],
          [700, 0.2, 0.012],
        ],
        0.003,
        dice,
      );
      return together(0.6, [thump(162, 90, 0.045)], [first, 0, 0.8], [second, 0.11, 0.4]);
    },
  },
  /** The boxes below him still rattle a little. */
  'robot-rises': {
    db: 6,
    draw(dice) {
      const boxes = [0.2, 0.31, 0.44].map((at, i) => {
        const box = knock(
          [
            [190 + 16 * i, 1, 0.03],
            [312, 0.5, 0.02],
          ],
          0.003,
          dice,
        );
        return [box, at, 0.5 - 0.13 * i] as const;
      });
      return together(0.9, [cork(196, 523, 0.05)], ...boxes);
    },
  },
  'robot-sinks': {
    db: 4,
    draw: (dice) =>
      together(
        1,
        [whoosh(dice, 0.7, 900, 280, 0.3), 0, 0.9],
        [tone({ from: 392, to: 175, glides: 0.2, attack: 0.03, fades: 0.12, over: [0.2] }), 0, 0.3],
      ),
  },
} satisfies Record<string, Drawing>;
