/** All angles are in radians. With 0 everywhere he stands straight and his arms hang down. */
const createBend = () => ({
  /** Forward. */
  lean: 0,
  /** To his left. */
  turn: 0,
  /** Over to his right. */
  tip: 0,
});

/** One arm and one leg. Forward, outwards and bent are positive. */
const createSide = () => ({
  thigh: 0,
  /** The leg goes outwards. */
  apart: 0,
  knee: 0,
  /** The tip of the shoe goes down. */
  toe: 0,
  arm: 0,
  out: 0,
  /** Turns the arm around itself. */
  twist: 0,
  elbow: 0,
  /** Turns the hand around the forearm. */
  palm: 0,
  fingers: 0,
});

export const createPose = () => ({
  /** How much higher his hips are than when he stands, and how far the backpack swings away from his back. */
  body: { high: 0, pack: 0 },
  hips: createBend(),
  chest: createBend(),
  head: createBend(),
  left: createSide(),
  right: createSide(),
  /** How far his hair stands on end, how far the wind blows it back, and how wide his eyes are. */
  fright: { rises: 0, blown: 0, stares: 0 },
});

export type Bend = ReturnType<typeof createBend>;
export type Side = ReturnType<typeof createSide>;
export type Pose = ReturnType<typeof createPose>;

export function bend(out: Bend, lean: number, turn: number, tip: number): void {
  out.lean = lean;
  out.turn = turn;
  out.tip = tip;
}

function mixPart<Joint extends string>(
  out: Record<Joint, number>,
  to: Readonly<Record<Joint, number>>,
  share: number,
): void {
  for (const joint in out) out[joint] += (to[joint] - out[joint]) * share;
}

/** Brings a pose closer to another one: 0 leaves it as it is, 1 makes both equal. */
export function mixPose(out: Pose, to: Pose, share: number): void {
  if (share <= 0) return;
  mixPart(out.body, to.body, share);
  mixPart(out.hips, to.hips, share);
  mixPart(out.chest, to.chest, share);
  mixPart(out.head, to.head, share);
  mixPart(out.left, to.left, share);
  mixPart(out.right, to.right, share);
  mixPart(out.fright, to.fright, share);
}
