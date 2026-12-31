import { bubbles, hill, hush, rustle, whoosh } from './air.ts';
import type { Drawing } from './drawing.ts';
import { bar, bubble, knock, thump, tone } from './tones.ts';
import { between, together } from './wave.ts';

/** From one tree to the next one higher or lower. */
const TREES = [330, 392, 440, 523, 587, 660] as const;

/** The robot builds the world in his program: he presses, draws lines, and puts down trees like bubbles and houses like blocks. */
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
  line: { db: 3, takes: 3, draw: (dice) => whoosh(dice, 0.2, 480, 1350, 0.6) },
  unroll: {
    db: 5,
    draw: (dice) =>
      together(
        1.1,
        [
          hush(dice, {
            seconds: 0.92,
            above: 120,
            below: (part) => 380 + 420 * part,
            shape: (part) => Math.sin(part * Math.PI) ** 1.2 * (0.8 + 0.2 * Math.sin(part * 60)),
          }),
        ],
        [thump(150, 90, 0.05), 0.88, 0.7],
      ),
  },
  lake: {
    db: 6,
    draw: (dice) =>
      together(
        1,
        [tone({ from: 200, to: 460, glides: 0.16, attack: 0.03, fades: 0.09 }), 0, 0.6],
        [bubbles(dice, 0.6, 34, 380, 1500), 0.03, 0.55],
      ),
  },
  sky: {
    db: 7,
    draw: (dice) =>
      together(
        1.1,
        [whoosh(dice, 0.72, 260, 1250, 0.7)],
        [rustle(dice, 0.6, 40, 0.6), 0.06, 0.3],
        [thump(170, 110, 0.04), 0.68, 0.5],
      ),
  },
  tree: {
    db: 4,
    takes: TREES.length,
    changes: 0.14,
    draw(_, take) {
      const hz = TREES[take] ?? TREES[0];
      const way = { from: hz * 0.72, to: hz * 1.35, glides: 0.035 };
      return tone({ ...way, attack: 0.004, fades: 0.03, over: [0.1] });
    },
  },
  house: {
    db: 6,
    takes: 5,
    changes: 0.09,
    draw(dice) {
      const wood = knock(
        [
          [230, 1, 0.034],
          [372, 0.6, 0.026],
          [604, 0.3, 0.015],
        ],
        0.002,
        dice,
      );
      return together(0.4, [wood], [thump(150, 100, 0.03), 0, 0.6]);
    },
  },
  thing: {
    db: 6,
    takes: 4,
    changes: 0.12,
    draw: (dice) =>
      together(
        0.4,
        [tone({ from: 260, to: 520, glides: 0.05, attack: 0.004, fades: 0.045, over: [0.2] })],
        [thump(170, 110, 0.026), 0.05, 0.5],
        [bubble(between(dice, 700, 900), 0.1, 1.5), 0.02, 0.2],
      ),
  },
  ding: {
    db: 9,
    changes: 0,
    draw: () =>
      knock(
        [
          [1046.5, 1, 0.3],
          [2093, 0.2, 0.14],
          [2637, 0.05, 0.07],
          [523.25, 0.35, 0.26],
        ],
        0.004,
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
  'flies-off': {
    db: 3,
    takes: 2,
    draw: (dice) =>
      together(0.6, [whoosh(dice, 0.42, 420, 1300, 0.5)], [rustle(dice, 0.3, 14, 0.4), 0.05, 0.25]),
  },
  carried: { db: 3, draw: (dice) => whoosh(dice, 1.1, 300, 850, 0.6) },
  bottom: {
    db: 9,
    draw: (dice) =>
      together(
        0.7,
        [thump(150, 78, 0.06)],
        [hush(dice, { seconds: 0.22, above: 200, below: 1000, shape: hill(0.08, 2.4) }), 0, 0.8],
        [
          tone({ from: 330, to: 470, glides: 0.05, attack: 0.008, fades: 0.035, over: [0.2] }),
          0.045,
          0.3,
        ],
        [thump(160, 100, 0.03), 0.18, 0.3],
      ),
  },
} satisfies Record<string, Drawing>;
