import type { Walker } from '../../core/walk.ts';
import { isUnderSock, pull, type Slip, slide, stuck, tearOut } from './slip.ts';

export interface Alarm extends Slip {
  readonly isJumping: boolean;
}

export const start: Alarm = { ...stuck, isJumping: false };

export const isRepaired = (alarm: Alarm): boolean => alarm.slipped >= 1;

/** Whoever jumps below the bell reaches the sock and pulls at it. */
function touch(alarm: Alarm, visitor: Walker): Alarm {
  const isJumping = visitor.rise > 0;
  const isTakingOff = isJumping && !alarm.isJumping;
  const next = { ...alarm, isJumping };
  return isTakingOff && isUnderSock(visitor) ? pull(next) : next;
}

/** One step: he pulls at the sock, and the sock slips out of the bell. */
export const step = (alarm: Alarm, visitor: Walker): Alarm => slide(touch(alarm, visitor));

/** The sock comes out at once. */
export const finish = (alarm: Alarm): Alarm => tearOut(alarm);
