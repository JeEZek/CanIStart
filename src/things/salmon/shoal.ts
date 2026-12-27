import { Matrix4, Object3D } from 'three/webgpu';
import { arc } from '../../core/curves.ts';
import { createCrowd } from '../../shared/many.ts';
import type { Model } from '../../shared/model.ts';
import type { Fish } from './fish.ts';
import { hopOf } from './hop.ts';
import { bodyAt, LEAP_STEPS, type Leap } from './leap.ts';
import { FISH, type Shoal } from './logic.ts';

const HOP = { high: 1, tilt: 0.85 };
/** So high the middle of a fish swims, and so high a piece of salmon floats. */
const DEPTH = { fish: 0.07, piece: 0 };
/** The front of a fish turns a little to one side while its tail beats to the other one. In radians. */
const SWIM = { front: 0.18, tail: 0.46, leans: 0.14 };
/** How quickly it beats, for every radian on its circle. A piece only rocks on the waves. */
const PACE = { fish: 26, piece: 52 };

/** It is largest in the middle of its flight, where the piece becomes a fish. */
const sizeIn = ({ age }: Leap, share: number): number =>
  1 + 0.5 * Math.sin(((age + share) / LEAP_STEPS) * Math.PI) ** 4;

/** Puts the body where this fish is, and says how far its tail beats to the side. */
function move(body: Object3D, before: Fish, now: Fish, i: number, share: number): number {
  if (now.leap) {
    const { middle, way, tilt } = bodyAt(now.leap, share);
    body.position.copy(middle);
    body.rotation.set(-tilt, way, 0);
    body.scale.setScalar(sizeIn(now.leap, share));
    return Math.sin((now.leap.age + share) * 0.45) * SWIM.tail;
  }
  const time = (before.angle + (now.angle - before.angle) * share) * PACE.fish + i;
  const beat = now.isAlive ? Math.sin(time) : 0;
  const x = before.x + (now.x - before.x) * share;
  const z = before.z + (now.z - before.z) * share;
  body.scale.setScalar(1);
  if (!now.isAlive) {
    const rocks = now.angle * PACE.piece + i;
    body.position.set(x, DEPTH.piece + Math.sin(rocks * 0.6) * 0.04, z);
    body.rotation.set(Math.sin(rocks * 0.8) * 0.1, now.turn, Math.sin(rocks) * 0.12);
    return 0;
  }
  const { part } = hopOf(now, i, share);
  const high = part === null ? 0 : arc(part) * HOP.high;
  const tilt = part === null ? 0 : -Math.cos(part * Math.PI) * HOP.tilt;
  body.position.set(x, DEPTH.fish + high, z);
  body.rotation.set(tilt, now.turn - beat * SWIM.front, Math.sin(time * 0.5) * SWIM.leans);
  return beat * SWIM.tail;
}

/** Everything that swims: steaks and fillets, and the fish that they become. The tail of a fish beats, so it is a part of its own. */
export function createShoal(model: Model) {
  const crowd = (name: string) => createCrowd(model.mesh(name), FISH);
  const [fish, tails, steaks, fillets] = [
    crowd('fish'),
    crowd('tail'),
    crowd('steak'),
    crowd('fillet'),
  ];
  const all = [fish, tails, steaks, fillets];
  const body = new Object3D();
  body.rotation.order = 'YXZ';
  const hinge = new Object3D();
  hinge.position.copy(model.parts(['tail']).tail.position);
  const tail = new Matrix4();
  return {
    views: all.map(({ view }) => view),
    draw(before: Shoal, now: Shoal, share: number) {
      for (const one of all) one.clear();
      now.fish.forEach((one, i) => {
        hinge.rotation.y = move(body, before.fish[i] ?? one, one, i, share);
        body.updateMatrix();
        if (!one.isAlive) {
          (i % 2 ? steaks : fillets).add(body.matrix);
          return;
        }
        hinge.updateMatrix();
        fish.add(body.matrix);
        tails.add(tail.multiplyMatrices(body.matrix, hinge.matrix));
      });
    },
  };
}
