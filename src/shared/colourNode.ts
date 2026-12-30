import { vec3 } from 'three/tsl';
import { Color, type Node } from 'three/webgpu';

/** The same colour on the graphics card. */
export const colourNode = (colour: number): Node<'vec3'> => vec3(...new Color(colour).toArray());
