import { Color, type InstancedMesh, Object3D } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { buildBlocks } from '../../shared/blocks.ts';
import { DARK_GREY, WHITE } from '../../shared/colours.ts';
import { repeat } from '../../shared/many.ts';
import { CHIMNEY } from './frame.ts';
import type { Facade } from './logic.ts';

const CLOUD: readonly (readonly [x: number, y: number, z: number, size: number])[] = [
  [0, 4.6, -2.6, 1.6],
  [-1.1, 4.45, -2.4, 1.1],
  [1.1, 4.5, -2.8, 1.2],
  [0.2, 4.5, -3.7, 1.1],
  [-0.2, 4.5, -1.5, 1.1],
];
const PUFFS = 4;
const SMOKE = { waits: 0.5, seconds: 2.4, high: 1.5 };

interface Bits {
  readonly view: InstancedMesh;
  draw(facade: Facade, now: number, raised: number): void;
}

/** Cloud and smoke. All are boxes, so they are one draw call. */
export function createBits(): Bits {
  const box = buildBlocks([{ size: [1, 1, 1], at: [0, -0.5, 0], colour: WHITE }]);
  const colours = [...CLOUD.map(() => DARK_GREY), ...Array.from({ length: PUFFS }, () => WHITE)];
  const view = repeat(box, colours.length);
  colours.forEach((colour, i) => {
    view.setColorAt(i, new Color(colour));
  });
  const place = new Object3D();

  function put(i: number) {
    place.updateMatrix();
    view.setMatrixAt(i, place.matrix);
  }

  function drawCloud(now: number, raised: number) {
    CLOUD.forEach(([x, y, z, size], i) => {
      place.position.set(x + Math.sin(now * 0.7) * 0.1, y + raised, z);
      place.rotation.set(0, i, 0);
      place.scale.set(size, size * 0.6, size);
      put(i);
    });
  }

  function drawSmoke(facade: Facade, now: number, raised: number) {
    const isSmoking = facade.age * STEP_SECONDS > SMOKE.waits;
    for (let i = 0; i < PUFFS; i++) {
      const part = (now / SMOKE.seconds + i / PUFFS) % 1;
      const y = CHIMNEY.y + 0.2 + part * SMOKE.high + raised;
      place.position.set(CHIMNEY.x + part * 0.9, y, CHIMNEY.z);
      place.rotation.set(part * 2, i, 0);
      place.scale.setScalar(isSmoking ? Math.sin(part * Math.PI) * (0.35 + part * 0.35) : 0);
      put(CLOUD.length + i);
    }
  }

  return {
    view,
    draw(facade, now, raised) {
      drawCloud(now, raised);
      drawSmoke(facade, now, raised);
      view.instanceMatrix.needsUpdate = true;
    },
  };
}
