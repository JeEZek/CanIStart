import { hill, hush, rustle } from './air.ts';
import type { Drawing } from './drawing.ts';
import { bar, knock, thump } from './tones.ts';
import { together } from './wave.ts';

/** The robot presses the buttons of his program, he switches on the colour, and a note slaps onto something. */
export const BUILDING = {
  click: {
    db: 4,
    takes: 3,
    draw: (dice) =>
      together(
        0.15,
        [
          knock(
            [
              [980, 0.7, 0.006],
              [540, 0.6, 0.009],
            ],
            0.001,
            dice,
          ),
        ],
        [
          knock(
            [
              [1150, 0.5, 0.005],
              [620, 0.4, 0.008],
            ],
            0.001,
            dice,
          ),
          0.07,
          0.6,
        ],
      ),
  },
  /** One bar after the other, higher and higher. */
  colour: {
    db: 4,
    draw: () =>
      together(
        2.4,
        ...[523.25, 698.46, 880, 1046.5].map(
          (hz, i) => [bar(hz, 0.26), i * 0.13, 0.5 + i * 0.08] as const,
        ),
      ),
  },
  slap: {
    db: 8,
    draw: (dice) =>
      together(
        0.5,
        [hush(dice, { seconds: 0.09, above: 380, below: 1900, shape: hill(0.05, 3) })],
        [thump(240, 140, 0.026), 0, 0.8],
        [rustle(dice, 0.2, 16, 0.2), 0.05, 0.3],
      ),
  },
} satisfies Record<string, Drawing>;
