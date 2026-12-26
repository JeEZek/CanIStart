import { type Camera, Frustum, Matrix4, Sphere, type Vector3 } from 'three/webgpu';
import { SUN } from '../evening.ts';

const MIDDLE = 1.8;
const RADIUS = 2.4;
/** A tree that lies reaches farther to the side. */
const LYING = 1.6;
const TALL = 3.5;
/** So far over the land the sun throws the shadow of a tree. */
const SHADOW = { x: (-SUN.x / SUN.y) * TALL, z: (-SUN.z / SUN.y) * TALL };
const PIECES = 3;

/** What a camera sees of the forest. */
export interface Sight {
  look(camera: Camera): void;
  sees(foot: Vector3, lean: number): boolean;
  /** Does the shadow of a tree fall into the picture? */
  seesShadow(foot: Vector3): boolean;
}

export function createSight(): Sight {
  const frustum = new Frustum();
  const matrix = new Matrix4();
  const ball = new Sphere();
  return {
    look(camera) {
      matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(matrix, camera.coordinateSystem);
    },
    sees(foot, lean) {
      ball.center.copy(foot).y += MIDDLE;
      ball.radius = RADIUS + LYING * lean;
      return frustum.intersectsSphere(ball);
    },
    seesShadow(foot) {
      ball.radius = RADIUS / 2;
      for (let i = 1; i <= PIECES; i++) {
        const part = i / PIECES;
        ball.center.set(foot.x + SHADOW.x * part, foot.y, foot.z + SHADOW.z * part);
        if (frustum.intersectsSphere(ball)) return true;
      }
      return false;
    },
  };
}
