import { type BufferGeometry, Group, type InstancedMesh, Matrix4, Mesh } from 'three/webgpu';
import { paint } from '../../shared/board.ts';
import { createLettered, layLetters } from '../../shared/letters.ts';
import { repeat } from '../../shared/many.ts';
import type { Models } from '../../shared/model.ts';
import { createPuff } from '../../shared/puff.ts';
import { clearUp } from '../../shared/seeThrough.ts';
import { carve, NO_WOOD } from '../../shared/wood.ts';
import type { Extra } from './contract.ts';
import { UNIQUE } from './texts.ts';

const PLACES = [-2.4, 0, 2.4];
/** The card in front of every house. Its two legs are a part of the house. */
const CARD = { width: 1.35, height: 0.65, y: 0.55, z: 1.15, round: 0.07, thick: 0.02 };
const COARSE = { around: 12, over: 1 };
const CARD_COLOUR = 0xfff8ea;
const VIOLET = 0x5532cc;

function cutCard(): BufferGeometry {
  const { width, height, round, thick } = CARD;
  const x = width / 2 - round;
  const y = height / 2 - round;
  const card = createPuff({
    corners: [
      [x, y],
      [-x, y],
      [-x, -y],
      [x, -y],
    ],
    round,
    edge: thick,
    parts: COARSE,
  });
  return layLetters(carve(card, CARD_COLOUR, NO_WOOD), CARD);
}

function inARow(one: Mesh, y: number, z: number): InstancedMesh {
  const all = repeat(one, PLACES.length);
  const place = new Matrix4();
  for (const [i, x] of PLACES.entries()) all.setMatrixAt(i, place.makeTranslation(x, y, z));
  return all;
}

/** Three houses that are equal to the last board. Each of them is the only one of its kind. */
export function createUniqueHouses({ uniqueHouse }: Models): Extra {
  const lines = UNIQUE.map((text) => paint(text, 0.8 / UNIQUE.length));
  const card = new Mesh(cutCard(), clearUp(createLettered(CARD, lines, VIOLET)));
  const cards = inARow(card, CARD.y, CARD.z);
  // It would only fall on the house right behind it.
  cards.castShadow = false;
  return {
    view: new Group().add(inARow(uniqueHouse.mesh('house'), 0, 0), cards),
    obstacles: PLACES.flatMap((x) => [
      { x: x - 0.4, z: 0, radius: 0.75 },
      { x: x + 0.4, z: 0, radius: 0.75 },
      { x: x - 0.35, z: CARD.z, radius: 0.3 },
      { x: x + 0.35, z: CARD.z, radius: 0.3 },
    ]),
  };
}
