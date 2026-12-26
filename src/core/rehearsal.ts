import type { Object3D } from 'three/webgpu';
import { FULL_BEAUTY } from './pace.ts';
import type { Painter } from './painter.ts';
import type { Play, Stage } from './stage.ts';

/** The developer tools of the browser and the tour find the moment under this name. */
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
 * Before the curtain opens the finished world is drawn once where nobody sees it. So everything is ready
 * and nothing stops when something appears for the first time.
 */
export async function rehearse({ scene }: Stage, play: Play, painter: Painter): Promise<void> {
  play.rehearse(FULL_BEAUTY);
  const hideAgain = showAll(scene);
  await painter.prepare();
  // Shadows and lens are only ready after they have been used once.
  painter.paint(FULL_BEAUTY);
  hideAgain();
  performance.mark(CURTAIN);
}
