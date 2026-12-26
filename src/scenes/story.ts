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
  | 'throws back'
  /** He is tired, and Kirill repairs the rest. */
  | 'helps'
  /** He may enjoy the last repair and read its note. */
  | 'enjoys'
  /** The robot comes back, very happy. */
  | 'returns'
  /** He shows 99 more worlds and wants them checked too. */
  | 'boasts'
  /** The visitor wants to check them all, so the robot makes 99 more. */
  | 'makes more'
  /** Now there is only one answer left. */
  | 'begs'
  /** Everything is told. The visitor may run around as long as he likes. */
  | 'is over';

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
  enjoys: { seconds: 5, next: 'returns' },
  helps: { seconds: 7, next: 'returns' },
  'throws back': { seconds: 1.7, next: 'runs' },
  returns: { seconds: 3, next: 'boasts' },
  'makes more': { seconds: 4, next: 'begs' },
};
/** After so many repairs everybody has understood, so he may leave the rest to Kirill. */
const REPAIRS_UNTIL_HELP = 3;

export const beginning: Story = { chapter: 'asks', steps: 0 };

const open = (chapter: Chapter): Story => ({ chapter, steps: 0 });

export const sayYes = (story: Story): Story => (story.chapter === 'asks' ? open('turns') : story);

/** How much is repaired. */
export interface Progress {
  readonly done: number;
  readonly all: number;
}

export const offersHelp = ({ chapter }: Story, { done, all }: Progress): boolean =>
  chapter === 'runs' && done >= REPAIRS_UNTIL_HELP && done < all;

export const askHelp = (story: Story, progress: Progress): Story =>
  offersHelp(story, progress) ? open('helps') : story;

/** He has run too far away from the world. */
export const goAstray = (story: Story): Story =>
  story.chapter === 'runs' || story.chapter === 'is over' ? open('asks again') : story;

export const sayNotYet = (story: Story): Story =>
  story.chapter === 'asks again' ? open('throws back') : story;

export const checkAll = (story: Story): Story =>
  story.chapter === 'boasts' ? open('makes more') : story;

export const callKirill = (story: Story): Story =>
  story.chapter === 'boasts' || story.chapter === 'begs' ? open('is over') : story;

/** How much of a chapter is over, from 0 to 1. A chapter without an end is full after `seconds`. */
export function partOf({ chapter, steps }: Story, seconds = 0): number {
  const long = TIMING[chapter]?.seconds ?? seconds;
  return long === 0 ? 1 : Math.min(1, (steps * STEP_SECONDS) / long);
}

/** One step of the story. */
export function tell(story: Story, { done, all }: Progress): Story {
  const timing = TIMING[story.chapter];
  if (timing && partOf(story) === 1) {
    // Whoever has heard the end does not hear it a second time.
    const isTold = story.chapter === 'throws back' && done === all;
    return open(isTold ? 'is over' : timing.next);
  }
  if (story.chapter === 'runs' && done === all) return open('enjoys');
  return { chapter: story.chapter, steps: story.steps + 1 };
}

/** How much of the world is built, from 0 to 1. */
export function builtPart(story: Story): number {
  if (story.chapter === 'asks' || story.chapter === 'turns') return 0;
  return story.chapter === 'builds' ? partOf(story) : 1;
}

export const secondsOf = ({ steps }: Story): number => steps * STEP_SECONDS;

/** May the visitor run around now? */
export const isFree = ({ chapter }: Story): boolean =>
  chapter === 'runs' || chapter === 'enjoys' || chapter === 'is over';

/** Is the visitor the one whom the picture is about? Then nothing may hide him. */
export const isAboutHim = (story: Story): boolean =>
  isFree(story) || story.chapter === 'asks again' || story.chapter === 'throws back';

/** So long it takes until all 99 others are there. */
const BOASTS_SECONDS = 5;

/** How many other worlds the robot shows: up to 1 the first 99, up to 2 there come 99 more. */
export function boasted(story: Story): number {
  if (story.chapter === 'boasts') return partOf(story, BOASTS_SECONDS);
  if (story.chapter === 'makes more') return 1 + partOf(story, BOASTS_SECONDS);
  return story.chapter === 'begs' ? 2 : 0;
}
