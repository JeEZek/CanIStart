import { type Noise, QUIET } from '../../shared/noise.ts';
import { PLACES } from '../places.ts';
import type { Moment } from './moment.ts';

type Name = keyof typeof PLACES;
const NAMES = Object.keys(PLACES) as readonly Name[];

/** So many seconds the sign of joy waits, so that one hears first what has happened: the bell rings, the house slams shut. */
const WAITS: Readonly<Partial<Record<Name, number>>> = {
  alarm: 1.3,
  facade: 0.4,
  stairs: 0.3,
  car: 0.2,
};
const USUAL = 0.14;
/** So much later the list gets its tick, and the note of Kirill sticks to the thing. */
const AFTER_IT = { tick: 0.42, note: 0.85 };

const signs = (later: number): readonly Noise[] => [
  { name: 'tick', later: later + AFTER_IT.tick },
  { name: 'note', later: later + AFTER_IT.note },
];

/** Something is repaired. When Kirill does the rest it goes one after the other, and only the last one gets everything. */
export function joyOf({ story, done }: Moment, before: Moment): readonly Noise[] {
  const now = done.findIndex((isDone, i) => isDone && !before.done[i]);
  const name = NAMES[now];
  if (!name) return QUIET;
  if (story.chapter !== 'helps') {
    const later = WAITS[name] ?? USUAL;
    return [{ name: 'repaired', later }, ...signs(later)];
  }
  return done.every(Boolean)
    ? [{ name: 'repaired' }, ...signs(0)]
    : [{ name: 'repaired', loud: 0.7 }];
}
