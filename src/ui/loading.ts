interface Loading {
  /** The world is there. */
  ends(): void;
}

/** The pencil shades the last piece, and then the box fades away, in milliseconds. See src/loading.css. */
const FADES = 460;

/** The long box in index.html that a pencil shades until the world is there. */
export function createLoading(): Loading {
  const box = document.querySelector<HTMLElement>('.loading');
  return {
    ends() {
      box?.classList.add('is-full');
      setTimeout(() => box?.remove(), FADES);
    },
  };
}
