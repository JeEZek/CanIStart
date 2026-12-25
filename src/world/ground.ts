import { CylinderGeometry, Mesh, MeshStandardMaterial } from 'three/webgpu';
import { GRASS } from '../shared/colours.ts';

const RADIUS = 4;
const THICKNESS = 0.5;

/** A round piece of ground. Its surface lies at height 0. */
export function createGround(): Mesh {
  const ground = new Mesh(
    new CylinderGeometry(RADIUS, RADIUS * 0.92, THICKNESS, 64),
    new MeshStandardMaterial({ color: GRASS, roughness: 0.95 }),
  );
  ground.position.y = -THICKNESS / 2;
  ground.receiveShadow = true;
  return ground;
}
