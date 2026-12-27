import { attribute, mix, smoothstep, vec3 } from 'three/tsl';
import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  DynamicDrawUsage,
  Mesh,
  MeshStandardNodeMaterial,
  Sphere,
  Vector3,
} from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import { ORANGE } from '../../shared/colours.ts';
import { LINK, LINKS, LOOP_LINKS, type Rope, THICK } from './rope.ts';

/** How fine it is: rings along the rope, rings around its loop, corners of every ring. The last corner is the first one again. */
const RINGS = { rope: 26, loop: 28 };
const ALL = RINGS.rope + RINGS.loop;
const SIDES = 8;
const CORNERS = SIDES + 1;
/** Here the loop begins, as a part of the rope, and so wide it is on both sides. Pulled tight it gets narrower. */
const LOOP = { from: 1 - LOOP_LINKS / LINKS, wide: 0.21, narrow: 0.08, pointed: 0.4 };
/** Three strands are wound around each other, and after so many meters each of them is on top again. */
const WOUND = { strands: 3, pitch: 0.34 };
/** At the bumper and where the loop begins it is wrapped in thin thread. */
const WRAPS = { thicker: 1.45, colour: 0xf2e2bd, pitch: 0.021 };
const ROUGH = 0.85;
/** Stretched it gets thinner, but never like a thread. */
const THINNEST = 0.72;
/** The camera never turns. So the loop shows it its open side as soon as it is up in the air. */
const UP = new Vector3(0, 1, 0);
const TO_CAMERA = new Vector3(0, 0.5, 1);

const wound = attribute<'vec2'>('wound', 'vec2');
/** 1 on top of a strand, 0 in the groove between two of them. */
const strand = smoothstep(
  -0.95,
  0.35,
  wound.x
    .add(wound.y)
    .mul(Math.PI * 2)
    .cos(),
);
const pattern = mix(vec3(0.55, 0.36, 0.26), vec3(1.12), strand);
/** It calls him, so it is never quite dark. */
const GLOWS = 0.16;

/** Nobody sees through it, not even when it hides the visitor, because he has to find it. */
function createYarn(): MeshStandardNodeMaterial {
  const yarn = new MeshStandardNodeMaterial({ roughness: ROUGH });
  yarn.colorNode = attribute<'vec3'>('color', 'vec3').mul(pattern);
  yarn.emissiveNode = yarn.colorNode.mul(GLOWS);
  return yarn;
}

const isWrapped = (ring: number) => ring < 3 || (ring >= RINGS.rope - 3 && ring < RINGS.rope);

/** Everything about the rope that never changes: its colours, how its strands are wound, and which corners belong together. */
function createShape(): BufferGeometry {
  const colours = new Float32Array(ALL * CORNERS * 3);
  const winds = new Float32Array(ALL * CORNERS * 2);
  const faces: number[] = [];
  const colour = new Color();
  for (let ring = 0; ring < ALL; ring++) {
    const wraps = isWrapped(ring);
    colour.set(wraps ? WRAPS.colour : ORANGE);
    const along = (ring / RINGS.rope) * LOOP.from * LINK * LINKS;
    for (let side = 0; side < CORNERS; side++) {
      const corner = ring * CORNERS + side;
      colours.set([colour.r, colour.g, colour.b], corner * 3);
      winds[corner * 2] = wraps ? 0 : (side / SIDES) * WOUND.strands;
      winds[corner * 2 + 1] = along / (wraps ? WRAPS.pitch : WOUND.pitch / WOUND.strands);
      if (side === SIDES || ring === ALL - 1 || ring === RINGS.rope - 1) continue;
      const next = corner + CORNERS;
      faces.push(corner, corner + 1, next + 1, corner, next + 1, next);
    }
  }
  const empty = () =>
    new BufferAttribute(new Float32Array(ALL * CORNERS * 3), 3).setUsage(DynamicDrawUsage);
  return new BufferGeometry()
    .setAttribute('position', empty())
    .setAttribute('normal', empty())
    .setAttribute('color', new BufferAttribute(colours, 3))
    .setAttribute('wound', new BufferAttribute(winds, 2))
    .setIndex(faces);
}

