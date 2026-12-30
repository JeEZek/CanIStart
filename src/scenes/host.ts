import { type Group, Vector3 } from 'three/webgpu';
import { arc, smooth } from '../core/curves.ts';
import type { Walker } from '../core/walk.ts';
import type { Models } from '../shared/model.ts';
import { pop } from '../shared/pop.ts';
import { clock, RUNS_AT, SPANS } from '../world/building/clock.ts';
import { pulledAt } from '../world/building/pull.ts';
import { createDoubter } from '../world/extras/doubter.ts';
import { FLOOR, HALF, heightAt, type Point, ROBOT, WALL_TOP } from '../world/map.ts';
import type { Figure } from '../world/models/figure.ts';
import { createRobot } from '../world/robot.ts';
import { ABOVE } from './finale/crane.ts';
import { isFilm, isFinale, isFree, isOpening, type Story, secondsOf } from './story.ts';

/** He stands on the right of the visitor and a step behind him, or before him if there is a wall. */
const BESIDE = [
  { x: 1.4, z: -0.7 },
  { x: 1.4, z: 0.7 },
] as const;
const POPS_SECONDS = 0.6;
/** The ground comes up under his feet a little later than elsewhere. */
const LIFTS = { from: SPANS.ground[0] + 0.1, long: 0.4 };
/** From high above nobody would see him, so he grows while the camera rises. Before it comes down to the visitor he goes away. */
const GROWS = { from: 0.85, long: 1.2, more: 3.5 };
const GOES = { from: RUNS_AT - 2.4, long: 0.5 };
/** One leap from the front edge of the world to somebody who has run away. */
const LEAP = { seconds: 0.7, high: 1.8 };
/** In the end he stands high up on a tower of boxes, right before the camera. He comes up quickly. */
const TOWER = { right: 1.35, below: 2.77, before: 3.37 };
const RISES = { seconds: 0.55, from: 4 };
/** When he has got his answer he goes down again, he has a lot to do. */
const SINKS = { after: 0.75, pull: 9 };
/** From farther away nobody sees a person or a robot. */
export const TINY = 60;

/** Where the robot stands when he is with the visitor. */
export function besideOf({ x, z }: Point): Point {
  const [behind, before] = BESIDE.map((step) => ({ x: x + step.x, z: z + step.z }));
  const isFree = behind && heightAt(behind.x, behind.z) < WALL_TOP;
  return (isFree ? behind : before) ?? ROBOT;
}

interface Host {
  readonly view: Group;
  step(story: Story, walker: Walker): void;
  draw(story: Story, now: number, share: number, eye: Vector3): void;
}

/**
 * The robot in the story: he asks, builds and goes away. He leaps after somebody who leaves the world, and at the end
 * he comes back with a parrot on his helmet. If it is calm he is up there at once.
 */
export function createHost(figure: Figure, models: Models, isCalm: boolean): Host {
  const robot = createRobot(figure);
  const doubter = createDoubter(models);
  robot.wear(doubter.view);
  let beside: Point = ROBOT;
  const place = new Vector3();
  const edge = new Vector3();
  /** He has run away to build more. */
  const isAway = (story: Story) =>
    isFree(story) || story.chapter === 'helps' || story.chapter === 'copies';

  function placeOnTower(story: Story): Vector3 {
    const seconds = secondsOf(story);
    const comes = story.chapter === 'returns' && !isCalm ? pop(seconds / RISES.seconds) : 1;
    const goes = story.chapter === 'makes more' && !isCalm ? Math.max(0, seconds - SINKS.after) : 0;
    const low = RISES.from * (1 - comes) + SINKS.pull * goes ** 2;
    return place.set(TOWER.right, -TOWER.below - low, -TOWER.before).add(ABOVE.eye);
  }

  /** Where he stands now. When the arrow pulls at the ground, he goes up with it. */
  function placeAt(story: Story): Vector3 {
    if (isFinale(story)) return placeOnTower(story);
    const { x, z } = isOpening(story) ? ROBOT : beside;
    const lifted = smooth((clock.value - LIFTS.from) / LIFTS.long);
    place.set(x, FLOOR + (heightAt(x, z) - FLOOR) * lifted, z);
    if (isOpening(story)) place.y += Math.max(0, pulledAt(ROBOT));
    if (story.chapter !== 'asks again') return place;
    const part = Math.min(1, secondsOf(story) / LEAP.seconds);
    edge.set(Math.min(HALF, Math.max(-HALF, x)), heightAt(0, HALF), HALF);
    place.lerpVectors(edge, place, part).y += LEAP.high * arc(part);
    return place;
  }

  function sizeAt(story: Story): number {
    if (isOpening(story)) {
      const grown = 1 + GROWS.more * smooth((clock.value - GROWS.from) / GROWS.long);
      return grown * (1 - smooth((clock.value - GOES.from) / GOES.long));
    }
    return story.chapter === 'asks again' ? pop(secondsOf(story) / POPS_SECONDS) : 1;
  }

  return {
    view: robot.view,
    step(story, visitor) {
      // He stays where he is when he throws the visitor back.
      if (story.chapter !== 'throws back') beside = besideOf(visitor);
      doubter.step(isFinale(story));
    },
    draw(story, now, share, eye) {
      const size = sizeAt(story);
      robot.view.position.copy(placeAt(story));
      const isNear = isOpening(story) || robot.view.position.distanceTo(eye) < TINY;
      robot.view.visible = !isAway(story) && size > 0 && isNear;
      robot.view.scale.setScalar(size);
      const isHappy = isFinale(story) || isFilm(story) || story.chapter === 'throws back';
      robot.draw(now, isHappy ? 1 : 0);
      doubter.draw(share);
    },
  };
}
