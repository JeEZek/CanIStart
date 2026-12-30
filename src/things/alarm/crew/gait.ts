import { smooth } from '../../../core/curves.ts';
import { both, LEG, type Pose, reach } from './pose.ts';

/** How somebody runs or walks. */
export interface Gait {
  /** From one foot to the other one, in meters. */
  readonly step: number;
  /** So long each foot is on the ground, as a part of two steps. */
  readonly stands: number;
  /** So far ahead of his hips it comes down. */
  readonly ahead: number;
  /** So high a foot comes on its way, and so high his hips are and hop. */
  readonly lifts: number;
  readonly low: number;
  readonly hops: number;
}

export const RUNS: Gait = {
  step: 0.84,
  stands: 0.28,
  ahead: 0.2,
  lifts: 0.2,
  low: 0.428,
  hops: 0.055,
};
export const WALKS: Gait = {
  step: 0.36,
  stands: 0.56,
  ahead: 0.16,
  lifts: 0.07,
  low: 0.445,
  hops: 0.01,
};

/** At the end of a step only the toes are on the ground, and the heel is so much higher. */
const HEEL = 0.09;
/** The tip of the shoe looks down when the foot leaves the ground, and up when it comes back. */
const TIP = { down: 0.8, up: 0.22 };

/** Where one foot is: ahead of the hips, how high its ankle is, and how far its tip looks down. */
function footAt(
  cycle: number,
  { step, stands, ahead, lifts }: Gait,
): readonly [number, number, number] {
  const way = 2 * step * stands;
  if (cycle < stands) {
    // It stands on one point of the ground, and he goes on over it. At the end only its toes are there.
    const part = cycle / stands;
    const heel = smooth((part - 0.5) / 0.5);
    const tip = TIP.down * heel - TIP.up * (1 - Math.min(1, part * 4));
    return [ahead - way * part, LEG.ankle + HEEL * heel, tip];
  }
  const part = (cycle - stands) / (1 - stands);
  const back = ahead - way;
  // It leaves the ground as fast as it was there, and comes back in the same way.
  const slope = (-way * (1 - stands)) / stands / 2;
  const swings = part * (1 - part) * (1 - 2 * part) * slope;
  const high = HEEL * (1 - smooth(part)) + lifts * Math.sin(Math.PI * part) ** 1.3;
  const tip = TIP.down * (1 - smooth(part * 1.5)) - TIP.up * smooth(part * 2 - 1);
  return [back + way * smooth(part) + swings, LEG.ankle + high, tip];
}

/**
 * Two steps for every two lengths of a step on his `way`, so the foot on the ground never slides.
 * `lean` is how far his whole body leans ahead. Gives back how high his hips are.
 */
export function stride(pose: Pose, way: number, gait: Gait, lean: number): number {
  const { left, right } = pose;
  const cycle = way / (2 * gait.step);
  const hop = Math.cos(4 * Math.PI * (cycle - gait.stands / 2));
  const high = gait.low + (gait.hops * (1 - hop)) / 2;
  for (const side of [left, right]) {
    const own = side === left ? cycle : cycle + 0.5;
    const [ahead, ankle, tip] = footAt(own - Math.floor(own), gait);
    reach(side, ahead, high - ankle);
    side.foot += tip;
    side.thigh += lean;
  }
  const swing = Math.sin(2 * Math.PI * (cycle - 0.05));
  const wide = Math.min(1, gait.step / 0.8);
  both(pose, { out: 0.14 + 0.12 * wide });
  left.arm = 0.15 + 0.95 * swing * wide;
  right.arm = 0.15 - 0.95 * swing * wide;
  return high;
}
