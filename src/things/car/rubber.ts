import { type InstancedMesh, Object3D } from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';
import { ROUND } from './rolling.ts';
import { takeOut } from './takeOut.ts';
import { AXLES, SIDES } from './wheels.ts';

/** From every wheel fly two pieces, one to the left and one to the right. */
const WAYS = [-1, 1] as const;
const CORNER = 0.36;
const FLIES = { up: 2.6, along: 0.9, aside: 1.3, gravity: 13, spin: 11 };
/** It jumps up once more, so much lower. */
const BOUNCE = 0.42;
/** On its way it becomes a little larger, so that one sees it. */
const LARGER = 1.25;
const LIES = { high: 0.05, seconds: 5, shrinks: 0.6 };
const LONG_AGO = -100;

/** A number between -1 and 1, always the same one for the same piece. */
const wobble = (i: number, what: number) => Math.sin(i * 12.9 + what * 4.1);

interface Rubber {
  readonly view: InstancedMesh;
  /** Now the corners are ground off, and the car is here. */
  burst(x: number, now: number): void;
  draw(now: number): void;
}

/** The corners of the wheels, small bent pieces of rubber. They fly off, jump once more and lie there for a while. */
export function createRubber(model: Model): Rubber {
  const crowd = takeOut(model, 'chip', ROUND * AXLES.length * SIDES.length * WAYS.length);
  crowd.view.castShadow = false;
  const bursts = Array.from({ length: ROUND }, () => ({ x: 0, at: LONG_AGO }));
  const piece = new Object3D();
  let next = 0;

  /** Where a piece is so many seconds after it has left the corner of this wheel. */
  function fly(i: number, x: number, z: number, way: number, since: number) {
    const up = FLIES.up * (1 + 0.2 * wobble(i, 1));
    const first = (2 * up) / FLIES.gravity;
    const second = first * BOUNCE;
    const isFirst = since < first;
    const time = Math.min(isFirst ? since : since - first, isFirst ? first : second);
    const rise = isFirst ? up : up * BOUNCE;
    const flown = Math.min(since, first + second);
    piece.position.set(
      x + way * (CORNER + flown * FLIES.along * (1 + 0.5 * wobble(i, 2))),
      LIES.high + rise * time - (FLIES.gravity * time * time) / 2,
      z + Math.sign(z) * flown * FLIES.aside * (1 + 0.4 * wobble(i, 3)),
    );
    // In the end it lies flat, so it has turned over whole times.
    const rest = 1 - smooth(flown / (first + second));
    piece.rotation.set(rest * FLIES.spin, i + rest * 4, rest * way * FLIES.spin);
    const gone = smooth((since - LIES.seconds) / LIES.shrinks);
    piece.scale.setScalar(LARGER * (1 - gone));
  }

  return {
    view: crowd.view,
    burst(x, now) {
      const oldest = bursts[next++ % ROUND];
      if (!oldest) return;
      oldest.x = x;
      oldest.at = now;
    },
    draw(now) {
      crowd.clear();
      bursts.forEach(({ x, at }, burst) => {
        const since = now - at;
        if (since > LIES.seconds + LIES.shrinks) return;
        let i = burst * 100;
        for (const axle of AXLES)
          for (const z of SIDES)
            for (const way of WAYS) {
              fly(i++, x + axle, z, way, since);
              piece.updateMatrix();
              crowd.add(piece.matrix);
            }
      });
    },
  };
}
