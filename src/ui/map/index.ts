import { isShortcut } from '../../core/input.ts';
import type { Walker } from '../../core/walk.ts';
import { createDrawing } from './drawing.ts';
import { AWAY, type Look, press, release } from './look.ts';
import { clamp } from './motion.ts';
import { type Plan, WIDTH } from './plan.ts';
import { createRunner } from './runner.ts';
import { createTicks } from './ticks.ts';

export type { Plan } from './plan.ts';

interface VillageMap {
  /** Does he hold it in front of the camera? */
  readonly isUp: boolean;
  /** Raises it, or puts it away. */
  toggle(): void;
  /** One step of the game. `isThere` is false as long as there is no village, and when the robot needs the picture. */
  step(him: Walker, done: readonly boolean[], isThere: boolean): void;
  /** `share` says how far the game is on its way to the next step. */
  draw(share: number): void;
}

/** On its way back one still sees it for so many milliseconds. */
const LEAVES = 320;
const TAP = { ms: 300, pixels: 12 };
/** Somebody who changes the size of the window has finished when nothing has happened for so many milliseconds. */
const RESTS = 150;

/**
 * The map of Kirill, a large paper that somebody holds in front of the camera. Tab raises it. Tab, Escape or a click
 * puts it away, and whoever holds Tab only looks as long as he holds it.
 */
export function createMap(plan: Plan, signature: string, isPaused: () => boolean): VillageMap {
  const drawing = createDrawing(plan, signature);
  const view = document.createElement('section');
  view.className = 'held-map';
  // The list on the yellow note says the same in words.
  view.ariaHidden = 'true';
  view.append(drawing.view);
  document.body.append(view);
  const runner = createRunner(plan.half, drawing.spots);
  const ticks = createTicks(plan.tasks.length);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const paint = (share: number) => drawing.paint(ticks.ages, runner.at(share), calm.matches);

  let isThere = false;
  let look = AWAY;
  let seenUntil = 0;

  /** Whoever changes his mind on the way turns it around where it is. */
  function turnTo(wanted: Look): void {
    const next = isThere && drawing.isReady ? wanted : AWAY;
    if (next.isUp && !look.isUp) paint(1);
    if (!next.isUp && look.isUp) seenUntil = performance.now() + LEAVES;
    look = next;
    view.classList.toggle('is-up', look.isUp);
  }

  async function settle(): Promise<void> {
    const sharp = clamp(devicePixelRatio, 1.5, 2.5);
    await drawing.settle((view.clientWidth / WIDTH) * sharp);
    paint(1);
    // The first time that it is seen costs the browser a tenth of a second. So that is over before somebody asks for it.
    view.classList.add('is-warming');
    for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
    view.classList.remove('is-warming');
  }
  settle().catch(reportError);
  let rests = 0;
  addEventListener('resize', () => {
    clearTimeout(rests);
    rests = window.setTimeout(() => settle().catch(reportError), RESTS);
  });

  addEventListener('keydown', (event) => {
    if (isPaused()) return;
    if (event.code === 'Escape') return turnTo(AWAY);
    if (event.code !== 'Tab' || event.shiftKey || isShortcut(event)) return;
    // Several answers of the robot are buttons, there Tab goes from one to the next. A single one also has its key.
    if (document.querySelector('.answer + .answer')) return;
    event.preventDefault();
    if (!event.repeat) turnTo(press(look, event.timeStamp));
  });
  addEventListener('keyup', ({ code, timeStamp }) => {
    if (code === 'Tab') turnTo(release(look, timeStamp));
  });

  const isOn = (parts: string, { target }: Event) =>
    target instanceof Element && target.closest(parts) !== null;
  // On a small screen the paper lies on a part of the note, or on an answer for the robot.
  const isHidden = (event: MouseEvent) => {
    const { clientX: x, clientY: y } = event;
    const { left, right, top, bottom } = view.getBoundingClientRect();
    const isOnPaper = x > left && x < right && y > top && y < bottom;
    return isOnPaper && isOn('.checklist, button', event);
  };
  let pressed = { x: 0, y: 0, at: 0 };
  const watchPress = ({ clientX: x, clientY: y, timeStamp: at }: PointerEvent) => {
    pressed = { x, y, at };
  };
  // The paper lets every press through to the game, so one can also run with the mouse on it. Only a click puts it away.
  const watchRelease = (event: PointerEvent) => {
    const { clientX, clientY, timeStamp, target } = event;
    const isShort = timeStamp - pressed.at < TAP.ms;
    const isTap = isShort && Math.hypot(clientX - pressed.x, clientY - pressed.y) < TAP.pixels;
    // The note asks for the map by itself.
    if (!look.isUp || !isTap || isOn('.checklist', event) || isHidden(event)) return;
    turnTo(AWAY);
    // This click was for the map, so he does not jump.
    if (target instanceof HTMLCanvasElement) event.stopPropagation();
  };
  addEventListener('pointerdown', watchPress, true);
  addEventListener('pointerup', watchRelease, true);

  // A click there is for the paper, not for what it hides.
  const watchClick = (event: MouseEvent) => {
    if (!look.isUp || !isHidden(event)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    turnTo(AWAY);
  };
  addEventListener('click', watchClick, true);

  return {
    get isUp() {
      return look.isUp;
    },
    toggle() {
      turnTo(look.isUp ? AWAY : { isUp: true, since: null });
    },
    step(him, done, isWanted) {
      isThere = isWanted;
      if (!isThere && look.isUp) turnTo(AWAY);
      runner.step(him);
      // He sees with his own eyes how a new tick is drawn.
      if (look.isUp) ticks.step(done);
    },
    draw(share) {
      if (look.isUp || performance.now() < seenUntil) paint(share);
    },
  };
}
