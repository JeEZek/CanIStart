import { STEP_SECONDS } from '../core/steps.ts';
import { LONG, RUNS_AT } from '../world/building/clock.ts';

export type Chapter =
  /** The robot waits in an empty scene: can I start? */
  | 'asks'
  /** He builds the world with the arrow of his program. */
  | 'builds'
  /** Everything looks perfect from far away. Then the arrow brings the visitor. */
  | 'shows'
  /** The visitor runs around and repairs. */
  | 'runs'
  /** He has run away on the white floor. The robot comes after him: can I start here too? */
  | 'asks again'
  /** Not yet. So the robot throws him back to the road. */
  | 'throws back'
  /** He is tired, and Kirill repairs the rest. */
  | 'helps'
  /** He may enjoy the last repair and read its note. */
  | 'enjoys'
  /** The camera rises, and the arrow of the robot copies this world until there are 100. */
  | 'copies'
  /** The robot comes back, very happy. */
  | 'returns'
  /** He has made 99 more worlds and wants them checked too. */
  | 'boasts'
  /** The visitor wants to look around first. The camera goes down to him again, and meanwhile the robot makes 99 more. */
  | 'makes more'
  /** While the visitor looks around, the robot asks whether Kirill can start. There is only one answer. */
  | 'begs'
  /** One yellow note comes flying: it is the CV. */
  | 'calls'
  /** Everything is told. The visitor may run around as long as he likes. */
  | 'is over';

export interface Story {
  readonly chapter: Chapter;
  /** Steps since the chapter began. */
  readonly steps: number;
  /** Somebody has pressed space, so the time passes faster. */
  readonly isHurried?: boolean;
  /** He has heard the end, so he does not hear it a second time. */
  readonly isTold?: boolean;
}

const TIMING: Partial<Record<Chapter, { readonly seconds: number; readonly next: Chapter }>> = {
  builds: { seconds: LONG.builds, next: 'shows' },
  shows: { seconds: LONG.shows, next: 'runs' },
  enjoys: { seconds: 2.5, next: 'copies' },
  helps: { seconds: 7, next: 'copies' },
  copies: { seconds: 6.6, next: 'returns' },
  'throws back': { seconds: 1.7, next: 'runs' },
  returns: { seconds: 0.7, next: 'boasts' },
  'makes more': { seconds: 3.2, next: 'begs' },
};
/** So long the last note flies until it lies before us. */
const CALLS_SECONDS = 2.7;
/** So many times faster the worlds are copied for somebody who is in a hurry. */
const HASTE = 3;
/** After so many repairs everybody has understood, so he may leave the rest to Kirill. */
const REPAIRS_UNTIL_HELP = 3;

export const beginning: Story = { chapter: 'asks', steps: 0 };

const open = (chapter: Chapter): Story => ({ chapter, steps: 0 });

export const sayYes = (story: Story): Story => (story.chapter === 'asks' ? open('builds') : story);

/** How much is repaired. */
export interface Progress {
  readonly done: number;
  readonly all: number;
}

export const offersHelp = ({ chapter }: Story, { done, all }: Progress): boolean =>
  chapter === 'runs' && done >= REPAIRS_UNTIL_HELP && done < all;

export const askHelp = (story: Story, progress: Progress): Story =>
  offersHelp(story, progress) ? open('helps') : story;

/** He has run too far away from the world. In the end he may run away from the last question too. */
export const goAstray = (story: Story): Story =>
  ['runs', 'begs', 'is over'].includes(story.chapter)
    ? { ...open('asks again'), isTold: story.chapter !== 'runs' }
    : story;

export const sayNotYet = (story: Story): Story =>
  story.chapter === 'asks again' ? { ...story, ...open('throws back') } : story;

export const lookAround = (story: Story): Story =>
  story.chapter === 'boasts' ? open('makes more') : story;

export const callKirill = (story: Story): Story =>
  story.chapter === 'boasts' || story.chapter === 'begs' ? open('calls') : story;

/** He has read the last note. */
export const putAway = (story: Story): Story =>
  story.chapter === 'calls' ? open('is over') : story;

export const hurry = (story: Story): Story =>
  story.chapter === 'copies' ? { ...story, isHurried: true } : story;

/** How much of a chapter is over, from 0 to 1. */
export function partOf({ chapter, steps }: Story): number {
  const timing = TIMING[chapter];
  return timing ? Math.min(1, (steps * STEP_SECONDS) / timing.seconds) : 1;
}

const paceOf = ({ isHurried }: Story) => (isHurried ? HASTE : 1);

/** One step of the story. */
export function tell(story: Story, { done, all }: Progress): Story {
  const timing = TIMING[story.chapter];
  if (timing && partOf(story) === 1) return open(story.isTold ? 'is over' : timing.next);
  if (story.chapter === 'runs' && done === all) return open('enjoys');
  return { ...story, steps: story.steps + paceOf(story) };
}

export const isBuilt = ({ chapter }: Story): boolean => chapter !== 'asks' && chapter !== 'builds';

/** Is the world being built or shown, so that one can only watch? */
export const isFilm = ({ chapter }: Story): boolean => chapter === 'builds' || chapter === 'shows';

/** From the first screen until the visitor may run it is the robot who has the stage. */
export const isOpening = (story: Story): boolean => !isBuilt(story) || isFilm(story);

/** Seconds since the chapter began. `share` of the next step is over too. */
export const secondsOf = (story: Story, share = 0): number =>
  (story.steps + share * paceOf(story)) * STEP_SECONDS;

/** Seconds since the yes. After the building they begin again with every chapter. */
export function sinceYes(story: Story, share = 0): number {
  if (story.chapter === 'asks') return 0;
  const seconds = secondsOf(story, share);
  if (story.chapter === 'builds') return seconds;
  return seconds + (story.chapter === 'shows' ? LONG.builds : RUNS_AT);
}

/** How much of its way the last note has flown, from 0 to 1. */
export const calledPart = (story: Story, share = 0): number =>
  story.chapter === 'calls' ? Math.min(1, secondsOf(story, share) / CALLS_SECONDS) : 0;

/** Does the visitor do what he likes here? Whether his keys count already, `mayRun` knows. */
export const isFree = ({ chapter }: Story): boolean =>
  chapter === 'runs' || chapter === 'enjoys' || chapter === 'is over';

/** Is the visitor the one whom the picture is about? Then nothing may hide him. */
export const isAboutHim = (story: Story): boolean =>
  isFree(story) || story.chapter === 'asks again' || story.chapter === 'throws back';

/** The robot has come back with his question. When the camera is down again, the visitor may run while he waits. */
export const isFinale = ({ chapter }: Story): boolean =>
  ['returns', 'boasts', 'makes more', 'begs', 'calls'].includes(chapter);

/** Do his keys count now? In the end the camera leaves him, and only when it is down again he may run on. */
export const mayRun = (story: Story, isAbove: boolean): boolean =>
  !isAbove && (isFree(story) || isFinale(story));

/** Has he already seen that ours is one of 100? */
export const isEnd = (story: Story): boolean =>
  isFinale(story) || story.chapter === 'copies' || story.chapter === 'is over';
