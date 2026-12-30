interface Cv {
  open(): void;
  /** Opens it as the last note of Kirill, a sheet of yellow paper. `whenClosed` is what happens after somebody has read it. */
  openAsNote(whenClosed: () => void): void;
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
    },
    get isOpen() {
      return isNote || (dialog?.open ?? false);
    },
  };
}
