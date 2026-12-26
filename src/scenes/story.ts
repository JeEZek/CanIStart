import { STEP_SECONDS } from '../core/steps.ts';

export type Chapter =
  /** The robot waits: can I start? */
  | 'asks'
  /** The visitor runs around. */
  | 'runs';

export interface Story {
  readonly chapter: Chapter;
  /** Steps since the chapter began. */
  readonly steps: number;
}

export const beginning: Story = { chapter: 'asks', steps: 0 };

export const sayYes = (story: Story): Story =>
  story.chapter === 'asks' ? { chapter: 'runs', steps: 0 } : story;

/** One step of the story. */
export const tell = ({ chapter, steps }: Story): Story => ({ chapter, steps: steps + 1 });

export const secondsOf = ({ steps }: Story): number => steps * STEP_SECONDS;

/** May the visitor run around now? */
export const isFree = ({ chapter }: Story): boolean => chapter === 'runs';
