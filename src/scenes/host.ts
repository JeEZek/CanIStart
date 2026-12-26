import type { Group } from 'three/webgpu';
import { heightAt, ROBOT } from '../world/map.ts';
import { createRobot } from '../world/robot.ts';
import { isFree, type Story } from './story.ts';

interface Host {
  readonly view: Group;
  draw(story: Story, now: number): void;
}

/** The robot in the story: he asks and goes away. */
export function createHost(): Host {
  const robot = createRobot();
  robot.view.position.set(ROBOT.x, heightAt(ROBOT.x, ROBOT.z), ROBOT.z);

  return {
    view: robot.view,
    draw(story, now) {
      robot.view.visible = !isFree(story);
      robot.draw(now);
    },
  };
}
