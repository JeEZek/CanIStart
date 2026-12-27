import { Group, type InstancedMesh, Object3D } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createSign } from '../../shared/board.ts';
import { repeat } from '../../shared/many.ts';
import { buildWood, glue } from '../../shared/wood.ts';
import { createFinger } from './fingers.ts';
import { type Flight, placeOf } from './flight.ts';
import { type Hand, isRepaired } from './logic.ts';
import { createFoot, createPalm } from './palm.ts';
import { EXTRA_FINGERS, HOMES, LONG, RIGHT_FINGERS, SIZE, TOP } from './sizes.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';

const RADIUS = 0.09;
const THUMB = { parts: [0.38, 0.3], radius: 0.1, x: -0.58, y: 0.3, z: 0.03, turn: 0.94 };
/** The longest finger from the hand to its tip. */
const LONGEST = LONG.reduce((sum, part) => sum + part);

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

interface Extras {
  readonly view: InstancedMesh;
  /** Shows a finger that has come off, `share` of the way between two steps. */
  fly(i: number, flight: Flight, share: number): void;
}

function createExtras(): Extras {
  const view = repeat(
    buildWood([createFinger({ parts: LONG, radius: RADIUS, isExtra: true })]),
    EXTRA_FINGERS,
  );
  const finger = new Object3D();
  // First it turns over, then it gets its direction.
  finger.rotation.order = 'YXZ';
  const put = (i: number, long: number) => {
    finger.scale.set(SIZE, SIZE * long, SIZE);
    finger.updateMatrix();
    view.setMatrixAt(i, finger.matrix);
    view.instanceMatrix.needsUpdate = true;
  };
  HOMES.forEach(({ root, turn, long }, i) => {
    finger.position.set(root.x, root.y, root.z);
    finger.rotation.set(TOP.lean, 0, turn);
    put(i, long);
  });
  return {
    view,
    fly(i, flight, share) {
      const long = HOMES[i]?.long ?? 1;
      const { x, y, z, tilt, way } = placeOf(flight, flight.age + share);
      finger.position.set(x, y, z);
      finger.rotation.set(Math.PI / 2 - tilt, way, 0);
      // It turns over around its middle.
      finger.translateY((-LONGEST * SIZE * long) / 2);
      put(i, long);
    },
  };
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

  return {
    view,
    draw(hand, steps, share) {
      hand.fingers.forEach(({ flight }, i) => {
        if (flight) extras.fly(i, flight, share);
      });
      note.draw(isRepaired(hand), (steps + share) * STEP_SECONDS);
    },
  };
}
