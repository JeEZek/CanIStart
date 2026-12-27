import {
  cos,
  normalLocal,
  positionLocal,
  sin,
  step,
  transformNormalToView,
  uniform,
  vec3,
} from 'three/tsl';
import { type BufferGeometry, type Mesh, type Node, PlaneGeometry } from 'three/webgpu';
import { paint, show } from '../../shared/board.ts';
import { createLettered, layLetters, leaveEmpty, type Size } from '../../shared/letters.ts';
import { clearUp } from '../../shared/seeThrough.ts';
import { carve, glue, NO_WOOD } from '../../shared/wood.ts';

const CANVAS = 0xffffff;
const PARTS = { along: 24, up: 5 };
/** The cloth is thin, but it needs a back, or it would throw no shadow. */
const THICK = 0.015;
/** So much lower the middle hangs than the corners. */
const SAG = 0.13;
const FOLDS = { deep: 0.06, wide: 4.1, small: 8.7, lean: 0.7 };
/** From every corner at which it is tied, creases run into the cloth. */
const CREASES = { deep: 0.36, many: 9, end: 3.4 };
/** The wind goes along the cloth. The corners stay where they are. */
const WIND = { deep: 0.07, waves: 1.9, pace: 2.1 };
/** The low sun only brushes a cloth that hangs straight down. So it takes the light as if it leaned towards the sun. */
const TO_THE_SUN = vec3(-0.22, 0.16, 0);
const LETTERS = 0.41;

interface Banner {
  /** Its middle is the zero point, and the pieces around it are a part of it. */
  readonly view: Mesh;
  /** Moves the cloth in the wind, `seconds` is the time of the game. */
  draw(seconds: number): void;
}

/** How far the cloth comes to the front at this place. */
function foldAt(x: number, y: number, { width, height }: Size): number {
  const { deep, wide, small, lean } = FOLDS;
  const loose = 0.75 - y / height;
  const folds = Math.sin(x * wide + y * lean) * 0.65 + Math.sin(x * small - y * lean) * 0.35;
  const aside = width / 2 - Math.abs(x);
  const creases = [height / 2 - y, height / 2 + y].reduce((sum, up) => {
    const away = Math.hypot(aside, up);
    const crease = Math.sin(Math.atan2(up, aside) * CREASES.many);
    return sum + crease * away * Math.exp(-away * CREASES.end);
  }, 0);
  return folds * loose * deep + creases * CREASES.deep;
}

function hangCloth(size: Size): BufferGeometry {
  const { width, height } = size;
  const front = new PlaneGeometry(width, height, PARTS.along, PARTS.up);
  const back = front.clone().rotateY(Math.PI).translate(0, 0, -THICK);
  const cloth = layLetters(carve(glue([front, back]), CANVAS, NO_WOOD), size);
  const place = cloth.getAttribute('position');
  for (let i = 0; i < place.count; i++) {
    const x = place.getX(i);
    const y = place.getY(i);
    const low = SAG * (1 - (x / (width / 2)) ** 2);
    place.setXYZ(i, x, y - low, place.getZ(i) + foldAt(x, y, size));
  }
  cloth.computeVertexNormals();
  return cloth;
}

/** A large cloth with red words. `around` are the pieces that hold it, for example its poles. */
export function createBanner(
  size: Size,
  lines: readonly string[],
  around: readonly BufferGeometry[],
): Banner {
  const material = createLettered(
    size,
    lines.map((text) => paint(text, LETTERS, true)),
  );
  const seconds = uniform(0);
  const { x } = positionLocal;
  const half = size.width / 2;
  const free: Node<'float'> = x.div(half).pow2().oneMinus().max(0);
  const angle = x.mul(WIND.waves).sub(seconds.mul(WIND.pace));
  const wave = sin(angle).mul(free).mul(WIND.deep);
  const slope = cos(angle)
    .mul(free)
    .mul(WIND.deep * WIND.waves);
  material.positionNode = positionLocal.add(vec3(0, 0, wave));
  const lit = normalLocal.sub(vec3(slope, 0, 0)).add(TO_THE_SUN.mul(step(0.001, free)));
  material.normalNode = transformNormalToView(lit).normalize();
  return {
    view: show(glue([hangCloth(size), ...around.map(leaveEmpty)]), clearUp(material)),
    draw(now) {
      seconds.value = now;
    },
  };
}
