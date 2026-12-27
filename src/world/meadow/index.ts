import type { Mesh } from 'three/webgpu';
import type { Wave } from '../wave.ts';
import { createGround } from './ground.ts';
import { createSoilMap, digSoil } from './soil.ts';

interface Meadow {
  readonly view: Mesh;
}

/** The land with its trail. */
export const createMeadow = (wave: Wave): Meadow => ({
  view: createGround(createSoilMap(digSoil()), wave),
});
