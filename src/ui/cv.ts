interface Cv {
  open(): void;
  /** Lets the last note of Kirill, which has just unfolded, become the CV. */
  openAsNote(): void;
  /** How large this note is on the page, in pixels. */
  noteSize(): { width: number; height: number };
  readonly isOpen: boolean;
}

/**
 * Lets the game open the CV and notice it. The button in index.html opens it without the game. `whenClosed` hears of
 * everybody who has read it, however he has opened it.
 */
export function findCv(whenClosed: () => void): Cv {
  const dialog = document.querySelector<HTMLDialogElement>('#cv');
  // The browser tells a moment later that it is closed. Until then the game waits, or it would open the note once more.
  let isOpen = false;
  dialog?.addEventListener('close', () => {
    isOpen = false;
    dialog.classList.remove('is-note');
    // The browser gives the focus back to the button that opened the CV. There Space would open it again.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    whenClosed();
  });
  return {
    open() {
      dialog?.showModal();
    },
    openAsNote() {
      if (!dialog) return;
      dialog.classList.add('is-note');
      dialog.showModal();
      // Somebody may have read it before, down to its last line.
      dialog.scrollTop = 0;
    },
    noteSize() {
      // A twin that nobody sees says how much room it gets.
      const twin = document.createElement('div');
      twin.className = 'note-place';
      document.body.append(twin);
      const { width, height } = twin.getBoundingClientRect();
      twin.remove();
      return { width, height };
    },
    get isOpen() {
      isOpen ||= dialog?.open ?? false;
      return isOpen;
    },
  };
}
