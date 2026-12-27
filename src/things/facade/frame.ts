import { FULL, HALF } from './logic.ts';

/** The measures of the model that the movement needs. The script for Blender uses the same ones. */
const WALL = 1.8;
export const TOP = 3.66;
export const SLOPE = Math.atan2(TOP - WALL, HALF);
/** So far behind the front the folds begin. */
export const BEHIND = 0.14;
export const PANELS = 10;
/** So deep is one panel of a wall or of the roof when it is flat. */
export const PANEL = (FULL - BEHIND) / PANELS;
/** The boards and the tiles stand out so far. The folds turn around this line. */
export const SKIN = 0.044;
/** The upper end of the chimney. */
export const CHIMNEY = { x: 0.72, y: 4.22, z: -2.55 };
/** It lies on the foot of the beam that holds the front. */
export const SANDBAG = { x: 2.4, deep: 1.25 };
/** Here the cloud hangs over the table. */
export const CLOUD = { x: 0.35, deep: 3.1 };
