import {
  cos,
  positionGeometry,
  sin,
  texture,
  transformNormalToView,
  uniform,
  vec3,
} from 'three/tsl';
import {
  CanvasTexture,
  Mesh,
  MeshStandardNodeMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from 'three/webgpu';

/** What stands on the card, from above to below. */
export interface AwardWords {
  readonly title: string;
  readonly count: string;
  /** How many ticks there are. */
  readonly ticks: number;
  readonly time: string;
  /** Null the first time. */
  readonly best: string | null;
}

/** The card is so wide and so high, in meters. */
export const CARD = { wide: 1.6, high: 1 };
const PIXELS = 1024;
const BY_HAND = '"Segoe Print", "Bradley Hand", "Comic Sans MS", cursive';
const PAPER = '#fffaf0';
const INK = '#1f2a30';
const FRAME = '#f5bf2f';
const GREEN = '#2f8f4e';
/** It is not flat: its sides come to the front, one corner more than the other, and it trembles a little in the wind. */
const CURL = { sides: 0.05, corner: 0.02 };
const TREMBLES = { far: 0.0055, pace: 11 };
/** So much of its colour shines by itself. In the shade of the evening it would be grey, and nobody could read it. */
const SHINES = 0.85;

/** One tick, quickly drawn with a thick pen. */
function drawTick(pen: CanvasRenderingContext2D, x: number, y: number, size: number, i: number) {
  const wild = Math.sin(i * 5.3) * 0.08;
  pen.beginPath();
  pen.moveTo(x - size * 0.42, y + size * (0.02 + wild));
  pen.lineTo(x - size * 0.1, y + size * 0.36);
  pen.lineTo(x + size * (0.5 + wild), y - size * 0.44);
  pen.stroke();
}

/** Without a best time there are fewer lines, and everything stands a little lower. */
function write(pen: CanvasRenderingContext2D, words: AwardWords): void {
  const { width, height } = pen.canvas;
  pen.fillStyle = PAPER;
  pen.fillRect(0, 0, width, height);
  pen.strokeStyle = FRAME;
  for (const { thick, from } of [
    { thick: 0.035, from: 0.045 },
    { thick: 0.008, from: 0.085 },
  ]) {
    pen.lineWidth = height * thick;
    const edge = height * from;
    pen.strokeRect(edge, edge, width - edge * 2, height - edge * 2);
  }
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillStyle = INK;
  const line = (text: string, size: number, y: number, weight = 700) => {
    pen.font = `${weight} ${height * size}px ${BY_HAND}`;
    pen.fillText(text, width / 2, height * y, width * 0.84);
  };
  const { title, count, ticks, time, best } = words;
  const isLow = best === null;
  line(title, 0.145, isLow ? 0.22 : 0.19);
  line(count, 0.24, isLow ? 0.42 : 0.375);
  line(time, 0.15, isLow ? 0.78 : 0.69);
  if (best) line(best, 0.09, 0.835, 400);
  pen.strokeStyle = GREEN;
  pen.lineWidth = height * 0.024;
  pen.lineCap = pen.lineJoin = 'round';
  for (let i = 0; i < ticks; i++) {
    const x = width / 2 + (i - (ticks - 1) / 2) * width * 0.08;
    drawTick(pen, x, height * (isLow ? 0.6 : 0.545), height * 0.085, i);
  }
}

/** The card that he gets when he has checked everything. */
export function createAward() {
  const canvas = document.createElement('canvas');
  canvas.width = PIXELS;
  canvas.height = (PIXELS * CARD.high) / CARD.wide;
  const pen = canvas.getContext('2d');
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;

  const seconds = uniform(0);
  const { x, y } = positionGeometry;
  const across = x.div(CARD.wide / 2);
  const along = y.div(CARD.high / 2);
  const wave = x.mul(5).add(y.mul(3)).add(seconds.mul(TREMBLES.pace));
  const curl = across.mul(across).mul(CURL.sides).add(along.mul(across).mul(CURL.corner));
  const material = new MeshStandardNodeMaterial({ roughness: 0.85 });
  material.positionNode = vec3(x, y, curl.add(sin(wave).mul(TREMBLES.far)));
  const slope = across.mul(0.12).add(cos(wave).mul(TREMBLES.far * 5));
  material.normalNode = transformNormalToView(vec3(slope.negate(), 0, 1).toVarying());
  material.colorNode = texture(map).rgb;
  material.emissiveNode = texture(map).rgb.mul(SHINES);
  const view = new Mesh(new PlaneGeometry(CARD.wide, CARD.high, 28, 18), material);
  view.frustumCulled = false;
  return {
    view,
    write(words: AwardWords): void {
      if (pen) write(pen, words);
      map.needsUpdate = true;
    },
    draw(now: number): void {
      seconds.value = now;
    },
  };
}
