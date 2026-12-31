import type { Noise, NoiseName } from '../../shared/noise.ts';
import { TIMES as SLAP } from '../../ui/slap.ts';
import { LANDS_AT, LETS_GO } from '../../world/building/arrival.ts';
import { HOUSES_AT, reaches, THINGS_AT } from '../../world/building/arrow.ts';
import { type Layer, partOf, RUNS_AT, SPANS } from '../../world/building/clock.ts';
import { dice } from '../../world/dice.ts';
import { type Point, START } from '../../world/map.ts';
import { FALLS_AT } from '../checks.ts';
import { type Story, sinceYes } from '../story.ts';
import { between, type Cue, thinOut } from './cues.ts';

/** The four sides of the frame and the longest roads, as parts of the time in which they are drawn. */
const SIDES = [0.1, 0.33, 0.56, 0.79];
const ROADS = [0.13, 0.38, 0.63, 0.88];
/** Everything is there, and he switches on the colour. */
const RENDERS = SPANS.colour[0] - 0.12;

const at = (layer: Layer, part = 0): number =>
  SPANS[layer][0] + (SPANS[layer][1] - SPANS[layer][0]) * part;

/** One line after the other, each of them a little higher. */
const draw = (layer: Layer, parts: readonly number[], loud: number, low: number): Cue[] =>
  parts.map((part) => ({ since: at(layer, part), name: 'line', loud, pitch: low + 0.3 * part }));

interface Grown {
  readonly name: NoiseName;
  readonly layer: 'trees' | 'houses' | 'things';
  /** One hears it so much later than the arrow comes there: a tree when it stands up, a house when it falls down. */
  readonly later: number;
  /** After it the next one waits so long. */
  readonly rests: number;
  readonly loud: readonly [first: number, last: number];
}
const GROWN: readonly Grown[] = [
  { name: 'tree', layer: 'trees', later: 0.09, rests: 0.117, loud: [1, 0.34] },
  { name: 'house', layer: 'houses', later: -0.02, rests: 0.117, loud: [0.9, 0.9] },
  { name: 'thing', layer: 'things', later: -0.02, rests: 0.134, loud: [0.85, 0.7] },
];
/** They come from so far to the left and to the right. */
const ASIDE = 5;
/** Asking the arrow for every tree would take a while, and nobody hears so many. */
const EVERY_THIRD = 3;

/** What comes one by one is heard when one sees it: trees pop up like bubbles, houses are set down like blocks. */
function grow({ name, layer, later, rests, loud }: Grown, places: readonly Point[]): Cue[] {
  const roll = dice(places.length);
  const [first, last] = loud;
  const moments = places.map((place) => reaches(layer, place) + later);
  return thinOut(moments, rests).map((since) => {
    const part = partOf(layer, since);
    const x = START.x + (roll() * 2 - 1) * ASIDE;
    const strength = first + (last - first) * part;
    return { since, name, at: { x, z: START.z }, loud: strength, pitch: 0.9 + 0.2 * part };
  });
}

/** Everything until the visitor has landed on the road, in seconds since the yes. */
function cuesOf(trees: readonly Point[]): readonly Cue[] {
  const some = trees.filter((_, i) => i % EVERY_THIRD === 0);
  const places = { trees: some, houses: HOUSES_AT, things: THINGS_AT };
  return [
    { since: 0.12, name: 'line', loud: 0.7 },
    { since: 0.7, name: 'click' },
    ...draw('outline', SIDES, 0.75, 0.89),
    { since: at('outline', 1) - 0.02, name: 'click', loud: 0.8 },
    { since: at('ground') + 0.02, name: 'unroll' },
    ...draw('roads', ROADS, 0.6, 0.93),
    { since: at('lake'), name: 'click', loud: 0.7 },
    { since: at('lake') + 0.05, name: 'lake' },
    ...GROWN.flatMap((grown) => grow(grown, places[grown.layer])),
    { since: at('sky') + 0.02, name: 'sky' },
    { since: RENDERS, name: 'click' },
    { since: RENDERS + 0.06, name: 'ding' },
    { since: RENDERS + 0.75, name: 'colour', loud: 0.55 },
    { since: FALLS_AT + SLAP.falls, name: 'slap' },
    { since: FALLS_AT + SLAP.sticks, name: 'flies-off' },
    { since: FALLS_AT + SLAP.sticks + SLAP.flies, name: 'note', loud: 0.7 },
    { since: RUNS_AT + LETS_GO - 1.15, name: 'carried' },
    { since: RUNS_AT + LETS_GO, name: 'click', loud: 0.7 },
    { since: RUNS_AT + LANDS_AT, name: 'bottom' },
  ];
}

/** How the world is built. */
export function createOpening(trees: readonly Point[]) {
  const cues = cuesOf(trees);
  /** Nobody hears it a second time. */
  let told = 0;
  return (story: Story): readonly Noise[] => {
    const now = sinceYes(story);
    if (now <= told) return [];
    const from = told;
    told = now;
    return between(cues, from, now);
  };
}
