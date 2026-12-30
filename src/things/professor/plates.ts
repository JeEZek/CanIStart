import { CylinderGeometry, Mesh, PlaneGeometry } from 'three/webgpu';
import { cutOut, roundOff } from '../../shared/cut.ts';
import { createLettered, layLetters, leaveEmpty } from '../../shared/letters.ts';
import { clearUp } from '../../shared/seeThrough.ts';
import { carve, glue, NO_WOOD } from '../../shared/wood.ts';
import { PLATE, PLEA } from './texts.ts';

const BRASS = { width: 2.36, height: 0.3, thick: 0.03, colour: 0xd29a38, rough: 0.42 };
/** Two screws hold it. */
const SCREW = { radius: 0.022, aside: 1.12, colour: 0x7a5418 };
const SERIF = { size: 0.7, weight: 700, family: 'Georgia, "Times New Roman", serif' };

/** A sheet from a pad, not quite flat any more. */
const PAPER = { width: 1.3, height: 0.5, thick: 0.03, waves: 0.035, parts: 8, colour: 0xfffaee };
const BY_HAND = {
  size: 0.62,
  weight: 700,
  family: '"Segoe Print", "Bradley Hand", "Comic Sans MS", cursive',
};
const RED_INK = 0xb3202c;

/** The name of somebody who does not exist, on the best brass. Its zero point is the middle of its back. */
export function createBrassPlate(): Mesh {
  const { width, height, thick, colour, rough } = BRASS;
  const sheet = cutOut(roundOff(width, height, 0.03), thick, colour).translate(0, 0, thick / 2);
  const screws = [-SCREW.aside, SCREW.aside].map((x) =>
    leaveEmpty(
      carve(new CylinderGeometry(SCREW.radius, SCREW.radius, 0.02, 8), SCREW.colour, NO_WOOD)
        .rotateX(Math.PI / 2)
        .translate(x, 0, thick),
    ),
  );
  const lines = PLATE.map((text) => ({ text, ...SERIF }));
  const material = createLettered(BRASS, lines);
  material.roughnessNode = null;
  material.roughness = rough;
  const plate = new Mesh(glue([layLetters(sheet, BRASS), ...screws]), clearUp(material));
  plate.receiveShadow = true;
  return plate;
}

/** What the real professor holds up: its shape, and the paint for everything that is of paper. */
export function buildPaperSign() {
  const { width, height, thick, waves, parts, colour } = PAPER;
  const front = new PlaneGeometry(width, height, parts, 1);
  const place = front.getAttribute('position');
  for (let i = 0; i < place.count; i++)
    place.setZ(i, waves * Math.sin((place.getX(i) / width) * 5) + thick / 2);
  const back = front.clone().rotateY(Math.PI);
  front.computeVertexNormals();
  back.computeVertexNormals();
  const lines = PLEA.map((text) => ({ text, ...BY_HAND }));
  return {
    shape: layLetters(carve(glue([front, back]), colour, NO_WOOD), PAPER),
    paint: createLettered(PAPER, lines, RED_INK),
  };
}
