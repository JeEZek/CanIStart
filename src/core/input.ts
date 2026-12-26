/** What the person wants right now. `right` and `ahead` go from -1 to 1, together never longer than 1. */
export interface Wish {
  readonly right: number;
  readonly ahead: number;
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

/** Cmd+S belongs to the browser, not to the game. */
const isShortcut = ({ metaKey, ctrlKey, altKey }: KeyboardEvent): boolean =>
  metaKey || ctrlKey || altKey;

/** Nobody runs faster because he runs diagonally. */
function shorten(right: number, ahead: number): Wish {
  const length = Math.max(1, Math.hypot(right, ahead));
  return { right: right / length, ahead: ahead / length };
}

/** Listens to the keys: hold to run. Ask once per step. */
export function listen(): () => Wish {
  const held = new Set<string>();

  addEventListener('keydown', (event) => {
    // While Cmd is held a Mac does not say when a letter is released.
    if (isShortcut(event)) return held.clear();
    held.add(event.code);
  });
  addEventListener('keyup', ({ code }) => held.delete(code));
  addEventListener('blur', () => held.clear());

  return () => {
    let right = 0;
    let ahead = 0;
    for (const code of held) {
      const [x, y] = DIRECTIONS[code] ?? [0, 0];
      right += x;
      ahead += y;
    }
    return shorten(right, ahead);
  };
}
