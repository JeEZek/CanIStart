import { type Group, Vector3 } from 'three/webgpu';
import { arc, smooth } from '../core/curves.ts';
import type { Walker } from '../core/walk.ts';
import type { Models } from '../shared/model.ts';
import { pop } from '../shared/pop.ts';
import { createDoubter } from '../world/extras/doubter.ts';
import { landAt } from '../world/growth.ts';
import { FLOOR, HALF, heightAt, type Point, ROBOT, WALL_TOP } from '../world/map.ts';
import type { Figure } from '../world/models/figure.ts';
import { createRobot } from '../world/robot.ts';
import { isFree, type Story, secondsOf } from './story.ts';

/** He stands on the right of the visitor and a step behind him, or before him if there is a wall. */
const BESIDE = [
  { x: 1.4, z: -0.7 },
  { x: 1.4, z: 0.7 },
] as const;
const POPS_SECONDS = 0.6;
const TURNS_SECONDS = 0.7;
/** One leap from the front edge of the world to somebody who has run away. */
const LEAP = { seconds: 0.7, high: 1.8 };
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
  /** He is still here after the building, but nobody can ask him any more. */
  readonly isLeaving: boolean;
  step(story: Story, walker: Walker): void;
  draw(story: Story, now: number, share: number, grown: number, eye: Vector3): void;
}

/**
 * The robot in the story: he asks, turns around, builds and goes away. He leaps after somebody who leaves the world,
 * and at the end he comes back with a parrot on his helmet.
 */
export function createHost(figure: Figure, models: Models): Host {
  const robot = createRobot(figure);
  const doubter = createDoubter(models);
  robot.wear(doubter.view);
  let beside: Point = ROBOT;
  let isLeaving = false;
  const place = new Vector3();
  const edge = new Vector3();
  const isBack = ({ chapter }: Story) => chapter === 'returns' || chapter === 'boasts';
  const isAtEdge = ({ chapter }: Story) => chapter === 'asks again' || chapter === 'throws back';
  /** He has run away to build more. */
  const isAway = (story: Story) => isFree(story) || story.chapter === 'helps';

  /** Where he stands now. The land under his feet has grown so far. */
  function placeAt(story: Story, grown: number): Vector3 {
    const { x, z } = isBack(story) || isAtEdge(story) ? beside : ROBOT;
    place.set(x, FLOOR + (heightAt(x, z) - FLOOR) * landAt(grown, 0), z);
    if (story.chapter !== 'asks again') return place;
    const part = Math.min(1, secondsOf(story) / LEAP.seconds);
    edge.set(Math.min(HALF, Math.max(-HALF, x)), heightAt(0, HALF), HALF);
    place.lerpVectors(edge, place, part).y += LEAP.high * arc(part);
    return place;
  }

  function turnAt(story: Story): number {
    if (story.chapter === 'turns') return smooth(secondsOf(story) / TURNS_SECONDS);
    return isBack(story) || isAtEdge(story) || story.chapter === 'asks' ? 0 : 1;
  }

  function sizeAt(story: Story): number {
    const popped = pop(secondsOf(story) / POPS_SECONDS);
    if (story.chapter === 'shows') return Math.max(0, 1 - popped);
    return story.chapter === 'returns' || story.chapter === 'asks again' ? popped : 1;
  }

  return {
    view: robot.view,
    get isLeaving() {
      return isLeaving;
    },
    step(story, visitor) {
      // He stays where he is when he throws the visitor back.
      if (story.chapter !== 'throws back') beside = besideOf(visitor);
      doubter.step(isBack(story));
    },
    draw(story, now, share, grown, eye) {
      const size = sizeAt(story);
      isLeaving = story.chapter === 'shows' && size > 0;
      robot.view.position.copy(placeAt(story, grown));
      robot.view.visible = !isAway(story) && size > 0 && robot.view.position.distanceTo(eye) < TINY;
      robot.view.scale.setScalar(size);
      robot.view.rotation.y = Math.PI * turnAt(story);
      const isHappy =
        isBack(story) || story.chapter === 'builds' || story.chapter === 'throws back';
      robot.draw(now, isHappy ? 1 : 0);
      doubter.draw(share);
    },
  };
}
