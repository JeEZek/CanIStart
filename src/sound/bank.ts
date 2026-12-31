import type { Ready, Take } from './takes.ts';

const WAITS = { most: 300, always: 20 };

/** The next moment in which the browser has nothing to do. Safari does not tell, so there it is simply a little later. */
const idle = () =>
  new Promise<void>((goOn) => {
    if ('requestIdleCallback' in globalThis)
      requestIdleCallback(() => goOn(), { timeout: WAITS.most });
    else setTimeout(goOn, WAITS.always);
  });

export interface Bank {
  /** What can be drawn is drawn at once if it is not there yet. A recording that is not there would come too late. */
  find(take: Take): Ready | undefined;
  /**
   * Makes them one after the other, in moments in which nobody waits for anything, as long as somebody wants them. What
   * has not arrived is asked for again the next time.
   */
  prepare(takes: readonly Take[], isWanted: () => boolean): Promise<void>;
}

/** Keeps every take that has been drawn or loaded. */
export function createBank(): Bank {
  const ready = new Map<Take, Ready>();
  let needed: readonly Take[] = [];
  let isWorking = false;

  function find(take: Take): Ready | undefined {
    if ('draw' in take && !ready.has(take)) ready.set(take, take.draw());
    return ready.get(take);
  }

  /** Whatever does not arrive is only missing in what one hears. */
  async function load(take: Take): Promise<void> {
    if ('draw' in take) return void find(take);
    try {
      ready.set(take, await take.load());
    } catch (error) {
      reportError(error);
    }
  }

  return {
    find,
    async prepare(takes, isWanted) {
      needed = takes;
      if (isWorking) return;
      isWorking = true;
      const tried = new Set<Take>();
      for (;;) {
        await idle();
        const next = needed.find((take) => !ready.has(take) && !tried.has(take));
        if (!next || !isWanted()) break;
        tried.add(next);
        await load(next);
      }
      isWorking = false;
    },
  };
}
