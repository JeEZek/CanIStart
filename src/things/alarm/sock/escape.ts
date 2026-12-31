import { type Matrix4, Vector3 } from 'three/webgpu';
import { arc, smooth } from '../../../core/curves.ts';
import type { Land } from '../../../core/walk.ts';
import { WAKES } from '../crew/firemen.ts';

/** From its open end to its toe the sock has so many points, and so long is it from one to the next one. */
const POINTS = 9;
const PART = 0.155;
const LAST = POINTS - 1;
/** All of these in seconds after it has slipped off. It flies to the sleeper, turns over on its way, and he wakes up from it. */
export const LANDS = 0.8;
const FLIES = { high: 1.5, turns: 1.25, shrinks: 0.16 };
/** He takes it by its open end, and then he throws it over his shoulder. */
const TAKEN = { from: WAKES.second + 0.56, to: WAKES.second + 0.74 };
export const THROWN = WAKES.second + 1.36;
const AWAY = { seconds: 1.25, x: 6.4, z: 3.4, high: 2.6, turns: 2.25, lies: 0.12 };
/** Around his face, from the pillow over his nose to the other side. */
const DRAPE = { first: -1.25, all: 3.1, radius: 0.36 };
/** It hangs from his forehead like a trunk: ahead and up, seen from the middle of his head. */
const TRUNK = [
  [-0.16, 0.42],
  [0.05, 0.45],
  [0.26, 0.36],
  [0.39, 0.2],
  [0.42, 0.02],
  [0.42, -0.16],
  [0.41, -0.32],
  [0.42, -0.48],
  [0.52, -0.6],
] as const;

type Line = readonly Vector3[];
export const createLine = (): Line => Array.from({ length: POINTS }, () => new Vector3());

function mix(out: Line, to: Line, part: number): void {
  out.forEach((point, i) => {
    point.lerp(to[i] ?? point, part);
  });
}

/** The way of the sock after it has slipped off: through the air, onto the face of the sleeper, into his hand and far away. */
export function createEscape(heightAt: Land['heightAt']) {
  /** Where it has been when it began to fly, first to him and then away from him. */
  const from = createLine();
  const other = createLine();
  const middle = new Vector3();
  const face = new Vector3();
  const ahead = new Vector3();
  const left = new Vector3();
  const goal = new Vector3();
  let part = 0;

  /** Over his face, wherever he turns it. After it has landed its ends flap. */
  function drape(out: Line, since: number): void {
    const flaps = 0.55 * Math.exp(-7 * since) * Math.cos(26 * since);
    out.forEach((point, i) => {
      const angle = (DRAPE.first + (DRAPE.all * i) / LAST) * (1 - flaps);
      const far = DRAPE.radius + 0.02 * Math.abs(flaps);
      point.set(0, Math.cos(angle) * far, Math.sin(angle) * far).add(face);
    });
  }

  function hangLikeATrunk(out: Line, age: number): void {
    const sways = 0.21 * Math.sin(age * 13) * Math.exp(-1.5 * age);
    out.forEach((point, i) => {
      const [far, up] = TRUNK[i] ?? TRUNK[0];
      const loose = Math.max(0, i - 3) / LAST;
      point.copy(face).addScaledVector(ahead, far + sways * loose);
      point.addScaledVector(left, 0.05 * loose * Math.sin(age * 9)).y += up;
    });
  }

  function hangFrom(out: Line, { x, y, z }: Vector3, age: number): void {
    out.forEach((point, i) => {
      const sways = 0.12 * Math.sin(age * 8 - i * 0.35) * (i / LAST);
      point.set(x + sways, y + 0.06 - i * 0.1, z + 0.06 + 0.014 * i);
    });
  }

  /** It turns over in the air around its middle, and it waves. */
  function turnOver(out: Line, angle: number, long: number, wave: number): void {
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    out.forEach((point, i) => {
      const along = (i - LAST / 2) * long;
      const aside = wave * Math.sin(i * 1.3 + angle * 2);
      point.set(cos * along - sin * aside, sin * along + cos * aside, 0).add(middle);
    });
  }

  function flyToHim(out: Line, since: number): void {
    const way = since / LANDS;
    const first = from[0] ?? face;
    const toe = from[LAST] ?? face;
    const shrinks = smooth(since / FLIES.shrinks);
    const long = first.distanceTo(toe) / LAST;
    const angle = Math.atan2(toe.y - first.y, toe.x - first.x);
    goal.copy(face).y += DRAPE.radius;
    middle.lerpVectors(first, toe, 0.5).lerp(goal, way).y += FLIES.high * arc(way);
    const turned = angle - way * FLIES.turns * Math.PI * 2;
    turnOver(out, turned, long + (PART - long) * shrinks, 0.09 * shrinks);
    // At the end it already lays itself around his face.
    drape(other, 0);
    mix(out, other, smooth((way - 0.8) / 0.2));
  }

  function lieOnHim(out: Line, since: number, hand: Vector3): void {
    const age = since - WAKES.second;
    drape(out, since - LANDS);
    hangLikeATrunk(other, Math.max(0, age));
    mix(out, other, smooth(age / 0.24));
    hangFrom(other, hand, age);
    mix(out, other, smooth((since - TAKEN.from) / (TAKEN.to - TAKEN.from)));
  }

  function flyAway(out: Line, since: number): void {
    const way = Math.min(1, since / AWAY.seconds);
    const { x, y, z } = from[0] ?? face;
    const lies = heightAt(x + AWAY.x, z + AWAY.z) + AWAY.lies;
    middle.set(x, y, z).lerp(goal.set(x + AWAY.x, lies, z + AWAY.z), way);
    middle.y += AWAY.high * arc(way);
    turnOver(out, -Math.PI / 2 - way * AWAY.turns * Math.PI * 2, PART, 0.06);
    const flies = smooth(since / 0.14);
    out.forEach((point, i) => {
      point.y = Math.max(lies, point.y);
      point.lerp(from[i] ?? point, 1 - flies);
    });
  }

  return {
    /** `since` counts the seconds since it has slipped off. `head` and `hand` are his, and `out` still has the last picture. */
    draw(out: Line, since: number, head: Matrix4, hand: Vector3): void {
      const now = since < LANDS ? 1 : since < THROWN ? 2 : 3;
      if (now !== part) mix(from, out, 1);
      part = now;
      face.set(0, 0.24, 0).applyMatrix4(head);
      ahead.set(0, 0, 1).transformDirection(head);
      left.set(1, 0, 0).transformDirection(head);
      if (now === 1) flyToHim(out, since);
      else if (now === 2) lieOnHim(out, since, hand);
      else flyAway(out, since - THROWN);
    },
  };
}
