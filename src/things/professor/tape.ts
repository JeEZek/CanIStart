import { Matrix4, type Mesh, type Object3D, Vector3 } from 'three/webgpu';
import { createRibbons, type Ribbons, type Row } from './ribbon.ts';
import { createRope, type Knot } from './rope.ts';
import { acrossAt, FRONT, PEDESTAL_HIGH, RIM, seenFromHim, TAPES, type Tape } from './spots.ts';
import { isOff, PARTS, type Strip } from './strip.ts';
import { type Cardboard, isRepaired, start } from './tapeLogic.ts';

/** So many points has every strip. Somebody holds the last but one, so a little end hangs out of his hands. */
const POINTS = 18;
const HELD = POINTS - 2;
/** Stretched it gets narrower, but never like a thread. */
const WIDE = { most: 0.24, least: 0.13 };
/** So much of it lies on the pedestal, and so long is the loose part that hangs over its rim. */
const LAID = RIM - FRONT;
const LOOSE = 1.2;
/** So high it lies on the print, and so far it comes off in one step. */
const THICK = 0.012;
const RIPS = 0.07;
/** Pulled it is a little longer than the way to his hands, so it hangs through. The harder he pulls, the less. */
const SAGS = { least: 0.002, more: 0.02 };
const STRETCHES = 0.3;
/** Its broad side looks to the camera, on the cardboard to the front, and the lower it is to the sky. It turns there softly. */
const TO_CAMERA = new Vector3(0.44, 0.42, 0.79);
const TO_FRONT = new Vector3(0, 0, 1);
const TO_SKY = new Vector3(0, 1, 0);
const HIGH = 0.4;
/** `keeps`: how much it wants to keep the side that it has, compared with that of the row before. */
const TURNS = { haste: 0.25, keeps: 0.5 };
/** Half as wide as the cardboard. */
const HALF = 1.14;
/** Before the game begins they hang and lie still. */
const SETTLES = 90;

const row: Row = { at: new Vector3(), across: new Vector3(), along: new Vector3(), wide: 0 };
const { at, across, along } = row;
const look = new Vector3();
const toCard = new Matrix4();

const gapOf = ({ high }: Tape) => (high + LAID + LOOSE) / (POINTS - 1);
/** How far below his lower edge a point is when it sticks. On the cardboard this is less than 0. */
const downAt = (tape: Tape, i: number) => i * gapOf(tape) - tape.high;

/** Nobody pulls it through the cardboard. It goes around the edge. */
function stayBefore(card: Object3D, knots: readonly Knot[]): void {
  toCard.copy(card.matrix).invert();
  for (const knot of knots) {
    if (knot.isHeld) continue;
    at.copy(knot.at).applyMatrix4(toCard);
    if (Math.abs(at.x) > HALF) return;
    if (at.z < THICK) knot.at.copy(at.setZ(THICK).applyMatrix4(card.matrix));
  }
}

