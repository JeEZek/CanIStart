import { both, CRAYONS, circle, even, fill, INK, line } from './crayons.ts';

const FINGERS = [-66, -45, -26, -8, 9, 27, 46, 67];

const hand = (): string => {
  const fingers = FINGERS.map((degrees, i) => {
    const [right, up] = [Math.sin((degrees * Math.PI) / 180), Math.cos((degrees * Math.PI) / 180)];
    const long = 58 - Math.abs(degrees) * 0.17 + (i % 2) * 3;
    return { d: `M${right * 14} ${20 - up * 14}L${right * long} ${20 - up * long}`, wide: 8.5 };
  });
  const all = [...fingers, { d: 'M0 22L0 22', wide: 32 }, { d: 'M0 24L0 44', wide: 21 }];
  // One line around all of them.
  const layer = (more: number, colour: string) =>
    all.map(({ d, wide }) => line(d, wide + more, colour)).join('');
  return layer(7, INK) + layer(0, CRAYONS.skin);
};

const wheel = (x: number, turn: number) =>
  `<g transform="translate(${x} 21) rotate(${turn})"><rect x="-13" y="-13" width="26" height="26" rx="3" fill="${CRAYONS.dark}" stroke="${INK}" stroke-width="4"/><rect x="-4.5" y="-4.5" width="9" height="9" rx="1" fill="${CRAYONS.cream}"/></g>`;

const car = (): string =>
  both('M-46 17C-49 3-45-5-31-7L-19-9L-8-29C-5-32 14-33 19-28L30-9C43-8 49 0 47 17Z', 'red') +
  even('M-10-10L-1-24L4-24L4-10ZM10-10L10-24L15-24L22-10Z', CRAYONS.white, 3.4) +
  wheel(-25, 11) +
  wheel(26, -14);

const FILLET = 'M-40 4C-36-20 4-29 31-15C43-9 43 9 32 15C6 29-32 24-40 4Z';
const WAVES = 'M-48 34q8-9 16 0t16 0t16 0t16 0t16 0t16 0';

const salmon = (): string =>
  fill(FILLET, 'pink') +
  line('M-23-13Q-11 3-22 19M-5-19Q8 2-4 23M14-18Q25 0 14 20', 5.5, CRAYONS.white) +
  line(FILLET) +
  line(WAVES, 4, CRAYONS.white);

const pizza = (): string =>
  fill('M-34-14Q0-32 34-14L4 42Q0 48-4 42Z', 'gold') +
  both('M-42-22Q0-50 42-22Q43-13 35-12Q0-30-35-12Q-43-13-42-22Z', 'brown') +
  even(circle(-11, -6, 7) + circle(12, -3, 7) + circle(0, 18, 6.5), CRAYONS.red, 3) +
  line('M-34-12L-4 42Q0 48 4 42L34-12') +
  line('M-20 14V32M-13 27V41M20 14V27', 3.6);

const professor = (): string =>
  even(circle(0, 8, 21), CRAYONS.skin, 4) +
  even('M-22 8Q-27 45 0 48Q27 45 22 8Q14 23 0 19Q-14 23-22 8Z', CRAYONS.white, 4) +
  even(`${circle(-9, 5, 7.5)}${circle(9, 5, 7.5)}M-1.5 5H1.5`, CRAYONS.white, 3.4) +
  line('M-9 5v.1M9 5v.1M-5 30Q0 34 5 30', 4.4) +
  even('M-22-14V-2Q0 6 22-2V-14Z', CRAYONS.dark, 4) +
  even('M-44-20L0-37L44-20L0-5Z', CRAYONS.dark, 4) +
  line('M0-20Q30-19 36-10V6', 3.6, CRAYONS.gold);

const stairs = (): string =>
  both('M-48 42V28H-32V13H-16V-2H0V-17H13V42Z', 'wood') +
  both('M25-10V-43Q35-50 45-43V-10Z', 'red') +
  line('M40-26v.1', 6) +
  line('M22-9H49', 4) +
  line('M18 4Q26 3 30-3', 3.2, CRAYONS.red);

const alarm = (): string =>
  line(circle(0, -39, 6), 4) +
  even('M-6 14V30Q-6 42 6 42H17Q23 35 14 31L7 29V14Z', CRAYONS.white, 3.8) +
  line('M-5 22H6M-5 29H7M2 40L10 33', 4, CRAYONS.red) +
  both('M-28 17Q-20 8-20-9Q-20-33 0-34Q20-33 20-9Q20 8 28 17Q0 25-28 17Z', 'gold') +
  line('M-40-12Q-46-2-40 8M40-12Q46-2 40 8', 3.6);

const facade = (): string =>
  line('M31-1L50 43M43 43H56', 6, CRAYONS.brown) +
  both('M-31 42V-5H31V42Z', 'white') +
  both('M-41-3L0-42L41-3Z', 'red') +
  both('M-9 42V17H9V42Z', 'brown', 3.6) +
  even('M-25 5H-14V16H-25ZM14 5H25V16H14Z', CRAYONS.blue, 3.4);

/** What has to be checked, each of them in a box of 100 x 100 around 0. */
export const THINGS: Readonly<Record<string, () => string>> = {
  hand,
  car,
  pizza,
  salmon,
  professor,
  stairs,
  alarm,
  facade,
};
