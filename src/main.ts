import { createStage, start } from './core/stage.ts';
import { openFirstScene } from './scenes/first.ts';
import { showSpeed } from './ui/speedometer.ts';

const goOnWithout3d = () => {
  document.body.classList.add('without-3d');
};

async function open(canvas: HTMLCanvasElement): Promise<void> {
  const stage = await createStage(canvas, goOnWithout3d);
  start(stage, openFirstScene(stage));
  if (new URLSearchParams(location.search).has('speed')) showSpeed(stage);
}

const canvas = document.querySelector('canvas');
if (canvas) {
  open(canvas).catch((error: unknown) => {
    goOnWithout3d();
    reportError(error);
  });
}
