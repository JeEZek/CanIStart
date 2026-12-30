import { pass } from 'three/tsl';
import { RenderPipeline } from 'three/webgpu';
import { viewAngle } from './angle.ts';
import { canUseLens, createLens } from './lens.ts';
import type { Look } from './pace.ts';
import { maxPixels, pixelRatio } from './pixels.ts';
import type { Stage } from './stage.ts';

export interface Painter {
  /** Gets everything ready that is needed to draw what is visible now. The page goes on meanwhile. */
  prepare(): Promise<void>;
  /** Draws the scene once. */
  paint(look: Look): void;
}

/**
 * Follows the size of the canvas and draws only a part of its pixels if there is no time for more.
 * Runs right before drawing, so a resized picture is never empty.
 */
function createFit({ camera, renderer }: Stage): (part: number) => void {
  const canvas = renderer.domElement;
  const max = maxPixels(matchMedia('(pointer: coarse)').matches);
  let width = 0;
  let height = 0;
  let sharpness = 0;
  return (part) => {
    const wanted = devicePixelRatio * Math.sqrt(part);
    const { clientWidth, clientHeight } = canvas;
    const isNewSize = clientWidth !== width || clientHeight !== height;
    if (!isNewSize && wanted === sharpness) return;
    width = clientWidth;
    height = clientHeight;
    sharpness = wanted;
    if (width === 0 || height === 0) return;
    const ratio = pixelRatio(width, height, devicePixelRatio, max) * Math.sqrt(part);
    renderer.setSize(Math.round(width * ratio), Math.round(height * ratio), false);
    // Fewer pixels show the same. The play may have given the camera another lens meanwhile.
    if (!isNewSize) return;
    camera.aspect = width / height;
    camera.fov = viewAngle(camera.aspect);
    camera.updateProjectionMatrix();
  };
}

/**
 * Prepares all shaders and tells how many of them are ready. The renderer can say that, but a pass that asks it does
 * not pass it on. So while `prepare` begins, the renderer tells it by itself.
 */
function compile(
  renderer: Stage['renderer'],
  prepare: () => Promise<void>,
  tell: (part: number) => void,
): Promise<void> {
  const { compileAsync } = renderer;
  renderer.compileAsync = (scene, camera, target) =>
    compileAsync.call(renderer, scene, camera, target, ({ loaded, total }) => tell(loaded / total));
  const isReady = prepare();
  renderer.compileAsync = compileAsync;
  return isReady;
}

/** Draws the scene as beautiful as the look allows and the browser can. `tell` hears how much of it is prepared. */
export function createPainter(stage: Stage, tell: (part: number) => void): Painter {
  const { renderer, scene, camera } = stage;
  const fit = createFit(stage);
  if (!canUseLens(renderer)) {
    return {
      prepare() {
        fit(1);
        return compile(renderer, () => renderer.compileAsync(scene, camera), tell);
      },
      paint({ pixels }) {
        fit(pixels);
        renderer.render(scene, camera);
      },
    };
  }
  // With and without the lens the scene is drawn in the same way, so nothing has to be prepared twice.
  const scenePass = pass(scene, camera);
  const paintThroughLens = createLens(renderer, scenePass, camera);
  const plainly = new RenderPipeline(renderer, scenePass);
  return {
    prepare() {
      fit(1);
      return compile(renderer, () => scenePass.compileAsync(renderer), tell);
    },
    paint({ pixels, hasLens }) {
      fit(pixels);
      if (hasLens) paintThroughLens();
      else plainly.render();
    },
  };
}
