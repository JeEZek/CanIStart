import { Group, type PerspectiveCamera, type Vector3, type Vector3Like } from 'three/webgpu';
import type { Land } from '../../core/walk.ts';
import type { Models } from '../../shared/model.ts';
import type { AwardWords } from '../../world/party/award.ts';
import { createClappers } from '../../world/party/clapping.ts';
import type { Story } from '../story.ts';
import { createCard } from './card.ts';

/** The quiet joy after the last repair: the neighbours clap, and he gets his card. */
export function createJoy(models: Models, land: Land, isCalm: boolean) {
  const clappers = createClappers(models, land);
  const card = createCard(isCalm);
  /** When it has begun, in seconds of the game. Null: nobody has to be glad. */
  let began: number | null = null;
  return {
    view: new Group().add(clappers.view, card.view),
    /** `now` in seconds. The visitor stands here, and this is written on his card. */
    begin(now: number, him: Vector3Like, words: AwardWords): void {
      began = now;
      card.write(words);
      clappers.begin(him);
    },
    draw({ chapter }: Story, now: number, him: Vector3, camera: PerspectiveCamera): void {
      if (began === null) return;
      if (chapter !== 'enjoys') {
        began = null;
        card.view.visible = false;
        clappers.end();
        return;
      }
      clappers.draw(now, now - began, him);
      card.show(now, now - began, camera);
    },
  };
}
