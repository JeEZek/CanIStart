import { expect, test } from 'vitest';
import { shot } from '../../world/camera.ts';
import {
  type Chapter,
  callKirill,
  goAstray,
  lookAround,
  mayRun,
  putAway,
  type Story,
  sayNotYet,
  tell,
} from '../story.ts';
import { createCrane } from './crane.ts';

const SECOND = 60;
const CHECKED = { done: 8, all: 8 };
/** The camera behind him. */
const HIS = shot([0, 6, 52], [0, 2, 38]);
/** Here the robot has caught him, so he stands still although one sees him. */
const CAUGHT: readonly Chapter[] = ['asks again', 'throws back'];

/** What somebody answers as soon as he is asked. The last note is not a question, but he has to put it away. */
type Answers = Partial<Record<Chapter, (story: Story) => Story>>;

/** Half a minute from the last repair on: for every step whether he may run, and whether one sees him all the time. */
function play(isCalm: boolean, answers: Answers) {
  const crane = createCrane(isCalm);
  let story: Story = { chapter: 'enjoys', steps: 0 };
  return Array.from({ length: 30 * SECOND }, () => {
    story = tell(story, CHECKED);
    story = answers[story.chapter]?.(story) ?? story;
    const wasAbove = crane.isUp;
    const runs = mayRun(story, wasAbove);
    crane.show(story, HIS, HIS);
    return { chapter: story.chapter, runs, isSeen: !wasAbove && !crane.isUp };
  });
}

test.each<[string, Answers]>([
  ['calls Kirill', { boasts: callKirill, calls: putAway }],
  ['looks around first', { boasts: lookAround, begs: callKirill, calls: putAway }],
  ['never answers the last question', { boasts: lookAround }],
  ['runs from the last question', { boasts: lookAround, begs: goAstray, 'asks again': sayNotYet }],
])('whoever %s can run in the end as soon as one sees him, and never before', (_, answers) => {
  for (const isCalm of [false, true]) {
    const steps = play(isCalm, answers);
    const wrong = steps.filter(
      ({ chapter, runs, isSeen }) => runs !== (isSeen && !CAUGHT.includes(chapter)),
    );
    expect(new Set(wrong.map(({ chapter }) => chapter))).toEqual(new Set());
    // The camera always comes back to him.
    expect(steps.at(-1)?.runs).toBe(true);
  }
});
