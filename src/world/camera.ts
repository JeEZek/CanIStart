import { MathUtils, type PerspectiveCamera, Vector3 } from 'three/webgpu';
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

const from = new Vector3();
const to = new Vector3();

/**
 * A long flight between two shots. In every moment it comes nearer by the same part of the way that is left, not by the
 * same number of meters. So it looks equally calm from high above and near the ground.
 */
export function flight(first: Shot, last: Shot, part: number, out: Shot): Shot {
  const eased = smooth(part);
  from.subVectors(first.eye, first.target);
  to.subVectors(last.eye, last.target);
  const [far, near] = [from.length(), to.length()];
  const away = far * (near / far) ** eased;
  out.target.lerpVectors(last.target, first.target, (away - near) / (far - near));
  from.normalize().lerp(to.normalize(), eased).setLength(away);
  out.eye.addVectors(out.target, from);
  return out;
}

/** So high above his feet is the middle of his body. The camera is told from there. */
const MIDDLE = 0.5;
/** It stands so high above the visitor and so far behind him. */
export const STANDS = { high: 4.9, behind: 12.6 };
/** And it looks at a point above his head, a little ahead of him. */
const LOOKS = { high: 1, ahead: 2.2 };
/** The wheel brings it nearer and farther: so many times as far away from him as usual. */
export const AWAY = { near: 0.82, usual: 1, far: 1.45 };

/**
 * Behind somebody and always from the same side, so left stays left wherever he runs. He is a little below the middle
 * of the picture: one sees some of the road behind him, and ahead of him everything up to the sky. All of it is
 * stretched around his middle, so he stays at the same place of the picture however far away the camera is.
 */
export function standBehind(x: number, y: number, z: number, away: number, out: Shot): Shot {
  const middle = y + MIDDLE;
  out.eye.set(x, middle + STANDS.high * away, z + STANDS.behind * away);
  out.target.set(x, middle + LOOKS.high * away, z - LOOKS.ahead * away);
  return out;
}

/** So much lower than the middle of the picture he is, in radians. */
const LOWER =
  Math.atan2(STANDS.high, STANDS.behind) -
  Math.atan2(STANDS.high - LOOKS.high, STANDS.behind + LOOKS.ahead);
/** So far in front of the camera he is, along its look. */
const DEEP = Math.hypot(STANDS.high, STANDS.behind) * Math.cos(LOWER);

/** How high up in the picture he is: 0 is its middle and -1 its lower edge. */
export const seesHimAt = ({ fov }: PerspectiveCamera): number =>
  -Math.tan(LOWER) / Math.tan((fov / 2) * MathUtils.DEG2RAD);

/** How far this camera sees to each side of him, in meters. */
export const seesBeside = ({ fov, aspect }: PerspectiveCamera, away: number): number =>
  Math.tan((fov / 2) * MathUtils.DEG2RAD) * aspect * DEEP * away;

/** The same shot from the place of this person. The camera never turns, it only goes along with him. */
export function follow({ eye, target }: Shot, { x, y, z }: Walker, out: Shot): Shot {
  out.eye.set(eye.x + x, eye.y + y, eye.z + z);
  out.target.set(target.x + x, target.y + y, target.z + z);
  return out;
}

interface CameraMan {
  /** Where the camera is after the last step, and what it looks at. */
  readonly eye: Vector3;
  readonly target: Vector3;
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
    ...now,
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
