import {
  BoxGeometry,
  Group,
  Mesh,
  MeshBasicNodeMaterial,
  MeshStandardNodeMaterial,
} from 'three/webgpu';
import { expect, test } from 'vitest';
import { colouredUntil, coverWithClay, keepsColour } from './clay.ts';
import { RUNS_AT, SPANS } from './clock.ts';

const box = new BoxGeometry();

test('the ring of colour begins in the middle, always gets wider and ends everywhere', () => {
  const [from, to] = SPANS.colour;
  expect(colouredUntil(0)).toBeLessThan(0);
  expect(colouredUntil(from)).toBeLessThan(0);
  const ring = Array.from({ length: 50 }, (_, i) => colouredUntil(from + ((to - from) * i) / 49));
  expect(ring).toEqual(ring.toSorted((one, other) => one - other));
  expect(ring[48]).toBeGreaterThan(78);
  expect(colouredUntil(RUNS_AT)).toBeGreaterThan(1000);
});

test('everything on the stage gets clay once, only not what keeps its colour', () => {
  const [shared, own, flat] = [
    new MeshStandardNodeMaterial(),
    keepsColour(new MeshStandardNodeMaterial()),
    new MeshBasicNodeMaterial(),
  ];
  const paint = [shared, own, flat].map((material) => material.setupDiffuseColor);
  const stage = new Group().add(
    new Mesh(box, shared),
    new Group().add(new Mesh(box, shared), new Mesh(box, own)),
    new Mesh(box, flat),
  );
  coverWithClay(stage);
  const covered = shared.setupDiffuseColor;
  expect(covered).not.toBe(paint[0]);
  expect([own, flat].map((material) => material.setupDiffuseColor)).toEqual(paint.slice(1));
  coverWithClay(stage);
  expect(shared.setupDiffuseColor).toBe(covered);
});
