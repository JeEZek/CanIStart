import { vec3 } from 'three/tsl';
import { Color, type Node } from 'three/webgpu';

/** The same colour on the graphics card. */
export const colourNode = (colour: number): Node<'vec3'> => vec3(...new Color(colour).toArray());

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
