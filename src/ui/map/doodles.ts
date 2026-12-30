import { both, CRAYONS, type Crayon, even, line } from './crayons.ts';

/** What stands in the village and around it, each in a box of 100 x 100 around 0. */
export const house = (roof: Crayon): string =>
  both('M16-20V-37H26V-14', 'brown', 3.8) +
  both('M-29 38V-4H29V38Z', 'cream') +
  both('M-39-2L-24-31H24L39-2Z', roof) +
  both('M-15 38V15H1V38Z', 'brown', 3.6) +
  even('M9 11H21V23H9Z', CRAYONS.gold, 3.4);

export const shop = (): string =>
  both('M-46 40V-8H46V40Z', 'green') +
  even('M-50-8V-36H50V-8Z', CRAYONS.cream, 4) +
  `<text x="0" y="-13" text-anchor="middle" font-size="24" fill="#6b3a20" stroke="#6b3a20" stroke-width="1">COFF33</text>` +
  even('M-6-4H42L46 13H-10Z', CRAYONS.white, 3.6) +
  line('M6-2L4 12M18-2L18 12M30-2L32 12', 5.5, CRAYONS.red) +
  both('M-38 40V10H-20V40Z', 'red', 3.6);

export const fir = (): string =>
  line('M0 24V38', 7) + both('M0-42L-15-17H-8L-22 4H-13L-27 27H27L13 4H22L8-17H15Z', 'fir');

export const tree = (leaves: Crayon): string =>
  line('M0 8V38M0 20L9 11', 6) +
  both('M0-36C17-39 28-24 23-11C32 2 20 18 6 14C-6 23-27 13-23-2C-32-14-18-37 0-36Z', leaves);

export const lighthouse = (): string =>
  `<path d="M-15 44L-10-22H10L15 44Z" fill="${CRAYONS.white}"/>` +
  `<path d="M-11.5 0L-10-22H10L11.5 0ZM-15 44L-13.2 22H13.2L15 44Z" fill="url(#c-red)"/>` +
  line('M-15 44L-10-22H10L15 44ZM-13.2 22H13.2M-11.5 0H11.5') +
  both('M-9-24V-37H9V-24Z', 'gold', 3.8) +
  both('M-13-37L0-49L13-37Z', 'red', 3.8) +
  line('M-20-31L-46-38M-20-27L-44-20M20-31L46-38M20-27L44-20', 3.4);
