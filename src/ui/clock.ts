const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const ALREADY_WAITED = DAY - 5;

/** How long the robot has waited: nearly a day, and the seconds go on. */
export function waited(seconds: number): string {
  const all = ALREADY_WAITED + Math.floor(seconds);
  return `${Math.floor(all / HOUR)}h ${Math.floor((all % HOUR) / MINUTE)}m ${all % MINUTE}s`;
}
