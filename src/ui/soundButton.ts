import { isShortcut } from '../core/input.ts';

/** Under this name the browser remembers that somebody wants it quiet. */
const NAME = 'can-i-start sound';
const OFF = 'off';
/** A loudspeaker. With the sound two waves come out of it, without it there is a cross. */
const PICTURE = `<svg viewBox="0 0 24 24" aria-hidden="true">
  <path class="box" d="M3.5 9.4h3.7L12 5.2v13.6l-4.8-4.2H3.5z"/>
  <path class="waves" d="M15.2 9.2a4 4 0 0 1 0 5.6M17.8 6.8a7.4 7.4 0 0 1 0 10.4"/>
  <path class="cross" d="M15.6 9.6l4.8 4.8M20.4 9.6l-4.8 4.8"/>
</svg>`;

function recall(): boolean {
  try {
    return localStorage.getItem(NAME) !== OFF;
  } catch {
    // Some browsers do not remember anything.
    return true;
  }
}

function remember(isOn: boolean): void {
  try {
    localStorage.setItem(NAME, isOn ? 'on' : OFF);
  } catch {
    // Then it is on again the next time.
  }
}

/** What a press on it will do. */
interface Words {
  readonly off: string;
  readonly on: string;
}

/** One round button that turns the sound off and on again, and the key M does the same. `turn` is told at once how it is now. */
export function createSoundButton(words: Words, turn: (isOn: boolean) => void): void {
  let isOn = recall();
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'sound';
  button.innerHTML = PICTURE;
  const show = () => {
    button.classList.toggle('is-off', !isOn);
    button.ariaLabel = isOn ? words.off : words.on;
    button.title = `${button.ariaLabel} (M)`;
    turn(isOn);
  };
  const change = () => {
    isOn = !isOn;
    remember(isOn);
    show();
  };
  // Space is his jump, so the button never keeps the focus.
  button.addEventListener('click', () => {
    button.blur();
    change();
  });
  addEventListener('keydown', (event) => {
    if (event.code === 'KeyM' && !event.repeat && !isShortcut(event)) change();
  });
  show();
  document.body.append(button);
}
