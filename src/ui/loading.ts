interface Loading {
  /** So much of the files has come, from 0 to 1. */
  loads(part: number): void;
  /** The world is there. */
  ends(): void;
}

/**
 * How far the pencil is when a part of the work is done, in percent. Measured on a first visit with 10 megabits a
 * second: the code of the game, its files, and the rest is the world that is put together and its first picture.
 */
const AFTER = { code: 14, files: 40, world: 100 };
/** To what is told all the time the pencil goes in so many seconds, and for less than one step it does not begin. */
const SOON = 0.3;
const STEP = 0.5;
/** Whoever listens to the page only hears every so many percent. */
const TELLS_EVERY = 25;
/** The pencil shades the last piece, and then the box fades away, in milliseconds. See src/loading.css. */
const FADES = 460;

/** The long box in index.html that a pencil shades until the world is there. The pencil never goes back. */
export function createLoading(): Loading {
  const box = document.querySelector<HTMLElement>('.loading') ?? document.createElement('div');
  // Until now it has moved a little by itself. From there this code leads it.
  let reached = Number(getComputedStyle(box).getPropertyValue('--part'));
  box.style.setProperty('--part', `${reached}`);
  box.style.animation = 'none';
  // The page has to notice this first, or the pencil would jump to its next place.
  box.getBoundingClientRect();

  function go(part: number, seconds: number): void {
    if (part < reached + STEP) return;
    reached = part;
    box.style.setProperty('--part', `${part}`);
    box.style.setProperty('--seconds', `${seconds}s`);
    box.ariaValueNow = `${Math.floor(part / TELLS_EVERY) * TELLS_EVERY}`;
  }
  go(AFTER.code, SOON);

  return {
    loads(part) {
      go(AFTER.code + (AFTER.files - AFTER.code) * part, SOON);
    },
    ends() {
      go(AFTER.world, SOON / 2);
      box.classList.add('is-full');
      setTimeout(() => box.remove(), FADES);
    },
  };
}
