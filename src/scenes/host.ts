import type { Group, Vector3 } from 'three/webgpu';
import { smooth } from '../core/curves.ts';
import { pop } from '../shared/pop.ts';
import { landAt } from '../world/growth.ts';
import { FLOOR, heightAt, ROBOT } from '../world/map.ts';
import { createRobot } from '../world/robot.ts';
import { isFree, type Story, secondsOf } from './story.ts';

const POPS_SECONDS = 0.6;
const TURNS_SECONDS = 0.7;
/** From farther away nobody sees a person or a robot. */
export const TINY = 60;

interface Host {
  readonly view: Group;
  /** He is still here after the building, but nobody can ask him any more. */
  readonly isLeaving: boolean;
  draw(story: Story, now: number, grown: number, eye: Vector3): void;
}

/** The robot in the story: he asks, turns around, builds and goes away. */
export function createHost(): Host {
  const robot = createRobot();
  let isLeaving = false;
  const ground = heightAt(ROBOT.x, ROBOT.z);

  function turnAt(story: Story): number {
    if (story.chapter === 'turns') return smooth(secondsOf(story) / TURNS_SECONDS);
    return story.chapter === 'asks' ? 0 : 1;
  }

  function sizeAt(story: Story): number {
    return story.chapter === 'shows' ? Math.max(0, 1 - pop(secondsOf(story) / POPS_SECONDS)) : 1;
  }

  return {
    view: robot.view,
    get isLeaving() {
      return isLeaving;
    },
    draw(story, now, grown, eye) {
      const size = sizeAt(story);
      isLeaving = story.chapter === 'shows' && size > 0;
      // The land under his feet has grown so far.
      robot.view.position.set(ROBOT.x, FLOOR + (ground - FLOOR) * landAt(grown, 0), ROBOT.z);
      robot.view.visible = !isFree(story) && size > 0 && robot.view.position.distanceTo(eye) < TINY;
      robot.view.scale.setScalar(size);
      robot.view.rotation.y = Math.PI * turnAt(story);
      robot.draw(now, story.chapter === 'builds' ? 1 : 0);
    },
  };
}
