import { Matrix4, Object3D } from 'three/webgpu';
import { arc } from '../../core/curves.ts';
import type { Point } from '../../core/grab.ts';
import { createCrowd } from '../../shared/many.ts';
import type { Model } from '../../shared/model.ts';
import type { Fish } from './fish.ts';
import { hopOf } from './hop.ts';
import { bodyAt, LEAP_STEPS, type Leap } from './leap.ts';
import { FISH, type Shoal } from './logic.ts';
import { type Curve, createSlices } from './slices.ts';

const HOP = { high: 1, tilt: 0.85 };
/** So high the middle of a fish swims. */
const DEPTH = 0.07;
/** When it falls back it goes under and comes up again. */
const DIVE = { steps: 24, deep: 0.55, tilt: 1 };
/** The front of a fish turns a little to one side while its tail beats to the other one. In radians. */
const SWIM = { front: 0.18, tail: 0.46, leans: 0.14 };
/** How quickly it beats, for every radian on its circle. */
const PACE = 26;
/** A slice rocks on the waves and bends a little like a fish, twice as much when it is frightened. In the air it flaps. */
const ROCKS = { haste: 0.13, high: 0.04, rolls: 0.12, bends: 0.2 };
const FLAPS = { haste: 0.75, far: 0.16 };

/** It is largest in the middle of its flight, where the slice becomes a fish. */
const sizeIn = ({ age }: Leap, share: number): number =>
  1 + 0.5 * Math.sin(((age + share) / LEAP_STEPS) * Math.PI) ** 4;

function put(out: Curve['tail'], from: Point, to: Point, share: number, more: number): void {
  out.set(
    from.x + (to.x - from.x) * share,
    from.y + (to.y - from.y) * share,
    from.z + (to.z - from.z) * share,
    more,
  );
}

/** Lays a slice between its two ends. Where nobody holds it, it floats. */
function bend({ tail, bow, nose }: Curve, before: Fish, now: Fish, time: number, share: number) {
  const { leap, turn, fright } = now;
  const body = leap && bodyAt(leap, share);
  const rocks = Math.sin(time * ROCKS.haste);
  const way = body ? body.way : turn;
  put(tail, before.tail, now.tail, share, way);
  put(nose, before.nose, now.nose, share, leap ? sizeIn(leap, share) : 1);
  const aside = leap
    ? Math.sin(time * FLAPS.haste) * FLAPS.far
    : rocks * ROCKS.bends * (1 + fright);
  bow.set(
    before.x + (now.x - before.x) * share + Math.cos(way) * aside,
    body ? (tail.y + nose.y) / 2 : Math.sin(time * ROCKS.haste * 0.6) * ROCKS.high,
    before.z + (now.z - before.z) * share - Math.sin(way) * aside,
    body ? body.roll : rocks * ROCKS.rolls,
  );
}

/** Puts the body where this living fish is, and says how far its tail beats to the side. */
function move(body: Object3D, before: Fish, now: Fish, i: number, share: number): number {
  if (now.leap) {
    const { middle, way, tilt, roll } = bodyAt(now.leap, share);
    body.position.copy(middle);
    body.rotation.set(-tilt, way, roll);
    body.scale.setScalar(sizeIn(now.leap, share));
    return Math.sin((now.leap.age + share) * 0.45) * SWIM.tail;
  }
  const time = (before.angle + (now.angle - before.angle) * share) * PACE + i;
  const beat = Math.sin(time);
  const { part, sinceWater } = hopOf(now, i, share);
  const dives = Math.max(0, 1 - sinceWater / DIVE.steps);
  const high = part === null ? -Math.sin(dives * Math.PI) * DIVE.deep : arc(part) * HOP.high;
  const tilt = part === null ? dives * DIVE.tilt : -Math.cos(part * Math.PI) * HOP.tilt;
  body.position.set(
    before.x + (now.x - before.x) * share,
    DEPTH + high,
    before.z + (now.z - before.z) * share,
  );
  body.rotation.set(tilt, now.turn - beat * SWIM.front, Math.sin(time * 0.5) * SWIM.leans);
  body.scale.setScalar(1);
  return beat * SWIM.tail;
}

/** Everything that swims: the slices, and the fish that they become. The tail of a fish beats, so it is a part of its own. */
export function createShoal(model: Model) {
  const [steak, fillet] = [model.mesh('steak').geometry, model.mesh('fillet').geometry];
  const slices = createSlices(Array.from({ length: FISH }, (_, i) => (i % 2 ? steak : fillet)));
  const fish = createCrowd(model.mesh('fish'), FISH);
  const tails = createCrowd(model.mesh('tail'), FISH);
  const body = new Object3D();
  body.rotation.order = 'YXZ';
  const hinge = new Object3D();
  hinge.position.copy(model.parts(['tail']).tail.position);
  const tail = new Matrix4();
  return {
    views: [slices.view, fish.view, tails.view],
    draw(before: Shoal, now: Shoal, steps: number, share: number) {
      fish.clear();
      tails.clear();
      slices.view.visible = now.fish.some(({ isAlive }) => !isAlive);
      slices.curves.forEach((curve, i) => {
        const one = now.fish[i];
        if (!one) return;
        const old = before.fish[i] ?? one;
        if (!one.isAlive) {
          bend(curve, old, one, steps + share + i * 9, share);
          return;
        }
        // The slice has no size any more, a fish is there instead.
        curve.nose.w = 0;
        hinge.rotation.y = move(body, old, one, i, share);
        body.updateMatrix();
        hinge.updateMatrix();
        fish.add(body.matrix);
        tails.add(tail.multiplyMatrices(body.matrix, hinge.matrix));
      });
    },
  };
}
