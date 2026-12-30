import { Object3D, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import { NO_WISH } from '../../core/input.ts';
import { createCord } from './cord.ts';
import { FRONT, PEDESTAL_HIGH, RIM, seenFromHim } from './places.ts';
import { enter } from './player.ts';
import { LIES, LONG, SHOULDER } from './reach.ts';
import { DONE, leanAt } from './wayDown.ts';

/** The rope on a board that somebody pulls over. */
function setUp() {
  const card = new Object3D();
  const turn = (lean: number) => {
    card.position.set(0, PEDESTAL_HIGH, FRONT);
    card.rotation.x = -lean;
    card.updateMatrix();
  };
  turn(0);
  const cord = createCord(card);
  const player = enter(0.4, 5);
  const play = () => {
    const { lean, fallen } = player.card;
    turn(fallen > 0 ? leanAt(lean.at, fallen) : lean.at);
    cord.step(player.card);
    cord.draw(1, player.card);
    return false;
  };
  play();
  return {
    player,
    /** Pulls until this is true, and moves the rope with every step. */
    pull: (isEnough: () => boolean) => player.pull(() => play() || isEnough()),
    wait(steps: number): void {
      for (let i = 0; i < steps; i++) {
        player.play(NO_WISH);
        play();
      }
    },
    shoulder: () =>
      new Vector3(SHOULDER.across, SHOULDER.up, SHOULDER.before).applyMatrix4(card.matrix),
    /** All corners of the rope, seen from the middle of the pedestal. */
    corners(): Vector3[] {
      const place = cord.view.geometry.getAttribute('position');
      return Array.from({ length: place.count }, (_, i) =>
        new Vector3().fromBufferAttribute(place, i),
      );
    },
  };
}

const nearest = (corners: readonly Vector3[], to: Vector3): number =>
  Math.min(...corners.map((corner) => corner.distanceTo(to)));

function onStage({ x, y, z }: Vector3 | typeof LIES): Vector3 {
  const { across, before } = seenFromHim({ x, z });
  return new Vector3(across, y, before);
}

test('it hangs over the shoulder of the board, and its end lies on the stones', () => {
  const rope = setUp();
  rope.wait(120);
  const corners = rope.corners();
  expect(nearest(corners, rope.shoulder())).toBeLessThan(0.1);
  expect(nearest(corners, onStage(LIES))).toBeLessThan(0.1);
  // Only its thick knot sinks a little into the ground.
  expect(Math.min(...corners.map(({ y }) => y))).toBeGreaterThan(-0.08);
  // It goes over the rim of the pedestal and not through it.
  for (const { x, y, z } of corners)
    if (Math.abs(x) < 1.2 && y < PEDESTAL_HIGH - 0.1) expect(z).toBeGreaterThan(RIM - 0.1);
});

test('its end is in the hands of whoever pulls, and then it is straight and not longer', () => {
  const rope = setUp();
  rope.pull(() => rope.player.card.lean.at < -0.2);
  const { end } = rope.player.card.haul;
  const hands = onStage(end);
  const shoulder = rope.shoulder();
  expect(nearest(rope.corners(), hands)).toBeLessThan(0.1);
  expect(nearest(rope.corners(), shoulder.clone().lerp(hands, 0.5))).toBeLessThan(0.1);
  expect(shoulder.distanceTo(hands)).toBeLessThan(LONG * 1.05);
});

test('when all is over it lies on the ground and does not move any more', () => {
  const rope = setUp();
  rope.pull(() => rope.player.card.fallen > 0);
  rope.wait(DONE + 300);
  const before = rope.corners();
  rope.wait(60);
  rope.corners().forEach((corner, i) => {
    expect(corner.distanceTo(before[i] ?? new Vector3())).toBeLessThan(0.02);
  });
});
