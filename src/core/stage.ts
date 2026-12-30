import { ACESFilmicToneMapping, PerspectiveCamera, Scene, WebGPURenderer } from 'three/webgpu';
import { createCardClock } from './card.ts';
import { type Look, Pace } from './pace.ts';
import { createPainter } from './painter.ts';
import { rehearse } from './rehearsal.ts';
import { StepCounter } from './steps.ts';

/** So much light the camera lets in. */
export const EXPOSURE = 0.72;

export interface Stage {
  readonly scene: Scene;
  readonly camera: PerspectiveCamera;
  readonly renderer: WebGPURenderer;
}

export interface Play {
  /** Moves the game one step forward. */
  step(): void;
  /** Shows the game. `share` says how far it is on its way to the next step. */
  draw(share: number, look: Look): void;
  /** Shows how the game will look when everything is there. The next `draw` puts it right again. */
  rehearse(look: Look): void;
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

/** Rehearses the play, opens the curtain and plays. `tell` hears how many shaders are ready, from 0 to 1. */
export async function start(stage: Stage, play: Play, tell: (part: number) => void): Promise<void> {
  const { renderer } = stage;
  const painter = createPainter(stage, tell);
  // The first words have to be there when the curtain opens.
  play.step();
  const pace = new Pace(await rehearse(stage, play, painter));
  document.body.classList.add('is-open');
  const timeOf = createCardClock(renderer);
  const counter = new StepCounter();
  let before = performance.now();
  renderer.setAnimationLoop((now: number) => {
    for (let left = counter.take((now - before) / 1000); left > 0; left--) play.step();
    const between = now - before;
    before = now;
    play.draw(counter.share, pace.look);
    painter.paint(pace.look);
    timeOf().then((milliseconds) => pace.take(milliseconds, between));
  });
}
