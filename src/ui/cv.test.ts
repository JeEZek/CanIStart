import { expect, test, vi } from 'vitest';
import { findCv } from './cv.ts';

/** The game with the dialog of the page, and how often it has heard that somebody has read the CV. */
function openPage() {
  const looks = new Set<string>();
  const dialog = Object.assign(new EventTarget(), {
    open: false,
    scrollTop: 0,
    classList: {
      add: (name: string) => looks.add(name),
      remove: (name: string) => looks.delete(name),
    },
    showModal: () => void Object.assign(dialog, { open: true }),
  });
  vi.stubGlobal('HTMLElement', class {});
  vi.stubGlobal('document', { activeElement: null, querySelector: () => dialog });
  const whenClosed = vi.fn();
  return { dialog, looks, whenClosed, cv: findCv(whenClosed) };
}

test.each(['with the button of the page', 'in the game', 'as the last note'])(
  'whoever has opened the CV %s has read it when he closes it',
  (way) => {
    const { dialog, looks, whenClosed, cv } = openPage();
    // Once is not enough: he may read it again.
    for (const times of [1, 2]) {
      if (way === 'in the game') cv.open();
      else if (way === 'as the last note') cv.openAsNote();
      else dialog.showModal();
      expect(cv.isOpen).toBe(true);
      expect(looks.has('is-note')).toBe(way === 'as the last note');
      dialog.open = false;
      // The browser tells it a moment later. Until then the game waits, or it would open the note once more.
      expect(cv.isOpen).toBe(true);
      expect(whenClosed).toHaveBeenCalledTimes(times - 1);
      dialog.dispatchEvent(new Event('close'));
      expect(cv.isOpen).toBe(false);
      expect(looks.size).toBe(0);
      expect(whenClosed).toHaveBeenCalledTimes(times);
    }
  },
);