/** One strip. `card` is the cardboard on which its upper part sticks. */
function createStrip(number: number, tape: Tape, card: Object3D, ribbons: Ribbons) {
  /** Where it sticks, on the cardboard or on the pedestal. */
  function stick(down: number, to: Vector3): Vector3 {
    to.set(acrossAt(tape, down), -down, THICK);
    if (down <= 0) return to.applyMatrix4(card.matrix);
    return to.setY(PEDESTAL_HIGH + THICK).setZ(FRONT + down);
  }
  const places = Array.from({ length: POINTS }, (_, i) => stick(downAt(tape, i), new Vector3()));
  const rope = createRope(places, gapOf(tape));
  const points = rope.knots.map((knot, i) => ({
    knot,
    down: downAt(tape, i),
    side: new Vector3(-1, 0, 0),
  }));
  const rows = points.map((point, i) => ({
    point,
    last: points[i - 1] ?? point,
    next: points[i + 1] ?? point,
  }));
  const hands = new Vector3();
  /** Down to here it sticks. */
  let sticks = LAID;
  let stretched = 1;

  /** The broad side turns softly, and no row turns against the one before. */
  function turn({ point, last, next }: (typeof rows)[number]): void {
    const { knot, down, side } = point;
    along.subVectors(next.knot.at, last.knot.at).normalize();
    if (down > sticks) look.lerpVectors(TO_SKY, TO_CAMERA, Math.min(1, knot.at.y / HIGH));
    else look.copy(down > 0 ? TO_SKY : TO_FRONT);
    across.crossVectors(along, look).normalize();
    if (across.dot(last.side) + across.dot(side) * TURNS.keeps < 0) across.negate();
    side.lerp(across, TURNS.haste).addScaledVector(along, -side.dot(along)).normalize();
  }

  /** So many times longer than at rest it must be to reach from where it still sticks to his hands. */
  function measure(pull: number): number {
    const root = points.findLast(({ down }) => down <= sticks);
    if (!root || pull === 0) return 1;
    const far = root.knot.at.distanceTo(hands) * (1 + SAGS.least + SAGS.more * (1 - pull));
    return Math.max(1, far / (downAt(tape, HELD) - root.down));
  }

  function placeOf({ knot, down }: (typeof points)[number], share: number, to: Vector3): Vector3 {
    return down <= sticks ? stick(down, to) : to.lerpVectors(knot.before, knot.at, share);
  }

  return {
    step(strip: Strip, pull: number) {
      if (isOff(strip)) sticks = Number.NEGATIVE_INFINITY;
      else if (pull > 0 || strip.torn > 0)
        sticks = Math.max((-strip.torn / PARTS) * tape.high, sticks - RIPS);
      const end = seenFromHim(strip.end);
      hands.set(end.across, strip.end.y, end.before);
      points.forEach(({ knot, down }, i) => {
        const isStuck = down <= sticks;
        knot.isHeld = isStuck || (i === HELD && (!isOff(strip) || strip.stays > 0));
        if (!knot.isHeld) return;
        knot.before.copy(knot.at);
        if (isStuck) stick(down, knot.at);
        else knot.at.copy(hands);
      });
      stretched += (measure(pull) - stretched) * STRETCHES;
      rope.step(stretched);
      if (!isOff(strip)) stayBefore(card, rope.knots);
      rows.forEach(turn);
    },
    draw(share: number) {
      const narrow = Math.max(WIDE.least, WIDE.most / Math.sqrt(stretched));
      rows.forEach(({ point, last, next }, i) => {
        placeOf(last, share, at);
        placeOf(next, share, along).sub(at).normalize();
        across.copy(point.side).addScaledVector(along, -point.side.dot(along)).normalize();
        placeOf(point, share, at);
        row.wide = point.down <= sticks ? WIDE.most : narrow;
        ribbons.lay(number, i, row);
      });
    },
  };
}

interface TapeView {
  readonly view: Mesh;
  step(state: Cardboard): void;
  draw(share: number): void;
}

/** The strips that hold him, seen from the middle of the pedestal. */
export function createTape(card: Object3D): TapeView {
  const ribbons = createRibbons(TAPES.length, POINTS, (number, i) => {
    const tape = TAPES[number];
    return tape !== undefined && downAt(tape, i) < 0;
  });
  const strips = TAPES.map((tape, number) => createStrip(number, tape, card, ribbons));
  function step(state: Cardboard): void {
    strips.forEach((strip, i) => {
      const told = state.strips[i];
      if (told) strip.step(told, i === state.chosen ? state.pull : 0);
    });
    // What lies on the ground needs no shadow.
    if (isRepaired(state)) ribbons.view.castShadow = false;
  }
  card.updateMatrix();
  for (let i = 0; i < SETTLES; i++) step(start);
  return {
    view: ribbons.view,
    step,
    draw(share) {
      for (const strip of strips) strip.draw(share);
    },
  };
}
