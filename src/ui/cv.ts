interface Cv {
  /** `whenClosed` is what happens after somebody has read it. */
  open(whenClosed: () => void): void;
  readonly isOpen: boolean;
}

/** Lets the game open the CV and notice it. The button in index.html opens it without the game. */
export function findCv(): Cv {
  const dialog = document.querySelector<HTMLDialogElement>('#cv');
  // The browser gives the focus back to the button that opened the CV. There Space would open it again.
  dialog?.addEventListener('close', () => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  });
  return {
    open(whenClosed) {
      dialog?.addEventListener('close', whenClosed, { once: true });
      dialog?.showModal();
    },
    get isOpen() {
      return dialog?.open ?? false;
    },
  };
}
