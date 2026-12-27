import { Color, type InstancedMesh, Object3D } from 'three/webgpu';
import { BLUE, MINT, RED, WHITE } from '../../shared/colours.ts';
import { repeat } from '../../shared/many.ts';
import type { Model } from '../../shared/model.ts';
import { ROOF } from './floor.ts';
import { DOOR_WALL, HALF, HOUSE, pointFrom } from './track.ts';

const PIECES = 26;
const COLOURS = [WHITE, BLUE, RED, MINT];
const FROM = pointFrom(HOUSE, DOOR_WALL, 0, HALF + 0.3);
const HIGH = ROOF - 0.5;
const FLIGHT = { out: 1.5, up: 4, gravity: 7, seconds: 1.8, turn: 8 };

interface Cheer {
  readonly view: InstancedMesh;
  draw(since: number): void;
}

/** Paper that flies out above the door when it opens. */
export function createCheer(model: Model): Cheer {
  const view = repeat(model.mesh('paper'), PIECES);
  // Only its copies fly. The piece in the file would lie in the grass.
  model.parts(['paper']).paper.removeFromParent();
  view.castShadow = false;
  view.visible = false;
  for (let i = 0; i < PIECES; i++) {
    view.setColorAt(i, new Color(COLOURS[i % COLOURS.length]));
  }
  const place = new Object3D();
  return {
    view,
    draw(since) {
      view.visible = since > 0 && since < FLIGHT.seconds;
      if (!view.visible) return;
      for (let i = 0; i < PIECES; i++) {
        const side = i * 2.4;
        const far = FLIGHT.out * (0.4 + ((i * 7) % 10) / 10) * since;
        const up = FLIGHT.up * (0.6 + ((i * 3) % 7) / 10) * since;
        const high = HIGH + up - (FLIGHT.gravity * since * since) / 2;
        place.position.set(
          FROM.x + Math.sin(side) * far + since * 0.6,
          Math.max(0.03, high),
          FROM.z + Math.cos(side) * far + since * 0.6,
        );
        place.rotation.set(since * FLIGHT.turn + i, i, since * FLIGHT.turn * 0.7);
        place.scale.setScalar(Math.min(1, (FLIGHT.seconds - since) * 3));
        place.updateMatrix();
        view.setMatrixAt(i, place.matrix);
      }
      view.instanceMatrix.needsUpdate = true;
    },
  };
}
