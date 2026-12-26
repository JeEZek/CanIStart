interface Words {
  readonly text: string;
  /** The key that has to be pressed for it. */
  readonly key?: string;
}

/** A small bubble that stands right beside something in the picture. */
interface Hint {
  /** One step of the game: what it says, null closes it. */
  step(words: Words | null): void;
  /** Where the thing is in the picture, in pixels. */
  draw(x: number, y: number): void;
}

/** It stands so far to the right of the thing, and never closer to the edge of the screen. */
const BESIDE = 40;
const EDGE = 12;

export function createHint(): Hint {
  const key = document.createElement('kbd');
  const text = document.createElement('span');
  const bubble = document.createElement('p');
  bubble.className = 'hint';
  bubble.append(key, text);
  document.body.append(bubble);
  let said: string | null = null;
  let wide = 0;
  return {
    step(words) {
      const now = words?.text ?? null;
      if (now === said) return;
      said = now;
      bubble.classList.toggle('is-shown', words !== null);
      // The old words stay while it fades away.
      if (!words) return;
      text.textContent = words.text;
      key.textContent = words.key ?? '';
      key.hidden = !words.key;
      wide = bubble.offsetWidth;
    },
    draw(x, y) {
      if (said === null) return;
      const isTooFar = x + BESIDE + wide + EDGE > innerWidth;
      const left = isTooFar ? Math.max(EDGE, x - BESIDE - wide) : x + BESIDE;
      bubble.style.translate = `${left}px ${Math.max(EDGE + 70, y)}px`;
    },
  };
}
