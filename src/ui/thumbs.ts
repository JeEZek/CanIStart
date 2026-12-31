import { REACH, type Stick } from '../core/stick.ts';
import type { Hint } from './hint.ts';

/** What two thumbs play with on a phone: a stick at the left and a round button at the right. */
export interface Thumbs {
  readonly stick: Stick;
  /** The button says what it does right now, so nobody needs a bubble beside the orange part. */
  readonly hint: Hint;
  /** They are only there while the visitor may run. */
  show(mayRun: boolean): void;
}

/** More than this on the button needs two lines. */
const ONE_LINE = 7;

function createStick(ring: HTMLElement): Stick {
  const knob = document.createElement('i');
  ring.className = 'stick';
  ring.ariaHidden = 'true';
  ring.append(knob);
  return {
    middle() {
      const { left, top, width, height } = ring.getBoundingClientRect();
      return width === 0 ? null : { x: left + width / 2, y: top + height / 2 };
    },
    show(push) {
      ring.classList.toggle('is-held', push !== null);
      knob.style.translate = push ? `${push.right * REACH}px ${-push.ahead * REACH}px` : '';
    },
  };
}

/** It is the space bar for a thumb, and presses it itself. So everything that listens to space works on a phone too. */
function createSpace(button: HTMLButtonElement, jump: string): Hint {
  const word = document.createElement('span');
  word.textContent = jump;
  button.type = 'button';
  button.className = 'space';
  button.append(document.createElement('i'), word);
  const press = (type: 'keydown' | 'keyup') => {
    button.classList.toggle('is-down', type === 'keydown');
    dispatchEvent(new KeyboardEvent(type, { code: 'Space', key: ' ' }));
  };
  button.addEventListener('pointerdown', (event) => {
    // It never gets the focus.
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    press('keydown');
  });
  // The browser says this after every release and after everything that interrupts a press.
  button.addEventListener('lostpointercapture', () => press('keyup'));
  // A long press opens the menu of the browser, and here everybody presses long.
  button.addEventListener('contextmenu', (event) => event.preventDefault());
  return {
    step(words) {
      const text = words?.text ?? jump;
      if (word.textContent === text) return;
      word.textContent = text;
      button.classList.toggle('is-orange', words !== null);
      button.classList.toggle('is-long', text.length > ONE_LINE);
    },
    // It stays where the thumb is.
    draw() {},
  };
}

/** `jump` stands on the button as long as there is nothing to take hold of. */
export function createThumbs(jump: string): Thumbs {
  const view = document.createElement('div');
  const ring = document.createElement('div');
  const button = document.createElement('button');
  view.className = 'thumbs';
  view.hidden = true;
  view.append(ring, button);
  document.body.append(view);
  return {
    stick: createStick(ring),
    hint: createSpace(button, jump),
    show(mayRun) {
      if (view.hidden === mayRun) view.hidden = !mayRun;
    },
  };
}
