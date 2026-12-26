import {
  type BufferGeometry,
  InstancedMesh,
  LinearMipmapLinearFilter,
  type Material,
  Object3D,
  OrthographicCamera,
  RenderTarget,
  Scene,
  type Texture,
  type WebGPURenderer,
} from 'three/webgpu';

/** The turns in which every kind of tree has its picture. All trees stand in one of them, so near and far ones are the same. */
export const TURNS = [-0.55, 0, 0.55] as const;
/** So far down the camera of the game looks at a far tree. */
export const LOOKS_DOWN = 0.12;
/** So wide and so high is what one picture shows, in meters. It begins a little below the foot. */
export const PIECE = 3.6;
export const BELOW = 0.25;
const PIXELS = 512;
const AWAY = 20;

/**
 * Takes a picture of every kind of tree in every turn. The camera of the game never turns around, so nobody sees
 * that a far tree is only a flat piece with this picture on it. The turns stand side by side, the kinds one above the other.
 */
export function photograph(
  renderer: WebGPURenderer,
  kinds: readonly BufferGeometry[],
  material: Material,
): Texture {
  const wide = TURNS.length * PIECE;
  const high = kinds.length * PIECE;
  const camera = new OrthographicCamera(0, wide, high, 0, 0, 2 * AWAY);
  camera.rotation.x = -LOOKS_DOWN;
  camera.translateZ(AWAY);
  const scene = new Scene();
  const place = new Object3D();
  const rows = kinds.map((shape, row) => {
    const trees = new InstancedMesh(shape, material, TURNS.length);
    TURNS.forEach((turn, column) => {
      const up = row * PIECE + BELOW;
      const x = (column + 0.5) * PIECE;
      place.position.set(x, up * Math.cos(LOOKS_DOWN), -up * Math.sin(LOOKS_DOWN));
      place.rotation.y = turn;
      place.updateMatrix();
      trees.setMatrixAt(column, place.matrix);
    });
    return trees;
  });
  scene.add(...rows);
  // Without `samples`: with them WebGL makes the small copies of the picture before the picture itself is ready.
  const target = new RenderTarget(PIXELS * TURNS.length, PIXELS * kinds.length, {
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
    anisotropy: 4,
  });
  renderer.setRenderTarget(target);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  for (const row of rows) row.dispose();
  return target.texture;
}
