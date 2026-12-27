import { type InstancedMesh, Object3D } from 'three/webgpu';
import type { Model } from '../../shared/model.ts';
import { ROUND, WHEEL } from './rolling.ts';
import { takeOut } from './takeOut.ts';

/** Where the wheels are, seen from the middle of the car. */
export const AXLES = [-0.82, 0.82] as const;
export const SIDES = [0.68, -0.68] as const;

interface Wheels {
  readonly views: readonly InstancedMesh[];
  show(grinds: number, quarters: number): void;
}

/** Four wheels. The file has one tyre for every time the corners were ground off, from square to round. */
export function createWheels(model: Model): Wheels {
  const { front, rear } = model.parts(['front', 'rear']);
  const tyres = Array.from({ length: ROUND + 1 }, (_, i) =>
    takeOut(model, `tyre${i}`, AXLES.length * SIDES.length),
  );
  const wheel = new Object3D();
  // First it looks to its side of the car, then it turns around its axle.
  wheel.rotation.order = 'ZYX';
  return {
    views: tyres.map(({ view }) => view),
    show(grinds, quarters) {
      const turned = (-quarters * Math.PI) / 2;
      front.rotation.z = rear.rotation.z = turned;
      for (const tyre of tyres) tyre.clear();
      for (const x of AXLES)
        for (const z of SIDES) {
          wheel.position.set(x, WHEEL, z);
          wheel.rotation.set(0, z > 0 ? 0 : Math.PI, turned);
          wheel.updateMatrix();
          tyres[grinds]?.add(wheel.matrix);
        }
    },
  };
}
