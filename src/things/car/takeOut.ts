import { Sphere, Vector3 } from 'three/webgpu';
import { type Crowd, createCrowd } from '../../shared/many.ts';
import type { Model } from '../../shared/model.ts';

/** Everything on the ring stays in here, also a car that leaps and its smoke. The other one goes along with the car, for its wheels. */
export const AROUND_THE_RING = new Sphere(new Vector3(0, 1, 0), 8);
export const AROUND_THE_CAR = new Sphere(new Vector3(0, 0.5, 0), 1.8);

/**
 * A part that is there many times or not at all: a tyre, a piece of rubber, a tuft of smoke.
 * In the file it lies beside the car. There nobody should see it, so it leaves the view of the model.
 * It never leaves the sphere `around`, so it costs nothing for somebody who looks somewhere else.
 */
export function takeOut(model: Model, name: string, most: number, around: Sphere): Crowd {
  const crowd = createCrowd(model.mesh(name), most);
  crowd.view.boundingSphere = around;
  crowd.view.frustumCulled = true;
  model.parts([name])[name]?.removeFromParent();
  return crowd;
}
