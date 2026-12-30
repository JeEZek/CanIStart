import type { Circle } from '../../core/walk.ts';
import { solidSign } from '../../shared/sign.ts';
import { FENCE } from './floor.ts';

export const SIGN_AT = { x: 4.3, z: -0.6, turn: -0.2 };

/** The lady at the picnic and her basket. */
const PICNIC: readonly Circle[] = [
  { x: 4.45, z: 1.12, radius: 0.28 },
  { x: 3.57, z: 0.7, radius: 0.22, top: 0.5 },
];

/** On the roof stand a chimney and a cactus. Below them is the house, so from the ground nobody touches them. */
const ON_THE_ROOF: readonly Circle[] = [
  { x: 1.4, z: -1.96, radius: 0.22 },
  { x: -1.39, z: -1.8, radius: 0.22 },
];

/** Once the stairs stand at the door, one can jump down over the railing. */
export const AFTER_IT: readonly Circle[] = [
  ...FENCE,
  ...solidSign(SIGN_AT),
  ...PICNIC,
  ...ON_THE_ROOF,
];
/** Until then nobody gets over it, also not from the stairs. */
export const OBSTACLES: readonly Circle[] = [
  ...FENCE.map(({ x, z, radius }) => ({ x, z, radius })),
  ...AFTER_IT.slice(FENCE.length),
];
