import type { Sheet } from '../../ui/sheet.ts';
import type { Speed } from './result.ts';

const HEAD = ['Frames per second', 'On average', 'Slowest second', 'Slowest 1\u00a0%'];

const row = (name: string, { average, slowestSecond, slowestPercent }: Speed) => [
  name,
  ...[average, slowestSecond, slowestPercent].map((one) => one.toFixed(0)),
];

/** The result of the tour in words. */
export function sheetOf(whole: Speed): Sheet {
  return {
    title: `${whole.average.toFixed(0)} frames per second`,
    table: [HEAD, row('The whole tour', whole)],
    sum: `Longest single stop: ${whole.longestStopMs} ms`,
  };
}
