import { uniform } from 'three/tsl';
import { Group, MathUtils, type PerspectiveCamera, Vector3 } from 'three/webgpu';
import type { Wave } from '../wave.ts';
import { createGrass } from './grass.ts';
import { createGround } from './ground.ts';
import { paintNoise } from './noise.ts';
import { createSoilMap, digSoil } from './soil.ts';
import { createStrewn } from './strewn.ts';
import { turfInSight } from './tiles.ts';
import { createWater } from './water.ts';

/** After the camera has moved so far, it is time to look again what it sees. */
const MOVED = 0.5;

interface Meadow {
  readonly view: Group;
  /** The grass grows where the camera looks and makes way for the visitor. */
  draw(camera: PerspectiveCamera, feet: Vector3, seconds: number): void;
}

/** The land with its trail and everything that grows on it. */
export function createMeadow(wave: Wave): Meadow {
  const soilMap = createSoilMap(digSoil());
  const noise = paintNoise();
  const time = uniform(0);
  const grass = createGrass(soilMap, wave, time);
  const strewn = createStrewn(wave);
  const lookedFrom = new Vector3(Number.POSITIVE_INFINITY);
  let lookedWide = 0;
  return {
    view: new Group().add(
      createGround({ soil: soilMap, noise }, wave),
      createWater(soilMap, noise, wave, time),
      grass.view,
      strewn.view,
    ),
    draw({ position, fov, aspect }, feet, seconds) {
      const wide = Math.tan((fov / 2) * MathUtils.DEG2RAD) * aspect;
      if (wide !== lookedWide || position.distanceTo(lookedFrom) > MOVED) {
        lookedWide = wide;
        lookedFrom.copy(position);
        const eye = { x: position.x, y: position.y, z: position.z, wide };
        grass.lay(turfInSight(eye));
        strewn.lay(eye);
      }
      grass.draw(position, feet);
      time.value = seconds;
    },
  };
}
