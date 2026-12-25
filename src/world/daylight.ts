import { DirectionalLight, Group, HemisphereLight } from 'three/webgpu';
import { GRASS, SKY, SUNLIGHT } from '../shared/colours.ts';

const SHADOW_SIZE = 1024;
const SHADOW_REACH = 5;

/** A warm sun and soft light from the sky. */
export function createDaylight(): Group {
  const sun = new DirectionalLight(SUNLIGHT, 3);
  sun.position.set(4, 6, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_SIZE, SHADOW_SIZE);
  sun.shadow.normalBias = 0.02;
  const { camera } = sun.shadow;
  camera.left = camera.bottom = -SHADOW_REACH;
  camera.right = camera.top = SHADOW_REACH;

  const daylight = new Group();
  daylight.add(sun, new HemisphereLight(SKY, GRASS, 1.6));
  return daylight;
}
