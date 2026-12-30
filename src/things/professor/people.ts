import type { Object3D } from 'three/webgpu';
import { arc, smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';
import { FALL_STEPS } from './fall.ts';
import { BOOKS, FANS, TAPES } from './spots.ts';
import { wayTo } from './swing.ts';
import { type Cardboard, holding } from './tapeLogic.ts';

const WORSHIP = { pace: 2, deep: 0.55 };
/** They take fright: so far they lean back, so high they jump when the cardboard jerks, and so when it hits the ground. */
const FRIGHT = { back: -0.22, jerks: 0.16, lands: 0.3, steps: 22 };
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

  /** They bow, take fright when somebody pulls at the tape, and cheer when the real one has landed. */
  function drawFan(fan: Fan, i: number, card: Cardboard, cheer: number, now: number): void {
    const { x, z } = FANS[i] ?? BOOKS;
    const hop = Math.abs(Math.sin(now * CHEER.pace + i));
    const joy = Math.max(CHEER.low, CHEER.high * (1 - cheer / CHEER.seconds));
    const landed = Math.min(1, Math.max(0, (card.fallen - FALL_STEPS) / FRIGHT.steps));
    const starts =
      card.fallen > 0 ? FRIGHT.lands * arc(landed) : FRIGHT.jerks * Math.abs(card.lean.speed);
    fan.body.position.set(x, cheer > 0 ? hop * joy : starts, z);
    fan.body.rotation.y = turns[i] ?? 0;
    const worships = Math.max(0, Math.sin(now * WORSHIP.pace + i * 2)) * WORSHIP.deep;
    const fright = holding(card) < TAPES.length ? 1 : card.thrill;
    fan.waist.rotation.x = cheer > 0 ? 0 : worships + (FRIGHT.back - worships) * fright;
    clap(fan, i, cheer, now);
  }

  return {
    fans,
    /** They look at the famous one, at the hands that pull at him, and in the end at the real one. */
    step({ strips, chosen, pull, fallen }: Cardboard) {
      const hands = pull > 0 ? strips[chosen]?.end : undefined;
      const goal = fallen > 0 ? prof.position : hands;
      FANS.forEach(({ x, z }, i) => {
        const turn = turns[i] ?? 0;
        turns[i] = turn + wayTo(turn, Math.atan2((goal?.x ?? 0) - x, (goal?.z ?? 0) - z)) * TURNS;
      });
    },
    /** `cheer`: seconds since the repair. */
    draw(card: Cardboard, cheer: number, now: number) {
      fans.forEach((fan, i) => {
        drawFan(fan, i, card, cheer, now);
      });
    },
  };
}
