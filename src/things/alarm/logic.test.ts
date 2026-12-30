import { expect, test } from 'vitest';
import { NO_WISH, type Wish } from '../../core/input.ts';
import { STILL, type Walker } from '../../core/walk.ts';
import { actOf } from './act.ts';
import { type Alarm, finish, gripOf, isRepaired, start, step } from './logic.ts';
import { toeOf } from './sock/knots.ts';
import { NEEDS } from './swing.ts';

/** What he presses. `steps` counts from the moment when he takes the toe. */
type Player = (alarm: Alarm, steps: number) => Wish;

const visitor = { ...STILL, x: -0.3, z: 0.9 };
const level = () => 0;
const nothing: Player = () => NO_WISH;
const press = (right: number): Wish => ({ ...NO_WISH, right });

/** The next step. Whoever hangs there goes where the bell takes him. */
const next = (alarm: Alarm, wish: Wish, isHeld = false, him: Walker = visitor): Alarm =>
  step(alarm, actOf(alarm)?.walker ?? him, isHeld, wish, level);

/** Everything that happens in so many seconds. If he is not there yet, he takes the toe first. */
function film(player: Player, seconds: number, from = start): readonly Alarm[] {
  const all = [from.does === 'waits' ? next(from, NO_WISH, true) : from];
  for (let i = 0; i < seconds * 60; i++) {
    const last = all.at(-1) ?? from;
    all.push(next(last, player(last, i)));
  }
  return all;
}
const play = (player: Player, seconds: number, from = start): Alarm =>
  film(player, seconds, from).at(-1) ?? from;

/** He presses the arrow that lights up. */
const arrows: Player = ({ swing }) => press(swing.way);
/** With the mouse or a finger on the toe he pulls it to and fro. */
const drags: Player = ({ swing }) => ({ ...press(swing.way * 0.5), grabs: 'far' });
/** On a phone he taps on the arrow. A tap has no direction, it looks like a jump. */
const taps: Player = ({ swing }) => ({ ...NO_WISH, jump: !swing.isPushed });
/** With the mouse he clicks on the arrow: as long as he presses he wants to go there, and at the end it is a jump. */
const clicks: Player = ({ swing }, i) =>
  i % 9 < 6 && !swing.isPushed ? press(swing.way) : { ...NO_WISH, jump: i % 9 === 6 };

const PLAYERS: Readonly<Record<string, readonly [Player, number]>> = {
  'presses the arrow that lights up': [arrows, 3.5],
  'pulls the toe to and fro with the mouse or a finger': [drags, 3.5],
  'taps on the arrow with a finger': [taps, 3.5],
  'clicks on the arrow with the mouse': [clicks, 3.5],
  'holds one arrow all the time': [() => press(1), 9],
  'changes the arrows much too fast': [(_, i) => press(i % 20 < 10 ? 1 : -1), 9],
  'only presses the wrong one': [({ swing }) => press(-swing.way), 9],
  'does nothing at all': [nothing, 9],
};

test('broken: while nobody comes the sock hangs in the bell, and its toe is in his reach', () => {
  let now = start;
  for (let i = 0; i < 600; i++) now = next(now, NO_WISH);
  expect(isRepaired(now)).toBe(false);
  expect(actOf(now)).toBeNull();
  const { y } = gripOf(now)?.at ?? { y: 9 };
  expect(y).toBeGreaterThan(0.8);
  expect(y).toBeLessThan(1.5);
});

test.each(Object.entries(PLAYERS))('repaired: whoever %s gets it out', (_, [player, seconds]) => {
  const now = play(player, seconds);
  expect(isRepaired(now)).toBe(true);
  expect(gripOf(now)).toBeNull();
});

test('being repaired: with every good swing he gets higher, and the sock slips out a little more', () => {
  const all = film(arrows, 3.5).filter(({ does }) => does === 'swings');
  const highest = (goods: number) =>
    Math.max(
      ...all
        .filter(({ swing }) => swing.goods === goods)
        .map(({ swing }) => swing.angle * swing.way),
    );
  for (let goods = 2; goods < NEEDS; goods++)
    expect(highest(goods)).toBeGreaterThan(highest(goods - 1) + 0.1);
  expect(all.at(-1)?.slip.at).toBeGreaterThan(NEEDS - 1.5);
  // One hears that something gives way, but the bell is still dull.
  expect(all.at(-1)?.strokes).toHaveLength(NEEDS - 1);
  expect(all.at(-1)?.strokes.every(({ loud }) => loud < 0.4)).toBe(true);
});

