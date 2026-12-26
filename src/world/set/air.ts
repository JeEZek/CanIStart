import { Color, Fog, type Scene } from 'three/webgpu';
import { closer } from '../../core/curves.ts';
import { WHITE } from '../../shared/colours.ts';
import { BLUE_SKY } from './colours.ts';

/** One sees so far behind the middle of the world, and after so many units more everything is white. */
const SIGHT = { clear: 110, fades: 420 };

interface Air {
  /** `isBelieved` as long as somebody is inside and may think that this is a real sky. */
  step(isBelieved: boolean): void;
  /** `distance` is the way from the camera to the middle of the world. */
  show(distance: number): void;
}

/**
 * Outside everything is white. But a high window on a phone looks over the walls,
 * so from inside the air above them has the colour of the painted sky.
 */
export function createAir(scene: Scene): Air {
  const outside = new Color(WHITE);
  const blue = new Color(BLUE_SKY);
  const air = new Color(WHITE);
  const fog = new Fog(WHITE);
  scene.background = air;
  scene.fog = fog;
  let belief = 1;
  return {
    step(isBelieved) {
      belief = closer(belief, isBelieved ? 1 : 0);
    },
    show(distance) {
      air.lerpColors(outside, blue, belief);
      fog.near = distance + SIGHT.clear;
      fog.far = fog.near + SIGHT.fades;
    },
  };
}
