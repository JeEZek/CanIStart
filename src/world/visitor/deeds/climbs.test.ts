import { readFileSync } from 'node:fs';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import { deedOf, move, UNTIL } from '../../../core/climb.ts';
import { EMPTY_HANDS } from '../../../core/grab.ts';
import { NO_WISH } from '../../../core/input.ts';
import { STEP_SECONDS } from '../../../core/steps.ts';
import { type Land, standAt } from '../../../core/walk.ts';
import { createFigure } from '../../models/figure.ts';
import { createVisitor } from '../../visitor.ts';

/** When his shoulders pass the edge his arms turn over, and for a moment his fingers are so far beside it. */
const BESIDE = 0.08;
/** He runs up to it, jumps and has pulled himself up. */
const JUMPS = 60;
const STEPS = 170;

const wall: Land = { heightAt: (x) => (x > 0 ? 1.44 : 0), obstacles: [] };
const roof: Land = { heightAt: (x) => (x > 0 ? Math.min(3, 1.5 + x) : 0), obstacles: [] };

test.each([
  ['a wall', wall],
  ['a roof', roof],
])('from the first pull until he lies on it his hands hold the edge of %s', async (_, land) => {
  const { buffer } = Uint8Array.from(readFileSync('src/world/models/visitor.glb'));
  const figure = createFigure((await new GLTFLoader().parseAsync(buffer, '')).scene);
  const fingers = Object.values(figure.bones(['fingersL', 'fingersR']));
  const { view, draw } = createVisitor(figure);
  const away: number[] = [];
  let now = standAt(-1, 0, land);
  for (let i = 0; i < STEPS; i++) {
    const before = now;
    now = move(now, { ...NO_WISH, right: 1, jump: i === JUMPS }, land);
    draw(before, now, 1, i * STEP_SECONDS, false, EMPTY_HANDS, deedOf(now));
    view.updateMatrixWorld(true);
    const { climb } = now;
    if (!climb || climb.part < UNTIL.dangles || climb.part > UNTIL.lies) continue;
    const { x, y } = climb.edge;
    for (const hand of fingers) {
      const at = hand.getWorldPosition(new Vector3());
      away.push(Math.hypot(at.x - x, at.y - y));
    }
  }
  expect(away.length).toBeGreaterThan(20);
  expect(Math.max(...away)).toBeLessThan(BESIDE);
});
