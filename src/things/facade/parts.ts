import type { Mesh, Object3D } from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { DARK_GREY, GREY, INK, LIGHT_GREY, RED, SKIN, STEEL, WHITE } from '../../shared/colours.ts';
import type { Model } from '../../shared/model.ts';
import { FULL, HALF, TABLE } from './logic.ts';

/** Parts that are there several times: `rod0`, `rod1` and so on. */
export const allOf = (model: Model, name: string, count: number): readonly Object3D[] =>
  Object.values(model.parts(Array.from({ length: count }, (_, i) => `${name}${i}`)));

/** What should stand in a house stands on a bare floor: the table, three chairs and wet spots. */
export const buildRoom = (): Mesh =>
  buildBlocks([
    { size: [HALF * 2, 0.04, FULL], at: [0, 0, -FULL / 2], colour: LIGHT_GREY },
    { size: [0.95, 0.09, 0.95], at: [TABLE.x, 0.52, -TABLE.deep], colour: WHITE },
    { size: [0.16, 0.52, 0.16], at: [TABLE.x, 0, -TABLE.deep], colour: DARK_GREY },
    ...[-0.25, 0, 0.25].map(
      (x, i): Block => ({
        size: [0.2, 0.1, 0.2],
        at: [x, 0.61, -TABLE.deep + (i - 1) * 0.24],
        colour: RED,
      }),
    ),
  ]);

/** Somebody who sits on a chair and looks along Z. The arm that is up holds an umbrella, later it cheers. */
export const buildPerson = (): Mesh =>
  buildBlocks([
    { size: [0.42, 0.3, 0.36], at: [0, 0, -0.04], colour: DARK_GREY },
    { size: [0.42, 0.8, 0.07], at: [0, 0, -0.24], colour: DARK_GREY },
    { size: [0.34, 0.4, 0.24], at: [0, 0.3, 0], colour: WHITE },
    { size: [0.3, 0.14, 0.3], at: [0, 0.3, 0.2], colour: STEEL },
    { size: [0.34, 0.28, 0.32], at: [0, 0.71, 0], colour: SKIN },
    { size: [0.4, 0.14, 0.38], at: [0, 0.93, -0.02], colour: INK },
    { size: [0.05, 0.07, 0.02], at: [-0.08, 0.81, 0.16], colour: INK },
    { size: [0.05, 0.07, 0.02], at: [0.08, 0.81, 0.16], colour: INK },
    { size: [0.12, 0.42, 0.13], at: [0.25, 0.55, 0.04], colour: WHITE },
    { size: [0.13, 0.12, 0.14], at: [0.25, 0.96, 0.04], colour: SKIN },
    { size: [0.12, 0.12, 0.34], at: [-0.23, 0.5, 0.14], colour: WHITE },
  ]);

/** An open umbrella. Its zero point is the hand. White, because everybody has another colour. */
export const buildUmbrella = (): Mesh =>
  buildBlocks([
    { size: [0.05, 0.75, 0.05], at: [0, -0.1, 0], colour: GREY },
    { size: [1.15, 0.07, 0.6], at: [0, 0.48, 0], colour: WHITE },
    { size: [0.6, 0.07, 1.15], at: [0, 0.48, 0], colour: WHITE },
    { size: [0.9, 0.07, 0.9], at: [0, 0.5, 0], colour: WHITE },
    { size: [0.6, 0.1, 0.6], at: [0, 0.57, 0], colour: WHITE },
  ]);
