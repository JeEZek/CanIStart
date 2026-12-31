export interface Place {
  readonly x: number;
  readonly z: number;
}

/** So near everything is as loud as it was made, and so much farther away only half of it is left. In meters. */
const NEAR = 3;
const FADES = 7.5;
/** From farther away nobody hears it. */
const FARTHEST = 42;
/** So far to the side it only comes from there. */
const ASIDE = 13;
const MOST_ASIDE = 0.8;

/** How loud something is for him, and how far to his right, from -1 to 1. The camera never turns, so his left is always ours. */
export function hearFrom(him: Place, at: Place): { readonly loud: number; readonly side: number } {
  const right = at.x - him.x;
  const far = Math.hypot(right, at.z - him.z);
  const loud = far > FARTHEST ? 0 : 1 / (1 + (Math.max(0, far - NEAR) / FADES) ** 2);
  return { loud, side: Math.max(-MOST_ASIDE, Math.min(MOST_ASIDE, right / ASIDE)) };
}
