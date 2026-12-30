import { smooth } from '../../../core/curves.ts';
import { RUNS, stride, WALKS } from './gait.ts';
import { between, both, LEG, type Moment, type Pose, plant, type Show, upright } from './pose.ts';

/** In front of him, both hands close together. */
const TOGETHER = -0.12;

/** Holds the pipe or the hose and leans back against the water. */
function hold(pose: Pose, moment: Moment, strong: number): void {
  const shakes = 0.03 * Math.sin(moment.now * 43) * strong;
  const lean = -0.17 * strong + shakes;
  const high = LEG.hip - 0.02 - 0.05 * strong;
  upright(pose, moment, high, lean);
  plant(pose, high, lean, 0.17);
  both(pose, { arm: 1.25 + shakes, out: TOGETHER });
  pose.head.nod = -0.12 * strong;
}

/** Everything he does on his feet. `side` is -1 for the first fireman, who has the pipe in his left hand. */
export const createWorkPoses = (side: number) =>
  ({
    runs(pose, moment) {
      const { left, right, hips, head } = pose;
      const lean = 0.08 + 0.16 * moment.speed;
      const high = stride(pose, moment.way, RUNS, lean);
      upright(pose, moment, high, lean, 0.05 * Math.sin((moment.way / RUNS.step) * Math.PI));
      head.nod = -lean;
      // As long as he is slow he does not take whole steps.
      const quick = Math.min(1, moment.speed * 2.5);
      for (const leg of [left, right]) {
        leg.thigh *= quick;
        leg.knee *= quick;
        leg.foot *= quick;
      }
      hips.y += (LEG.hip - high) * (1 - quick);
    },
    // Behind the roll, both hands on it.
    rolls(pose, moment) {
      const lean = 0.42;
      upright(pose, moment, stride(pose, moment.way, RUNS, lean) - 0.02, lean);
      const pats = 0.12 * Math.sin(moment.way * 9);
      both(pose, { out: -0.08 });
      pose.left.arm = 1.25 + pats;
      pose.right.arm = 1.25 - pats;
      pose.head.nod = -0.35;
    },
    // Bends down for the end of the hose.
    lifts(pose, moment) {
      const down = Math.sin(Math.PI * Math.min(1, moment.age / 0.3));
      const lean = 0.95 * down;
      const high = LEG.hip - 0.1 * down;
      upright(pose, moment, high, lean);
      plant(pose, high, lean, 0.08);
      both(pose, { arm: 0.9 + 0.5 * down });
    },
    // No water? He looks into the pipe and shakes it.
    looks(pose, moment) {
      const waits = between(0.2, 0.4, moment.age);
      const shakes = Math.sin(moment.now * 24) * 0.12 * between(0.55, 0.65, moment.age);
      const high = LEG.hip - 0.004;
      upright(pose, moment, high, 0.06 * waits);
      plant(pose, high, 0.06 * waits, 0.05);
      both(pose, { arm: 1.25 + 0.45 * waits + shakes, out: TOGETHER });
      pose.head.nod = 0.42 * waits;
      pose.head.tilt = 0.2 * waits * Math.sin(moment.now * 3);
    },
    // And there it is, right into his face.
    'gets wet'(pose, moment) {
      const shakes = 0.05 * Math.sin(moment.now * 47);
      const high = LEG.hip - 0.02;
      upright(pose, moment, high, -0.24 + shakes, shakes);
      plant(pose, high, -0.24 + shakes, 0.15);
      both(pose, { arm: 1.7 + shakes, out: TOGETHER });
      pose.head.nod = -0.5 + 2 * shakes;
    },
    sprays: (pose, moment) => hold(pose, moment, 1),
    helps: (pose, moment) => hold(pose, moment, 0.75),
    // Three quick turns of the wheel.
    turns(pose, moment) {
      const around = moment.age * 26;
      const [aside, ahead] = [0.28 * Math.sin(around), 0.2 * Math.cos(around)];
      const high = LEG.hip - 0.03;
      upright(pose, moment, high, 0.34, 0.09 * Math.sin(around));
      plant(pose, high, 0.34, 0.12);
      Object.assign(pose.left, { arm: 1.02 + aside, out: 0.05 + ahead });
      Object.assign(pose.right, { arm: 1.02 - aside, out: 0.05 - ahead });
      pose.head.nod = -0.15;
    },
    waves(pose, moment) {
      const hop = Math.abs(Math.sin(moment.age * 7.2 + side)) * between(0, 0.2, moment.age);
      const sways = 0.4 * Math.sin(moment.now * 13);
      upright(pose, moment, LEG.hip + 0.28 * hop);
      both(pose, { knee: 0.5 * hop, thigh: 0.25 * hop });
      Object.assign(pose.right, { arm: 2.75, out: 0.45 + sways });
      Object.assign(pose.left, side < 0 ? { arm: 0.95, out: 0 } : { arm: 2.75, out: 0.45 - sways });
      pose.head.nod = -0.1;
    },
    // His arms go up and out as far as they can, and his head goes back.
    yawns(pose, moment) {
      const wide = between(0.1, 0.65, moment.age) * (1 - between(1.05, 1.4, moment.age));
      upright(pose, moment, LEG.hip, -0.12 * wide);
      both(pose, { arm: 2.5 * wide, out: 0.15 + 0.75 * wide, thigh: -0.12 * wide });
      pose.head.nod = -0.55 * wide + 0.3 * between(1.1, 1.4, moment.age);
    },
    // Tired: his head hangs down, and he hardly lifts his feet.
    walks(pose, moment) {
      const high = stride(pose, moment.way, WALKS, 0.12);
      upright(pose, moment, high, 0.12, 0.09 * Math.sin((moment.way / WALKS.step) * Math.PI));
      pose.head.nod = 0.38;
    },
    // One hand holds the pipe, and from time to time he waves with the other one.
    stands(pose, moment) {
      const { now } = moment;
      upright(pose, moment, LEG.hip + 0.003 * Math.sin(now * 2.1));
      const waves = smooth(Math.sin(now * 0.8) * 4 - 2.4);
      pose.left.arm = 0.95;
      pose.right.arm += 2.7 * waves;
      pose.right.out += waves * (0.4 + 0.35 * Math.sin(now * 11));
      pose.head.look = 0.3 * Math.sin(now * 0.43);
    },
  }) satisfies Record<string, Show>;
