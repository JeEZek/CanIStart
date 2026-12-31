import type { Noise, NoiseName } from '../shared/noise.ts';
import { createBank } from './bank.ts';
import { createChoice } from './choice.ts';
import { hearFrom, type Place } from './distance.ts';
import { DRAWINGS } from './drawn/index.ts';
import { type Output, openOutput } from './output.ts';
import { playOnce } from './player.ts';
import { SOUNDS, type Sound } from './table.ts';
import { type Take, takesOf } from './takes.ts';

/** After so many steps the game runs smoothly, and there is time to draw. */
const DRAWS_AFTER = 30;
/** Softer than this it is not played at all. */
const SOFTEST = 0.05;
/** No noise is quite like the one before: its height and its strength change a little. */
const CHANGES = 0.05;
const STRENGTH = { least: 0.82, more: 0.3 };
/** The files are louder than they are played, or packing them would cost their quiet parts. */
const RECORDED = 0.2;
/** On a phone only a finger that is lifted again counts as a press. */
const PRESSES = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'] as const;

const entries = Object.entries(SOUNDS).map(([name, sound]) => [name, takesOf(sound)] as const);
const TAKES = Object.fromEntries(entries) as Readonly<Record<NoiseName, readonly Take[]>>;
const unique = [...new Set(Object.values(TAKES).flat())];
const DRAWN = unique.filter((take) => 'draw' in take);
/** The drawings come first, because the robot begins to build with the first press. */
const ALL = [...DRAWN, ...unique.filter((take) => 'load' in take)];

const changesOf = (sound: Sound): number =>
  ('drawn' in sound ? DRAWINGS[sound.drawn].changes : null) ?? CHANGES;

/** Plays what one hears of the game. Before somebody has pressed something nothing is heard and nothing is loaded. */
export function createSpeaker() {
  const bank = createBank();
  const choose = createChoice(Math.random);
  let output: Output | null = null;
  let him: Place = { x: 0, z: 0 };
  let steps = 0;
  let isOn = false;
  let isPressed = false;

  function open(): void {
    if (!isOn || !isPressed) return;
    output ??= openOutput();
    output.wake();
    bank.prepare(ALL, () => isOn);
  }
  const press = (event: Event) => {
    // A key that is held says so again and again, and every time it would ask for a recording that is missing.
    if ('repeat' in event && event.repeat) return;
    isPressed = true;
    open();
  };
  for (const kind of PRESSES) addEventListener(kind, press, true);

  /** Something has happened, for example somebody has pressed a button. */
  function play({ name, at, loud = 1, pitch = 1, later = 0 }: Noise): void {
    const { loud: near, side } = at ? hearFrom(him, at) : { loud: 1, side: 0 };
    if (!isOn || !output?.isAwake || loud * near < SOFTEST) return;
    const takes = TAKES[name];
    const chosen = choose(name, takes.length, performance.now() / 1000 + later);
    const take = chosen === null ? null : takes[chosen];
    const ready = take && bank.find(take);
    if (!ready) return;
    const sound = SOUNDS[name];
    const strength = STRENGTH.least + STRENGTH.more * Math.random();
    const height = 1 + (Math.random() * 2 - 1) * changesOf(sound);
    playOnce(output, ready, {
      loud: loud * near * strength * sound.loud * ('draw' in take ? 1 : RECORDED),
      side,
      pitch: pitch * height * sound.pitch,
      echo: sound.echo,
      later,
    });
  }

  return {
    play,
    /** What has happened in one step of the game. `place` is where he is who hears it. */
    step(noises: readonly Noise[], place: Place): void {
      him = place;
      if (++steps === DRAWS_AFTER && isOn && !isPressed) bank.prepare(DRAWN, () => isOn);
      noises.forEach(play);
    },
    /** Somebody wants to hear something, or he does not. */
    turn(to: boolean): void {
      isOn = to;
      output?.turn(to);
      open();
    },
  };
}
