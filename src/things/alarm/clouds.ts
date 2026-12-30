import { Vector3 } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Land } from '../../core/walk.ts';
import type { Man } from './crew/firemen.ts';
import { FLIES } from './hanging.ts';
import type { Alarm } from './logic.ts';
import { LANDS } from './sock/escape.ts';
import { DUST, type Steam } from './water/steam.ts';

/** Where the sock slips, where it slips off, and where it hits the sleeper. */
const SLIPS = { count: 9, wide: 0.7, up: 0.1, size: 0.26, seconds: 0.5, strong: 0.5, seed: 5 };
const OFF = { count: 34, wide: 1.2, up: 0.25, size: 0.48, seconds: 0.8, strong: 0.7, seed: 3 };
const HITS = {
  ...{ x: 5.2, y: 0.95, z: -0.6, count: 20, wide: 1.1, up: 0.4 },
  ...{ size: 0.32, seconds: 0.6, strong: 0.5, seed: 60 },
};
/** Where the visitor comes down, and where the second fireman falls out of his bed onto his belly. */
const VISITOR = {
  ...{ count: 18, wide: 1, up: 0.25, size: 0.3, seconds: 0.7 },
  ...{ colour: DUST, strong: 0.5, seed: 9 },
};
const FIREMAN = {
  ...{ count: 16, wide: 1.3, up: 0.25, size: 0.3, seconds: 0.7 },
  ...{ colour: DUST, strong: 0.32, seed: 20 },
};
/** So long he falls, and so long after that he begins to get up. In seconds. */
const FALLS = 0.42;
const LIES = 0.26;

/** The seconds since the fireman has fallen out of his bed. */
function sinceFall({ does, for: steps }: Man, share: number): number {
  const age = (steps + share) * STEP_SECONDS;
  return does === 'gets up' ? LIES + age : does === 'tumbles' ? age - FALLS : 0;
}

/** Small clouds of dust that show how hard something hits. */
export function createClouds({ puff }: Steam, heightAt: Land['heightAt']) {
  const off = new Vector3();
  return {
    /** `mouth` is where the sock leaves the bell, `since` counts the seconds since it has slipped off. */
    draw(alarm: Alarm, man: Man, share: number, since: number, { x, y, z }: Vector3) {
      const { him, strokes, steps, outFor } = alarm;
      const [last] = strokes;
      if (outFor === 0) {
        if (last) puff((steps + share - last.at) * STEP_SECONDS, { ...SLIPS, x, y, z: z + 0.35 });
        return;
      }
      if (since < 0.05) off.set(x, y, z + 0.4);
      puff(since, { ...OFF, x: off.x, y: off.y, z: off.z });
      puff(since - LANDS, HITS);
      // Only if he has been thrown off, and not if somebody else has done it.
      if (alarm.does === 'waits' && outFor - alarm.for >= FLIES) {
        const ground = heightAt(him.x, him.z) + 0.05;
        puff((alarm.for + share) * STEP_SECONDS, { ...VISITOR, x: him.x, y: ground, z: him.z });
      }
      const ground = heightAt(man.x, man.z) + 0.05;
      puff(sinceFall(man, share), { ...FIREMAN, x: man.x + 0.3, y: ground, z: man.z + 0.1 });
    },
  };
}
