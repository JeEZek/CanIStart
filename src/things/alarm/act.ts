import type { Act } from '../../core/act.ts';
import { FLIES } from './hanging.ts';
import type { Alarm } from './logic.ts';
import { mixed } from './sock/knots.ts';
import { HIGHEST } from './swing.ts';

/** Whoever looks at the swing stands here. */
const SEEN_FROM = { x: -0.1, y: 0, z: 1.9 };
/** The arrow stands beside him, a little farther and higher after every good swing. */
const ARROW = { far: 2.35, farther: 0.4, high: 0.75, higher: 0.12 };

/** What he does on the sock. The camera stays in front of the bell, and at the end it goes to the place where he lands. */
export function actOf({ does, him, swing, ...alarm }: Alarm): Act | null {
  if (does === 'waits') return null;
  if (does === 'flies') {
    const part = Math.min(1, alarm.for / FLIES);
    const around = { ...him, ...mixed(SEEN_FROM, { ...him, y: 0 }, part * part) };
    return { deed: 'flies', walker: him, part: -part, around };
  }
  const { angle, way: to, isPushed: isDown, goods } = swing;
  const far = ARROW.far + ARROW.farther * goods;
  const high = ARROW.high + ARROW.higher * goods;
  const around = { ...him, ...SEEN_FROM };
  return {
    deed: 'hangs',
    walker: him,
    part: angle / HIGHEST,
    around,
    arrow: { to, isDown, far, high },
  };
}
