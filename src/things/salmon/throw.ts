import type { Act } from '../../core/act.ts';
import { arc } from '../../core/curves.ts';
import { STILL, type Walker } from '../../core/walk.ts';
import { findWater } from './aim.ts';
import { clamp, mix, part, steer } from './numbers.ts';
import { ahead, awayFrom, between, type Spot, wayTo } from './pool.ts';
import type { Input, Lake, Moment, Throw } from './state.ts';
import { type Swimmer, showing, swimTo, takeOff } from './swimmer.ts';
import { burst } from './water.ts';

/** He stands so far from the middle of a slice. */
const STANDS = 0.6;
const LEAP = { perStep: 0.17, least: 8, most: 20, high: 0.42 };
/** He bends down, lifts it, and lets it go. In steps, like everything here. */
const SCOOP = { bends: 7, throws: 17 };
/** How high it flies, and for so many steps. It touches the water with its lower end first. */
const FLIES = { peak: 3.1, long: 46, touches: 0.45 };
/** So soon he may run on, and so long he stays if he does not want to. */
const STAYS = {
  looks: { least: 6, most: 53 },
  ducks: { least: 6, most: 35 },
  cheers: { least: 10, most: 241 },
};

/**
 * How he carries a slice, seen from his feet. First it lies in the water before him, then he holds it up by its lower
 * edge like a shield, and at last it lies over his head. So it never hides him.
 */
const CARRIES = [
  { ahead: 0.62, high: 0.22, leans: 0.1 },
  { ahead: 0.46, high: 0.8, leans: 0.85 },
  { ahead: 0, high: 0.97, leans: 0.15 },
] as const;

/** How far he has lifted it: at 0 his hands are in the water, at 1 they are over his head. */
const liftedAt = (age: number): number => part(age, SCOOP.bends, SCOOP.throws) ** 1.4;

/** What his body does in every moment. On his way to the slice his arms already come down. */
const DOES: Readonly<Record<Moment, (age: number) => Pick<Act, 'deed' | 'part'>>> = {
  dashes: (age) => ({ deed: 'scoops', part: 0.9 * part(age, 12, 0) }),
  scoops: (age) => ({ deed: 'scoops', part: liftedAt(age) }),
  looks: () => ({ deed: 'scoops', part: 1 }),
  ducks: (age) => ({ deed: 'ducks', part: part(age, STAYS.ducks.most - 1, 0) }),
  cheers: () => ({ deed: 'cheers', part: 1 }),
};

export const actOf = ({ him }: Lake): Act | null =>
  him && { ...DOES[him.moment](him.age), walker: him.walker };

const begin = (lake: Lake, him: Throw, moment: Moment, to = him.to): Lake => ({
  ...lake,
  him: { ...him, moment, to, age: 0 },
});

const goOn = (lake: Lake, him: Throw, walker = him.walker): Lake => ({
  ...lake,
  him: { ...him, walker, age: him.age + 1 },
});

const change = (lake: Lake, how: (one: Swimmer) => Swimmer): Lake => ({
  ...lake,
  fish: lake.fish.map((one, i) => (i === lake.target ? how(one) : one)),
});

const splash = (lake: Lake, at: Spot, size: number): Lake => ({
  ...lake,
  bursts: [burst('splash', at, size), ...lake.bursts],
});

/** He leaps to a slice, and always between it and the camera. Otherwise it would hide him. */
export function dash(lake: Lake, { x, z }: Spot, walker: Walker): Lake {
  const right = (walker.x - x) * 0.5;
  const near = Math.max(Math.abs(right), walker.z - z, 0.5);
  const away = STANDS / Math.hypot(right, near);
  const to = { x: x + right * away, z: z + near * away };
  return { ...lake, him: { moment: 'dashes', age: 0, walker, from: walker, to } };
}

function dashes(lake: Lake, him: Throw, { heightAt }: Input): Lake {
  const { from, to, walker, age } = him;
  const long = clamp(awayFrom(from, to) / LEAP.perStep, LEAP.least, LEAP.most);
  const share = Math.min(1, (age + 1) / long);
  const leapt = {
    ...STILL,
    ...between(from, to, share),
    y: mix(from.y, heightAt(to.x, to.z), share) + LEAP.high * arc(share),
    turn: steer(walker.turn, wayTo(walker, lake.fish[lake.target] ?? to), 0.3),
    way: walker.way,
    rise: share < 1 ? 1 : 0,
  };
  // It does not swim away any more, it wants to be taken.
  const waits = change(lake, (one) =>
    swimTo(one, one, { speed: 0, y: 0.1, ...showing(one.way, 0.25) }),
  );
  const next = goOn(waits, him, leapt);
  return share < 1 ? next : begin(splash(next, leapt, 0.6), { ...him, walker: leapt }, 'scoops');
}

function carry(one: Swimmer, him: Walker, lift: number, share: number): Swimmer {
  const [from, to] = lift < 0.5 ? [CARRIES[0], CARRIES[1]] : [CARRIES[1], CARRIES[2]];
  const how = lift < 0.5 ? lift * 2 : lift * 2 - 1;
  const across = him.turn + Math.PI / 2;
  const leans = showing(across, mix(from.leans, to.leans, how));
  return {
    ...one,
    ...between(one, ahead(him, him.turn, mix(from.ahead, to.ahead, how)), share),
    y: mix(one.y, him.y + mix(from.high, to.high, how), share),
    way: steer(one.way, across, 0.3),
    tilt: mix(one.tilt, leans.tilt, 0.5),
    roll: mix(one.roll, leans.roll, 0.5),
    swum: one.swum + 0.02,
  };
}

function scoops(lake: Lake, him: Throw, { heightAt }: Input): Lake {
  const { age, walker } = him;
  const held = change(lake, (one) => carry(one, walker, liftedAt(age), part(age, 2, 6)));
  const slice = held.fish[held.target] ?? walker;
  const next = age === SCOOP.bends ? splash(held, slice, 0.5) : held;
  if (age < SCOOP.throws) return goOn(next, him);
  const others = lake.fish.filter(({ flight }, i) => i !== lake.target && !flight);
  const { at, to } = findWater(walker, others, heightAt);
  const thrown = change(next, (one) => ({
    ...takeOff(one, at, FLIES.peak, FLIES.long, FLIES.touches),
    dive: { at, to, age: -FLIES.long },
  }));
  return begin(thrown, him, 'looks', at);
}

const wantsMore = ({ wish }: Input): boolean =>
  wish.jump || Math.hypot(wish.right, wish.ahead) > 0.3;

/** He has thrown it: he looks after it, its water comes down on him, and after the last one he is happy. */
function stays(moment: keyof typeof STAYS) {
  const { least, most } = STAYS[moment];
  return (lake: Lake, him: Throw, input: Input): Lake => {
    const { age, walker, to } = him;
    if (age > least && wantsMore(input)) return { ...lake, him: null };
    if (age < most) {
      return goOn(lake, him, { ...walker, turn: steer(walker.turn, wayTo(walker, to), 0.08) });
    }
    if (moment === 'looks') return begin(lake, him, 'ducks');
    if (moment === 'cheers' || lake.joy === 0) return { ...lake, him: null };
    // He turns to the camera.
    return begin(lake, him, 'cheers', { x: walker.x, z: walker.z + 1 });
  };
}

/** One step of what he does. Without him in it he runs on himself. */
export const MOMENTS: Readonly<Record<Moment, (lake: Lake, him: Throw, input: Input) => Lake>> = {
  dashes,
  scoops,
  looks: stays('looks'),
  ducks: stays('ducks'),
  cheers: stays('cheers'),
};
