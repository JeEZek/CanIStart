import { Mesh, Raycaster, Vector3 } from 'three/webgpu';
import { describe, expect, test } from 'vitest';
import { move } from '../core/climb.ts';
import { NO_WISH, type Wish } from '../core/input.ts';
import { type Land, standAt, type Walker } from '../core/walk.ts';
import { buildHouse } from './buildings/house.ts';
import { HOUSES, heightAt, type Point, pointOf, type Spot } from './map.ts';
import { roofAt, SOLID_HOUSES, slopeAt } from './roofs.ts';

const land: Land = {
  heightAt: (x, z) => Math.max(heightAt(x, z), roofAt(x, z)),
  slopeAt,
  obstacles: SOLID_HOUSES,
};
const SECOND = 60;

/** He runs along the front of a house, to its right side with 1 and to the left with -1. */
const along = ({ turn }: Spot, to: number): Wish => ({
  right: Math.cos(turn) * to,
  ahead: Math.sin(turn) * to,
  jump: false,
});

function play(from: Walker, wants: (step: number) => Wish, steps: number): Walker {
  let him = from;
  for (let i = 0; i < steps; i++) him = move(him, wants(i), land);
  return him;
}

describe('the first house', () => {
  const [house = { x: 0, z: 0, turn: 0 }] = HOUSES;

  test('has its roof and its chimney as high as in the picture', () => {
    const view = new Mesh(buildHouse());
    view.position.set(house.x, heightAt(house.x, house.z), house.z);
    view.rotation.y = house.turn;
    view.updateMatrixWorld();
    const highAt = ({ x, z }: Point): number => {
      const above = new Raycaster(new Vector3(x, 9, z), new Vector3(0, -1, 0));
      return above.intersectObject(view)[0]?.point.y ?? 0;
    };
    for (const aside of [-1.45, -1.1, -0.7, -0.3, 0.3, 0.7, 1.1, 1.45])
      for (const near of [-1.1, -0.7, 0.1, 0.6, 1.1]) {
        const at = pointOf(house, { x: aside, z: near });
        expect(roofAt(at.x, at.z), `${aside}, ${near}`).toBeCloseTo(highAt(at), 1);
      }
    const chimney = SOLID_HOUSES.find(({ isFlat }) => isFlat);
    expect(chimney?.top).toBeCloseTo(highAt(chimney ?? house), 1);
    const outside = pointOf(house, { x: 1.6, z: 0 });
    expect(roofAt(outside.x, outside.z)).toBe(Number.NEGATIVE_INFINITY);
  });

  test.each([-0.1, 0, 0.1])('lets him stand on its ridge, %d beside the middle', (aside) => {
    const { x, z } = pointOf(house, { x: aside, z: 0.5 });
    const him = play(standAt(x, z, land), () => NO_WISH, SECOND);
    expect(him).toMatchObject({ x, y: roofAt(x, z), z, rise: 0 });
  });
});

test.each(HOUSES.flatMap((house) => [-1, 1].map((side) => [house, side] as const)))(
  'he pulls himself up to the roof of $x, $z, and when he lets go he slides down again',
  (house, side) => {
    const { x, z } = pointOf(house, { x: side * 3, z: 0.3 });
    const runs = along(house, -side);
    const up = play(standAt(x, z, land), (i) => ({ ...runs, jump: i === SECOND }), 2.5 * SECOND);
    expect(up.y).toBeGreaterThan(heightAt(house.x, house.z) + 1.9);
    const slides = play(up, () => NO_WISH, SECOND / 4);
    expect(slides.slides).toBe(true);
    const down = play(up, () => NO_WISH, 3 * SECOND);
    expect(down.y).toBe(heightAt(down.x, down.z));
    expect(down.slides).toBeUndefined();
  },
);

test('without his hands nobody gets into a house or on its roof, from no side', () => {
  for (const house of HOUSES)
    for (let way = 0; way < Math.PI * 2; way += 0.3) {
      const from = { x: house.x - Math.sin(way) * 4, z: house.z - Math.cos(way) * 4 };
      const wish: Wish = { right: Math.sin(way), ahead: -Math.cos(way), jump: false };
      const him = play(standAt(from.x, from.z, land), () => wish, 2 * SECOND);
      expect(roofAt(him.x, him.z)).toBe(Number.NEGATIVE_INFINITY);
      expect(him.y).toBe(heightAt(him.x, him.z));
    }
});
