import {
  type BufferGeometry,
  LinearMipmapLinearFilter,
  type Material,
  Mesh,
  OrthographicCamera,
  RenderTarget,
  Scene,
  type Texture,
  type WebGPURenderer,
} from 'three/webgpu';

/** So far down the camera of the game looks at a far tree. */
export const LOOKS_DOWN = 0.12;
/** So wide and so high is what one picture shows, in meters. It begins a little below the foot. */
export const PIECE = 3.6;
export const BELOW = 0.25;
const PIXELS = 512;
const AWAY = 20;

/**
 * Takes a picture of every kind of tree. The camera of the game never turns around, so nobody sees
 * that a far tree is only a flat piece with this picture on it. The kinds stand one above the other.
 */
export function photograph(
  renderer: WebGPURenderer,
  kinds: readonly BufferGeometry[],
  material: Material,
): Texture {
  const high = kinds.length * PIECE;
  const camera = new OrthographicCamera(0, PIECE, high, 0, 0, 2 * AWAY);
  camera.rotation.x = -LOOKS_DOWN;
  camera.translateZ(AWAY);
  const scene = new Scene();
  kinds.forEach((shape, row) => {
    const tree = new Mesh(shape, material);
    const up = row * PIECE + BELOW;
    tree.position.set(PIECE / 2, up * Math.cos(LOOKS_DOWN), -up * Math.sin(LOOKS_DOWN));
    scene.add(tree);
  });
  // Without `samples`: with them WebGL makes the small copies of the picture before the picture itself is ready.
  const target = new RenderTarget(PIXELS, PIXELS * kinds.length, {
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
    anisotropy: 4,
  });
  renderer.setRenderTarget(target);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  return target.texture;
}