test('the arrow shows where he swings now, and says when he has pressed it', () => {
  for (const alarm of film(arrows, 2.5).filter(({ does }) => does === 'swings')) {
    const { arrow } = actOf(alarm) ?? {};
    expect(arrow?.to).toBe(alarm.swing.way);
    expect(arrow?.isDown).toBe(alarm.swing.isPushed);
  }
});

test('the last swing throws him off to the right, and he comes down in front of the bell', () => {
  const all = film(arrows, 4.5);
  const flies = all.filter(({ does }) => does === 'flies');
  expect(flies[0]?.swing.angle).toBeGreaterThan(0.6);
  expect(Math.max(...flies.map(({ him }) => him.y))).toBeGreaterThan(1.8);
  const lands = all.at(-1);
  expect(lands?.does).toBe('waits');
  expect(lands?.him.y).toBeCloseTo(0);
  expect(lands?.him.z).toBeGreaterThan(1.5);
  // Whoever steers comes down somewhere else.
  const thrown = all.find(({ does }) => does === 'flies') ?? start;
  expect(play(() => press(-1), 1, thrown).him.x).toBeLessThan((lands?.him.x ?? 0) - 1);
});

test('he never jumps from one place to another one', () => {
  let last: Walker = visitor;
  for (const alarm of film(arrows, 4.5)) {
    const { walker } = actOf(alarm) ?? { walker: last };
    expect(Math.hypot(walker.x - last.x, walker.y - last.y, walker.z - last.z)).toBeLessThan(0.3);
    last = walker;
  }
});

test.each([
  ['the key that leads away', { ...NO_WISH, ahead: -1 }],
  ['space', { ...NO_WISH, jump: true, grabs: 'near' }],
] as const)('he lets go with %s, and what he has done stays', (_, wish) => {
  const swings = play(nothing, 0.4, play(arrows, 1.7));
  expect(swings.swing.goods).toBeGreaterThan(0);
  const gone = next(swings, wish);
  expect(actOf(gone)).toBeNull();
  // Whoever still holds space does not take it again at once.
  expect(gripOf(gone)).toBeNull();
  let rested = gone;
  for (let i = 0; i < 60; i++) rested = next(rested, { ...NO_WISH, grabs: 'near' });
  expect(gripOf(rested)).toBeNull();
  for (let i = 0; i < 60; i++) rested = next(rested, NO_WISH);
  expect(gripOf(rested)).not.toBeNull();
  expect(play(nothing, 0.1, rested).swing.goods).toBe(swings.swing.goods);
});

test('whoever comes running with the key ahead does not let go by mistake', () => {
  expect(play(() => ({ ...NO_WISH, ahead: 1 }), 1).does).toBe('swings');
});

test('the story takes him away: the sock dangles alone and calms down', () => {
  const swings = play(arrows, 1);
  let now = step(swings, { ...STILL, x: 40 }, false, NO_WISH, level);
  expect(actOf(now)).toBeNull();
  for (let i = 0; i < 900; i++) now = next(now, NO_WISH);
  const [toe, rests] = [toeOf(now.sock), toeOf(start.sock)];
  expect(Math.hypot(toe.x - rests.x, toe.y - rests.y, toe.z - rests.z)).toBeLessThan(0.1);
});

test('repaired: the free bell rings loud and for a long time', () => {
  let now = finish(start);
  const heard = new Set<number>();
  for (let i = 0; i < 300; i++) {
    now = next(now, NO_WISH);
    for (const { at } of now.strokes) heard.add(at);
  }
  expect(heard.size).toBeGreaterThan(8);
  expect(isRepaired(now)).toBe(true);
});

test('finished: from every state the sock is out at once, twice is like once', () => {
  for (const alarm of [start, play(arrows, 0.1), play(arrows, 1.5)]) {
    const done = finish(alarm);
    expect(isRepaired(done)).toBe(true);
    expect(gripOf(done)).toBeNull();
    expect(actOf(done)?.deed ?? 'flies').toBe('flies');
    expect(finish(done)).toBe(done);
  }
});
