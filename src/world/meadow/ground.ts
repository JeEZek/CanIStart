import {
  cameraPosition,
  mix,
  normalLocal,
  positionLocal,
  smoothstep,
  texture,
  transformNormalToView,
  varying,
  vec2,
  vec3,
} from 'three/tsl';
import { type DataTexture, Mesh, type Node, PlaneGeometry } from 'three/webgpu';
import { colourNode } from '../../shared/colourNode.ts';
import { GRASS, ROCK, SAND, TRAIL, WHITE } from '../../shared/colours.ts';
import { brushOn } from '../building/brush.ts';
import { isGrey, netOn } from '../building/clay.ts';
import { clock, SPANS } from '../building/clock.ts';
import { isLand, raise } from '../building/land.ts';
import { FLOOR, groundAt, HALF, HILL } from '../map.ts';
import { createMatte } from './matte.ts';
import { NOISE_WIDE } from './noise.ts';
import { layStones, leaning } from './paving.ts';

const PIECE = 1.2;
/** Before the land comes it hides right under the white floor. */
const HIDDEN = FLOOR - 0.06;
/** Around the lake there is sand. */
const SHORE = { wet: 0.24, dry: 0.4 };
const EARTH = 0x6d5a30;
/** From far away the sun on all the tips together. */
const TIPS = 0x7a9420;
const PEAK = { from: 6.4, to: 4.6 };
/** Between thick blades hardly any light comes down. Where they end, the ground must look like grass itself. */
const SHADE = { near: 0.36, from: 19, to: 37 };
/** So much the cobblestones are more or less in some patches. */
const PATCHES = 0.5;
/** The real shadows of the trees end somewhere behind the visitor. There the painted ones take over. */
const PAINTED = { from: 28, to: 36 };
/** In the grey world the ground is dark, so that everything on it stands out, and the roads are light. */
const CLAY = { ground: vec3(0.24, 0.26, 0.29), road: vec3(0.52, 0.55, 0.59) };

function createShape(): PlaneGeometry {
  const pieces = (HALF * 2) / PIECE;
  const shape = new PlaneGeometry(HALF * 2, HALF * 2, pieces, pieces).rotateX(-Math.PI / 2);
  const points = shape.getAttribute('position');
  for (let i = 0; i < points.count; i++) points.setY(i, groundAt(points.getX(i), points.getZ(i)));
  shape.computeVertexNormals();
  return shape;
}

interface Pictures {
  readonly soil: DataTexture;
  /** The shadows of the trees. */
  readonly shade: DataTexture;
  readonly noise: DataTexture;
}

/** The earth under the grass, with the roads, the square and the sand around the lake. `isDrawn` says where the roads are already. */
export function createGround(
  pictures: Pictures,
  isDrawn: (place: Node<'vec2'>) => Node<'float'>,
): Mesh {
  const { x, y, z } = positionLocal;
  const place = positionLocal.xz;
  const onLand = place.div(HALF * 2).add(0.5);
  const soil = texture(pictures.soil, onLand);
  const { r: grain, g: dust } = texture(pictures.noise, place.div(NOISE_WIDE));
  const spots = soil.a;

  const away = positionLocal.distance(cameraPosition);
  const isFar = varying(smoothstep(SHADE.from, SHADE.to, away));
  const isPainted = varying(smoothstep(PAINTED.from, PAINTED.to, away));
  const grass = mix(colourNode(GRASS), colourNode(TIPS), isFar);
  const meadow = mix(colourNode(EARTH), grass, spots.mul(0.3).add(0.72))
    .mul(grain.mul(0.5).add(0.7))
    .mul(mix(SHADE.near, 1, isFar));
  const trodden = colourNode(TRAIL).mul(grain.mul(0.14).add(dust.mul(0.12)).add(0.84));
  // Some patches of the square have lost more stones than others.
  const share = soil.g.sub(1).clamp(0, 1).add(spots.sub(0.5).mul(PATCHES));
  const paving = layStones(place, share.mul(smoothstep(1, 1.05, soil.g)));
  const road = mix(
    trodden.mul(paving.light),
    paving.colour.mul(dust.mul(0.2).add(0.86)),
    paving.isStone,
  );
  const sand = colourNode(SAND).mul(dust.mul(0.25).add(0.82));
  const toPeak = varying(place.distance(vec2(HILL.x, HILL.z)));
  const isPeak = smoothstep(PEAK.from, PEAK.to, toPeak.add(grain));
  const isShore = smoothstep(SHORE.wet, SHORE.dry, soil.r.add(grain.mul(0.08))).oneMinus();
  const land = mix(
    mix(meadow, colourNode(ROCK).mul(grain.mul(0.3).add(0.8)), isPeak),
    sand,
    isShore,
  );
  const drawn = isDrawn(place);
  const isRoad = smoothstep(0.35, 0.65, soil.g.add(grain.sub(0.5).mul(0.35))).mul(drawn);

  const isThere = isLand(place);
  const clay = brushOn(netOn(mix(CLAY.ground, CLAY.road, isRoad)));
  const colour = mix(colourNode(WHITE), mix(mix(land, road, isRoad), clay, isGrey), isThere);
  // As long as the trees grow, only their real shadows are there.
  const isEvening = smoothstep(0, 0.8, clock.sub(SPANS.colour[1]));
  const shade = texture(pictures.shade, onLand).r.mul(isPainted).mul(isEvening);
  const raised = raise(place, y, normalLocal);
  const material = createMatte({ colour, normal: raised.normal, shade });
  // Nobody sees the stones of a road that is not drawn yet.
  const slope = paving.slope.mul(drawn);
  material.normalNode = transformNormalToView(leaning(varying(raised.normal), slope));
  material.positionNode = vec3(x, mix(HIDDEN, raised.high, isThere), z);
  const ground = new Mesh(createShape(), material);
  ground.receiveShadow = true;
  // Most of it is hidden under the grass. What is drawn last there costs nothing.
  ground.renderOrder = 1;
  return ground;
}
