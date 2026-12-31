import { DataTexture, LinearMipmapLinearFilter, SRGBColorSpace } from 'three/webgpu';

/** Where a picture lies in the large one, in parts of it: left, top, width and height. */
type Rect = readonly [left: number, top: number, width: number, height: number];

export interface Atlas {
  readonly map: DataTexture;
  readonly rects: ReadonlyMap<string, Rect>;
}

/** The large picture is so wide, and it has at most so many pixels. */
const COMPUTER = { wide: 4096, most: 9_000_000 };
const PHONE = { wide: 2048, most: 2_600_000 };
/** Around every picture there is some room, or its neighbour would shine through from far away. */
const APART = 8;

interface Size {
  readonly width: number;
  readonly height: number;
}

/** Lays pictures side by side, row by row, the highest ones first. Each of them gets so many times its size. */
export function layRows<Picture extends Size>(
  pictures: readonly Picture[],
  wide: number,
  size: number,
) {
  let [x, y, row] = [0, 0, 0];
  const places = [...pictures]
    .sort((one, other) => other.height - one.height)
    .map((picture) => {
      const [w, h] = [Math.round(picture.width * size), Math.round(picture.height * size)];
      if (x + w > wide) [x, y, row] = [0, y + row + APART, 0];
      const place = { picture, x, y, w, h };
      x += w + APART;
      row = Math.max(row, h);
      return place;
    });
  return { places, high: y + row };
}

const toLight = Float32Array.from({ length: 256 }, (_, i) => {
  const part = i / 255;
  return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
});
const toScreen = (light: number) =>
  255 * (light <= 0.0031308 ? light * 12.92 : 1.055 * light ** (1 / 2.4) - 0.055);

/** What is half transparent keeps only this part of its light. So no edge gets a dark or a bright rim. */
function soak(pixels: Uint8ClampedArray): void {
  for (let i = 3; i < pixels.length; i += 4) {
    const alpha = pixels[i] ?? 0;
    if (alpha === 255) continue;
    for (let k = i - 3; k < i; k++)
      pixels[k] = toScreen(((toLight[pixels[k] ?? 0] ?? 0) * alpha) / 255);
  }
}

/** Loads all pictures and lays them side by side into one, so that everything is drawn at once. */
export async function loadAtlas(urls: readonly (readonly [string, string])[]): Promise<Atlas> {
  const pictures = await Promise.all(
    urls.map(async ([name, url]) => {
      const bitmap = await createImageBitmap(await (await fetch(url)).blob());
      return { name, bitmap, width: bitmap.width, height: bitmap.height };
    }),
  );
  const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!pen) throw new Error('This browser cannot draw.');
  const { wide, most } = matchMedia('(pointer: coarse)').matches ? PHONE : COMPUTER;
  const pixels = pictures.reduce((sum, { width, height }) => sum + width * height, 0);
  const { places, high } = layRows(pictures, wide, Math.min(1, Math.sqrt(most / pixels)));
  const all = new Uint8Array(wide * high * 4);
  for (const { picture, x, y, w, h } of places) {
    pen.canvas.width = w;
    pen.canvas.height = h;
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(picture.bitmap, 0, 0, w, h);
    picture.bitmap.close();
    const { data } = pen.getImageData(0, 0, w, h);
    soak(data);
    for (let line = 0; line < h; line++)
      all.set(data.subarray(line * w * 4, (line + 1) * w * 4), ((y + line) * wide + x) * 4);
    // The game goes on meanwhile.
    await new Promise((next) => setTimeout(next));
  }
  const map = new DataTexture(all, wide, high);
  map.colorSpace = SRGBColorSpace;
  map.minFilter = LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.needsUpdate = true;
  // As soon as the graphics card has it, the page forgets its pixels, 20 MB. Nobody sends them a second time: when a
  // browser takes the graphics away the game is over.
  map.onUpdate = () => {
    map.image.data = null;
  };
  const rects = places.map(
    ({ picture, x, y, w, h }) => [picture.name, [x / wide, y / high, w / wide, h / high]] as const,
  );
  return { map, rects: new Map(rects) };
}
