import { Quaternion, Vector3 } from 'three/webgpu';
import type { Model } from '../../shared/model.ts';
import { SANDBAG } from './frame.ts';
import { type Facade, HALF, isRepaired } from './logic.ts';

const UP = new Vector3(0, 1, 0);
const AHEAD = new Vector3(0, 0, 1);
/** The beam stands beside the house and leans against its front. When somebody touches the house, it falls. */
const FOOT = new Vector3(SANDBAG.x - 0.02, -0.04, 0.05 - SANDBAG.deep);
const LEANS = new Vector3(-0.45, 1.25, 0.86).normalize();
const LIES = new Vector3(0.2, 0.03, 1).normalize();
const FALLS_SECONDS = 0.45;
/** The height of the hands. */
const HANDS = 0.55;

/** The beam that holds the front, and the strap between the edge and the hands of the visitor. */
export function createProps(model: Model) {
  const { beam, strap } = model.parts(['beam', 'strap']);
  beam.position.copy(FOOT);
  const leans = new Quaternion().setFromUnitVectors(UP, LEANS);
  const lies = new Quaternion().setFromUnitVectors(UP, LIES);
  const to = new Vector3();
  let fallenAt: number | null = null;
  return {
    draw(facade: Facade, depth: number, now: number) {
      if (facade.isTouched) fallenAt ??= now;
      const fallen = fallenAt === null ? 0 : Math.min(1, (now - fallenAt) / FALLS_SECONDS);
      beam.quaternion.slerpQuaternions(leans, lies, fallen * fallen);

      const { hold } = facade;
      if (!hold || isRepaired(facade)) {
        strap.scale.setScalar(0);
        return;
      }
      strap.position.set(Math.min(HALF, Math.max(-HALF, hold.x)), HANDS + 0.3, -depth);
      to.set(hold.x, HANDS, -hold.deep);
      const long = to.distanceTo(strap.position);
      strap.quaternion.setFromUnitVectors(AHEAD, to.sub(strap.position).normalize());
      strap.scale.set(1, 1, long);
    },
  };
}
