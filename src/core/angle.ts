const ANGLE = 35;
const NARROWEST = 1.3;
const HALF_DEGREE = Math.PI / 360;
const TALL = 0.72;

/** Is this the window of a phone that is held upright? `aspect` says how many times as wide as high it is. */
export const isTall = (aspect: number): boolean => aspect < TALL;

/**
 * The angle of the camera in degrees, in a wide window it is `angle`. A narrow phone looks further up and down, so that
 * the sides are not cut off.
 */
export function viewAngle(aspect: number, angle = ANGLE): number {
  const half = Math.tan(angle * HALF_DEGREE) * Math.max(1, NARROWEST / aspect);
  return Math.atan(half) / HALF_DEGREE;
}
