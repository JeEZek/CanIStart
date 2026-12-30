import { clock, RUNS_AT } from './clock.ts';

/**
 * The last piece of the new world is the visitor himself: the arrow brings him and lets him fall on the road.
 * All seconds are counted from the moment when he may run, so before it they are below 0.
 */
const CARRIES = { from: -1.45, lets: -0.28 };
/** He comes from so far to the right and from so high, and he falls from the last height. */
const COMES = { aside: 4.2, high: 4.4, low: 1.35 };

export const LETS_GO = CARRIES.lets;
/** When he touches the road. */
export const LANDS_AT = CARRIES.lets + 0.39;

/** Is he already somewhere in the picture? */
export const hasVisitor = (): boolean => clock.value > RUNS_AT + CARRIES.from;
/** Does the arrow hold him now? */
export const isCarried = (since: number): boolean => since > CARRIES.from && since <= CARRIES.lets;

/** Where the arrow holds him, seen from the place on the road where he will stand. Null as soon as he falls. */
export function carriedAt(since: number): { readonly x: number; readonly high: number } | null {
  if (since > CARRIES.lets) return null;
  const { aside, high, low } = COMES;
  const left = (1 - Math.max(0, (since - CARRIES.from) / (CARRIES.lets - CARRIES.from))) ** 2;
  return { x: aside * left, high: low + (high - low) * left };
}
