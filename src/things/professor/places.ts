import type { Circle } from '../../core/walk.ts';
import { solidSign } from '../../shared/sign.ts';

export interface Spot {
  readonly x: number;
  readonly z: number;
}

/** The pedestal and the board are turned, so that everybody sees how thin he is, and the evening sun shines on him. */
export const TURN = -0.3;
const cos = Math.cos(TURN);
const sin = Math.sin(TURN);

/** So high the famous one stands, and so high the real one. */
export const PEDESTAL_HIGH = 0.62;
export const PILE_HIGH = 1;
/** So far before the middle of the pedestal he stands, and there the pedestal ends. */
export const FRONT = 0.56;
export const RIM = 0.57;

/** A place seen from the turned pedestal: `across` along it, `before` in front of it. */
export const beside = (across: number, before: number): Spot => ({
  x: across * cos + before * sin,
  z: before * cos - across * sin,
});

/** The other way round. */
export const seenFromHim = ({ x, z }: Spot) => ({
  across: x * cos - z * sin,
  before: x * sin + z * cos,
});

/** Here the long sides of the pedestal end and it gets round. */
export const STRAIGHT = 1.35;
/** So many circles in a row that he slides along it. */
export const PEDESTAL: readonly Circle[] = [-3, -2, -1, 0, 1, 2, 3].map((i) => ({
  ...beside((i / 3) * STRAIGHT, 0),
  radius: 0.45,
}));

export const BOOKS: Circle = { x: -3.2, z: -1.1, radius: 0.5 };
/** They leave room for somebody who pulls, and stand so far before him that the camera looks over them. */
export const FANS: readonly [Spot, Spot, Spot] = [
  { x: -2.4, z: 2.8 },
  { x: -3.8, z: 2.7 },
  { x: 3.35, z: 1.75 },
];
/** So far back that it does not hide who pulls to this side, and so far aside that his shadow does not fall on it. */
export const SIGN_AT = { x: 4.8, z: 0.45, turn: -0.25 };

const AROUND: readonly Circle[] = [BOOKS, ...solidSign(SIGN_AT)];

/** While the famous one stands on the pedestal. `crowd.ts` adds the people around him, because one of them leaps aside. */
export const OBSTACLES: readonly Circle[] = [...PEDESTAL, ...AROUND];

/** The real one leaves room for somebody beside him. On his books there is the note now. */
export const AFTER_IT: readonly Circle[] = [
  { x: 0, z: 0, radius: 0.25 },
  ...PEDESTAL.map((part) => ({ ...part, top: PEDESTAL_HIGH, isFlat: true })),
  ...AROUND,
];

/** Half as wide as the visitor. */
const BODY = 0.3;

/** Can the visitor stand here without touching anything? */
export const isFree = ({ x, z }: Spot): boolean =>
  OBSTACLES.every((circle) => Math.hypot(x - circle.x, z - circle.z) >= circle.radius + BODY);
