import { Group, type Mesh } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { createNote, createSign } from '../../shared/board.ts';
import { GREY, LIGHT_GREY, ORANGE } from '../../shared/colours.ts';
import { EXTRA_FINGERS, type Hand, isRepaired } from './logic.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';

const FINGERS = 4 + EXTRA_FINGERS;
const FAN = 0.24;
/** The height where the fingers begin. */
const KNUCKLES = 1.72;
/** The extra fingers fly to these sides. The middle one must not fly straight at the camera. */
const SIDES = [-1, 0.4, 1];
const FLIGHT = { up: 5, out: 2.2, gravity: 12, turn: 7 };

interface Finger {
  readonly x: number;
  readonly turn: number;
  readonly long: number;
}

const ALL_FINGERS = Array.from({ length: FINGERS }, (_, slot): Finger => {
  const middle = slot - (FINGERS - 1) / 2;
  return { x: middle * 0.23, turn: -middle * FAN, long: 0.95 - Math.abs(middle) * 0.06 };
});

/** A finger that belongs there never moves, so it is a part of the hand. It is turned around its lower end. */
const createRightFinger = ({ x, turn, long }: Finger): Block => ({
  size: [0.2, long, 0.26],
  at: [x - (Math.sin(turn) * long) / 2, KNUCKLES - ((1 - Math.cos(turn)) * long) / 2, 0],
  colour: LIGHT_GREY,
  turn: [0, 0, turn],
});

function createExtraFinger({ x, turn, long }: Finger): Mesh {
  const finger = buildBlocks([{ size: [0.2, long, 0.26], at: [0, 0, 0], colour: ORANGE }]);
  finger.position.set(x, KNUCKLES, 0);
  finger.rotation.z = turn;
  return finger;
}

interface HandView {
  readonly view: Group;
  draw(hand: Hand, steps: number, share: number): void;
}

/** A hand that waits for a high five, with its sign and the note that opens when it is repaired. */
export function createHandView(): HandView {
  const palm = buildBlocks([
    { size: [0.75, 0.6, 0.45], at: [0, -0.1, 0], colour: GREY },
    { size: [1.65, 1.3, 0.42], at: [0, 0.45, 0], colour: LIGHT_GREY },
    { size: [0.24, 0.85, 0.28], at: [-1.02, 0.75, 0], colour: LIGHT_GREY, turn: [0, 0, 0.7] },
    ...ALL_FINGERS.filter((_, slot) => slot % 2 === 0).map(createRightFinger),
  ]);
  const extras = ALL_FINGERS.filter((_, slot) => slot % 2 === 1).map(createExtraFinger);
  const homes = extras.map((finger, i) => ({
    at: finger.position.clone(),
    turn: finger.rotation.z,
    side: SIDES[i] ?? 1,
  }));
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(2.7, 0, 0.7);
  sign.rotation.y = -0.35;
  const note = createNote(NOTE, 1);
  note.view.position.set(0, 0.95, 0.3);
  const view = new Group();
  view.add(palm, ...extras, sign, note.view);

  const since: (number | null)[] = extras.map(() => null);
  return {
    view,
    draw(hand, steps, share) {
      const now = (steps + share) * STEP_SECONDS;
      extras.forEach((finger, i) => {
        const home = homes[i];
        if (i < hand.extraFingers || !home) return;
        since[i] ??= now;
        const time = now - since[i];
        const { side } = home;
        const high = home.at.y + FLIGHT.up * time - (FLIGHT.gravity * time * time) / 2;
        const isLying = high < 0.15 && time > 0.2;
        if (isLying) return;
        finger.position.set(home.at.x + side * FLIGHT.out * time, high, FLIGHT.out * time);
        finger.rotation.set(FLIGHT.turn * time, 0, home.turn + FLIGHT.turn * time * side);
      });
      note.draw(isRepaired(hand), now);
    },
  };
}
