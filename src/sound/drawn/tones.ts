import { between, comeSoftly, type Dice, put, RATE, silence, together, type Wave } from './wave.ts';

/** After so many times its `fades` nothing is left of a tone. */
const GONE = 6.5;

interface Tone {
  readonly from: number;
  readonly to: number;
  /** Seconds in which it glides most of the way. */
  readonly glides: number;
  readonly attack: number;
  /** After so many seconds a third of it is left. */
  readonly fades: number;
  /** How loud the second, the third harmonic … are. */
  readonly over?: readonly number[];
}

/** A tone that glides from one height to another while it dies away. */
export function tone({ from, to, glides, attack, fades, over = [] }: Tone): Wave {
  const wave = silence(attack + fades * GONE);
  const [slower, softer] = [Math.exp(-1 / (glides * RATE)), Math.exp(-1 / (fades * RATE))];
  let phase = 0;
  let left = from - to;
  let loud = 1;
  for (let i = 0; i < wave.length; i++) {
    phase += ((to + left) * Math.PI * 2) / RATE;
    const sum = over.reduce(
      (all, one, k) => all + one * Math.sin(phase * (k + 2)),
      Math.sin(phase),
    );
    wave[i] = sum * loud;
    left *= slower;
    loud *= softer;
  }
  return comeSoftly(wave, attack);
}

/** A tone that keeps its height. Two multiplications for each sample are enough for it. */
export function ring(hz: number, loud: number, fades: number, attack: number): Wave {
  const wave = silence(attack + fades * GONE);
  const turn = (2 * Math.PI * hz) / RATE;
  const less = Math.exp(-1 / (fades * RATE));
  const [a, b] = [2 * less * Math.cos(turn), less * less];
  let [now, last] = [0, (-Math.sin(turn) / less) * loud];
  for (let i = 0; i < wave.length; i++) {
    wave[i] = now;
    [now, last] = [a * now - b * last, now];
  }
  return comeSoftly(wave, attack);
}

type Mode = readonly [hz: number, loud: number, fades: number];

/** Something solid is struck: it answers with a few tones that die away. With `dice` no two of them are equal. */
export function knock(modes: readonly Mode[], attack: number, dice?: Dice): Wave {
  const wave = silence(attack + Math.max(...modes.map(([, , fades]) => fades)) * GONE);
  for (const [hz, loud, fades] of modes) {
    const own = dice ? hz * between(dice, 0.975, 1.025) : hz;
    put(wave, ring(own, loud, fades, attack));
  }
  return wave;
}

/** A small wooden bar that rings softly. */
export const bar = (hz: number, fades = 0.32): Wave =>
  knock(
    [
      [hz, 1, fades],
      [hz * 2.004, 0.16, fades * 0.5],
      [hz * 3.98, 0.12, fades * 0.16],
    ],
    0.003,
  );

/** Something soft and heavy comes down. */
export const thump = (from: number, to: number, fades: number): Wave =>
  tone({ from, to, glides: 0.022, attack: 0.003, fades, over: [0.35, 0.12] });

/** A cork: a small tone that runs up and is gone. */
export const cork = (from: number, to: number, fades: number): Wave =>
  together(
    0.24,
    [tone({ from, to, glides: 0.03, attack: 0.0025, fades, over: [0.14] })],
    [thump(150, 95, 0.03), 0, 0.5],
  );

/** A bubble in the water: a small tone that rises while it dies. The larger it is, the lower. */
export function bubble(hz: number, rises: number, slower: number): Wave {
  const damp = (0.0433 * hz + 0.0007 * hz ** 1.5) / slower;
  const wave = silence(Math.min(0.5, GONE / damp));
  const softer = Math.exp(-damp / RATE);
  let phase = 0;
  let loud = 1;
  for (let i = 0; i < wave.length; i++) {
    phase += (hz * (1 + (rises * damp * i) / RATE) * Math.PI * 2) / RATE;
    wave[i] = Math.sin(phase) * loud;
    loud *= softer;
  }
  return comeSoftly(wave, 0.0015);
}
