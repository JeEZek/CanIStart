import { Matrix4, type Mesh, Object3D } from 'three/webgpu';
import { createCrowd } from '../../shared/many.ts';
import type { Model } from '../../shared/model.ts';
import { mix, steer } from './numbers.ts';
import { createSlices } from './slices.ts';
import { type Lake, start } from './state.ts';
import type { Swimmer } from './swimmer.ts';

/** So high the middle of a fish swims, a slice lies a little lower. */
const DEPTH = 0.05;
/** The front of a fish turns a little to one side while its tail beats to the other one. In radians. */
const BEATS = { pace: 5.2, front: 0.2, tail: 0.55, leans: 0.12 };
/** A slice bends a little, like a cloth in the wind, and more in the air. */
const BENDS = { water: { far: 0.018, haste: 0.105 }, air: { far: 0.06, haste: 0.67 } };

interface Shoal {
  readonly views: readonly Mesh[];
  draw(before: Lake, now: Lake, share: number): void;
}

/** Everything that swims: the slices, and the fish that they become. The tail of a fish beats, so it is a part of its own. */
export function createShoal(model: Model): Shoal {
  const [steak, fillet] = [model.mesh('steak').geometry, model.mesh('fillet').geometry];
  const slices = createSlices(start.fish.map((_, i) => (i % 2 ? steak : fillet)));
  const fish = createCrowd(model.mesh('fish'), start.fish.length);
  const tails = createCrowd(model.mesh('tail'), start.fish.length);
  const body = new Object3D();
  body.rotation.order = 'YXZ';
  const hinge = new Object3D();
  hinge.position.copy(model.parts(['tail']).tail.position);
  const tail = new Matrix4();

  /** Puts the body where this one is between two steps of the game. */
  function place(before: Swimmer, now: Swimmer, share: number): void {
    body.position.set(
      mix(before.x, now.x, share),
      mix(before.y, now.y, share),
      mix(before.z, now.z, share),
    );
    body.rotation.set(
      -steer(before.tilt, now.tilt, share),
      steer(before.way, now.way, share),
      steer(before.roll, now.roll, share),
    );
  }

  function swim(swum: number): void {
    const time = swum * BEATS.pace;
    const beat = Math.sin(time);
    body.position.y += DEPTH;
    body.rotation.y -= beat * BEATS.front;
    body.rotation.z += Math.sin(time * 0.5) * BEATS.leans;
    hinge.rotation.y = beat * BEATS.tail;
    body.updateMatrix();
    hinge.updateMatrix();
    fish.add(body.matrix);
    tails.add(tail.multiplyMatrices(body.matrix, hinge.matrix));
  }

  return {
    views: [slices.view, fish.view, tails.view],
    draw(before, now, share) {
      fish.clear();
      tails.clear();
      slices.view.visible = now.fish.some(({ isAlive }) => !isAlive);
      slices.places.forEach(({ at, turn }, i) => {
        const one = now.fish[i];
        if (!one) return;
        const old = before.fish[i] ?? one;
        place(old, one, share);
        if (one.isAlive) {
          // A fish is there instead of the slice. From far away nobody sees it, that saves two draw calls.
          turn.set(0, 0, 0, 0);
          if (!now.isSmall) swim(mix(old.swum, one.swum, share));
          return;
        }
        const { far, haste } = one.flight ? BENDS.air : BENDS.water;
        const { x, y, z } = body.position;
        at.set(x, y, z, Math.sin((now.steps + share) * haste + i) * far);
        turn.copy(body.quaternion);
      });
    },
  };
}
