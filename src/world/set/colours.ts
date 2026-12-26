/** The colours of the stage set. */
export const PALE_SKY = 0xe3eef0;
export const BLUE_SKY = 0x86b9dd;
export const FAR_MOUNTAINS = 0xc6d9e2;
export const NEAR_MOUNTAINS = 0xb3cbd6;
export const RAW_CLOTH = 0xf7f3e9;
export const THREAD = 0x6f93a8;
export const PAINTED_SUN = 0xffd95e;
export const PAINTED_GLOW = 0xf6e7b4;
export const WOOD = 0xd9b98c;
export const DARK_WOOD = 0xb08a5c;
export const EARTH = 0xa07a58;
export const DARK_EARTH = 0x80604a;
export const PURPLE = 0xb58cff;

/**
 * What shines by itself needs more light than a colour of the screen can hold, because the camera makes
 * everything darker that is bright, as a film does. So these are red, green and blue in the light of the scene.
 */
export type Light = readonly [red: number, green: number, blue: number];
/** Clean white paper in the evening light. */
export const PAPER_LIGHT: Light = [3.2, 2.8, 2.3];
/** The thin haze between the trees. */
export const GOLDEN_AIR: Light = [1.1, 0.62, 0.17];
