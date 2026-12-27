import { Quaternion, Vector3 } from 'three/webgpu';
import type { Model } from '../../shared/model.ts';
import { SANDBAG } from './frame.ts';
import type { Moment } from './parts.ts';

const UP = new Vector3(0, 1, 0);
/** The beam stands behind the front and leans against it. When the first fold springs open, it falls. */
const FOOT = new Vector3(SANDBAG.x - 0.02, -0.04, 0.05 - SANDBAG.deep);
const LEANS = new Vector3(-0.05, 1.09, 1.13).normalize();
const LIES = new Vector3(-0.93, 0.03, 0.36).normalize();
const FALLS_SECONDS = 0.45;

/** The beam that holds the front. */
export function createProp(model: Model) {
  const { beam } = model.parts(['beam']);
  beam.position.copy(FOOT);
  const leans = new Quaternion().setFromUnitVectors(UP, LEANS);
  const lies = new Quaternion().setFromUnitVectors(UP, LIES);
  return {
    draw({ folds, jumped }: Moment) {
      const fallen = folds === 1 ? Math.min(1, jumped / FALLS_SECONDS) : Math.min(1, folds);
      beam.quaternion.slerpQuaternions(leans, lies, fallen * fallen);
    },
  };
}
