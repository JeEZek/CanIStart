import { type InstancedMesh, Object3D } from 'three/webgpu';
import type { Model } from '../../shared/model.ts';
import { AXLES } from './road.ts';
import { ROUND, WHEEL } from './rolling.ts';
import { AROUND_THE_CAR, takeOut } from './takeOut.ts';

/** So far to both sides of the middle of the car they are. */
export const SIDES = [0.68, -0.68] as const;
/** The front wheels are always turned to the middle of the ring, in radians. */
const STEERED = -0.3;

interface Wheels {
  readonly views: readonly InstancedMesh[];
  show(grinds: number, quarters: number): void;
}

/** Four wheels. The file has one tyre for every time the corners were ground off, from square to round. */
export function createWheels(model: Model): Wheels {
  const { frontOut, frontIn, rear } = model.parts(['frontOut', 'frontIn', 'rear']);
  const tyres = Array.from({ length: ROUND + 1 }, (_, i) =>
    takeOut(model, `tyre${i}`, AXLES.length * SIDES.length, AROUND_THE_CAR),
  );
  // First it turns around its axle, then it is steered.
  const wheel = new Object3D();
  for (const { rotation } of [wheel, frontOut, frontIn]) rotation.order = 'YXZ';
  return {
    views: tyres.map(({ view }) => view),
    show(grinds, quarters) {
      const turned = (-quarters * Math.PI) / 2;
      for (const { rotation } of [frontOut, frontIn]) rotation.set(0, STEERED, turned);
      rear.rotation.z = turned;
      for (const tyre of tyres) tyre.clear();
      for (const x of AXLES)
        for (const z of SIDES) {
          const steered = x < 0 ? STEERED : 0;
          wheel.position.set(x, WHEEL, z);
          // The tyre in the file looks out of the ring. On the other side it stands the other way round.
          if (z > 0) wheel.rotation.set(0, steered, turned);
          else wheel.rotation.set(0, steered + Math.PI, -turned);
          wheel.updateMatrix();
          tyres[grinds]?.add(wheel.matrix);
        }
    },
  };
}
