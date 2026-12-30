const ANGLE = 35;
const NARROWEST = 1.3;
const HALF_DEGREE = Math.PI / 360;

/**
 * The angle of the camera in degrees, in a wide window it is `angle`. A narrow phone looks further up and down, so that
 * the sides are not cut off.
 */
export function viewAngle(aspect: number, angle = ANGLE): number {
  const half = Math.tan(angle * HALF_DEGREE) * Math.max(1, NARROWEST / aspect);
  return Math.atan(half) / HALF_DEGREE;
}
