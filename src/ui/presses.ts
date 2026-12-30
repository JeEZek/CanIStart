/** The CV is paper, the button of the sound says by itself what it does, and the round one of a phone is his jump. */
const OTHERS = 'header button, dialog button, .sound, .thumbs button';

/** Tells about every other button of the page that somebody presses, with the mouse, a finger or a key. */
export function listenToButtons(press: () => void): void {
  addEventListener(
    'click',
    ({ target }) => {
      const button = target instanceof Element ? target.closest('button') : null;
      if (button && !button.matches(OTHERS)) press();
    },
    true,
  );
}
