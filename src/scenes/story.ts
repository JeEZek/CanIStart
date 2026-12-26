export type Chapter =
  /** The robot waits: can I start? */
  | 'asks'
  /** The visitor runs around. */
  | 'runs';

export interface Story {
  readonly chapter: Chapter;
}

export const beginning: Story = { chapter: 'asks' };

export const sayYes = (story: Story): Story =>
  story.chapter === 'asks' ? { chapter: 'runs' } : story;

/** May the visitor run around now? */
export const isFree = ({ chapter }: Story): boolean => chapter === 'runs';
