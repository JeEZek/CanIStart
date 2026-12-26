interface Cv {
  readonly isOpen: boolean;
}

/** Lets the game notice that somebody reads the CV. The button in index.html opens it without the game. */
export function findCv(): Cv {
  const dialog = document.querySelector<HTMLDialogElement>('#cv');
  // The browser gives the focus back to the button that opened the CV. There Space would open it again.
  dialog?.addEventListener('close', () => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  });
  return {
    get isOpen() {
      return dialog?.open ?? false;
    },
  };
}
