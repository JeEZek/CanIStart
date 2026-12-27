import { Group } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createSign } from '../../shared/board.ts';
import { buildWood, glue } from '../../shared/wood.ts';
import { createFinger } from './fingers.ts';
import { placeOf } from './flight.ts';
import { type Hand, isRepaired } from './logic.ts';
import { createFoot, createPalm } from './palm.ts';
import { type Curve, createRubberFingers } from './rubber.ts';
import { HOMES, LONG, RIGHT_FINGERS, SIZE, TOP } from './sizes.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';

/** Behind the hand, so that it does not hide who pulls to this side. */
export const SIGN_AT = { x: 3.4, z: -0.9, turn: -0.35 };
const RADIUS = 0.09;
const THUMB = { parts: [0.38, 0.3], radius: 0.1, x: -0.58, y: 0.3, z: 0.03, turn: 0.94 };
/** A finger leaves the hand straight for this part of its length, and for more of it when it is pulled down. */
const STRAIGHT = { least: 0.33, more: 0.2 };
/** Thinner than this it would look like a thread. */
const THINNEST = 0.42;
/** A finger that has come off is a little crooked. */
const CROOKED = 0.09;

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

const thinness = (long: number, far: number) =>
  Math.max(THINNEST, Math.min(1, Math.sqrt(long / far)));

/** It grows out of the hand and ends at its tip, `share` of the way between two steps. */
function reach({ root, bow, tip }: Curve, before: Hand, now: Hand, i: number, share: number): void {
  const home = HOMES[i];
  const old = before.fingers[i]?.tip.at;
  const end = now.fingers[i]?.tip.at;
  if (!home || !old || !end) return;
  const { out, long } = home;
  const from = before.lean.at;
  const to = now.lean.at;
  const high = home.root.y;
  root.set(
    home.root.x + (from.x + (to.x - from.x) * share) * high,
    high,
    home.root.z + (from.z + (to.z - from.z) * share) * high,
    1,
  );
  tip.set(
    old.x + (end.x - old.x) * share,
    old.y + (end.y - old.y) * share,
    old.z + (end.z - old.z) * share,
    1,
  );
  const lowered = Math.min(1, Math.max(0, (home.tip.y - tip.y) / long));
  const straight = long * (STRAIGHT.least + STRAIGHT.more * lowered);
  bow.set(
    root.x + out.x * straight,
    root.y + out.y * straight,
    root.z + out.z * straight,
    thinness(long, Math.hypot(tip.x - root.x, tip.y - root.y, tip.z - root.z)),
  );
}

type Off = NonNullable<Hand['fingers'][number]['flight']>;

/** It turns over in the air around its middle. */
function fly({ root, bow, tip }: Curve, flight: Off, long: number, share: number): void {
  const place = placeOf(flight, flight.age + share, long);
  const half = place.long / 2;
  const flat = Math.cos(place.tilt) * half;
  const x = Math.sin(place.way) * flat;
  const y = Math.sin(place.tilt) * half;
  const z = Math.cos(place.way) * flat;
  root.set(place.x - x, place.y - y, place.z - z, 1);
  tip.set(place.x + x, place.y + y, place.z + z, 1);
  bow.set(
    place.x - x / 3 + Math.cos(place.way) * CROOKED,
    place.y - y / 3,
    place.z - z / 3 - Math.sin(place.way) * CROOKED,
    thinness(long, place.long),
  );
}

interface HandView {
  readonly view: Group;
  draw(before: Hand, now: Hand, share: number): void;
}

/** A hand that waits for a high five, with its sign and the note that opens when it is repaired. */
export function createHandView(): HandView {
  const extras = createRubberFingers(
    HOMES.map(({ long }) => {
      const parts = LONG.map((part) => (part * long) / LONG.reduce((sum, one) => sum + one));
      return createFinger({ parts, radius: RADIUS * SIZE, isExtra: true });
    }),
  );
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(SIGN_AT.x, 0, SIGN_AT.z);
  sign.rotation.y = SIGN_AT.turn;
  const note = createNote(NOTE, 1);
  note.view.position.set(0, 1.45, 0.32);
  note.view.rotation.x = TOP.lean;
  /** What leans when somebody pulls. */
  const body = new Group();
  body.add(buildStill(), note.view);
  const view = new Group();
  view.add(body, extras.view, sign);

  return {
    view,
    draw(before, now, share) {
      const from = before.lean.at;
      const to = now.lean.at;
      body.rotation.x = from.z + (to.z - from.z) * share;
      body.rotation.z = -(from.x + (to.x - from.x) * share);
      extras.curves.forEach((curve, i) => {
        const flight = now.fingers[i]?.flight;
        if (flight) fly(curve, flight, HOMES[i]?.long ?? 1, share);
        else reach(curve, before, now, i, share);
      });
      note.draw(isRepaired(now), (now.steps + share) * STEP_SECONDS);
    },
  };
}
