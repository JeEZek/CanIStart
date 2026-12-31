import type { Noise } from '../../shared/noise.ts';
import { BIN } from './layout.ts';
import { type Pizza, THREADS, threadsLeft } from './logic.ts';

/** So hard the table jerks until one hears the plates on it. */
const JERKS = 0.3;
/** So many steps after the last thread the bottle dives into the bin. */
const DIVES = 46;
/** The threads hang between the table and him. */
const THREAD = { x: 0, z: 1.5 };
const TABLE = { x: 0, z: 0 };

/** One thread of glue after the other snaps, and the table jerks. */
export function noisesOf(before: Pizza, now: Pizza): readonly Noise[] {
  const all: Noise[] = [];
  const left = threadsLeft(now);
  if (left < threadsLeft(before))
    all.push({ name: 'pizza-snap', at: THREAD, loud: 0.8 + 0.06 * (THREADS - left) });
  const [{ speed }, { speed: last }] = [now.table, before.table];
  const jerk = Math.hypot(speed.x - last.x, speed.z - last.z);
  if (jerk > JERKS)
    all.push({ name: 'pizza-rattle', at: TABLE, loud: Math.min(1, 0.4 + jerk * 0.4) });
  if (left === 0 && now.stepsTorn === DIVES)
    all.push({ name: 'pizza-bin', at: { x: BIN.x, z: BIN.z } });
  return all;
}
