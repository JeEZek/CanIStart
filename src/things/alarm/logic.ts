import type { Grip } from '../../core/grab.ts';
import type { Wish } from '../../core/input.ts';
import { type Land, STILL, type Walker } from '../../core/walk.ts';
import { FLIES, flyFrom, handsAt, hangAt, leapTo, steer } from './hanging.ts';
import { dangle, hangs, mouthOf, pullStraight, type Sock, toeOf } from './sock/knots.ts';
import { type Lean, lean, type Spring, swing as spring, UPRIGHT } from './spring.ts';
import { listen, type Stroke, strike } from './strokes.ts';
import { NEEDS, type Swing, startSwing, swingOn } from './swing.ts';
import { SWING } from './texts.ts';
import { farFrom, type Way } from './ways.ts';

/** The fire bell has a sock in it. Somebody hangs on its toe and swings until it slips off the clapper. */
export interface Alarm {
  /** What he does with it, and for how many steps. */
  readonly does: 'waits' | 'leaps' | 'swings' | 'flies';
  readonly for: number;
  readonly bell: Lean;
  readonly sock: Sock;
  /** So many steps ago the sock has come out, 0 while it is still in the bell. */
  readonly outFor: number;
  readonly strokes: readonly Stroke[];
  readonly swing: Swing;
  /** How often the sock has slipped. */
  readonly slip: Spring;
  /** Where he is, and where his leap or his flight has begun. */
  readonly him: Walker;
  readonly from: Walker;
  readonly steered: Way;
  /** Since he hangs there he has let go of the keys ahead and back. Only then they mean: away from here. */
  readonly isReady: boolean;
  /** So many steps his hands have been resting, and he has been hanging there. */
  readonly rests: number;
  readonly hung: number;
  readonly steps: number;
}

/** Only near the bell he can take the toe. */
const REACH = { free: 0.6, most: 4.9 };
/** In steps. */
const LEAPS = 15;
const RESTS = 30;
/** Here on the way up the sock slips off, and the bell jumps back. */
const POPS = 0.62;
const JUMPS_BACK = 7;
/** The bell tips over less than he swings. */
const TIPS = 0.55;
const HELD = { pull: 90, brake: 11 };
/** With the sock in it the bell calms down soon and is dull. Free it swings for a long time. */
const MUTE = { pull: 6.6, brake: 0.9 };
const DULL = { first: 0.14, more: 0.06 };
const RINGS = { pull: 60, brake: 0.75 };
const SLIPS = { pull: 190, brake: 12 };
/** Whoever does nothing or only wrong things: from here on it goes by itself. In steps, and so long is one swing. */
const LATE = { all: 470, each: 54 };
/** The keys ahead and back take him away. */
const LEAVES = { least: 0.2, clearly: 0.6 };

export const start: Alarm = {
  does: 'waits',
  for: 0,
  bell: UPRIGHT,
  sock: hangs,
  outFor: 0,
  strokes: [],
  swing: startSwing(0),
  slip: { at: 0, speed: 0 },
  him: STILL,
  from: STILL,
  steered: { x: 0, z: 0 },
  isReady: false,
  rests: RESTS,
  hung: 0,
  steps: 0,
};

export const isRepaired = ({ outFor }: Alarm): boolean => outFor > 0;

export function gripOf({ does, outFor, rests, sock }: Alarm): Grip | null {
  if (does !== 'waits' || outFor > 0 || rests < RESTS) return null;
  return { at: toeOf(sock), root: mouthOf(UPRIGHT), ...REACH, isSoft: true, hint: SWING };
}

const begin = (alarm: Alarm, does: Alarm['does']): Alarm => ({ ...alarm, does, for: 0 });
/** He lets go, and flies on as fast as he is. */
const dropOff = (alarm: Alarm): Alarm => ({ ...begin(alarm, 'waits'), rests: 0 });

/** The sock slips off, the bell jumps back, and he flies on to where he has been swinging. */
function pop(alarm: Alarm): Alarm {
  const { bell, strokes, steps, does, him } = alarm;
  const x = { at: bell.x.at, speed: -JUMPS_BACK };
  const out = { ...alarm, outFor: 1, bell: { ...bell, x }, strokes: strike(strokes, steps, 1) };
  if (does !== 'swings' && does !== 'leaps') return out;
  return { ...begin(out, 'flies'), from: him, steered: { x: 0, z: 0 } };
}

const take = (alarm: Alarm, visitor: Walker): Alarm => ({
  ...begin(alarm, 'leaps'),
  from: visitor,
  swing: startSwing(alarm.swing.goods),
  isReady: false,
  hung: 0,
});

