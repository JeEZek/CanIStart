import { createStage, start } from './core/stage.ts';
import { openGame } from './scenes/game.ts';
import { createLoading } from './ui/loading.ts';
import { showSpeed } from './ui/speedometer.ts';
import { loadAssets } from './world/assets.ts';

const goOnWithout3d = () => {
  document.body.classList.add('without-3d');
};

async function open(canvas: HTMLCanvasElement): Promise<void> {
  const asked = new URLSearchParams(location.search);
  const loading = createLoading();
  const [stage, assets, tour] = await Promise.all([
    createStage(canvas, goOnWithout3d),
    loadAssets(loading.loads),
    asked.has('tour') ? import('./scenes/tour/index.ts') : null,
  ]);
  await loading.builds();
  const guide = tour?.openTour(stage, asked.get('tour') === 'send');
  await start(stage, openGame(stage, assets, guide), loading.prepares);
  loading.ends();
  if (asked.has('speed')) showSpeed(stage);
}

const canvas = document.querySelector('canvas');
if (canvas) {
  open(canvas).catch((error: unknown) => {
    goOnWithout3d();
    reportError(error);
  });
}
