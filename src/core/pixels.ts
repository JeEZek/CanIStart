const MAX_PIXELS_COMPUTER = 3_000_000;
const MAX_PIXELS_PHONE = 1_200_000;

/** Drawing fewer pixels is the cheapest way to stay fast, so there is a limit. */
export function maxPixels(isPhone: boolean): number {
  return isPhone ? MAX_PIXELS_PHONE : MAX_PIXELS_COMPUTER;
}

/** How many real pixels to draw for one pixel of the page. */
export function pixelRatio(width: number, height: number, screen: number, max: number): number {
  return Math.min(screen, Math.sqrt(max / (width * height)));
}
