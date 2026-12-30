import { Group, type PerspectiveCamera, type Vector3, type Vector3Like } from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import type { Wish } from '../../core/input.ts';
import type { Land } from '../../core/walk.ts';
import type { Models } from '../../shared/model.ts';
import type { AwardWords } from '../../world/party/award.ts';
import { createClappers } from '../../world/party/clapping.ts';
import { type Story, secondsOf } from '../story.ts';
import { createCard } from './card.ts';

/** The card sinks out of the picture when the camera rises. In seconds. */
const SINKS = { from: 0.5, long: 0.55 };
/** From this height nobody sees the neighbours any more, and they go home. */
const SEES_THEM = 48;

/** Whoever stands still hops for joy, so many steps after the last repair. */
const HOPS: readonly number[] = [50, 92];

/** What he wants, and a hop now and then if he is glad. */
export function gladly({ chapter, steps }: Story, wish: Wish): Wish {
  const stands = wish.right === 0 && wish.ahead === 0;
  return chapter === 'enjoys' && stands && HOPS.includes(steps) ? { ...wish, jump: true } : wish;
}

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
    draw(story: Story, now: number, share: number, him: Vector3, camera: PerspectiveCamera): void {
      if (began === null) return;
      const isRising = story.chapter === 'copies' && camera.position.y < SEES_THEM;
      if (story.chapter !== 'enjoys' && !isRising) {
        began = null;
        card.view.visible = false;
        clappers.end();
        return;
      }
      clappers.draw(now, now - began, him);
      const risen = isRising ? secondsOf(story, share) : 0;
      card.show(now, now - began, camera, smooth((risen - SINKS.from) / SINKS.long));
    },
  };
}
