interface Words {
  readonly text: string;
  /** The key that has to be pressed for it. */
  readonly key?: string;
}

/** A small bubble that stands right beside something in the picture. */
export interface Hint {
  /** One step of the game: what it says, null closes it. */
  step(words: Words | null): void;
  /** Where the thing is in the picture and how far to the right the visitor is, in pixels. It never covers him. */
  draw(x: number, y: number, him: number): void;
}

/** It stands so far beside the thing, and never closer to the edge of the screen. */
const BESIDE = 40;
const EDGE = 12;
/** It only changes the side when he is so far on it. */
const CLEARLY = 24;

export function createHint(): Hint {
  const key = document.createElement('kbd');
  const text = document.createElement('span');
  const bubble = document.createElement('p');
  bubble.className = 'hint';
  bubble.append(key, text);
  document.body.append(bubble);
  let said: string | null = null;
  let wide = 0;
  let isLeft = false;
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
    draw(x, y, him) {
      if (said === null) return;
      if (Math.abs(him - x) > CLEARLY) isLeft = him > x;
      const beside = isLeft ? x - BESIDE - wide : x + BESIDE;
      const left = Math.max(EDGE, Math.min(beside, innerWidth - wide - EDGE));
      bubble.style.translate = `${left}px ${Math.max(EDGE + 70, y)}px`;
    },
  };
}
