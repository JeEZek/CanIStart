import { Group, type InstancedMesh, Object3D, Vector3 } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createSign } from '../../shared/board.ts';
import { repeat } from '../../shared/many.ts';
import { buildWood, glue } from '../../shared/wood.ts';
import { createFinger } from './fingers.ts';
import { EXTRA_FINGERS, type Hand, isRepaired } from './logic.ts';
import { createFoot, createPalm, PALM } from './palm.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';

const FINGERS = 4 + EXTRA_FINGERS;
/** The fingers stand on a circle and spread like a fan, up to this angle on both sides. */
const FAN = 0.65;
const CIRCLE = (PALM.half - 0.09) / Math.sin(FAN);
const RADIUS = 0.09;
/** The long finger in the middle, from the hand to the tip. The others are a part of it. */
const LONG = [0.41, 0.32, 0.25];
const SHORTER = 0.2;
const THUMB = { parts: [0.38, 0.3], radius: 0.1, x: -0.58, y: 0.3, z: 0.03, turn: 0.94 };
/** The whole hand is built in small. It leans back on the ball in its foot. */
const SIZE = 1.16;
const TOP = { ball: 0.7, palm: 0.12, lean: -0.12 };

/** The extra fingers fly to these sides. The middle one must not fly straight at the camera. */
const SIDES = [-1, 0.4, 1];
const FLIGHT = { up: 5, out: 2.2, gravity: 12, turn: 7 };
/** So high above the ground a finger lies in the grass. */
const LIES = 0.13;

interface Finger {
  readonly x: number;
  readonly y: number;
  readonly turn: number;
  /** Its length, as a part of the longest one. */
  readonly long: number;
}

const ALL_FINGERS = Array.from({ length: FINGERS }, (_, slot): Finger => {
  const side = (slot * 2) / (FINGERS - 1) - 1;
  const angle = side * FAN;
  return {
    x: CIRCLE * Math.sin(angle),
    y: PALM.high + CIRCLE * (Math.cos(angle) - 1),
    turn: -angle,
    long: 1 - SHORTER * Math.abs(side) ** 1.8,
  };
});

/** The hand and the five fingers that belong there never move, so they are one piece. */
function buildStill() {
  const right = ALL_FINGERS.filter((_, slot) => slot % 2 === 0).map(({ x, y, turn, long }) =>
    createFinger({ parts: LONG.map((part) => part * long), radius: RADIUS, isExtra: false })
      .rotateZ(turn)
      .translate(x, y, 0),
  );
  const thumb = createFinger({ ...THUMB, isExtra: false })
    .rotateZ(THUMB.turn)
    .translate(THUMB.x, THUMB.y, THUMB.z);
  const top = glue([createPalm(), thumb, ...right])
    .translate(0, TOP.palm, 0)
    .rotateX(TOP.lean)
    .translate(0, TOP.ball, 0);
  const still = buildWood([...createFoot(), top]);
  still.geometry.scale(SIZE, SIZE, SIZE);
  return still;
}

interface Home {
  readonly at: Vector3;
  readonly turn: number;
  readonly long: number;
  readonly side: number;
  /** How many seconds it flies until it lies on the ground. */
  readonly lands: number;
}

const HOMES = ALL_FINGERS.filter((_, slot) => slot % 2 === 1).map(
  ({ x, y, turn, long }, i): Home => {
    const at = new Vector3(x, y + TOP.palm, 0)
      .applyAxisAngle(new Vector3(1, 0, 0), TOP.lean)
      .add(new Vector3(0, TOP.ball, 0))
      .multiplyScalar(SIZE);
    const { up, gravity } = FLIGHT;
    const lands = (up + Math.sqrt(up ** 2 + 2 * gravity * (at.y - LIES))) / gravity;
    return { at, turn, long, side: SIDES[i] ?? 1, lands };
  },
);

interface Extras {
  readonly view: InstancedMesh;
  /** Shows a finger so many seconds after somebody has knocked it off. */
  show(i: number, seconds: number): void;
}

function createExtras(): Extras {
  const view = repeat(
    buildWood([createFinger({ parts: LONG, radius: RADIUS, isExtra: true })]),
    EXTRA_FINGERS,
  );
  const finger = new Object3D();
  const show = (i: number, seconds: number) => {
    const home = HOMES[i];
    if (!home) return;
    const { at, turn, long, side, lands } = home;
    const time = Math.min(seconds, lands);
    const high = at.y + FLIGHT.up * time - (FLIGHT.gravity * time * time) / 2;
    finger.position.set(at.x + side * FLIGHT.out * time, high, at.z + FLIGHT.out * time);
    finger.rotation.set(TOP.lean + FLIGHT.turn * time, 0, turn + FLIGHT.turn * time * side);
    finger.scale.set(SIZE, SIZE * long, SIZE);
    finger.updateMatrix();
    view.setMatrixAt(i, finger.matrix);
    view.instanceMatrix.needsUpdate = true;
  };
  HOMES.forEach((_, i) => {
    show(i, 0);
  });
  return { view, show };
}

interface HandView {
  readonly view: Group;
  draw(hand: Hand, steps: number, share: number): void;
}

/** A hand that waits for a high five, with its sign and the note that opens when it is repaired. */
export function createHandView(): HandView {
  const extras = createExtras();
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(2.7, 0, 0.7);
  sign.rotation.y = -0.35;
  const note = createNote(NOTE, 1);
  note.view.position.set(0, 1.45, 0.32);
  note.view.rotation.x = TOP.lean;
  const view = new Group();
  view.add(buildStill(), extras.view, sign, note.view);

  const since: (number | null)[] = HOMES.map(() => null);
  return {
    view,
    draw(hand, steps, share) {
      const now = (steps + share) * STEP_SECONDS;
      for (let i = hand.extraFingers; i < EXTRA_FINGERS; i++) {
        since[i] ??= now;
        extras.show(i, now - (since[i] ?? now));
      }
      note.draw(isRepaired(hand), now);
    },
  };
}
