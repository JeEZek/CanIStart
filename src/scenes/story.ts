import { STEP_SECONDS } from '../core/steps.ts';

export type Chapter =
  /** The robot waits in the white nothing: can I start? */
  | 'asks'
  /** He turns around, and on his back there is a note. */
  | 'turns'
  /** He builds the world. */
  | 'builds'
  /** Everything looks perfect from far away. */
  | 'shows'
  /** The visitor runs around and repairs. */
  | 'runs'
  /** He has run away on the white floor. The robot comes after him: can I start here too? */
  | 'asks again'
  /** Not yet. So the robot throws him back to the trail. */
  | 'throws back';

export interface Story {
  readonly chapter: Chapter;
  /** Steps since the chapter began. */
  readonly steps: number;
}

export const BUILD_SECONDS = 10;
const TIMING: Partial<Record<Chapter, { readonly seconds: number; readonly next: Chapter }>> = {
  turns: { seconds: 2.8, next: 'builds' },
  builds: { seconds: BUILD_SECONDS, next: 'shows' },
  shows: { seconds: 2.8, next: 'runs' },
  'throws back': { seconds: 1.7, next: 'runs' },
};

export const beginning: Story = { chapter: 'asks', steps: 0 };

const open = (chapter: Chapter): Story => ({ chapter, steps: 0 });

export const sayYes = (story: Story): Story => (story.chapter === 'asks' ? open('turns') : story);

/** He has run too far away from the world. */
export const goAstray = (story: Story): Story =>
  story.chapter === 'runs' ? open('asks again') : story;

export const sayNotYet = (story: Story): Story =>
  story.chapter === 'asks again' ? open('throws back') : story;

/** How much of a chapter is over, from 0 to 1. A chapter without an end is always full. */
export function partOf({ chapter, steps }: Story): number {
  const timing = TIMING[chapter];
  return timing ? Math.min(1, (steps * STEP_SECONDS) / timing.seconds) : 1;
}

/** One step of the story. */
export function tell(story: Story): Story {
  const timing = TIMING[story.chapter];
  if (timing && partOf(story) === 1) return open(timing.next);
  return { chapter: story.chapter, steps: story.steps + 1 };
}

/** How much of the world is built, from 0 to 1. */
export function builtPart(story: Story): number {
  if (story.chapter === 'asks' || story.chapter === 'turns') return 0;
  return story.chapter === 'builds' ? partOf(story) : 1;
}

export const secondsOf = ({ steps }: Story): number => steps * STEP_SECONDS;

/** May the visitor run around now? */
export const isFree = ({ chapter }: Story): boolean => chapter === 'runs';
