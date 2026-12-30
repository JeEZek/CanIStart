import { MathUtils, type PerspectiveCamera, Quaternion, Vector3 } from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import { CARD, createAward } from '../../world/party/award.ts';

/** It rises into the picture, after so many seconds. */
const COMES = { after: 0.35, seconds: 0.6 };
/** Its place in the picture, in parts of its half, how far before the camera it is, and how crooked. */
const BESIDE = { right: -0.585, up: -0.3, away: 3, tilt: 0.055 };
/** On a narrow phone it is above the visitor. */
const ABOVE = { right: 0, up: 0.46, away: 3.6, tilt: 0.04 };
const NARROW = 1.25;
const SIZE = 0.76;
/** At most it fills so much of the width, and its left edge always stays in the picture. */
const FILLS = 0.875;
const EDGE = 0.97;
/** So far below its place it is out of the picture. */
const HIDDEN = 1.6;
const SWAYS = { pace: 2.1, far: 0.05, aside: 0.4 };

const UP = new Vector3(0, 1, 0);
const TO_US = new Vector3(0, 0, 1);

/** The card that he gets when he has checked everything. If it is calm, it does not move. */
export function createCard(isCalm: boolean) {
  const { view, write, draw } = createAward();
  const turn = new Quaternion();
  view.visible = false;
  return {
    view,
    write,
    /** In front of the camera, `since` seconds after the last repair. `sunk` from 0 to 1 takes it out of the picture again. */
    show(now: number, since: number, camera: PerspectiveCamera, sunk: number): void {
      const come = smooth((since - COMES.after) / COMES.seconds);
      view.visible = come > 0 && sunk < 1;
      if (!view.visible) return;
      const { right, up, away, tilt } = camera.aspect < NARROW ? ABOVE : BESIDE;
      const high = Math.tan((camera.fov / 2) * MathUtils.DEG2RAD) * away;
      const wide = high * camera.aspect;
      const size = Math.min(SIZE, (2 * wide * FILLS) / CARD.wide);
      const low = isCalm ? 0 : (1 - come + sunk) * HIDDEN;
      const sway = isCalm ? 0 : Math.sin(now * SWAYS.pace) * SWAYS.far;
      view.position
        .set(Math.max(right * wide, (size * CARD.wide) / 2 - wide * EDGE), (up - low) * high, -away)
        .applyMatrix4(camera.matrixWorld);
      view.quaternion
        .copy(camera.quaternion)
        .multiply(turn.setFromAxisAngle(UP, sway))
        .multiply(turn.setFromAxisAngle(TO_US, tilt + sway * SWAYS.aside));
      view.scale.setScalar(size);
      draw(isCalm ? 0 : now);
    },
  };
}
