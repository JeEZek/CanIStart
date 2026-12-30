import { mat3 } from 'three/tsl';
import { Matrix3, type Node } from 'three/webgpu';
import { EXPOSURE } from '../core/stage.ts';

/** A matrix of the film, given row by row, turned into the way back. */
const backwards = (rows: number[]) => new Matrix3().fromArray(rows).transpose().invert();
/**
 * The renderer develops its picture like a film (ACESFilmicToneMapping): one matrix, the curve
 * (x * (x + a) - b) / (x * (c * x + d) + e), and another matrix.
 */
const INTO = backwards([
  0.59719, 0.35458, 0.04823, 0.076, 0.90834, 0.01566, 0.0284, 0.13383, 0.83777,
]);
const OUT_OF = backwards([
  1.60475, -0.53108, -0.07367, -0.10208, 1.10813, -0.00605, -0.00327, -0.07276, 1.07602,
]);
const CURVE = { a: 0.0245786, b: 0.000090537, c: 0.983729, d: 0.432951, e: 0.238081 };
/** The film is brighter by this before it begins. */
const BRIGHTER = 0.6;

/** Light that gives exactly this colour after the film. So a finished picture is not developed a second time. */
export function undeveloped(colour: Node<'vec3'>): Node<'vec3'> {
  const { a, b, c, d, e } = CURVE;
  const seen = mat3(OUT_OF).mul(colour).clamp(0, 0.995);
  const two = seen.mul(c).oneMinus();
  const one = seen.mul(d).sub(a);
  const none = seen.mul(e).add(b);
  const light = one.add(one.mul(one).add(two.mul(none).mul(4)).sqrt()).div(two.mul(2));
  return mat3(INTO)
    .mul(light)
    .mul(BRIGHTER / EXPOSURE)
    .max(0);
}
