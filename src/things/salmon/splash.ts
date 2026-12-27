/** Drops that fly up from the water. */
export interface Splash {
  readonly x: number;
  readonly z: number;
  /** 1 is as large as when a fish falls into the water. */
  readonly size: number;
  /** So many steps ago it began. */
  readonly age: number;
}

/** After so many steps all drops are back in the water. */
export const SPLASH_STEPS = 36;
/** More than so many at once nobody can count. */
export const MOST_SPLASHES = 14;

export const splashAt = ({ x, z }: { x: number; z: number }, size: number): Splash => ({
  x,
  z,
  size,
  age: 0,
});

/** One step later: the old ones fall back, the new ones begin. */
export const splashOn = (old: readonly Splash[], fresh: readonly Splash[]): readonly Splash[] =>
  [
    ...old.filter(({ age }) => age + 1 < SPLASH_STEPS).map((one) => ({ ...one, age: one.age + 1 })),
    ...fresh,
  ].slice(-MOST_SPLASHES);
