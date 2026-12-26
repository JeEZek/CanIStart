import { ACESFilmicToneMapping, PerspectiveCamera, Scene, WebGPURenderer } from 'three/webgpu';
import { viewAngle } from './angle.ts';
import { canUseLens, createLens } from './lens.ts';
import { maxPixels, pixelRatio } from './pixels.ts';
import { StepCounter } from './steps.ts';

const EXPOSURE = 0.72;

export interface Stage {
  readonly scene: Scene;
  readonly camera: PerspectiveCamera;
  readonly renderer: WebGPURenderer;
}

export interface Play {
  /** Moves the game one step forward. */
  step(): void;
  /** Shows the game. `share` says how far it is on its way to the next step. */
  draw(share: number): void;
}

/**
 * Uses WebGPU where the browser has it and WebGL 2 everywhere else.
 * Browsers can take the graphics away later, for example from a tab in the background: `onLost`.
 */
export async function createStage(canvas: HTMLCanvasElement, onLost: () => void): Promise<Stage> {
  const renderer = new WebGPURenderer({ canvas, antialias: true });
  await renderer.init();
  renderer.shadowMap.enabled = true;
  // Bright places lose their colour softly, as in a photo.
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = EXPOSURE;
  renderer.onDeviceLost = () => {
    renderer.setAnimationLoop(null);
    onLost();
  };
  return { scene: new Scene(), camera: new PerspectiveCamera(), renderer };
}

export function start(stage: Stage, play: Play): void {
  const { scene, camera, renderer } = stage;
  const fit = createFit(stage);
  const counter = new StepCounter();
  const drawScene = canUseLens(renderer)
    ? createLens(renderer, scene, camera)
    : () => renderer.render(scene, camera);
  let before = performance.now();
  renderer.setAnimationLoop((now: number) => {
    fit();
    for (let left = counter.take((now - before) / 1000); left > 0; left--) play.step();
    before = now;
    play.draw(counter.share);
    drawScene();
  });
}

/** Follows the size of the canvas. Runs right before drawing, so a resized picture is never empty. */
function createFit({ camera, renderer }: Stage): () => void {
  const canvas = renderer.domElement;
  const max = maxPixels(matchMedia('(pointer: coarse)').matches);
  let width = 0;
  let height = 0;
  let density = 0;
  return () => {
    const { clientWidth, clientHeight } = canvas;
    if (clientWidth === width && clientHeight === height && devicePixelRatio === density) return;
    width = clientWidth;
    height = clientHeight;
    density = devicePixelRatio;
    if (width === 0 || height === 0) return;
    const ratio = pixelRatio(width, height, density, max);
    renderer.setSize(Math.round(width * ratio), Math.round(height * ratio), false);
    camera.aspect = width / height;
    camera.fov = viewAngle(camera.aspect);
    camera.updateProjectionMatrix();
  };
}
