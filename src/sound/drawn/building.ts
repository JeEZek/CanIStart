import type { Drawing } from './drawing.ts';
import { knock } from './tones.ts';
import { together } from './wave.ts';

/** The robot builds the world in his program, and he presses its buttons. */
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
} satisfies Record<string, Drawing>;
