import { bubble, ring } from './tones.ts';
import { between, type Dice, follows, put, silence, soften, together, type Wave } from './wave.ts';

/** How loud something is after such a part of its time, from 0 to 1. */
type Shape = (part: number) => number;

/** It comes until `top` and goes until the end. */
export const hill =
  (top: number, falls: number): Shape =>
  (part) =>
    part < top
      ? 0.5 - 0.5 * Math.cos((Math.PI * part) / top)
      : (1 - (part - top) / (1 - top)) ** falls;

interface Hush {
  readonly seconds: number;
  /** Only what is between these two is left, in hertz. */
  readonly above: number | ((part: number) => number);
  readonly below: number | ((part: number) => number);
  readonly shape: Shape;
}

/** Air, cloth, water: noise without its low and its high end. The high end is cut three times, so it never hisses. */
export function hush(dice: Dice, { seconds, above, below, shape }: Hush): Wave {
  const wave = silence(seconds);
  const at = (what: Hush['above'], part: number) => (typeof what === 'number' ? what : what(part));
  const high = [0, 0, 0];
  const low = [0, 0];
  let [cutsHigh, cutsLow] = [0, 0];
  for (let i = 0; i < wave.length; i++) {
    const part = i / wave.length;
    if (i % 32 === 0) {
      cutsHigh = follows(at(below, part) * 1.25);
      cutsLow = follows(at(above, part));
    }
    let now = dice() * 2 - 1;
    for (let k = 0; k < high.length; k++)
      now = high[k] = (high[k] ?? 0) + (now - (high[k] ?? 0)) * cutsHigh;
    for (let k = 0; k < low.length; k++) {
      low[k] = (low[k] ?? 0) + (now - (low[k] ?? 0)) * cutsLow;
      now -= low[k] ?? 0;
    }
    wave[i] = now * shape(part) * 3;
  }
  return wave;
}

/** Something flies past and gets higher or lower. */
export const whoosh = (dice: Dice, seconds: number, from: number, to: number, top: number): Wave =>
  hush(dice, {
    seconds,
    above: (part) => (from + (to - from) * part) * 0.55,
    below: (part) => from + (to - from) * part,
    shape: hill(top, 2),
  });

/** Many small dry ticks. */
function ticks(dice: Dice, seconds: number, count: number, shape: Shape): Wave {
  const wave = silence(seconds + 0.05);
  for (let i = 0; i < count; i++) {
    const part = dice();
    const loud = shape(part) * between(dice, 0.2, 1) * (dice() < 0.5 ? -1 : 1);
    const hz = 700 * (2600 / 700) ** dice();
    put(wave, ring(hz, loud, between(dice, 0.001, 0.003), 0.0007), part * seconds);
  }
  return wave;
}

/** Paper that moves: ticks over a little air. */
export const rustle = (dice: Dice, seconds: number, count: number, top = 0.3): Wave =>
  soften(
    together(
      seconds + 0.05,
      [ticks(dice, seconds, count, hill(top, 1.4)), 0, 0.5],
      [hush(dice, { seconds, above: 500, below: 1900, shape: hill(top, 1.6) }), 0, 0.7],
    ),
    3200,
  );

/** Many bubbles between these two heights, most of them at the beginning. */
export function bubbles(dice: Dice, seconds: number, count: number, from: number, to: number) {
  const wave = silence(seconds + 0.2);
  for (let i = 0; i < count; i++) {
    const part = dice() ** 1.2;
    const hz = from * (to / from) ** dice();
    const loud = between(dice, 0.25, 1) * (from / hz) ** 0.4;
    put(wave, bubble(hz, between(dice, 0.06, 0.2), 1.3), part * seconds, loud);
  }
  return wave;
}
