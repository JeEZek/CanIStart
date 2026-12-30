import type { Object3D } from 'three/webgpu';
import { arc, smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';
import { fansAt } from './crowd.ts';
import type { Cardboard } from './logic.ts';
import { FANS } from './places.ts';
import { wayTo } from './swing.ts';
import { SLAM } from './wayDown.ts';

const WORSHIP = { pace: 2, deep: 0.55 };
/** They take fright: so far they lean back, so high they jump when the board jerks, and so when it hits the ground. */
const FRIGHT = { back: -0.22, jerks: 0.16, lands: 0.55, steps: 26 };
/** So quickly they turn to what they look at. */
const TURNS = 0.12;
const CHEER = { high: 0.6, low: 0.1, seconds: 3.5, pace: 8 };
/** As soon as the flowers have left their hands, they clap. */
const CLAPS = { waits: 0.5, later: 0.13, lifts: -0.45, pace: 15, wide: 0.26 };

/** Somebody who admires the wrong one. Above his waist he bows. */
export interface Fan {
  readonly body: Object3D;
  readonly waist: Object3D;
  readonly arms: readonly Object3D[];
}

function findFan(model: Model, name: 'fan0' | 'fan1' | 'fan2'): Fan {
  const waist = `${name}Waist` as const;
  const left = `${name}ArmL` as const;
  const right = `${name}ArmR` as const;
  const parts = model.parts([name, waist, left, right]);
  return { body: parts[name], waist: parts[waist], arms: [parts[left], parts[right]] };
}

/** So high the board makes them jump, and when the real one has landed, their joy. */
function leapOf(i: number, card: Cardboard, fallen: number, cheer: number, now: number): number {
  if (cheer > 0) {
    const joy = Math.max(CHEER.low, CHEER.high * (1 - cheer / CHEER.seconds));
    return joy * Math.abs(Math.sin(now * CHEER.pace + i));
  }
  if (fallen === 0) return FRIGHT.jerks * Math.abs(card.lean.speed);
  return FRIGHT.lands * arc(Math.min(1, Math.max(0, (fallen - SLAM - i * 2) / FRIGHT.steps)));
}

/** So far they bow: they worship the wrong one until somebody pulls at him. */
function bowOf(i: number, { fallen, thrill }: Cardboard, now: number): number {
  const worships = Math.max(0, Math.sin(now * WORSHIP.pace + i * 2)) * WORSHIP.deep;
  return worships + (FRIGHT.back - worships) * (fallen > 0 ? 1 : thrill);
}

function clap({ arms }: Fan, i: number, cheer: number, now: number): void {
  const part = smooth((cheer - CLAPS.waits - i * CLAPS.later) / 0.3);
  const apart = (1 + Math.sin(now * CLAPS.pace + i)) * CLAPS.wide * part;
  arms.forEach((arm, side) => {
    arm.rotation.set(part * CLAPS.lifts, side ? -apart : apart, 0);
  });
}

/** The people who do not see the real professor. */
export function createPeople(model: Model) {
  const { prof } = model.parts(['prof']);
  const fans = (['fan0', 'fan1', 'fan2'] as const).map((name) => findFan(model, name));
  const turns = FANS.map(({ x, z }) => Math.atan2(-x, -z));
  return {
    fans,
    /** They look at the famous one, at whoever pulls at him or has gone through him, and in the end at the real one. */
    step({ haul, fallen, guest }: Cardboard) {
      const him = guest?.act.walker ?? haul.tug?.act.walker;
      const goal = him ?? (fallen > 0 ? prof.position : { x: 0, z: 0 });
      fansAt(fallen).forEach(({ x, z }, i) => {
        const turn = turns[i] ?? 0;
        turns[i] = turn + wayTo(turn, Math.atan2(goal.x - x, goal.z - z)) * TURNS;
      });
    },
    /** `cheer`: seconds since the repair. */
    draw(card: Cardboard, fallen: number, cheer: number, now: number) {
      const spots = fansAt(fallen);
      fans.forEach((fan, i) => {
        const { x, z } = spots[i] ?? fan.body.position;
        fan.body.position.set(x, leapOf(i, card, fallen, cheer, now), z);
        fan.body.rotation.y = turns[i] ?? 0;
        fan.waist.rotation.x = cheer > 0 ? 0 : bowOf(i, card, now);
        clap(fan, i, cheer, now);
      });
    },
  };
}
