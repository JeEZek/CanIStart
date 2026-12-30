import { uniform } from 'three/tsl';
import { Group, type PerspectiveCamera, Vector3 } from 'three/webgpu';
import type { Circle } from '../../core/walk.ts';
import { createRoadTimes } from '../building/roadTimes.ts';
import { createGrass } from './grass.ts';
import { createGround } from './ground.ts';
import { paintNoise } from './noise.ts';
import { createShadeMap, shadeLand } from './shade.ts';
import { lookFrom } from './sight.ts';
import { createSoilMap, digSoil, type Floor, soilAt } from './soil.ts';
import { createStrewn } from './strewn.ts';
import { findGreen, SIGHT, turfInSight } from './tiles.ts';
import { createWater } from './water.ts';

/** After the camera has moved so far, it is time to look again what it sees. */
const MOVED = 0.5;
/** So much road there must be at a place. */
const ROAD = 0.4;

interface Meadow {
  readonly view: Group;
  /** The grass grows where the camera looks and makes way for the visitor. */
  draw(camera: PerspectiveCamera, feet: Vector3, seconds: number): void;
  /** Half of the blades and fewer stones for a slow computer, or everything again. */
  simplify(isPlain: boolean): void;
}

/** The land with its roads and everything that grows on it. `trees` throw their shadows on it, and nothing grows through `floors`. */
export function createMeadow(trees: readonly Circle[], floors: readonly Floor[]): Meadow {
  const soil = digSoil(floors);
  const soilMap = createSoilMap(soil);
  const shade = createShadeMap(shadeLand(soil, trees));
  const noise = paintNoise();
  const isDrawn = createRoadTimes((x, z) => soilAt(soil.road, x, z) > ROAD);
  const time = uniform(0);
  const grass = createGrass(soilMap, time);
  const strewn = createStrewn(soil);
  /** Turf in the lake or under a house would cost, and nobody would see a blade. */
  const isGreen = findGreen(soil);
  const lookedFrom = new Vector3(Number.POSITIVE_INFINITY);
  let lookedWide = 0;
  let isSimple = false;
  return {
    view: new Group().add(
      createGround({ soil: soilMap, shade, noise }, isDrawn),
      createWater(soilMap, noise, time),
      grass.view,
      strewn.view,
    ),
    draw(camera, feet, seconds) {
      const { position, aspect } = camera;
      if (aspect !== lookedWide || position.distanceTo(lookedFrom) > MOVED) {
        lookedWide = aspect;
        lookedFrom.copy(position);
        const eye = lookFrom(camera, SIGHT);
        grass.lay(turfInSight(eye).filter(isGreen));
        strewn.lay(eye, isSimple);
      }
      grass.draw(position, feet);
      time.value = seconds;
    },
    simplify(isPlain) {
      isSimple = isPlain;
      grass.simplify(isPlain);
      // Then the next picture looks again.
      lookedWide = 0;
    },
  };
}
