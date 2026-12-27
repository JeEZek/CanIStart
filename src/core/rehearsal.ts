import type { Object3D } from 'three/webgpu';
import { createCardClock } from './card.ts';
import { FULL_BEAUTY } from './pace.ts';
import type { Painter } from './painter.ts';
import type { Play, Stage } from './stage.ts';

/** The first pictures wake the graphics card up, so only the quickest one says how fast it is. */
const PICTURES = 6;

/** The developer tools of the browser and the tour find the two results under these names. */
export const ONE_PICTURE = 'one picture in full beauty';
export const CURTAIN = 'the curtain opens';

/** Makes everything visible, wherever it is. The function that comes back undoes it. */
function showAll(scene: Object3D): () => void {
  const all: { one: Object3D; visible: boolean; frustumCulled: boolean }[] = [];
  scene.traverse((one) => {
    all.push({ one, visible: one.visible, frustumCulled: one.frustumCulled });
    one.visible = true;
    one.frustumCulled = false;
  });
  return () => {
    for (const { one, visible, frustumCulled } of all)
      Object.assign(one, { visible, frustumCulled });
  };
}

/**
 * Before the curtain opens the finished world is drawn a few times where nobody sees it. So everything is ready
 * and nothing stops when something appears for the first time. Returns how many milliseconds one picture needs.
 */
export async function rehearse(stage: Stage, play: Play, painter: Painter): Promise<number> {
  const { renderer, scene } = stage;
  play.rehearse(FULL_BEAUTY);
  const hideAgain = showAll(scene);
  await painter.prepare();
  // Shadows and lens are only ready after they have been used once.
  painter.paint(FULL_BEAUTY);
  hideAgain();
  const timeOf = createCardClock(renderer);
  await timeOf();

  const start = performance.now();
  let quickest = Number.POSITIVE_INFINITY;
  for (let i = 0; i < PICTURES; i++) {
    renderer.updateFrame();
    play.rehearse(FULL_BEAUTY);
    painter.paint(FULL_BEAUTY);
    quickest = Math.min(quickest, await timeOf());
  }
  performance.measure(ONE_PICTURE, { start, duration: quickest });
  performance.mark(CURTAIN);
  return quickest;
}
