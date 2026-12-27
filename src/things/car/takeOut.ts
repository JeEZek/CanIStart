import { type Crowd, createCrowd } from '../../shared/many.ts';
import type { Model } from '../../shared/model.ts';

/**
 * A part that is there many times or not at all: a tyre, a piece of rubber, a tuft of smoke.
 * In the file it lies beside the car. There nobody should see it, so it leaves the view of the model.
 */
export function takeOut(model: Model, name: string, most: number): Crowd {
  const crowd = createCrowd(model.mesh(name), most);
  model.parts([name])[name]?.removeFromParent();
  return crowd;
}
