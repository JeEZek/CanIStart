import { Vector3 } from 'three/webgpu';
import type { Land } from '../../../core/walk.ts';
import type { Model } from '../../../shared/model.ts';
import { HOSE } from '../crew/stations.ts';
import { HYDRANT } from '../places.ts';
import { show } from '../show.ts';
import { LIES, lieAt } from './hose.ts';

/** The wheel turns so far in every step while somebody opens it. */
const OPENS = 0.075 * Math.PI * 2;
/** How large the roll is at first and at the end. */
const ROLL = { from: 0.42, to: 0.13 };
/** The smaller it gets, the faster it turns. */
const TURNS = (HOSE.to.x - HOSE.from.x) / (ROLL.from - ROLL.to);

/** The hydrant with its wheel, and the hose on its roll. */
export function createHydrant(model: Model, heightAt: Land['heightAt']) {
  const { hydrant, wheel, roll } = model.parts(['hydrant', 'wheel', 'roll']);
  hydrant.position.y = heightAt(HYDRANT.x, HYDRANT.z);
  const end = new Vector3();
  return {
    /**
     * `opened` counts the steps in which somebody has turned the wheel. The hose is laid until `rolled`.
     * Whoever has `held` up its end has nothing left on the roll.
     */
    draw(opened: number, rolled: number, held: number) {
      wheel.rotation.y = opened * OPENS;
      const size = ROLL.from + (ROLL.to - ROLL.from) * rolled;
      show(roll, size * (1 - held));
      roll.position.copy(lieAt(rolled, heightAt, end)).y += size - LIES;
      roll.rotation.z = TURNS * Math.log(size / ROLL.from);
    },
  };
}
