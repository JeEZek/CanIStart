import type { Noise } from '../../shared/noise.ts';
import { timesOfCopies } from '../../world/worlds/copied.ts';
import { ARROW, MENU, MORE } from '../finale/program.ts';
import { type Chapter, type Story, secondsOf } from '../story.ts';
import { between, type Cue, thinOut } from './cues.ts';

/** The first worlds are stamped one by one. Of all the others one only hears some, softer, and higher and higher. */
const ONE_BY_ONE = 6;
const RESTS = 0.13;

function stamps(): Cue[] {
  const all = timesOfCopies();
  const first = all.slice(0, ONE_BY_ONE).map((since, i): Cue => {
    return { since, name: 'stamp', pitch: 0.97 + 0.03 * i };
  });
  const others = thinOut(all.slice(ONE_BY_ONE), RESTS).map((since): Cue => {
    const count = all.indexOf(since) + 1;
    return { since, name: 'stamp', loud: 0.5, pitch: 1.1 + 0.005 * count };
  });
  return [...first, ...others];
}

/** While the visitor goes to look around one hears that 99 more are coming. */
function more(): Cue[] {
  const count = Math.floor(MORE.long / RESTS);
  return Array.from({ length: count }, (_, i): Cue => {
    const since = 0.25 + i * RESTS;
    return { since, name: 'stamp', loud: 0.5, pitch: 1.05 + 0.3 * since };
  });
}

/** What is told without the visitor, in seconds since the chapter began. */
const CUES: Readonly<Partial<Record<Chapter, readonly Cue[]>>> = {
  // The robot leaps after somebody who has run away, lands beside him, and throws him back to the road.
  'asks again': [
    { since: 0.02, name: 'jump' },
    { since: 0.68, name: 'robot-lands' },
  ],
  'throws back': [
    { since: 0.02, name: 'spring' },
    { since: 0.15, name: 'carried' },
    { since: 1.66, name: 'bottom', loud: 0.8 },
  ],
  helps: [{ since: 0, name: 'flies-off' }],
  enjoys: [{ since: 1.15, name: 'card', loud: 0.9 }],
  copies: [
    { since: ARROW.atCorner, name: 'click' },
    { since: ARROW.atCorner + 0.04, name: 'line', loud: 0.8 },
    { since: MENU.opens, name: 'click' },
    { since: MENU.chooses, name: 'click' },
    ...stamps(),
  ],
  returns: [{ since: 0, name: 'robot-rises' }],
  'makes more': [{ since: 0.72, name: 'robot-sinks' }, ...more()],
  // The note flies, stops before us and unfolds.
  calls: [
    { since: 0.05, name: 'plane' },
    { since: 1.66, name: 'note', loud: 0.8 },
    { since: 2.05, name: 'note', loud: 0.6, pitch: 1.1 },
    { since: 2.5, name: 'card' },
  ],
};

/** What one hears of the story after the building. */
export function endingOf(now: Story, before: Story): readonly Noise[] {
  const cues = CUES[now.chapter];
  if (!cues) return [];
  return between(cues, now.chapter === before.chapter ? secondsOf(before) : -1, secondsOf(now));
}
