import { createSlap, SLAP_SECONDS } from '../ui/slap.ts';
import { clock, LONG } from '../world/building/clock.ts';
import { type Story, sinceYes } from './story.ts';
import * as texts from './texts.ts';

/** So many seconds after the yes the note of Kirill falls down. First one has to read what it covers. */
export const FALLS_AT = LONG.builds + 0.75;

/** The note has come to its corner, and there it opens as the list. */
export const isListOpen = (story: Story): boolean => sinceYes(story) > FALLS_AT + SLAP_SECONDS;

/** Kirill does not believe the robot: his note lands on the words that there are no mistakes. */
export function createChecks(): { draw(): void } {
  const slap = createSlap(texts.PLEASE_CHECK, texts.KIRILL, texts.NO_MISTAKES);
  return { draw: () => slap.draw(clock.value - FALLS_AT) };
}