interface Cord {
  readonly view: Mesh;
  /** Shows the rope between two steps. Its first point is where the bumper is in the picture. `size` makes it disappear. */
  draw(rope: Rope, tied: Vector3 | null, size: number, share: number): void;
}

/** A thick rope with a loop. It is bent anew for every picture, always in the same memory. */
export function createCord(): Cord {
  const shape = createShape();
  const view = new Mesh(shape, createYarn());
  view.castShadow = view.receiveShadow = true;
  // It is somewhere else in every picture. This says where, so that nobody pays for it who looks elsewhere.
  const around = new Sphere();
  shape.boundingSphere = around;
  const place = shape.getAttribute('position');
  const normal = shape.getAttribute('normal');
  const points = Array.from({ length: LINKS + 1 }, () => new Vector3());
  const middles = Array.from({ length: ALL }, () => new Vector3());
  const curve = new CatmullRomCurve3(points);
  const along = new Vector3();
  const across = new Vector3();
  const aside = new Vector3();
  const over = new Vector3();
  const out = new Vector3();

  /** Goes along the rope and then once around its loop. `stretched` says how much longer than usual it is. */
  function findMiddles(stretched: number): void {
    const end = points[LINKS];
    if (!end) return;
    curve.getPoint(LOOP.from, out);
    along.subVectors(end, out).normalize();
    // On the ground it lies flat.
    const raised = smooth((end.y - 0.15) / 0.3);
    aside.lerpVectors(UP, TO_CAMERA, raised);
    across.crossVectors(along, aside).normalize();
    const wide = Math.max(LOOP.narrow, LOOP.wide * (1.9 - 0.9 * stretched ** 2));
    middles.forEach((middle, ring) => {
      if (ring < RINGS.rope) {
        curve.getPoint((ring / (RINGS.rope - 1)) * LOOP.from, middle);
        return;
      }
      const turn = ((ring - RINGS.rope) / (RINGS.loop - 1)) * Math.PI * 2;
      const far = (1 - Math.cos(turn)) / 2;
      curve.getPoint(LOOP.from + (1 - LOOP.from) * far, middle);
      // Round at its end and pointed where it is tied together.
      const open = LOOP.pointed + (1 - LOOP.pointed) * Math.sin((far * Math.PI) / 2);
      middle.addScaledVector(across, wide * open * Math.sin(turn));
    });
  }

  /** The corners of one ring, across to the way that the rope takes there. */
  function layRing(ring: number, radius: number): void {
    const middle = middles[ring];
    const isEnd = ring === ALL - 1 || ring === RINGS.rope - 1;
    const isStart = ring === 0 || ring === RINGS.rope;
    const from = middles[isStart ? ring : ring - 1];
    const to = middles[isEnd ? ring : ring + 1];
    if (!middle || !from || !to) return;
    along.subVectors(to, from).normalize();
    // The next ring looks almost the same way as the one before, so the rope is never twisted.
    aside.addScaledVector(along, -aside.dot(along)).normalize();
    over.crossVectors(along, aside);
    for (let side = 0; side < CORNERS; side++) {
      const angle = (side / SIDES) * Math.PI * 2;
      out.copy(aside).multiplyScalar(Math.cos(angle)).addScaledVector(over, Math.sin(angle));
      const corner = ring * CORNERS + side;
      normal.setXYZ(corner, out.x, out.y, out.z);
      out.multiplyScalar(radius).add(middle);
      place.setXYZ(corner, out.x, out.y, out.z);
    }
  }

  return {
    view,
    draw({ at, before, link }, tied, size, share) {
      view.visible = size > 0;
      if (!view.visible) return;
      points.forEach((point, i) => {
        const old = before[i];
        const now = at[i];
        if (old && now) point.lerpVectors(old, now, share);
      });
      if (tied) points[0]?.copy(tied);
      const middle = points[LINKS / 2];
      if (middle) around.set(middle, link * LINKS);
      findMiddles(link / LINK);
      const thin = Math.max(THINNEST, Math.sqrt(LINK / link));
      aside.set(0.3, 0.2, 1);
      for (let ring = 0; ring < ALL; ring++)
        layRing(ring, THICK * size * thin * (isWrapped(ring) ? WRAPS.thicker : 1));
      place.needsUpdate = normal.needsUpdate = true;
    },
  };
}
