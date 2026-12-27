import { Quaternion, Vector3 } from 'three/webgpu';
import type { Model } from '../../shared/model.ts';
import { SANDBAG, toHouse } from './frame.ts';
import { alongStrap, type Facade, isRepaired, POST } from './logic.ts';

const UP = new Vector3(0, 1, 0);
const AHEAD = new Vector3(0, 0, 1);
/** The beam stands beside the house and leans against its front. When the first fold springs open, it falls. */
const FOOT = new Vector3(SANDBAG.x - 0.02, -0.04, 0.05 - SANDBAG.deep);
const LEANS = new Vector3(-0.45, 1.25, 0.86).normalize();
const LIES = new Vector3(0.2, 0.03, 1).normalize();
const FALLS_SECONDS = 0.45;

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
      if (facade.folds > 0) fallenAt ??= now;
      const fallen = fallenAt === null ? 0 : Math.min(1, (now - fallenAt) / FALLS_SECONDS);
      beam.quaternion.slerpQuaternions(leans, lies, fallen * fallen);

      if (isRepaired(facade)) {
        strap.scale.setScalar(0);
        return;
      }
      const end = facade.hold ?? alongStrap(depth, 1);
      const { x, deep } = toHouse(end);
      strap.position.set(POST.x, POST.y, -depth);
      to.set(x, end.y, -deep);
      const long = to.distanceTo(strap.position);
      strap.quaternion.setFromUnitVectors(AHEAD, to.sub(strap.position).normalize());
      strap.scale.set(1, 1, long);
    },
  };
}
