import { arc, smooth } from '../core/curves.ts';

/** The wave starts slowly enough to be seen, and even the farthest tree falls after this time. */
const LATEST = 1.2;
/** At this distance a tree has waited for about two thirds of it. */
const WAVE = 25;

const FALLS = 0.6;
const BOUNCES = 0.3;
const LIES = 0.9;
const STANDS_UP = 1;
/** So much of the way it comes up again when it hits the ground. */
const BOUNCE = 0.12;

/** After so many seconds every tree stands again, however far away it is. */
export const FALL_SECONDS = LATEST + FALLS + BOUNCES + LIES + STANDS_UP;

/** How long a tree at this distance from the push still stands. */
const waitAt = (distance: number) => LATEST * (1 - Math.exp(-distance / WAVE));

/** How far a tree leans so many seconds after the push: 0 it stands, 1 it lies. */
export function leanAt(distance: number, seconds: number): number {
  const falling = seconds - waitAt(distance);
  if (falling <= 0) return 0;
  if (falling < FALLS) return (falling / FALLS) ** 2;
  const lying = falling - FALLS;
  if (lying < BOUNCES) return 1 - BOUNCE * arc(lying / BOUNCES);
  return 1 - smooth((lying - BOUNCES - LIES) / STANDS_UP);
}
