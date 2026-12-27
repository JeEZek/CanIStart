import { buildBlocks, pair } from '../../shared/blocks.ts';
import { DARK_GREY, INK, RED, WHITE } from '../../shared/colours.ts';

export const buildCrab = () =>
  buildBlocks([
    { size: [1, 0.46, 0.66], at: [0, 0.3, 0], colour: RED },
    { size: [0.3, 0.16, 0.04], at: [0, 0.42, 0.34], colour: INK },
    ...pair([
      { size: [0.2, 0.26, 0.2], at: [0.2, 0.76, 0.2], colour: WHITE },
      { size: [0.1, 0.1, 0.04], at: [0.18, 0.86, 0.31], colour: INK },
      { size: [0.1, 0.5, 0.12], at: [0.6, 0, 0.2], colour: RED, turn: [0, 0, 0.6] },
      { size: [0.1, 0.5, 0.12], at: [0.6, 0, -0.2], colour: RED, turn: [0, 0, 0.6] },
    ]),
  ]);

/** Both claws. The zero point is at the shoulders. */
export const buildClaws = () =>
  buildBlocks(
    pair([
      { size: [0.12, 0.5, 0.12], at: [0.6, -0.05, 0.1], colour: RED, turn: [0, 0, -0.5] },
      { size: [0.38, 0.26, 0.2], at: [0.74, 0.38, 0.1], colour: RED },
      { size: [0.15, 0.3, 0.2], at: [0.63, 0.6, 0.1], colour: RED, turn: [0, 0, 0.15] },
      { size: [0.11, 0.24, 0.2], at: [0.89, 0.6, 0.1], colour: RED, turn: [0, 0, -0.15] },
    ]),
  );

/** The crab loves it, because it is rusty. */
export const buildAnchor = () =>
  buildBlocks([
    { size: [0.18, 1.5, 0.18], at: [0, 0.1, 0], colour: DARK_GREY },
    { size: [0.2, 0.22, 0.2], at: [0, 0.75, 0], colour: RED },
    { size: [0.9, 0.14, 0.14], at: [0, 1.3, 0], colour: DARK_GREY },
    { size: [0.4, 0.4, 0.14], at: [0, 1.6, 0], colour: DARK_GREY },
    { size: [0.2, 0.2, 0.16], at: [0, 1.7, 0], colour: INK },
    ...pair([
      { size: [0.7, 0.18, 0.18], at: [0.3, 0.14, 0], colour: DARK_GREY, turn: [0, 0, 0.5] },
      { size: [0.32, 0.32, 0.18], at: [0.64, 0.3, 0], colour: RED, turn: [0, 0, 0.3] },
    ]),
  ]);
