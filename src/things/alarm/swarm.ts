import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  BufferAttribute,
  type BufferGeometry,
  Color,
  IcosahedronGeometry,
  type InstancedMesh,
  Mesh,
  Object3D,
  Vector3,
} from 'three/webgpu';
import { WHITE } from '../../shared/colours.ts';
import { repeat } from '../../shared/many.ts';
import { createPaint } from '../../shared/model.ts';

/** `fine` is how often every edge of a ball with twenty faces is cut, `bumps` is how uneven it is. */
interface Look {
  readonly fine: number;
  readonly bumps: number;
  /** How bright it is below, above it is 1. */
  readonly below: number;
}

export const SMOKE: Look = { fine: 3, bumps: 0.09, below: 0.62 };
export const DROP: Look = { fine: 1, bumps: 0, below: 0.9 };
const ROUGH = 0.9;

export interface Swarm {
  readonly view: InstancedMesh;
  /** Set its place, size and turn, then call `put`. */
  readonly piece: Object3D;
  /** Forgets all pieces of the last frame. */
  clear(): void;
  put(colour: Color): void;
}

/** A soft ball with the radius 1. */
function shapeBall({ fine, bumps, below }: Look): BufferGeometry {
  const rough = new IcosahedronGeometry(1, fine).deleteAttribute('uv').deleteAttribute('normal');
  const ball = mergeVertices(rough);
  const place = ball.getAttribute('position');
  const colours = new Float32Array(place.count * 4);
  const point = new Vector3();
  for (let i = 0; i < place.count; i++) {
    const { x, y, z } = point.fromBufferAttribute(place, i);
    const bump = Math.sin(x * 4.6 + 1) + Math.sin(y * 5.1 + 2) + Math.sin(z * 4.9 + 4);
    // The paint squares its colours.
    const light = Math.sqrt(below + ((1 - below) * (y + 1)) / 2);
    colours.set([light, light, light, ROUGH], i * 4);
    place.setXYZ(i, ...point.multiplyScalar(1 + (bump * bumps) / 2).toArray());
  }
  ball.computeVertexNormals();
  return ball.setAttribute('color', new BufferAttribute(colours, 4));
}

/** Soft balls of every size and colour that are placed anew in every frame. All of them are one draw call. */
export function createSwarm(look: Look, most: number): Swarm {
  const view = repeat(new Mesh(shapeBall(look), createPaint()), most);
  // Smoke, water and sound have no shadow.
  view.castShadow = false;
  view.receiveShadow = false;
  const piece = new Object3D();
  const none = new Color(WHITE);
  // The colours have to be there before the first picture.
  for (let i = 0; i < most; i++) view.setColorAt(i, none);
  view.count = 0;
  return {
    view,
    piece,
    clear() {
      view.count = 0;
      view.visible = false;
    },
    put(colour) {
      const i = view.count;
      if (i === most) return;
      piece.updateMatrix();
      view.setMatrixAt(i, piece.matrix);
      view.setColorAt(i, colour);
      view.count = i + 1;
      view.visible = true;
      view.instanceMatrix.needsUpdate = true;
      if (view.instanceColor) view.instanceColor.needsUpdate = true;
    },
  };
}
