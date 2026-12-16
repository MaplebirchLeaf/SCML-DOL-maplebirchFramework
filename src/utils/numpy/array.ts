export type Numeric = number | readonly Numeric[];
export type Shape = number | readonly number[];
export type Shaped<S> = S extends number
  ? number[]
  : S extends readonly [number, ...infer Rest]
    ? Shaped<Rest>[]
    : S extends readonly number[]
      ? number extends S['length']
        ? Numeric[]
        : number
      : number;
export type Vector = readonly number[];
export type Matrix = readonly Vector[];

type Result<T> = [T] extends [number] ? number : [T] extends [number | Vector] ? number[] : [T] extends [number | Vector | Matrix] ? number[][] : Numeric;

export default class Arrays {
  public static shape(value: Numeric): number[] {
    const shape: number[] = [];
    let first = value;
    while (Array.isArray(first)) {
      shape.push(first.length);
      if (!first.length) break;
      first = first[0];
    }
    const check = (a: Numeric, depth: number): void => {
      if (typeof a === 'number') {
        if (depth === shape.length) return;
      } else if (Array.isArray(a) && a.length === shape[depth]) {
        for (const item of a) check(item, depth + 1);
        return;
      }
      throw new TypeError('Expected a rectangular array of numbers');
    };
    check(value, 0);
    return shape;
  }

  public static flatten(a: Numeric): number[] {
    return typeof a === 'number' ? [a] : ((a as readonly unknown[]).flat(Infinity) as number[]);
  }

  private static dimensions(shape: Shape = []): number[] {
    return typeof shape === 'number' ? [shape] : [...shape];
  }

  public static fromfunction<const S extends Shape = []>(fn: (...indices: number[]) => number, shape?: S): Shaped<S> {
    const dims = Arrays.dimensions(shape);
    if (dims.some(n => !Number.isSafeInteger(n) || n < 0)) throw new RangeError('Expected non-negative integer dimensions');
    const indices: number[] = [];
    const build = (axis: number): Numeric => {
      if (axis === dims.length) return fn(...indices);
      return Array.from({ length: dims[axis] }, (_, i) => {
        indices[axis] = i;
        return build(axis + 1);
      });
    };
    return build(0) as Shaped<S>;
  }

  public static full<const S extends Shape>(shape: S, value: number): Shaped<S> {
    return Arrays.fromfunction(() => value, shape);
  }

  public static zeros<const S extends Shape>(shape: S): Shaped<S> {
    return Arrays.full(shape, 0);
  }

  public static ones<const S extends Shape>(shape: S): Shaped<S> {
    return Arrays.full(shape, 1);
  }

  public static eye(rows: number, cols = rows): number[][] {
    return Arrays.fromfunction((i, j) => Number(i === j), [rows, cols]);
  }

  public static arange(start: number, stop?: number, step = 1): number[] {
    if (stop === undefined) [start, stop] = [0, start];
    if (!step || !Number.isFinite(step)) throw new RangeError('Expected a finite, nonzero step');
    return Arrays.fromfunction(i => start + i * step, Math.max(0, Math.ceil((stop - start) / step)));
  }

  public static linspace(start: number, stop: number, count = 50, endpoint = true): number[] {
    const steps = endpoint ? count - 1 : count;
    return Arrays.fromfunction(i => (i === 0 ? start : i === steps ? stop : start + (stop - start) * (i / steps)), count);
  }

  public static reshape<const S extends Shape>(a: Numeric, shape: S): Shaped<S> {
    const dims = Arrays.dimensions(shape);
    Arrays.shape(a);
    const data = Arrays.flatten(a);
    const infer = dims.indexOf(-1);
    if (infer >= 0) {
      if (dims.lastIndexOf(-1) !== infer) throw new RangeError('Only one inferred dimension is allowed');
      dims[infer] = 1;
      dims[infer] = data.length / dims.reduce((n, d) => n * d, 1);
    }
    if (dims.reduce((n, d) => n * d, 1) !== data.length) throw new RangeError('Shape does not match element count');
    let index = 0;
    return Arrays.fromfunction(() => data[index++], dims) as Shaped<S>;
  }

