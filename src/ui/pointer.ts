import { closer } from '../core/curves.ts';
import { edgeSpot, nearTurn, type Page, turnTo } from './edge.ts';

interface Place {
  readonly x: number;
  readonly z: number;
}

interface Pointer {
  /** Comes when there is a goal and fades away without one. */
  step(goal: Place | null, visitor: Place): void;
  /** `share` says how far the game is on its way to the next step. */
  draw(share: number): void;
}

const INVISIBLE = 0.01;
/** Everything that lies over the picture and must not be covered. */
const PARTS = 'canvas, header p, header button, .panel, .checklist';
/** A lower note is folded. Then the badge goes below it, otherwise beside it. */
const FOLDED = 90;

const boxOf = (selector: string): DOMRect =>
  document.querySelector(selector)?.getBoundingClientRect() ?? new DOMRect();

function measure(): Page {
  const { width, height } = boxOf('canvas');
  const name = boxOf('header p');
  const cv = boxOf('header button');
  const panel = boxOf('.panel');
  const note = boxOf('.checklist');
  const isFolded = note.height < FOLDED;
  return {
    width,
    left: isFolded ? 0 : note.right,
    // A hidden panel has no height.
    floor: panel.height > 0 ? panel.top : height,
    nameRight: name.right,
    cvLeft: cv.left,
    headerBottom: Math.max(name.bottom, cv.bottom, isFolded ? note.bottom : 0),
  };
}

/** Measures again only when something has changed its size, not in every frame. */
function watchPage(): () => Page {
  let page = measure();
  const observer = new ResizeObserver(() => {
    page = measure();
  });
  for (const element of document.querySelectorAll(PARTS)) observer.observe(element);
  return () => page;
}

function createBadge(): HTMLElement {
  const badge = document.createElement('div');
  badge.className = 'pointer';
  badge.ariaHidden = 'true';
  badge.hidden = true;
  document.body.append(badge);
  return badge;
}

/**
 * A small round badge at the edge of the screen that points to something outside of the picture.
 * The panel and the yellow note must be there already, the badge keeps away from them.
 */
export function createPointer(): Pointer {
  const badge = createBadge();
  const askPage = watchPage();
  let { floor } = askPage();
  let size = 0;
  let turn = 0;
  let now = edgeSpot(askPage(), turn);
  let before = { ...now, turn };
  return {
    step(goal, visitor) {
      before = { ...now, turn };
      const isNew = size < INVISIBLE;
      size = closer(size, goal ? 1 : 0);
      if (goal) {
        const wanted = nearTurn(turn, turnTo(visitor, goal));
        turn = isNew ? wanted : closer(turn, wanted);
      }
      const page = askPage();
      // It makes room for the panel at once and comes back slowly.
      floor = Math.min(page.floor, closer(floor, page.floor));
      now = edgeSpot({ ...page, floor }, turn);
      if (isNew) before = { ...now, turn };
    },
    draw(share) {
      badge.hidden = size < INVISIBLE;
      if (badge.hidden) return;
      const between = (from: number, to: number) => from + (to - from) * share;
      badge.style.translate = `${between(before.x, now.x)}px ${between(before.y, now.y)}px`;
      badge.style.rotate = `${between(before.turn, turn)}rad`;
      badge.style.scale = badge.style.opacity = `${size}`;
    },
  };
}
