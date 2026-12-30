/** In its last steps it fades, and so many times farther away than `near` somebody has to go until it begins again. */
const FADES = 90;
const AWAY = 1.5;

/**
 * For whatever never ends, like rain: when somebody comes near he hears it for so many steps. Then it is quiet until he
 * has been away. Ask once in every step how loud it is now, from 0 to 1.
 */
export function createStay(near: number, steps: number): (far: number) => number {
  let stays = 0;
  return (far) => {
    if (far > near * AWAY) stays = 0;
    else if (far < near) stays++;
    return stays === 0 ? 0 : Math.max(0, Math.min(1, (steps - stays) / FADES));
  };
}
