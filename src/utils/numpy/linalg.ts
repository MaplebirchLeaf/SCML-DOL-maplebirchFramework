import Arrays, { type Matrix, type Vector, type Numeric } from './array';

export default class Linalg {
  public static norm(a: Numeric): number {
    return Arrays.flatten(a).reduce((norm, x) => Math.hypot(norm, x), 0);
  }

  private static eliminate(a: Matrix, b?: Matrix): { determinant: number; result: number[][] } {
    const n = a.length;
    if (!n || Arrays.shape(a)[1] !== n) throw new RangeError('Expected a nonempty square matrix');
    if (b && (b.length !== n || Arrays.shape(b).length !== 2)) throw new RangeError('Right-hand side must have the same row count');
    const rows = a.map((row, i) => [...row, ...(b?.[i] ?? [])]);
    let determinant = 1;
    for (let k = 0; k < n; k++) {
      let pivot = k;
      for (let i = k + 1; i < n; i++) if (Math.abs(rows[i][k]) > Math.abs(rows[pivot][k])) pivot = i;
      if (pivot !== k) {
        [rows[pivot], rows[k]] = [rows[k], rows[pivot]];
        determinant = -determinant;
      }
      const divisor = rows[k][k];
      if (divisor === 0) {
        if (b) throw new RangeError('Singular matrix');
        return { determinant: 0, result: [] };
      }
      determinant *= divisor;
      for (let j = k + 1; j < rows[k].length; j++) rows[k][j] /= divisor;
      for (let i = b ? 0 : k + 1; i < n; i++) {
        if (i === k) continue;
        const factor = rows[i][k];
        for (let j = k + 1; j < rows[i].length; j++) rows[i][j] -= factor * rows[k][j];
      }
    }
    return { determinant, result: b ? rows.map(row => row.slice(n)) : [] };
  }

  public static det(a: Matrix): number {
    return Linalg.eliminate(a).determinant;
  }

  public static solve(a: Matrix, b: Vector): number[];
  public static solve(a: Matrix, b: Matrix): number[][];
  public static solve(a: Matrix, b: Vector | Matrix): number[] | number[][] {
    if (typeof b[0] === 'number')
      return Linalg.eliminate(
        a,
        (b as Vector).map(x => [x])
      ).result.map(row => row[0]);
    return Linalg.eliminate(a, b as Matrix).result;
  }

  public static inv(a: Matrix): number[][] {
    return Linalg.solve(a, Arrays.eye(a.length));
  }
}
