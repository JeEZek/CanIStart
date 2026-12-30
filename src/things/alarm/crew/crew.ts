import { type Matrix4, type Object3D, Vector3 } from 'three/webgpu';
import type { Land } from '../../../core/walk.ts';
import type { Model } from '../../../shared/model.ts';
import { BEDS } from '../places.ts';
import { show } from '../show.ts';
import { createFireman } from './fireman.ts';
import { createPipe } from './pipe.ts';
import type { Rescue } from './rescue.ts';

/** After a longer pause they do not catch up. In seconds. */
const LONGEST_PAUSE = 0.1;
/** The letters float up over the pillow of a sleeper: how high they begin, how far they go, and how often in a second. */
const SNORES = { x: 0.7, from: 1.4, way: 1.3, pace: 0.4, sways: 0.15 };
/** Whoever is very tired has them over his head already on his way to bed. */
const TIRED = { x: 0.25, from: 0.45, aside: 0.35, way: 0.8, pace: 0.55 };

/** It grows, and at the end it is gone. */
const sizeAt = (part: number): number => Math.min(1, part * 8, (1 - part) * 5);

function snore(letters: readonly Object3D[], { x, z, side }: (typeof BEDS)[number], now: number) {
  letters.forEach((letter, i) => {
    const part = (now * SNORES.pace + i / letters.length) % 1;
    const sway = Math.sin(part * 5) * SNORES.sways;
    letter.position.set(x + side * SNORES.x + sway, SNORES.from + part * SNORES.way, z);
    letter.rotation.z = Math.sin(part * 5 + 1) * 0.2;
    show(letter, (0.6 + part * 0.7) * sizeAt(part));
  });
}

function yawn(letters: readonly Object3D[], head: Matrix4, now: number) {
  letters.forEach((letter, i) => {
    const part = (now * TIRED.pace + i / letters.length) % 1;
    letter.position.setFromMatrixPosition(head);
    letter.position.x += TIRED.x + part * TIRED.aside;
    letter.position.y += TIRED.from + part * TIRED.way;
    show(letter, (0.45 + part * 0.6) * sizeAt(part));
  });
}

/** The two firemen with everything that belongs to their sleep. */
export function createCrew(model: Model, heightAt: Land['heightAt']) {
  const first = createFireman(model, 1, heightAt);
  const second = createFireman(model, 2, heightAt);
  const pipe = createPipe(model);
  const { zed0, zed1, zed2, zed3 } = model.parts(['zed0', 'zed1', 'zed2', 'zed3']);
  const sleepers = [
    { man: first, letters: [zed0, zed1], bed: BEDS[0] },
    { man: second, letters: [zed2, zed3], bed: BEDS[1] },
  ];
  const hand = new Vector3();
  let seen = 0;
  return {
    /** Where the hose ends in the hands of the first one, and where the water comes out. */
    pipe,
    /** The head and the left hand of the second one. The sock lands there. */
    head: second.head,
    hand,
    draw(before: Rescue, rescue: Rescue, share: number, now: number) {
      const passed = Math.min(LONGEST_PAUSE, Math.max(0, now - seen));
      seen = now;
      sleepers.forEach(({ man, letters, bed }, i) => {
        const to = rescue.men[i] ?? rescue.men[0];
        man.draw(before.men[i] ?? to, to, share, now, passed);
        if (to.does === 'sleeps') snore(letters, bed, now);
        else if (to.does === 'yawns' || to.does === 'walks') yawn(letters, man.head, now);
        else for (const letter of letters) show(letter, 0);
      });
      pipe.draw(rescue.men[0].does, first.pose.left.arm, passed);
      second.hand(hand);
    },
  };
}
