import type { Sheet } from '../../ui/sheet.ts';
import type { Speed, TourResult } from './result.ts';

const HEAD = ['Frames per second', 'On average', 'Slowest second', 'Slowest 1\u00a0%'];
/** A part that the tour has not reached. */
const NOTHING = '–';

const row = (name: string, { pictures, average, slowestSecond, slowestPercent }: Speed) => [
  name,
  ...[average, slowestSecond, slowestPercent].map((one) =>
    pictures === 0 ? NOTHING : one.toFixed(0),
  ),
];

/** The result of the tour in words. */
export function sheetOf(result: TourResult): Sheet {
  const { whole, waits, builds, runs, ends } = result;
  return {
    title: `${whole.average.toFixed(0)} frames per second`,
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
      result.browser,
    ],
  };
}
