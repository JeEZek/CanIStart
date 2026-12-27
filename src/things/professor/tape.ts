import { type Mesh, type Object3D, Vector3 } from 'three/webgpu';
import { createRibbons, type Ribbons, type Row } from './ribbon.ts';
import { acrossAt, FRONT, PEDESTAL_HIGH, RIM, TAPES, type Tape } from './spots.ts';

/** So many points has every strip. */
const POINTS = 18;
const WIDE = 0.24;
/** So much of it lies on the pedestal, and so long is the loose part that hangs over its rim. */
const LAID = RIM - FRONT;
const LOOSE = 0.9;
/** The loose end reaches so far before him, down to this height above the ground. */
const END = { before: 1.25, high: 0.06 };
/** So high it lies on the print. */
const THICK = 0.012;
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
  const end = new Vector3(acrossAt(tape, END.before - FRONT), END.high, END.before);

  /** Where it sticks, on the cardboard or on the pedestal. */
  function stick(down: number, to: Vector3): Vector3 {
    to.set(acrossAt(tape, down), -down, THICK);
    if (down <= 0) return to.applyMatrix4(card.matrix);
    return to.setY(PEDESTAL_HIGH + THICK).setZ(FRONT + down);
  }

  /** From the rim on it goes straight to its loose end. */
  function placeOf(i: number, to: Vector3): Vector3 {
    const down = downAt(tape, Math.min(POINTS - 1, Math.max(0, i)));
    return down <= LAID ? stick(down, to) : stick(LAID, to).lerp(end, (down - LAID) / LOOSE);
  }

  return {
    draw(isOff: boolean) {
      row.wide = isOff ? 0 : WIDE;
      for (let i = 0; i < POINTS; i++) {
        const down = downAt(tape, i);
        placeOf(i - 1, at);
        placeOf(i + 1, along)
          .sub(at)
          .normalize();
        placeOf(i, at);
        if (down > LAID) look.lerpVectors(TO_SKY, TO_CAMERA, Math.min(1, at.y / HIGH));
        else look.copy(down > 0 ? TO_SKY : TO_FRONT);
        across.crossVectors(along, look).normalize();
        ribbons.lay(number, i, row);
      }
    },
  };
}

interface TapeView {
  readonly view: Mesh;
  /** So many strips have come off, and one does not see them any more. */
  draw(gone: number): void;
}

/** The strips that hold him, seen from the middle of the pedestal. */
export function createTape(card: Object3D): TapeView {
  const ribbons = createRibbons(TAPES.length, POINTS);
  const strips = TAPES.map((tape, number) => createStrip(number, tape, card, ribbons));
  return {
    view: ribbons.view,
    draw(gone) {
      // What is gone must not cost anything.
      ribbons.view.visible = gone < TAPES.length;
      strips.forEach((strip, number) => {
        strip.draw(number < gone);
      });
    },
  };
}
