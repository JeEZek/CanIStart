import { DirectionalLight, Group, HemisphereLight } from 'three/webgpu';
import { GRASS, SUNLIGHT, WHITE } from '../shared/colours.ts';

const SHADOW_SIZE = 2048;
/** So far the shadows reach for somebody who stands on the ground, and how much farther for every meter above. */
const REACH = 20;
const REACH_PER_METER = 0.7;
const EYES = 5;
/** The camera looks ahead, so nobody sees the shadows behind it. */
const AHEAD = 10;
const SUN = { x: -14, y: 26, z: 12, far: 80 };

interface Daylight {
  readonly view: Group;
  /** Keeps the shadows where the camera looks: around this place, wider if it is high above. */
  follow(x: number, z: number, high: number): void;
}

/** A warm sun and soft light from the sky. */
export function createDaylight(): Daylight {
  const sun = new DirectionalLight(SUNLIGHT, 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_SIZE, SHADOW_SIZE);
  sun.shadow.normalBias = 0.05;
  const { camera } = sun.shadow;
  const view = new Group();
  view.add(sun, sun.target, new HemisphereLight(WHITE, GRASS, 2.1));
  let before = 0;
  return {
    view,
    follow(x, z, high) {
      const reach = REACH + Math.max(0, high - EYES) * REACH_PER_METER;
      const wide = reach / REACH;
      sun.target.position.set(x, 0, z - AHEAD);
      sun.position.set(SUN.x, SUN.y, SUN.z).multiplyScalar(wide).add(sun.target.position);
      if (reach === before) return;
      before = reach;
      camera.left = camera.bottom = -reach;
      camera.right = camera.top = reach;
      camera.far = SUN.far * wide;
      camera.updateProjectionMatrix();
    },
  };
}
