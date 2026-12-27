import type { Models } from '../../shared/model.ts';
import type { Extra } from './contract.ts';

/** Where the seal stands. */
const SEAL = { x: 2.6, z: 1.2 };

/**
 * A cafe that cannot spell its own name. The seal beside it is proud of that.
 * The letters of the name have melted, so these words are a part of the model and not of a board.
 */
export const createShop = ({ shop }: Models): Extra => ({
  view: shop.view,
  obstacles: [
    ...[-1.55, -0.5, 0.5, 1.55].map((x) => ({ x, z: 0, radius: 0.7 })),
    { ...SEAL, radius: 0.3 },
  ],
});
