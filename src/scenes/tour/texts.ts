import type { Sheet } from '../../ui/sheet.ts';
import type { Speed } from './result.ts';

/** The result of the tour in words. */
export function sheetOf({ average, longestStopMs }: Speed): Sheet {
  return {
    title: `${average.toFixed(0)} frames per second`,
    sum: `Longest single stop: ${longestStopMs} ms`,
  };
}
