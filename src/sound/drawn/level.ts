import { follows, RATE, type Wave } from './wave.ts';

/** An ear hears little of what is below these two, in hertz. */
const LOW = [107.7, 737.9] as const;
/** What is very low is hardly heard, but it still counts so much. */
const RUMBLES = 0.13;
const MIDDLE = 1.25;
/** The loudest moment counts, it is so many seconds long. */
const MOMENT = 0.04;
/** Below this nobody hears the end of a noise any more. */
const SILENT = 0.0008;
const LOUDEST = 0.9;
const FADES = 0.006;

/** How loud it is for an ear. */
export function loudnessOf(wave: Wave): number {
  const [first, second] = [follows(LOW[0]), follows(LOW[1])];
  const long = Math.round(MOMENT * RATE);
  const powers = new Float32Array(long);
  let [a, b, sum, most] = [0, 0, 0, 0];
  for (let i = 0; i < wave.length; i++) {
    const all = wave[i] ?? 0;
    a += (all - a) * first;
    const above = all - a;
    b += (above - b) * second;
    const heard = (above - b) * MIDDLE;
    const power = heard * heard + all * all * RUMBLES;
    sum += power - (powers[i % long] ?? 0);
    powers[i % long] = power;
    most = Math.max(most, sum);
  }
  return Math.sqrt(most / long);
}

/** Makes it as loud as asked, in decibels, and cuts off the end that nobody hears. */
export function level(whole: Wave, db: number): Wave {
  const times = 10 ** (db / 20) / (loudnessOf(whole) || 1);
  let ends = whole.length;
  while (ends > 0 && Math.abs(whole[ends - 1] ?? 0) * times < SILENT) ends--;
  const wave = whole.slice(0, ends);
  const fades = Math.min(ends, Math.round(FADES * RATE));
  for (let i = 0; i < ends; i++) {
    const loud = Math.max(-LOUDEST, Math.min(LOUDEST, (wave[i] ?? 0) * times));
    wave[i] = loud * Math.min(1, (ends - 1 - i) / fades);
  }
  return wave;
}
