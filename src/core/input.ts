import { isOnStick, isStickOver, REACH, type Stick } from './stick.ts';

/** What the person wants right now. `right` and `ahead` go from -1 to 1, together never longer than 1. */
export interface Wish {
  readonly right: number;
  readonly ahead: number;
  readonly jump: boolean;
  /** He wants to hold what is orange: only if it is near, or he runs there first because somebody has pressed on it. */
  readonly grabs?: 'near' | 'far';
}

export const NO_WISH: Wish = { right: 0, ahead: 0, jump: false };

/** A place in the picture: 0 is its middle, 1 its right or upper edge and -1 the opposite one. */
export interface InPicture {
  readonly right: number;
  readonly up: number;
}

/** A place on the page, in pixels. */
export interface Point {
  readonly x: number;
  readonly y: number;
}

/** How a press makes him run. */
interface Pull {
  /** From here a finger pulls him. Without it he runs towards the mouse. */
  readonly start: Point | null;
  /** So many pixels away he runs at full speed. */
  readonly far: number;
}

/** The mouse or the finger that makes him run. */
interface Drag extends Pull {
  readonly id: number;
  /** It began on something orange, so he holds it as long as this lasts. */
  readonly grabs: boolean;
  now: Point;
}

const DIRECTIONS: Readonly<Record<string, readonly [right: number, ahead: number]>> = {
  ArrowUp: [0, 1],
  KeyW: [0, 1],
  ArrowDown: [0, -1],
  KeyS: [0, -1],
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
};

const FAR = { finger: 75, mouse: 200 };
const TAP_MS = 250;
const TAP_PIXELS = 10;

/** Cmd+S belongs to the browser, not to the game. */
export const isShortcut = ({ metaKey, ctrlKey, altKey }: KeyboardEvent): boolean =>
  metaKey || ctrlKey || altKey;

/** Nobody runs faster because he runs diagonally. */
export function shorten(right: number, ahead: number): { right: number; ahead: number } {
  const length = Math.max(1, Math.hypot(right, ahead));
  return { right: right / length, ahead: ahead / length };
}

/** As long as there is a stick on the page, only the finger on it makes him run. Null: this one does not. */
function pullOf(now: Point, isMouse: boolean, grabs: boolean, middle: Point | null): Pull | null {
  if (isMouse && !grabs) return { start: null, far: FAR.mouse };
  if (!middle) return { start: now, far: FAR.finger };
  if (grabs) return { start: now, far: REACH };
  return isOnStick(now, middle) ? { start: middle, far: REACH } : null;
}

/**
 * Listens to keys, mouse and fingers: hold to run, tap or press space to jump. Ask once per step.
 * He runs towards the mouse, so say where in the picture he is.
 * While `isPaused` says yes, for example because something lies over the game, nobody wants anything.
 * `isOrange` knows whether something that he can grab is at this place of the picture. Space grabs what is near.
 * On a phone there is a `stick` for the thumb.
 */
export function listen(
  canvas: HTMLElement,
  isPaused: () => boolean,
  isOrange: (x: number, y: number) => boolean,
  stick: Stick | null = null,
): (him: InPicture) => Wish {
  const held = new Set<string>();
  const presses = new Map<number, Point & { readonly at: number }>();
  let drag: Drag | null = null;
  let jump = false;

  function letGo(): void {
    held.clear();
    presses.clear();
    drag = null;
    jump = false;
  }

  addEventListener('keydown', (event) => {
    // While Cmd is held a Mac does not say when a letter is released.
    if (isShortcut(event)) return held.clear();
    held.add(event.code);
    if (event.code === 'Space' && !event.repeat) jump = true;
  });
  addEventListener('keyup', ({ code }) => held.delete(code));
  addEventListener('blur', letGo);
  // Somebody has turned his phone, and the stick is not where his thumb has come down. What he holds he keeps.
  addEventListener('resize', () => {
    drag = null;
  });

  canvas.addEventListener('pointerdown', (event) => {
    // The other buttons open the menu of the browser, and then nobody hears when they are released.
    if (event.button !== 0 || event.ctrlKey) return;
    const { pointerId: id, clientX: x, clientY: y, timeStamp: at } = event;
    canvas.setPointerCapture(id);
    presses.set(id, { x, y, at });
    if (drag) return;
    const middle = stick?.middle() ?? null;
    const grabs = !isStickOver({ x, y }, middle) && isOrange(x, y);
    const pull = pullOf({ x, y }, event.pointerType === 'mouse', grabs, middle);
    if (!pull) return;
    // A short push of the stick is not a jump.
    if (middle && pull.start === middle) presses.delete(id);
    drag = { ...pull, id, grabs, now: { x, y } };
  });
  canvas.addEventListener('pointermove', ({ pointerId, clientX, clientY, buttons }) => {
    if (drag?.id !== pointerId) return;
    if (buttons === 0) drag = null;
    else drag.now = { x: clientX, y: clientY };
  });
  canvas.addEventListener('pointerup', ({ pointerId, timeStamp, clientX, clientY }) => {
    const press = presses.get(pointerId);
    const isGrab = drag?.id === pointerId && drag.grabs;
    if (!press || isGrab || timeStamp - press.at >= TAP_MS) return;
    if (Math.hypot(clientX - press.x, clientY - press.y) < TAP_PIXELS) jump = true;
  });
  // The browser says this after every release and after everything that interrupts a press.
  canvas.addEventListener('lostpointercapture', ({ pointerId }) => {
    presses.delete(pointerId);
    if (drag?.id === pointerId) drag = null;
  });

  return (him) => {
    if (isPaused()) letGo();
    let right = 0;
    let ahead = 0;
    for (const code of held) {
      const [x, y] = DIRECTIONS[code] ?? [0, 0];
      right += x;
      ahead += y;
    }
    if (drag && right === 0 && ahead === 0) {
      const { clientWidth, clientHeight } = canvas;
      const from = drag.start ?? {
        x: ((1 + him.right) * clientWidth) / 2,
        y: ((1 - him.up) * clientHeight) / 2,
      };
      right = (drag.now.x - from.x) / drag.far;
      ahead = (from.y - drag.now.y) / drag.far;
    }
    const wish = { ...shorten(right, ahead), jump };
    stick?.show(drag?.start && !drag.grabs ? wish : null);
    jump = false;
    if (drag?.grabs) return { ...wish, grabs: 'far' };
    return held.has('Space') ? { ...wish, grabs: 'near' } : wish;
  };
}
