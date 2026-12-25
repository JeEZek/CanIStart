const ANGLE = 35;
const NARROWEST = 1.3;
const HALF_DEGREE = Math.PI / 360;

/** The angle of the camera in degrees. A narrow phone looks further up and down, so that the sides are not cut off. */
export function viewAngle(aspect: number): number {
  const half = Math.tan(ANGLE * HALF_DEGREE) * Math.max(1, NARROWEST / aspect);
  return Math.atan(half) / HALF_DEGREE;
}
