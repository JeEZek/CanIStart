/** Whoever holds the key longer than this, in milliseconds, wants to look only as long as he holds it. */
const HOLDS = 333;

/** Is the map up, and since when is the key down that has raised it? */
export interface Look {
  readonly isUp: boolean;
  readonly since: number | null;
}

export const AWAY: Look = { isUp: false, since: null };

export const press = ({ isUp }: Look, now: number): Look =>
  isUp ? AWAY : { isUp: true, since: now };

export const release = ({ isUp, since }: Look, now: number): Look =>
  since !== null && now - since > HOLDS ? AWAY : { isUp, since: null };
