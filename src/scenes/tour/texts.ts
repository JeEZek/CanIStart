import type { Sheet } from '../../ui/sheet.ts';
import type { Speed, TourResult } from './result.ts';

export const SENDING = 'Sending…';
export const SENT = 'Sent. Thank you!';
export const NOT_SENT = 'Not sent. Please copy it.';

const WORTH_NOTHING = 'so these numbers are worth nothing. Please open the page again.';
const HEAD = ['Frames per second', 'On average', 'Slowest second', 'Slowest 1\u00a0%'];
/** A part that the tour has not reached. */
const NOTHING = '–';

const row = (name: string, { pictures, average, slowestSecond, slowestPercent }: Speed) => [
  name,
  ...[average, slowestSecond, slowestPercent].map((one) =>
    pictures === 0 ? NOTHING : one.toFixed(0),
  ),
];

function notesFor({ ended, wasHidden, lostFocus }: TourResult): string[] {
  const notes: string[] = [];
  if (wasHidden) notes.push(`The page was hidden for a while, ${WORTH_NOTHING}`);
  else if (lostFocus) notes.push(`You did something else for a while, ${WORTH_NOTHING}`);
  if (ended === 'stopped') notes.push('The tour was stopped before its end.');
  if (ended === 'without 3D') notes.push('The browser took the 3D picture away before the end.');
  return notes;
}

/** The result of the tour in words. */
export function sheetOf(result: TourResult): Sheet {
  const { whole, waits, builds, runs, ends } = result;
  return {
    title: `${whole.average.toFixed(0)} frames per second`,
    notes: notesFor(result),
    table: [
      HEAD,
      row('The whole tour', whole),
      row('The robot waits', waits),
      row('He builds', builds),
      row('The visitor runs', runs),
      row('99 more worlds', ends),
    ],
    sum: `Longest single stop: ${whole.longestStopMs} ms`,
    small: [
      `${result.system}, ${result.chip}`,
      `Window ${result.windowWidth} × ${result.windowHeight}, density ${result.density}, drawn ${result.drawnWidth} × ${result.drawnHeight} pixels, ${result.cores} processor cores`,
      `One picture in full beauty took ${result.pictureMs} ms, the curtain opened after ${result.opensAfterMs} ms`,
      ...result.looks,
      result.browser,
    ],
    copy: 'Copy',
    copied: 'Copied',
  };
}
