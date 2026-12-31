interface Cv {
  open(): void;
  /** Lets the last note of Kirill, which has just unfolded, become the CV. `whenClosed` is what happens after somebody has read it. */
  openAsNote(whenClosed: () => void): void;
  /** How large this note is on the page, in pixels. */
  noteSize(): { width: number; height: number };
  readonly isOpen: boolean;
}

/** Lets the game open the CV and notice it. The button in index.html opens it without the game. */
export function findCv(): Cv {
  const dialog = document.querySelector<HTMLDialogElement>('#cv');
  // The browser gives the focus back to the button that opened the CV. There Space would open it again.
  dialog?.addEventListener('close', () => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  });
  // The browser tells a moment later that it is closed. Until then the game must not open the note a second time.
  let isNote = false;
  return {
    open() {
      dialog?.showModal();
    },
    openAsNote(whenClosed) {
      if (!dialog || isNote) return;
      isNote = true;
      dialog.classList.add('is-note');
      dialog.addEventListener(
        'close',
        () => {
          isNote = false;
          dialog.classList.remove('is-note');
          whenClosed();
        },
        { once: true },
      );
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
      return isNote || (dialog?.open ?? false);
    },
  };
}
