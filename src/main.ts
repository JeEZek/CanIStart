import { createStage, start } from './core/stage.ts';
import { openGame } from './scenes/game.ts';
import { showSpeed } from './ui/speedometer.ts';
import { loadModels } from './world/models.ts';

const goOnWithout3d = () => {
  document.body.classList.add('without-3d');
};

async function open(canvas: HTMLCanvasElement): Promise<void> {
  const [stage, models] = await Promise.all([createStage(canvas, goOnWithout3d), loadModels()]);
  start(stage, openGame(stage, models));
  if (new URLSearchParams(location.search).has('speed')) showSpeed(stage);
}

const canvas = document.querySelector('canvas');
if (canvas) {
  open(canvas).catch((error: unknown) => {
    goOnWithout3d();
    reportError(error);
  });
}
