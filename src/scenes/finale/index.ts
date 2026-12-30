import { Group, type Object3D, type PerspectiveCamera } from 'three/webgpu';
import { createPlane, type Sheet } from '../../world/plane.ts';
import { createTower } from '../../world/tower.ts';
import { calledPart, isFinale, type Story } from '../story.ts';

/**
 * What one only sees in the end: the tower of the robot and the last note. `noteSize` says how large the note will be
 * on the page. If it is calm it does not fly.
 */
export function createFinale(noteSize: () => Sheet, isCalm: boolean) {
  const tower = createTower();
  const plane = createPlane();
  let sheet: Sheet | null = null;
  return {
    view: new Group().add(tower, plane.view),
    /** After the camera has found its place. `robot` is where the robot stands. */
    draw(
      story: Story,
      share: number,
      now: number,
      robot: Object3D,
      camera: PerspectiveCamera,
    ): void {
      tower.visible = isFinale(story) && robot.visible;
      tower.position.copy(robot.position);
      const part = isCalm ? 0 : calledPart(story, share);
      plane.view.visible = part > 0;
      sheet = part > 0 ? (sheet ?? noteSize()) : null;
      if (sheet) plane.draw(part, camera, sheet, now);
    },
  };
}
