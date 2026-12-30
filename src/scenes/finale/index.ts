import { Group, type Object3D } from 'three/webgpu';
import { createTower } from '../../world/tower.ts';
import { isFinale, type Story } from '../story.ts';

/** What one only sees in the end: the tower of the robot. */
export function createFinale() {
  const tower = createTower();
  return {
    view: new Group().add(tower),
    /** `robot` is where the robot stands. */
    draw(story: Story, robot: Object3D): void {
      tower.visible = isFinale(story) && robot.visible;
      tower.position.copy(robot.position);
    },
  };
}
