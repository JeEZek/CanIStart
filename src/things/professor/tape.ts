import { type Mesh, type Object3D, Vector3 } from 'three/webgpu';
import { type Cardboard, start } from './logic.ts';
import { createRibbons, type Ribbons, type Row } from './ribbon.ts';
import { acrossAt, FRONT, PEDESTAL_HIGH, RIM, seenFromHim, TAPES, type Tape } from './spots.ts';
import { isOff, PARTS, type Strip } from './strip.ts';

/** So many points has every strip. */
const POINTS = 18;
const WIDE = 0.24;
/** So much of it lies on the pedestal, and so long is the loose part that hangs over its rim. */
const LAID = RIM - FRONT;
const LOOSE = 0.9;
/** So high it lies on the print, and so far it comes off in one step. */
const THICK = 0.012;
const RIPS = 0.07;
/** Its broad side looks to the camera, on the cardboard to the front, and the lower it is to the sky. */
const TO_CAMERA = new Vector3(0.44, 0.42, 0.79);
const TO_FRONT = new Vector3(0, 0, 1);
const TO_SKY = new Vector3(0, 1, 0);
const HIGH = 0.4;

const row: Row = { at: new Vector3(), across: new Vector3(), along: new Vector3(), wide: 0 };
const { at, across, along } = row;
const look = new Vector3();

const gapOf = ({ high }: Tape) => (high + LAID + LOOSE) / (POINTS - 1);
/** How far below his lower edge a point is when it sticks. On the cardboard this is less than 0. */
const downAt = (tape: Tape, i: number) => i * gapOf(tape) - tape.high;

/** One strip. `card` is the cardboard on which its upper part sticks. */
function createStrip(number: number, tape: Tape, card: Object3D, ribbons: Ribbons) {
  /** Where it sticks, on the cardboard or on the pedestal. */
  function stick(down: number, to: Vector3): Vector3 {
    to.set(acrossAt(tape, down), -down, THICK);
    if (down <= 0) return to.applyMatrix4(card.matrix);
    return to.setY(PEDESTAL_HIGH + THICK).setZ(FRONT + down);
  }

  const hands = new Vector3();
  /** Down to here it sticks. */
  let sticks = LAID;
  let isGone = false;

  /** From there it goes straight to his hands. */
  function placeOf(i: number, to: Vector3): Vector3 {
    const down = downAt(tape, Math.min(POINTS - 1, Math.max(0, i)));
    if (down <= sticks) return stick(down, to);
    return stick(sticks, to).lerp(hands, (down - sticks) / (LAID + LOOSE - sticks));
  }

  return {
    step(strip: Strip, pull: number) {
      isGone = isOff(strip);
      if (pull > 0 || strip.torn > 0)
        sticks = Math.max((-strip.torn / PARTS) * tape.high, sticks - RIPS);
      const end = seenFromHim(strip.end);
      hands.set(end.across, strip.end.y, end.before);
    },
    draw() {
      // What has come off one does not see any more.
      row.wide = isGone ? 0 : WIDE;
      for (let i = 0; i < POINTS; i++) {
        const down = downAt(tape, i);
        placeOf(i - 1, at);
        placeOf(i + 1, along)
          .sub(at)
          .normalize();
        placeOf(i, at);
        if (down > sticks) look.lerpVectors(TO_SKY, TO_CAMERA, Math.min(1, at.y / HIGH));
        else look.copy(down > 0 ? TO_SKY : TO_FRONT);
        across.crossVectors(along, look).normalize();
        ribbons.lay(number, i, row);
      }
    },
  };
}

interface TapeView {
  readonly view: Mesh;
  step(state: Cardboard): void;
  draw(): void;
}

/** The strips that hold him, seen from the middle of the pedestal. */
export function createTape(card: Object3D): TapeView {
  const ribbons = createRibbons(TAPES.length, POINTS);
  const strips = TAPES.map((tape, number) => createStrip(number, tape, card, ribbons));
  function step(state: Cardboard): void {
    strips.forEach((strip, i) => {
      const told = state.strips[i];
      if (told) strip.step(told, i === state.chosen ? state.pull : 0);
    });
    // What is gone must not cost anything.
    ribbons.view.visible = !state.strips.every(isOff);
  }
  step(start);
  return {
    view: ribbons.view,
    step,
    draw() {
      for (const strip of strips) strip.draw();
    },
  };
}
