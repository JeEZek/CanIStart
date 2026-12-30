/** The colours of the stage set. */
export const BLUE_SKY = 0x86b9dd;
export const WOOD = 0xd9b98c;
export const DARK_WOOD = 0xb08a5c;
export const DARK_EARTH = 0x80604a;
export const PURPLE = 0xb58cff;

/**
 * What shines by itself needs more light than a colour of the screen can hold, because the camera makes
 * everything darker that is bright, as a film does. So these are red, green and blue in the light of the scene.
 */
export type Light = readonly [red: number, green: number, blue: number];
/** Clean white paper in the evening light. */
export const PAPER_LIGHT: Light = [3.2, 2.8, 2.3];
/** Behind the horizon of the empty scene. It is a little darker than its floor. */
export const EMPTY_AIR: Light = [1.5, 1.72, 1.9];
export const RAW_CLOTH: Light = [2.2, 1.75, 1.2];
export const THREAD: Light = [0.16, 0.2, 0.3];
export const PAINTED_SUN: Light = [3.6, 1.7, 0.2];
export const PAINTED_GLOW: Light = [3.2, 1.7, 0.6];
/** The top of the painted sky. */
export const HIGH_SKY: Light = [0.198, 0.382, 0.688];
/** The thin haze between the trees. */
export const GOLDEN_AIR: Light = [1.1, 0.62, 0.17];