  public static array<T extends Numeric>(a: T): T {
    Arrays.shape(a);
    return structuredClone(a);
  }

  protected static at(a: Numeric, indices: number[]): number {
    for (const i of indices) a = (a as readonly Numeric[])[i];
    return a as number;
  }

  public static transpose(a: Matrix, axes?: Vector): number[][];
  public static transpose(a: Vector, axes?: Vector): number[];
  public static transpose(a: Numeric, axes?: Vector): Numeric;
  public static transpose(a: Numeric, axes?: Vector): Numeric {
    const dims = Arrays.shape(a);
    const order = axes ?? dims.map((_, i) => dims.length - 1 - i);
    if (order.length !== dims.length || !dims.every((_, i) => order.includes(i))) throw new RangeError('Expected a permutation of the axes');
    const inverse = dims.map((_, i) => order.indexOf(i));
    return Arrays.fromfunction(
      (...index) =>
        Arrays.at(
          a,
          inverse.map(i => index[i])
        ),
      order.map(i => dims[i])
    );
  }

  // 从末轴对齐。长度为 1 的轴重复取同一项，不复制整张表。
  private static broadcast<A extends Numeric, B extends Numeric>(a: A, b: B, op: (x: number, y: number) => number): Result<A | B> {
    const left = Arrays.shape(a),
      right = Arrays.shape(b);
    const rank = Math.max(left.length, right.length);
    const apply = (x: Numeric, y: Numeric, depth: number): Numeric => {
      if (!depth) return op(x as number, y as number);
      const m = left[left.length - depth] ?? 1,
        n = right[right.length - depth] ?? 1;
      if (m !== n && m !== 1 && n !== 1) throw new RangeError('Incompatible array shapes');
      return Array.from({ length: m === 1 ? n : m }, (_, i) =>
        apply(depth > left.length ? x : (x as readonly Numeric[])[m === 1 ? 0 : i], depth > right.length ? y : (y as readonly Numeric[])[n === 1 ? 0 : i], depth - 1)
      );
    };
    return apply(a, b, rank) as Result<A | B>;
  }

  public static add<A extends Numeric, B extends Numeric>(a: A, b: B) {
    return Arrays.broadcast(a, b, (x, y) => x + y);
  }

  public static subtract<A extends Numeric, B extends Numeric>(a: A, b: B) {
    return Arrays.broadcast(a, b, (x, y) => x - y);
  }

  public static multiply<A extends Numeric, B extends Numeric>(a: A, b: B) {
    return Arrays.broadcast(a, b, (x, y) => x * y);
  }

  public static divide<A extends Numeric, B extends Numeric>(a: A, b: B) {
    return Arrays.broadcast(a, b, (x, y) => x / y);
  }

  public static clip<T extends Numeric>(a: T, min: number, max: number) {
    return Arrays.broadcast(a, min, (x, low) => Math.min(max, Math.max(low, x)));
  }

  public static dot(a: Vector, b: Vector): number {
    if (a.length !== b.length) throw new RangeError('Vector lengths must match');
    return a.reduce((sum, x, i) => sum + x * b[i], 0);
  }

  public static matmul(a: Matrix, b: Matrix): number[][];
  public static matmul(a: Matrix, b: Vector): number[];
  public static matmul(a: Matrix, b: Matrix | Vector): number[][] | number[] {
    const [, cols] = Arrays.shape(a);
    const shape = Arrays.shape(b);
    if (cols !== shape[0]) throw new RangeError('Matrix dimensions do not align');
    if (shape.length === 1) return a.map(row => Arrays.dot(row, b as Vector));
    const columns = Arrays.transpose(b as Matrix);
    return a.map(row => columns.map(col => Arrays.dot(row, col)));
  }
}
