import Arrays, { type Numeric, type Vector, type Matrix } from './numpy/array';
import Linalg from './numpy/linalg';
import Sampler from './numpy/random';

type Reduced<T, A> = A extends undefined ? number : T extends Matrix ? number[] : T extends Vector ? number : Numeric;

export default class NumPy extends Arrays {
  public static readonly linalg = Object.freeze(Linalg);
  public static readonly random = Object.freeze(new Sampler());

  private static reduce<T extends Numeric, A extends number | undefined>(a: T, axis: A | undefined, fn: (values: number[]) => number): Reduced<T, A> {
    const dims = Arrays.shape(a);
    if (axis === undefined) return fn(Arrays.flatten(a)) as Reduced<T, A>;
    const index = axis < 0 ? axis + dims.length : axis;
    if (!Number.isInteger(index) || index < 0 || index >= dims.length) throw new RangeError('Axis out of bounds');
    const [length] = dims.splice(index, 1);
    return Arrays.fromfunction((...pos) => {
      pos.splice(index, 0, 0);
      return fn(
        Array.from({ length }, (_, i) => {
          pos[index] = i;
          return NumPy.at(a, pos);
        })
      );
    }, dims) as Reduced<T, A>;
  }

  private static stat(fn: (values: number[]) => number) {
    return <T extends Numeric, A extends number | undefined = undefined>(a: T, axis?: A): Reduced<T, A> => NumPy.reduce(a, axis, fn);
  }

  private static total(values: Vector): number {
    return values.reduce((sum, x) => sum + x, 0);
  }

  private static variance(values: Vector, ddof: number): number {
    if (values.length <= ddof) return NaN;
    const mean = NumPy.total(values) / values.length;
    return values.reduce((sum, x) => sum + (x - mean) ** 2, 0) / (values.length - ddof);
  }

  private static quantileOf(values: number[], q: number): number {
    if (!(q >= 0 && q <= 1)) throw new RangeError('Expected a quantile between 0 and 1');
    if (!values.length || values.some(Number.isNaN)) return NaN;
    values.sort((x, y) => x - y);
    const position = q * (values.length - 1);
    const i = Math.floor(position);
    return i === position ? values[i] : values[i] + (position - i) * (values[i + 1] - values[i]);
  }

  public static readonly sum = NumPy.stat(NumPy.total);
  public static readonly mean = NumPy.stat(v => NumPy.total(v) / v.length);
  public static readonly median = NumPy.stat(v => NumPy.quantileOf(v, 0.5));
  public static readonly min = NumPy.stat(v => v.reduce((a, b) => Math.min(a, b)));
  public static readonly max = NumPy.stat(v => v.reduce((a, b) => Math.max(a, b)));
  public static readonly argmin = NumPy.stat(v => NumPy.extreme(v, Math.min));
  public static readonly argmax = NumPy.stat(v => NumPy.extreme(v, Math.max));

  private static extreme(values: Vector, compare: (x: number, y: number) => number): number {
    if (!values.length) throw new RangeError('Cannot find an index in an empty array');
    let best = 0;
    for (let i = 1; i < values.length; i++) {
      if (Number.isNaN(values[best])) break;
      if (compare(values[best], values[i]) !== values[best]) best = i;
    }
    return best;
  }

  public static var<T extends Numeric, A extends number | undefined = undefined>(a: T, axis?: A, ddof = 0): Reduced<T, A> {
    return NumPy.reduce(a, axis, v => NumPy.variance(v, ddof));
  }

  public static std<T extends Numeric, A extends number | undefined = undefined>(a: T, axis?: A, ddof = 0): Reduced<T, A> {
    return NumPy.reduce(a, axis, v => Math.sqrt(NumPy.variance(v, ddof)));
  }

  public static quantile<T extends Numeric, A extends number | undefined = undefined>(a: T, q: number, axis?: A): Reduced<T, A> {
    return NumPy.reduce(a, axis, v => NumPy.quantileOf(v, q));
  }

  public static percentile<T extends Numeric, A extends number | undefined = undefined>(a: T, q: number, axis?: A): Reduced<T, A> {
    return NumPy.quantile(a, q / 100, axis);
  }

  public static average(a: Vector, weights: Vector): number {
    const total = NumPy.total(weights);
    if (!total) throw new RangeError('Weights must have a nonzero sum');
    return Arrays.dot(a, weights) / total;
  }

  public static cumsum(a: Vector): number[] {
    let sum = 0;
    return a.map(x => (sum += x));
  }

  public static diff(a: Vector): number[] {
    return a.slice(1).map((x, i) => x - a[i]);
  }

  public static movingAverage(a: Vector, window: number): number[] {
    if (!Number.isInteger(window) || window < 1) throw new RangeError('Expected a positive integer window');
    let sum = 0;
    const result: number[] = [];
    for (let i = 0; i < a.length; i++) {
      sum += a[i];
      if (i >= window) sum -= a[i - window];
      if (i >= window - 1) result.push(sum / window);
    }
    return result;
  }

  public static interp(x: number, xp: Vector, fp: Vector): number;
  public static interp(x: Vector, xp: Vector, fp: Vector): number[];
  public static interp(x: number | Vector, xp: Vector, fp: Vector): number | number[] {
    if (!xp.length || xp.length !== fp.length || xp.some((v, i) => i > 0 && v <= xp[i - 1])) throw new RangeError('Expected matching samples with increasing coordinates');
    const interpolate = (v: number) => {
      let lo = 0,
        hi = xp.length - 1;
      if (v <= xp[lo]) return fp[lo];
      if (v >= xp[hi]) return fp[hi];
      while (hi - lo > 1) {
        const mid = Math.floor((lo + hi) / 2);
        if (v < xp[mid]) hi = mid;
        else lo = mid;
      }
      return fp[lo] + ((v - xp[lo]) / (xp[hi] - xp[lo])) * (fp[hi] - fp[lo]);
    };
    return typeof x === 'number' ? interpolate(x) : x.map(interpolate);
  }
}
