import { renderGroup, uniform } from 'three/tsl';
import type { Node } from 'three/webgpu';

/** Seconds since somebody has said yes, for the game and for the graphics card. Everything that is built only follows it. */
export const clock = uniform(0).setGroup(renderGroup);

/** When every layer of the world comes. */
export const SPANS = {
  outline: [1.2, 2.12],
  ground: [2.12, 3.05],
  roads: [3, 3.85],
  lake: [3.85, 4.35],
  trees: [4.35, 5.85],
  houses: [5.85, 6.7],
  things: [6.7, 7.5],
  sky: [7.5, 8.2],
  colour: [8.6, 10.45],
} as const satisfies Record<string, readonly [from: number, to: number]>;
export type Layer = keyof typeof SPANS;

/** So long the robot builds, and so long the camera shows his work and comes down to the visitor. */
export const LONG = { builds: 10.2, shows: 3.4 };
/** When the visitor may run. */
export const RUNS_AT = LONG.builds + LONG.shows;
export const isBuilding = (): boolean => clock.value < RUNS_AT;

/** How much of a layer is done, from 0 to 1. */
export function partOf(layer: Layer, now = clock.value): number {
  const [from, to] = SPANS[layer];
  return Math.min(1, Math.max(0, (now - from) / (to - from)));
}

/** The same on the graphics card. */
export function partNode(layer: Layer): Node<'float'> {
  const [from, to] = SPANS[layer];
  return clock
    .sub(from)
    .div(to - from)
    .clamp(0, 1);
}
