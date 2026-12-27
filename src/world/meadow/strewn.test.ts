import { InstancedMesh, PerspectiveCamera } from 'three/webgpu';
import { expect, test } from 'vitest';
import { viewAngle } from '../../core/angle.ts';
import { groundAt } from '../map.ts';
import { ROADS } from '../roads.ts';
import { createWave } from '../wave.ts';
import { lookFrom } from './sight.ts';
import { digSoil } from './soil.ts';
import { createStrewn } from './strewn.ts';

const POINTS = Object.values(ROADS).flatMap(({ points }) => points.filter((_, i) => i % 9 === 0));

test('nothing vanishes in the middle of the picture: there is always room for everything in sight', () => {
  const { view, lay } = createStrewn(digSoil(), createWave());
  const heaps = view.children.filter((one) => one instanceof InstancedMesh);
  const most = heaps.map(() => 0);
  for (const aspect of [0.46, 16 / 9, 2560 / 1080]) {
    const camera = new PerspectiveCamera(viewAngle(aspect), aspect);
    for (const { x, z } of POINTS) {
      const y = groundAt(x, z) * 0.6;
      camera.position.set(x, y + 4.6, z + 9);
      camera.lookAt(x, y + 1.6, z - 2);
      camera.updateMatrixWorld();
      lay(lookFrom(camera, 26), false);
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
