import type { PerspectiveCamera } from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import { createCursor } from '../../ui/cursor.ts';
import { createEditor } from '../../ui/editor.ts';
import { FLOOR, HALF, PROP_OUT, WALL_TOP } from '../../world/map.ts';
import {
  arrowAt,
  COPIED_FROM,
  COPIED_UNTIL,
  countAt,
  sinceClick,
} from '../../world/worlds/copied.ts';
import { createPixels, type Place } from '../pixels.ts';
import { isFinale, type Story, secondsOf } from '../story.ts';
import * as texts from '../texts.ts';

/** When everything happens, in seconds since the camera has left him. */
const FRAME = { comes: 0.95, long: 0.6 };
export const ARROW = { comes: 1.2, atCorner: 1.82, draws: 2.22 };
export const MENU = { opens: 2.26, chooses: 2.88, closes: 2.98 };
/** The menu, from the lower right corner of the frame, and its word "Copy". There the name of the arrow hides nothing. */
const OPENS_AT = { x: 26, y: -70 };
const COPY = { x: 66, y: 24 };
/** So much room both of them need, also on a narrow phone, and so much the name of the arrow alone. In pixels. */
const ROOM = { menu: 190, name: 110 };
/** The line at the lower edge goes, or it would lie under the question. */
const LINE = { goes: 6.25, long: 0.3 };
/** After the last copy the arrow goes to where the robot will stand, in parts of the picture. */
const LEAVES = { long: 0.35, right: 0.72, down: 0.5 };
/** The first place lies partly outside of the picture, but the arrow never does. */
const RIGHTMOST = 0.86;
/** While the visitor goes to look around there come 99 more, and then the program closes. */
export const MORE = { long: 1.7, closes: 1.1, slides: 0.5 };
const RIPPLE = 0.35;

const atOnce = (part: number) => Number(part > 0);

const between = (from: Place, to: Place, part: number): Place => {
  const eased = smooth(part);
  return { x: from.x + (to.x - from.x) * eased, y: from.y + (to.y - from.y) * eased };
};

/**
 * The program of the robot comes back, and its arrow copies the world of the visitor. If it is calm nothing slides,
 * and the arrow only shows what it presses.
 */
