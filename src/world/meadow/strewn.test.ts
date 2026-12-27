import { InstancedMesh, PerspectiveCamera } from 'three/webgpu';
import { expect, test } from 'vitest';
import { viewAngle } from '../../core/angle.ts';
import { AWAY, shot, standBehind } from '../camera.ts';
import { groundAt } from '../map.ts';
import { ROADS } from '../roads.ts';
import { createWave } from '../wave.ts';
import { lookFrom } from './sight.ts';
import { digSoil } from './soil.ts';
import { createStrewn } from './strewn.ts';
import { SIGHT } from './tiles.ts';

/** A phone, a computer and a very wide screen, and the camera from near and far. */
const VIEWS = [0.46, 16 / 9, 2560 / 1080].flatMap((aspect) =>
  [AWAY.near, AWAY.usual, AWAY.far].map((away) => [aspect, away] as const),
);
const POINTS = Object.values(ROADS).flatMap(({ points }) => points.filter((_, i) => i % 9 === 0));

test('nothing vanishes in the middle of the picture: there is always room for everything in sight', () => {
  const { view, lay } = createStrewn(digSoil(), createWave());
  const heaps = view.children.filter((one) => one instanceof InstancedMesh);
  const most = heaps.map(() => 0);
  const here = shot([0, 0, 0], [0, 0, 0]);
  for (const [aspect, away] of VIEWS) {
    const camera = new PerspectiveCamera(viewAngle(aspect), aspect);
    for (const { x, z } of POINTS) {
      const { eye, target } = standBehind(x, groundAt(x, z), z, away, here);
      camera.position.copy(eye);
      camera.lookAt(target);
      camera.updateMatrixWorld();
      lay(lookFrom(camera, SIGHT), false);
      heaps.forEach(({ count }, i) => {
        most[i] = Math.max(most[i] ?? 0, count);
      });
    }
  }
  heaps.forEach(({ instanceMatrix }, i) => {
    expect(most[i]).toBeGreaterThan(0);
    expect(most[i]).toBeLessThan(instanceMatrix.count);
  });
});
