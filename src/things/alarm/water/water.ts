import { Group, Vector3 } from 'three/webgpu';
import { smooth } from '../../../core/curves.ts';
import { STEP_SECONDS } from '../../../core/steps.ts';
import type { Land } from '../../../core/walk.ts';
import type { Model } from '../../../shared/model.ts';
import type { Rescue } from '../crew/rescue.ts';
import { comesTo, FIRES, FLIES, LAST, NEXT, PUTS_OUT } from '../fires.ts';
import { createHose } from './hose.ts';
import { createHydrant } from './hydrant.ts';
import { createJet } from './jet.ts';
import type { Cloud, Steam } from './steam.ts';

/** The water goes so high in an arc to the fire, and so high straight up into his face. */
const HIGH = 1.25;
const ABOVE = 1.65;
/** So many steps he needs to lift the end of the hose. */
const LIFTS = 16;

/** The water hisses all the time, and when a fire is out there is a large cloud. At the end the whole house steams. */
const HISS = { count: 34, wide: 0.9, up: 1.2, size: 0.55, seconds: 1.1, lasts: 1.2, strong: 0.42 };
const PUFF = { count: 26, wide: 0.9, up: 1.2, size: 0.72, seconds: 1.1 };
const HOUSE: Cloud = {
  ...{ x: 3.1, y: 1.9, z: -2.3, count: 46, wide: 1.7, up: 2.2, size: 0.85 },
  ...{ seconds: 1.8, lasts: 1.4, strong: 0.5, seed: 77 },
};

/** Where the pipe is in the hands of the first fireman: its end, where the hose begins, and its mouth. */
interface Pipe {
  readonly rear: Vector3;
  readonly muzzle: Vector3;
}

/** The hydrant, the hose and the water, from the first turn of the wheel to the last steam. */
export function createWater(
  model: Model,
  heightAt: Land['heightAt'],
  { rear, muzzle }: Pipe,
  steam: Steam,
) {
  const hydrant = createHydrant(model, heightAt);
  const hose = createHose(heightAt);
  const jet = createJet();
  const view = new Group();
  view.add(hose.mesh, jet.view);
  const aim = new Vector3();

  /** First straight up out of the pipe, then softly from one fire to the next one. */
  function aimAt(time: number): Vector3 {
    aim.copy(muzzle).y += ABOVE;
    FIRES.forEach((fire, i) => {
      aim.lerp(fire, smooth((time - comesTo(i)) / (i === 0 ? FLIES : NEXT) + 1));
    });
    return aim;
  }

  function hiss(time: number): void {
    FIRES.forEach(({ x, y, z }, i) => {
      const at = { x, y, z: z + 0.4, seed: i * 10 };
      const hit = time - comesTo(i);
      steam.puff(hit, { ...HISS, ...at });
      steam.puff(hit - PUTS_OUT + 0.1, { ...PUFF, ...at, seed: i * 10 + 5 });
    });
    steam.puff(time - LAST + 0.4, HOUSE);
  }

  return {
    view,
    /** From far away nobody sees the hose in the grass, then `isNear` is false. */
    draw(before: Rescue, now: Rescue, share: number, seconds: number, isNear: boolean) {
      jet.clear();
      const [first] = now.men;
      const rolled = before.rolled + (now.rolled - before.rolled) * share;
      const bulge = before.bulge + (now.bulge - before.bulge) * share;
      const lifts = first.does === 'lifts' ? smooth((first.for + share) / LIFTS) : 1;
      const held = rolled < 1 || first.does === 'rolls' ? 0 : lifts;
      hydrant.draw(now.opened, rolled, held);
      hose.mesh.visible = isNear && rolled > 0;
      if (hose.mesh.visible) hose.draw(rolled, bulge, rear, held, seconds);
      if (now.water === 0) return;
      const age = (now.water - 1 + share) * STEP_SECONDS;
      const time = Math.max(0, now.aimed - 1 + share) * STEP_SECONDS;
      jet.draw(seconds, muzzle, aimAt(time), HIGH * smooth(time / FLIES), age, time - LAST);
      hiss(time);
    },
  };
}