export function createProgram(camera: PerspectiveCamera, canvas: HTMLElement, isCalm: boolean) {
  const editor = createEditor({
    title: texts.GAME,
    rows: ['worlds', 'checked', 'mistakes'],
    menu: [texts.COPY, texts.CHECK_FIRST],
    chosen: texts.COPY,
  });
  const cursor = createCursor(texts.ROBOT);
  const pixelsOf = createPixels(camera, canvas);
  const slide = isCalm ? atOnce : smooth;

  /** The corners of our world in the picture, and where the menu opens beside it. */
  function placesOfOurs() {
    const corners = [-1, 1].flatMap((side) => [
      pixelsOf(side * (HALF + PROP_OUT), FLOOR, HALF),
      pixelsOf(side * HALF, WALL_TOP, -HALF),
    ]);
    const [xs, ys] = [corners.map(({ x }) => x), corners.map(({ y }) => y)];
    const first = { x: Math.min(...xs) - 10, y: Math.min(...ys) - 10 };
    const last = { x: Math.max(...xs) + 10, y: Math.max(...ys) + 8 };
    const x = Math.min(last.x + OPENS_AT.x, canvas.clientWidth - ROOM.menu);
    return { first, last, menu: { x, y: last.y + OPENS_AT.y } };
  }
  type Ours = ReturnType<typeof placesOfOurs>;

  /** The arrow draws a frame around our world, takes "Copy" and puts one copy after the other down. */
  function arrow(now: number, { first, last, menu }: Ours): Place | null {
    const word = { x: menu.x + COPY.x, y: menu.y + COPY.y };
    if (isCalm) return now > MENU.opens && now < MENU.closes ? word : null;
    if (now < ARROW.comes) return null;
    if (now < ARROW.atCorner) {
      const side = { x: -90, y: canvas.clientHeight * 0.55 };
      return between(side, first, (now - ARROW.comes) / (ARROW.atCorner - ARROW.comes - 0.05));
    }
    if (now < ARROW.draws)
      return between(first, last, (now - ARROW.atCorner) / (ARROW.draws - ARROW.atCorner));
    if (now < MENU.chooses)
      return between(last, word, (now - MENU.opens - 0.3) / (MENU.chooses - MENU.opens - 0.34));
    const { x, z } = arrowAt(now);
    const goal = pixelsOf(x, FLOOR, z);
    const wide = canvas.clientWidth;
    goal.x = Math.min(goal.x, wide * RIGHTMOST, wide - ROOM.name);
    if (now < COPIED_FROM)
      return between(word, goal, (now - MENU.chooses - 0.06) / (COPIED_FROM - MENU.chooses - 0.08));
    const robot = { x: wide * LEAVES.right, y: canvas.clientHeight * LEAVES.down };
    return between(goal, robot, (now - COPIED_UNTIL) / LEAVES.long);
  }

  /** How far the ring around its last click is, from 0 to 1. */
  function clickAt(now: number): number {
    if (now < MENU.opens) return 0;
    if (now < MENU.chooses) return (now - MENU.opens) / RIPPLE;
    return (now < COPIED_FROM ? now - MENU.chooses : sinceClick(now)) / RIPPLE;
  }

  /** How much of the program is in the picture. */
  function partOf(story: Story, now: number, isUp: boolean): number {
    if (story.chapter === 'copies') return slide((now - FRAME.comes) / FRAME.long);
    if (story.chapter === 'makes more') return 1 - slide((now - MORE.closes) / MORE.slides);
    return Number(isUp && isFinale(story));
  }

  /** The numbers of the list, the tool and the line at the lower edge. */
  function tell({ chapter }: Story, now: number): void {
    const isMaking = chapter === 'copies';
    const count = isMaking ? countAt(now) : 99;
    const more = chapter === 'makes more' ? Math.floor(99 * Math.min(1, now / MORE.long)) : 0;
    editor.tell(1 + count + more, 1);
    editor.take(!isMaking || now > MENU.opens ? 'stamp' : now > ARROW.atCorner ? 'frame' : 'arrow');
    if (count === 99) editor.say(texts.COPIED);
    else if (count > 0) editor.say(texts.copying(count));
    else editor.say(now > ARROW.draws ? texts.SELECTED : texts.OPENED);
  }

  /** The orange frame around our world, as far as the arrow has drawn it. */
  function frame({ first, last }: Ours, to: Place | null, isChecked: boolean): void {
    const end = to ?? last;
    const [wide, high] = [end.x - first.x, end.y - first.y];
    const box = { x: first.x + wide / 2, y: end.y, wide, high };
    cursor.hold(isChecked ? texts.IS_CHECKED : texts.GAME, box);
  }

  return {
    /** After the camera has found its place. `isUp`: it is still above the worlds. */
    draw(story: Story, share: number, isUp: boolean): void {
      const now = secondsOf(story, share);
      const isMaking = story.chapter === 'copies';
      const part = partOf(story, now, isUp);
      editor.show(part, isMaking ? part * (1 - slide((now - LINE.goes) / LINE.long)) : 0);
      if (part > 0) tell(story, now);
      const isWaiting = isUp && ['returns', 'boasts'].includes(story.chapter);
      const ours = isMaking || isWaiting ? placesOfOurs() : null;
      const at = ours && isMaking ? arrow(now, ours) : null;
      if (at) cursor.show(at.x, at.y, clickAt(now));
      else cursor.hide();
      const isOpen = isMaking && now > MENU.opens && now < MENU.closes;
      editor.menu(isOpen && ours ? ours.menu : null, now > MENU.chooses);
      const isDrawing = isMaking && now < ARROW.draws;
      const hasFrame = isWaiting || (isMaking && now > (isCalm ? ARROW.draws : ARROW.atCorner));
      if (ours && hasFrame) frame(ours, isDrawing ? at : null, !isMaking || now > COPIED_UNTIL);
      else cursor.hold('', null);
    },
  };
}
