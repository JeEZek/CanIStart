import { Color, Fog, type Scene } from 'three/webgpu';
import { closer } from '../../core/curves.ts';
import { WHITE } from '../../shared/colours.ts';
import { BLUE_SKY } from './colours.ts';

/** In the white nothing one sees so far, and after so many units more everything is white. */
const NOTHING = { clear: 9, fades: 34 };
/** The same behind the middle of the world, when it is built. From high above one sees that there are really many. */
const SIGHT = { clear: 110, fades: 420 };

interface Air {
  /** `isBelieved` as long as somebody is inside and may think that this is a real sky. */
  step(isBelieved: boolean): void;
  /** `white` is 1 in the white nothing and 0 when the world is built. `distance` is the way from the camera to its middle. */
  show(white: number, distance: number): void;
}

/**
 * Outside everything is white. But a high window on a phone looks over the walls,
 * so from inside the air above them has the colour of the painted sky.
 */
export function createAir(scene: Scene): Air {
  const nothing = new Color(WHITE);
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
    show(white, distance) {
      air.lerpColors(nothing, blue, white > 0 ? 0 : belief);
      const clear = distance + SIGHT.clear;
      fog.near = clear + (NOTHING.clear - clear) * white;
      fog.far = fog.near + SIGHT.fades + (NOTHING.fades - SIGHT.fades) * white;
    },
  };
}
