import { Vector3 } from 'three/webgpu';
import type { Model } from '../../../shared/model.ts';
import { show } from '../show.ts';
import type { Does } from './firemen.ts';

/** It points into the fire and a little up, or up into his face, or he holds it upright. */
const TURNS: Partial<Record<Does, number>> = {
  lifts: -1.95,
  looks: -3.6,
  'gets wet': -2.95,
  sprays: -1.95,
};
const UPRIGHT = -Math.PI;
const HASTE = 16;
const HAS_NO_PIPE: readonly Does[] = ['sleeps', 'sits up', 'hops out', 'runs', 'rolls'];
/** Here the hose begins behind his hand, and here the water comes out, seen from his hand. */
const REAR = new Vector3(0, 0.1, 0);
const MUZZLE = new Vector3(0, -0.34, 0);

/** The brass pipe in the left hand of the first fireman. */
export function createPipe(model: Model) {
  const { pipe, man1, man1ArmL } = model.parts(['pipe', 'man1', 'man1ArmL']);
  const rear = new Vector3();
  const muzzle = new Vector3();
  let turn = -1.95;
  return {
    rear,
    muzzle,
    /** After his arm. `lifted` is how far it is up, and `passed` counts the seconds since the last picture. */
    draw(does: Does, lifted: number, passed: number) {
      show(pipe, HAS_NO_PIPE.includes(does) ? 0 : 1);
      turn += ((TURNS[does] ?? UPRIGHT) - turn) * (1 - Math.exp(-HASTE * passed));
      pipe.rotation.x = turn + lifted;
      pipe.updateMatrix();
      rear.copy(REAR);
      muzzle.copy(MUZZLE);
      for (const { matrix } of [pipe, man1ArmL, man1]) {
        rear.applyMatrix4(matrix);
        muzzle.applyMatrix4(matrix);
      }
    },
  };
}
