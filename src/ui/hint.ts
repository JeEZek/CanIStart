/** A small bubble that stands right beside something in the picture. */
interface Hint {
  /** One step of the game: what it says, null closes it. */
  step(text: string | null): void;
  /** Where the thing is in the picture, in pixels. */
  draw(x: number, y: number): void;
}

/** It stands so far to the right of the thing, and never closer to the edge of the screen. */
const BESIDE = 34;
const EDGE = 12;

export function createHint(): Hint {
  const bubble = document.createElement('p');
  bubble.className = 'hint';
  document.body.append(bubble);
  let said: string | null = null;
  let wide = 0;
  return {
    step(text) {
      if (text === said) return;
      said = text;
      bubble.classList.toggle('is-shown', text !== null);
      // The old words stay while it fades away.
      if (text === null) return;
      bubble.textContent = text;
      wide = bubble.offsetWidth;
    },
    draw(x, y) {
      if (said === null) return;
      const isTooFar = x + BESIDE + wide + EDGE > innerWidth;
      const left = isTooFar ? Math.max(EDGE, x - BESIDE - wide) : x + BESIDE;
      bubble.style.translate = `${left}px ${y}px`;
    },
  };
}
