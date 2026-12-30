/** A part of the page, in pixels. What nobody sees has no size. */
type Box = Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom' | 'width' | 'height'>;

/** Everything that lies over the picture and must not be covered. */
export interface Parts {
  readonly canvas: Box;
  readonly name: Box;
  readonly list: Box;
  readonly sound: Box;
  readonly panel: Box;
  readonly stick: Box;
}

/** What they leave free. */
export interface Page {
  readonly width: number;
  /** Where the free room begins, right of the open list. */
  readonly left: number;
  /** Where the dark panel or the stick of a phone begins. Without them it is the height of the window. */
  readonly floor: number;
  /** Where the list, open or folded, ends on its right, and where the name begins, with what hangs beside them. */
  readonly listRight: number;
  readonly nameLeft: number;
  /** Where the lower one of these two notes ends. An open list only counts where the badge has no room beside it. */
  readonly notesBottom: number;
}

export interface Spot {
  readonly x: number;
  readonly y: number;
}

/** Where the middle of the badge may be. */
interface Room {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

/** A lower list is folded. Then the badge goes below it, otherwise beside it, if the window is wide enough. */
const FOLDED = 90;
/** Half of the badge and some air around it. */
export const CLEAR = 35;
const ROUND = 60;
/** The room between the two notes is used only if it is so wide to both sides of the middle. */
const WORTH_IT = 60;

/** On a phone the robot speaks above, below the notes or between them, as long as the thumbs need the lower corners. */
export function freeOf({ canvas, name, list, sound, panel, stick }: Parts): Page {
  const { width, height } = canvas;
  const isBeside = list.height > FOLDED && list.right + CLEAR < width / 2;
  const isSpeaking = panel.height > 0;
  const isAbove = isSpeaking && panel.bottom < height / 2;
  // The button of the sound hangs beside one of the notes, and the badge keeps away from both of them.
  const isAtList = sound.left < width / 2;
  const listRight = isAtList ? Math.max(list.right, sound.right) : list.right;
  const nameLeft = isAtList ? name.left : sound.left;
  return {
    width,
    left: isBeside ? list.right : 0,
    floor: Math.min(
      stick.height > 0 ? stick.top : height,
      isSpeaking && !isAbove ? panel.top : height,
    ),
    listRight,
    // Then there is no room between the notes.
    nameLeft: isAbove ? listRight : nameLeft,
    notesBottom: Math.max(name.bottom, isBeside ? 0 : list.bottom, isAbove ? panel.bottom : 0),
  };
}

/** The direction on the screen in radians. 0 is to the right, a quarter turn is down, towards the camera. */
export const turnTo = (from: { x: number; z: number }, to: { x: number; z: number }): number =>
  Math.atan2(to.z - from.z, to.x - from.x);

/** The same direction as `to`, but reached from `from` by the shorter way around. */
export const nearTurn = (from: number, to: number): number =>
  from + Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** How far it is from a point in the room to its rounded edge. */
function reach(room: Room, from: Spot, turn: number): number {
  const right = Math.cos(turn);
  const down = Math.sin(turn);
  const wide = Math.max(1, right > 0 ? room.right - from.x : from.x - room.left);
  const high = Math.max(1, down > 0 ? room.bottom - from.y : from.y - room.top);
  const straight = Math.min(wide / Math.abs(right), high / Math.abs(down));

  const round = Math.min(ROUND, wide, high);
  const cornerX = wide - round;
  const cornerY = high - round;
  const x = straight * Math.abs(right);
  const y = straight * Math.abs(down);
  if (x <= cornerX || y <= cornerY) return straight;
  // Here the way ends on the circle of the corner.
  const along = cornerX * Math.abs(right) + cornerY * Math.abs(down);
  return along + Math.sqrt(Math.max(0, along ** 2 - cornerX ** 2 - cornerY ** 2 + round ** 2));
}

/**
 * Where the badge stands when it points in this direction. It has two rooms that lie over each other:
 * a wide one below both notes and, in a wide window, a high one between them.
 */
export function edgeSpot(page: Page, turn: number): Spot {
  const { width, left, floor, listRight, nameLeft, notesBottom } = page;
  const bottom = floor - CLEAR;
  const wide = { left: left + CLEAR, right: width - CLEAR, top: notesBottom + CLEAR, bottom };
  const high = {
    left: listRight + CLEAR,
    right: nameLeft - CLEAR,
    top: CLEAR,
    bottom,
  };
  const middle = { x: width / 2, y: (wide.top + wide.bottom) / 2 };
  const hasHigh = Math.min(middle.x - high.left, high.right - middle.x) > WORTH_IT;
  const far = Math.max(reach(wide, middle, turn), hasHigh ? reach(high, middle, turn) : 0);
  return { x: middle.x + Math.cos(turn) * far, y: middle.y + Math.sin(turn) * far };
}
