import { between, comeSoftly, type Dice, put, RATE, silence, type Wave } from './wave.ts';

/** After so many times its `fades` nothing is left of a tone. */
const GONE = 6.5;

/** A tone that keeps its height. Two multiplications for each sample are enough for it. */
function ring(hz: number, loud: number, fades: number, attack: number): Wave {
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
