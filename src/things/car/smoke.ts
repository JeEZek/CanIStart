import { type InstancedMesh, Object3D, Vector3 } from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';
import { AROUND_THE_RING, takeOut } from './takeOut.ts';

const TUFTS = 16;
/** It comes out small, is largest after a part of its life and flies away to the right in the evening wind. */
const LIVES = { seconds: 1.3, rises: 0.7, wind: 0.8, small: 0.25, large: 1.3, largestAt: 0.5 };
/** All of them are the same little cloud, turned a little. In radians. */
const TURNS = 0.6;
const LONG_AGO = -100;

interface Smoke {
  readonly view: InstancedMesh;
  /** A new tuft comes out here. */
  puff(from: Vector3, now: number): void;
  draw(now: number): void;
}

/** The motor runs: tufts of cotton come out of the exhaust pipe. */
export function createSmoke(model: Model): Smoke {
  const crowd = takeOut(model, 'puff', TUFTS, AROUND_THE_RING);
  crowd.view.castShadow = false;
  const tufts = Array.from({ length: TUFTS }, () => ({ from: new Vector3(), at: LONG_AGO }));
  const tuft = new Object3D();
  let next = 0;
  return {
    view: crowd.view,
    puff(from, now) {
      const oldest = tufts[next++ % TUFTS];
      if (!oldest) return;
      oldest.from.copy(from);
      oldest.at = now;
    },
    draw(now) {
      crowd.clear();
      tufts.forEach(({ from, at }, i) => {
        const part = (now - at) / LIVES.seconds;
        if (part >= 1) return;
        const { rises, wind, small, large, largestAt } = LIVES;
        const size = part < largestAt ? smooth(part / largestAt) : 1;
        const rest = 1 - smooth((part - largestAt) / (1 - largestAt));
        tuft.position.set(from.x + part * wind, from.y + part * rises, from.z);
        tuft.rotation.set(0, Math.sin(i * 5) * TURNS, part * TURNS);
        tuft.scale.setScalar((small + (large - small) * size) * rest);
        tuft.updateMatrix();
        crowd.add(tuft.matrix);
      });
    },
  };
}
