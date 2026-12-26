import { DirectionalLight, Group, HemisphereLight } from 'three/webgpu';
import { GRASS, SUNLIGHT, WHITE } from '../shared/colours.ts';

const SHADOW_SIZE = 2048;
const SHADOW_REACH = 20;

/** A warm sun and soft light from the sky. It lights and shades what is around its own place. */
export function createDaylight(): Group {
  const sun = new DirectionalLight(SUNLIGHT, 2.4);
  sun.position.set(-14, 26, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_SIZE, SHADOW_SIZE);
  sun.shadow.normalBias = 0.05;
  const { camera } = sun.shadow;
  camera.left = camera.bottom = -SHADOW_REACH;
  camera.right = camera.top = SHADOW_REACH;
  camera.far = 80;

  return new Group().add(sun, sun.target, new HemisphereLight(WHITE, GRASS, 2.1));
}
