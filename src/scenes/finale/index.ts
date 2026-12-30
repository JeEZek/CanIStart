import { Group, type Object3D, type PerspectiveCamera } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createPlane, type Sheet } from '../../world/plane.ts';
import { OVER_THE_WALLS } from '../../world/set/index.ts';
import { createTower } from '../../world/tower.ts';
import { SECOND } from '../../world/worlds/copied.ts';
import { createWorlds } from '../../world/worlds/index.ts';
import { calledPart, isEnd, isFinale, type Story, secondsOf } from '../story.ts';

/** As soon as he runs the pictures of the worlds are loaded. If they do not arrive, they are asked for again. In steps. */
const LOADS = { first: 60, every: 1800 };

/**
 * What one only sees in the end: the 99 other worlds, the tower of the robot and the last note. `noteSize` says how
 * large the note will be on the page. If it is calm it does not fly.
 */
export function createFinale(noteSize: () => Sheet, isCalm: boolean) {
  const worlds = createWorlds(isCalm);
  const tower = createTower();
  const plane = createPlane();
  /** So many seconds ago the robot has begun to make 99 more. */
  let more = -1;
  let sheet: Sheet | null = null;
  return {
    view: new Group().add(worlds.view, tower, plane.view),
    step({ chapter, steps }: Story): void {
      // Without them the end goes on too, one only sees the white floor.
      if (chapter === 'runs' && steps % LOADS.every === LOADS.first)
        worlds.load().catch(reportError);
      if (chapter === 'makes more' && more < 0) more = 0;
      if (more >= 0) more += STEP_SECONDS;
    },
    /** After the camera has found its place. `robot` is where the robot stands. */
    draw(
      story: Story,
      share: number,
      now: number,
      robot: Object3D,
      camera: PerspectiveCamera,
    ): void {
      // From the ground nobody sees them, our walls are in the way.
      worlds.view.visible = isEnd(story) && camera.position.y > OVER_THE_WALLS;
      worlds.draw(story.chapter === 'copies' ? secondsOf(story, share) : SECOND + more, camera);
      tower.visible = isFinale(story) && robot.visible;
      tower.position.copy(robot.position);
      const part = isCalm ? 0 : calledPart(story, share);
      plane.view.visible = part > 0;
      sheet = part > 0 ? (sheet ?? noteSize()) : null;
      if (sheet) plane.draw(part, camera, sheet, now);
    },
  };
}
