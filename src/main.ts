import { createStage, start } from './core/stage.ts';
import { openGame } from './scenes/game.ts';
import { showSpeed } from './ui/speedometer.ts';
import { loadModels } from './world/models.ts';

const goOnWithout3d = () => {
  document.body.classList.add('without-3d');
};

async function open(canvas: HTMLCanvasElement): Promise<void> {
  const asked = new URLSearchParams(location.search);
  const [stage, models, tour] = await Promise.all([
    createStage(canvas, goOnWithout3d),
    loadModels(),
    asked.has('tour') ? import('./scenes/tour/index.ts') : null,
  ]);
  await start(stage, openGame(stage, models, tour?.openTour(stage, asked.get('tour') === 'send')));
  if (asked.has('speed')) showSpeed(stage);
}

const canvas = document.querySelector('canvas');
if (canvas) {
  open(canvas).catch((error: unknown) => {
    goOnWithout3d();
    reportError(error);
  });
}
