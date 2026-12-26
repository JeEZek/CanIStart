import { Color, Fog, type Scene } from 'three/webgpu';
import { WHITE } from '../../shared/colours.ts';

/** One sees so far behind the middle of the world, and after so many units more everything is white. */
const SIGHT = { clear: 110, fades: 420 };

interface Air {
  /** `distance` is the way from the camera to the middle of the world. */
  show(distance: number): void;
}

/** Everything is white, and what is far away disappears in it. */
export function createAir(scene: Scene): Air {
  const fog = new Fog(WHITE);
  scene.background = new Color(WHITE);
  scene.fog = fog;
  return {
    show(distance) {
      fog.near = distance + SIGHT.clear;
      fog.far = fog.near + SIGHT.fades;
    },
  };
}
