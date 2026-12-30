/** Some noises are drawn sample by sample. So nothing is loaded, and a test can look at them without a sound card. */
export const RATE = 32000;
export type Wave = Float32Array<ArrayBuffer>;
/** A row of numbers from 0 to 1. */
export type Dice = () => number;

/** It looks random and is always the same for the same seed. */
export function createDice(seed: number): Dice {
  let now = seed | 0;
  return () => {
    now = (now + 0x6d2b79f5) | 0;
    let t = Math.imul(now ^ (now >>> 15), 1 | now);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const between = (dice: Dice, from: number, to: number): number =>
  from + (to - from) * dice();

export const silence = (seconds: number): Wave => new Float32Array(Math.ceil(seconds * RATE));

/** So much of its way a value goes with every sample when it follows something that changes `hz` times in a second. */
export const follows = (hz: number): number => 1 - Math.exp((-2 * Math.PI * hz) / RATE);

/** Lays one noise into another one, `at` seconds after its beginning. */
export function put(into: Wave, wave: Wave, at = 0, loud = 1): void {
  const first = Math.max(0, Math.round(at * RATE));
  const last = Math.min(into.length, first + wave.length);
  for (let i = first; i < last; i++) into[i] = (into[i] ?? 0) + (wave[i - first] ?? 0) * loud;
}

type Part = readonly [wave: Wave, at?: number, loud?: number];

export function together(seconds: number, ...parts: readonly Part[]): Wave {
  const all = silence(seconds);
  for (const [wave, at, loud] of parts) put(all, wave, at, loud);
  return all;
}

/** Its first moment: it comes within `attack` seconds, or one would hear a click. */
export function comeSoftly(wave: Wave, attack: number): Wave {
  const steps = Math.min(wave.length, Math.round(attack * RATE));
  for (let i = 0; i < steps; i++)
    wave[i] = (wave[i] ?? 0) * (0.5 - 0.5 * Math.cos((Math.PI * i) / steps));
  return wave;
}

/** Takes the high end away. */
export function soften(wave: Wave, below: number): Wave {
  const part = follows(below);
  let [once, twice] = [0, 0];
  for (let i = 0; i < wave.length; i++) {
    once += ((wave[i] ?? 0) - once) * part;
    twice += (once - twice) * part;
    wave[i] = twice;
  }
  return wave;
}