/** After every good swing the sock slips a little, as soon as it goes back. */
const slipsOf = ({ goods, isPushed }: Swing): number => goods - Number(isPushed);

function hangOn(last: Alarm, wish: Wish): Alarm {
  // Whoever taps on the arrow with a finger only jumps. Space comes with hands that want to hold something.
  const isTap = wish.jump && !wish.grabs;
  const isLate = last.hung > LATE.all - Math.max(0, NEEDS - last.swing.goods) * LATE.each;
  const swing = swingOn(last.swing, isTap ? last.swing.way : wish.right, isLate);
  const { angle } = swing;
  const slips = slipsOf(swing);
  const isSlipping = slips > slipsOf(last.swing);
  const bell = lean(last.bell, { x: angle * TIPS, z: 0.04 }, HELD);
  const slip = spring(last.slip, slips, SLIPS);
  const hands = handsAt(angle, slip.at, bell);
  const now: Alarm = {
    ...last,
    swing,
    bell,
    slip,
    sock: pullStraight(last.sock, bell, hands),
    strokes: isSlipping
      ? strike(last.strokes, last.steps, DULL.first + DULL.more * slips)
      : last.strokes,
    him: hangAt(swing, hands, last.him.way),
    isReady: last.isReady || Math.abs(wish.ahead) < LEAVES.least,
    hung: last.hung + 1,
  };
  if (swing.goods >= NEEDS && swing.isPushed && swing.way > 0 && angle > POPS) return pop(now);
  const isMouse = wish.grabs === 'far';
  const runs = !isMouse && last.isReady && Math.abs(wish.ahead) > LEAVES.clearly;
  return runs || (wish.jump && !isTap) ? dropOff(now) : now;
}

/** Without him the sock dangles, and the free bell rings. */
function swingFree(alarm: Alarm): Alarm {
  const { outFor, steps } = alarm;
  const bell = lean(alarm.bell, { x: 0, z: 0 }, outFor > 0 ? RINGS : MUTE);
  if (outFor === 0) return { ...alarm, bell, sock: dangle(alarm.sock, bell) };
  const strokes = listen(alarm.strokes, alarm.bell, bell, steps);
  return { ...alarm, bell, strokes, outFor: outFor + 1 };
}

/** He jumps up to the toe. */
function leap(alarm: Alarm, { way }: Walker): Alarm {
  const { bell, slip, swing, from } = alarm;
  const part = Math.min(1, alarm.for / LEAPS);
  const hands = handsAt(swing.angle, slip.at, bell);
  const him = leapTo(from, hangAt(swing, hands, way), part);
  if (part < 1) return { ...alarm, him };
  return { ...begin(alarm, 'swings'), him, sock: pullStraight(alarm.sock, bell, hands) };
}

/** Through the air, and he can steer a little. */
function fly(alarm: Alarm, wish: Wish, heightAt: Land['heightAt']): Alarm {
  const steered = steer(alarm.steered, wish.right, wish.ahead);
  const part = Math.min(1, alarm.for / FLIES);
  const him = flyFrom(alarm.from, steered, part, alarm.him, heightAt);
  return { ...(part < 1 ? alarm : begin(alarm, 'waits')), steered, him };
}

/** One step. `isHeld` says that he has taken the toe in his hands. */
export function step(
  last: Alarm,
  visitor: Walker,
  isHeld: boolean,
  wish: Wish,
  heightAt: Land['heightAt'],
): Alarm {
  const now = { ...last, for: last.for + 1, steps: last.steps + 1 };
  if (now.does === 'waits') {
    const free = swingFree(now);
    if (isHeld && gripOf(free)) return leap(take(free, visitor), visitor);
    return now.rests < RESTS ? { ...free, rests: wish.grabs === 'near' ? 0 : now.rests + 1 } : free;
  }
  // The story has put him somewhere else.
  if (farFrom(last.him, visitor) > 0.5) return dropOff(now);
  if (now.does === 'swings') return hangOn(now, wish);
  const free = swingFree(now);
  return now.does === 'leaps' ? leap(free, visitor) : fly(free, wish, heightAt);
}

/** Somebody else does it: the sock is gone at once. */
export const finish = (alarm: Alarm): Alarm => (isRepaired(alarm) ? alarm : pop(alarm));

/** How far he has jumped up to the toe, from 0 to 1. `share` is the way to the next step. */
export const takenBy = ({ does, for: steps }: Alarm, share: number): number =>
  does === 'swings' ? 1 : does === 'leaps' ? Math.min(1, (steps + share) / LEAPS) : 0;
