import { Group, type InstancedMesh, Object3D } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createSign } from '../../shared/board.ts';
import { repeat } from '../../shared/many.ts';
import { buildWood, glue } from '../../shared/wood.ts';
import { createFinger } from './fingers.ts';
import { type Hand, isRepaired } from './logic.ts';
import { createFoot, createPalm } from './palm.ts';
import { EXTRA_FINGERS, HOMES, LONG, RIGHT_FINGERS, SIZE, TOP } from './sizes.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';

const RADIUS = 0.09;
const THUMB = { parts: [0.38, 0.3], radius: 0.1, x: -0.58, y: 0.3, z: 0.03, turn: 0.94 };

/** The extra fingers fly to these sides. The middle one must not fly straight at the camera. */
const SIDES = [-1, 0.4, 1];
const FLIGHT = { up: 5, out: 2.2, gravity: 12, turn: 7 };
/** So high above the ground a finger lies in the grass. */
const LIES = 0.13;

/** The hand and the five fingers that belong there never move, so they are one piece. */
function buildStill() {
  const right = RIGHT_FINGERS.map(({ x, y, turn, long }) =>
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

/** How many seconds a finger flies from this height until it lies on the ground. */
function landsAfter(high: number): number {
  const { up, gravity } = FLIGHT;
  return (up + Math.sqrt(up ** 2 + 2 * gravity * (high - LIES))) / gravity;
}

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
    const { root, turn, long } = home;
    const side = SIDES[i] ?? 1;
    const time = Math.min(seconds, landsAfter(root.y));
    const high = root.y + FLIGHT.up * time - (FLIGHT.gravity * time * time) / 2;
    finger.position.set(root.x + side * FLIGHT.out * time, high, root.z + FLIGHT.out * time);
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
