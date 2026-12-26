import { type PerspectiveCamera, Vector3 } from 'three/webgpu';
import { smooth } from '../core/curves.ts';
import type { Walker } from '../core/walk.ts';

/** Where the camera stands and what it looks at. */
export interface Shot {
  readonly eye: Vector3;
  readonly target: Vector3;
}

export const shot = (
  eye: readonly [number, number, number],
  target: readonly [number, number, number],
): Shot => ({
  eye: new Vector3(...eye),
  target: new Vector3(...target),
});

/** A shot between two others, `part` from 0 to 1. It starts and ends softly. */
export function between(from: Shot, to: Shot, part: number, out: Shot): Shot {
  out.eye.lerpVectors(from.eye, to.eye, smooth(part));
  out.target.lerpVectors(from.target, to.target, smooth(part));
  return out;
}

const LEAD_SECONDS = 0.45;
/** Towards the camera one sees less far, so it hurries further ahead. */
const LEAD_TOWARDS = 0.75;

/**
 * The camera never turns. It goes along with the person and a little ahead, so that he sees where he runs.
 * `lead` from 0 to 1 says how much of this hurry it may have.
 */
export function follow({ eye, target }: Shot, person: Walker, lead: number, out: Shot): Shot {
  const ahead = person.speedZ > 0 ? LEAD_TOWARDS : LEAD_SECONDS;
  const x = person.x + person.speedX * LEAD_SECONDS * lead;
  const z = person.z + person.speedZ * ahead * lead;
  const y = person.y * 0.6;
  out.eye.set(eye.x + x, eye.y + y, eye.z + z);
  out.target.set(target.x + x, target.y + y, target.z + z);
  return out;
}

interface CameraMan {
  /** Where the camera is after the last step. */
  readonly eye: Vector3;
  /** Moves the camera towards the shot. `haste` from 0 to 1 says which part of the way it goes in this step. */
  step(to: Shot, haste: number): void;
  /** Stands at the shot at once. */
  cut(to: Shot): void;
  draw(share: number): void;
}

/** Leads the camera softly, so that it only jumps when it is told to. */
export function createCameraMan(camera: PerspectiveCamera, first: Shot): CameraMan {
  const now = { eye: first.eye.clone(), target: first.target.clone() };
  const before = { eye: first.eye.clone(), target: first.target.clone() };
  const look = new Vector3();
  return {
    eye: now.eye,
    step(to, haste) {
      before.eye.copy(now.eye);
      before.target.copy(now.target);
      now.eye.lerp(to.eye, haste);
      now.target.lerp(to.target, haste);
    },
    cut(to) {
      for (const { eye, target } of [before, now]) {
        eye.copy(to.eye);
        target.copy(to.target);
      }
    },
    draw(share) {
      camera.position.lerpVectors(before.eye, now.eye, share);
      camera.lookAt(look.lerpVectors(before.target, now.target, share));
    },
  };
}
