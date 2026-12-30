import {
  Color,
  DataTexture,
  DirectionalLight,
  EquirectangularReflectionMapping,
  FloatType,
  Group,
  type Scene,
} from 'three/webgpu';
import { SUNLIGHT } from '../shared/colours.ts';
import { lightFrom, SUN } from './evening.ts';

const SHADOW_SIZE = 2048;
/** So far the shadows reach for somebody who stands on the ground, and how much farther for every meter above. */
const REACH = 17;
const REACH_PER_METER = 0.7;
const EYES = 5;
/** The camera looks ahead, so nobody sees the shadows behind it. */
const AHEAD = 8;
/** So far away the light stands, and so far it reaches. */
const FAR = { stands: 30.3, reaches: 80 };
const SUN_STRENGTH = 5.4;
export const SKY_STRENGTH = 0.85;
const SKY = { wide: 64, high: 32 };

/** The plain light of a 3D program, in which nothing has its colour yet. */
const PLAIN = { colour: 0xfff1e0, strength: 0.68 };

export interface Daylight {
  readonly view: Group;
  /** From 0, the golden evening, to 1, the light of a program. */
  cool(part: number): void;
  /**
   * Keeps the shadows where the camera looks: around this place, wider if it is high above.
   * If it must be plain, they are only drawn for every second picture. Nobody sees that.
   */
  follow(x: number, z: number, high: number, isPlain: boolean): void;
}

/** A small picture of the evening sky all around. It lights whatever the sun does not reach. */
function createSkyLight(): DataTexture {
  const { wide, high } = SKY;
  const light = new Float32Array(wide * high * 4);
  for (let row = 0; row < high; row++)
    for (let column = 0; column < wide; column++) {
      const up = ((row + 0.5) / high - 0.5) * Math.PI;
      const around = ((column + 0.5) / wide - 0.5) * 2 * Math.PI;
      const flat = Math.cos(up);
      const way = { x: flat * Math.sin(around), y: Math.sin(up), z: -flat * Math.cos(around) };
      light.set([...lightFrom(way), 1], (row * wide + column) * 4);
    }
  const sky = new DataTexture(light, wide, high);
  sky.type = FloatType;
  sky.mapping = EquirectangularReflectionMapping;
  sky.needsUpdate = true;
  return sky;
}

/** A golden evening: a low warm sun with long shadows, and soft light from the sky. */
export function createDaylight(scene: Scene): Daylight {
  scene.environment = createSkyLight();
  scene.environmentIntensity = SKY_STRENGTH;
  const sun = new DirectionalLight(SUNLIGHT, SUN_STRENGTH);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_SIZE, SHADOW_SIZE);
  sun.shadow.normalBias = 0.05;
  const { camera } = sun.shadow;
  const view = new Group();
  view.add(sun, sun.target);
  let before = 0;
  let isTheirTurn = false;
  const golden = sun.color.clone();
  const plain = new Color(PLAIN.colour);
  return {
    view,
    cool(part) {
      sun.color.lerpColors(golden, plain, part);
      sun.intensity = SUN_STRENGTH * (1 - part * (1 - PLAIN.strength));
    },
    follow(x, z, high, isPlain) {
      isTheirTurn = !isTheirTurn;
      sun.shadow.autoUpdate = !isPlain;
      sun.shadow.needsUpdate = isTheirTurn;
      const reach = REACH + Math.max(0, high - EYES) * REACH_PER_METER;
      const wide = reach / REACH;
      sun.target.position.set(x, 0, z - AHEAD);
      sun.position
        .set(SUN.x, SUN.y, SUN.z)
        .multiplyScalar(FAR.stands * wide)
        .add(sun.target.position);
      if (reach === before) return;
      before = reach;
      camera.left = camera.bottom = -reach;
      camera.right = camera.top = reach;
      camera.far = FAR.reaches * wide;
      camera.updateProjectionMatrix();
    },
  };
}
