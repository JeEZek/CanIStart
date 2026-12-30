import { Vector3 } from 'three/webgpu';

/**
 * The middle between the hands of the visitor in this picture, in the world. He says it whenever he is drawn, and he is
 * drawn before the things. So a thing can put something into his hands.
 */
export const hands = new Vector3();
