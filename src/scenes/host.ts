import type { Group } from 'three/webgpu';
import { landAt } from '../world/growth.ts';
import { FLOOR, heightAt, ROBOT } from '../world/map.ts';
import { createRobot } from '../world/robot.ts';
import { isFree, type Story } from './story.ts';

interface Host {
  readonly view: Group;
  draw(story: Story, now: number, grown: number): void;
}

/** The robot in the story: he asks, builds and goes away. */
export function createHost(): Host {
  const robot = createRobot();
  const ground = heightAt(ROBOT.x, ROBOT.z);

  return {
    view: robot.view,
    draw(story, now, grown) {
      // The land under his feet has grown so far.
      robot.view.position.set(ROBOT.x, FLOOR + (ground - FLOOR) * landAt(grown, 0), ROBOT.z);
      robot.view.visible = !isFree(story);
      robot.draw(now, story.chapter === 'builds' ? 1 : 0);
    },
  };
}
