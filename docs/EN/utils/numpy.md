# Numerical tools

[Guide index](../README.md) · [中文](../../CN/utils/numpy.md)

`maplebirch.numpy` provides array, matrix, statistics and probability functions. Inputs and outputs use numbers and ordinary arrays.

[Arrays and axes](#arrays-and-axes) · [Statistics and curves](#statistics-and-curves) · [Matrices](#matrices) · [Random distributions and saves](#random-distributions-and-saves)

## Compare row and column totals

Run this in the game console. Each row represents a day, with morning and afternoon visits in separate columns.

```javascript
const visits = [
  [12, 8],
  [9, 14]
];
console.log(maplebirch.numpy.sum(visits, 1)); // [20, 23]
console.log(maplebirch.numpy.sum(visits, 0)); // [21, 22]
```

## Arrays, statistics and sampling

### Row-wise totals

Each row represents a day. The columns contain morning and evening visits.

With `axis = 1`, the sum is calculated separately for each row.

```javascript
const np = maplebirch.numpy;
const visits = [
  [12, 8],
  [9, 14],
  [11, 10]
]; // One row per day, one column per shift.
const daily = np.sum(visits, 1); // [20, 23, 21]
const busiest = np.argmax(daily); // 1, the second day
const workload = np.matmul(visits, [1, 1.5]); // [24, 30, 26]
```

> [!NOTE]
> This built-in TypeScript utility implements a subset of NumPy operations. It runs without Python.

### Arrays and axes

```javascript
const np = maplebirch.numpy;
// Two weeks, three days per week. Infer the number of shifts.
const shifts = np.reshape(np.arange(1, 13), [2, 3, -1]);
np.shape(shifts); // [2, 3, 2]
np.sum(shifts, -1); // [[3, 7, 11], [15, 19, 23]]
np.mean(shifts); // 6.5
```

Omit `axis` to include every value. For a table, `0` returns one result per column and `1` returns one per row.

`-1` selects the last axis. Rows must have equal lengths.

`reshape` reads in row order and accepts one inferred dimension, marked `-1`.

| Operation                                                                | Use                                                                                                                                 |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `array(a)`, `shape(a)`, `flatten(a)`                                     | Copy an array, inspect its dimensions or flatten it to a vector.                                                                    |
| `zeros(shape)`, `ones(shape)`, `full(shape, value)`                      | Fill an array. Pass a length or a list of dimensions.                                                                               |
| `eye(rows, cols?)`, `fromfunction(fn, shape)`                            | Create an identity matrix or compute entries from coordinates, as in `np.fromfunction((i, j) => i + j, [2, 3])`.                    |
| `arange(start, stop, step?)`, `linspace(start, stop, count?, endpoint?)` | The first excludes the endpoint and `arange(5)` starts at zero. The second defaults to 50 evenly spaced values including both ends. |
| `transpose(a, axes?)`                                                    | Reverse the axes by default. `transpose(shifts, [1, 0, 2])` puts days first.                                                        |
| `add`, `subtract`, `multiply`, `divide`                                  | Combine entries element by element. Dimensions align from the right. A dimension of length one can repeat.                          |
| `clip(a, low, high)`                                                     | Limit each value to the given range.                                                                                                |

> [!TIP]
> `np.multiply([[12, 8]], [1, 1.5])` preserves both columns and returns `[[12, 12]]`. `np.matmul([[12, 8]], [1, 1.5])` adds the contributions and returns `[24]`.

### Statistics and curves

```javascript
const np = maplebirch.numpy;
const prices = [10, 16, 13, 19];
np.diff(prices); // [6, -3, 6], changes between days
np.movingAverage(prices, 3); // [13, 16], starting with the first complete window
np.percentile(prices, 75); // 16.75
np.interp(25, [0, 50, 100], [1, 1.4, 2]); // A skill of 25 gives a 1.2 multiplier.
```

| Operation                                          | Use                                                                                                                                    |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `sum`, `mean`, `median`, `min`, `max`              | Pass an optional axis as the second argument.                                                                                          |
| `argmin`, `argmax`                                 | Get the first zero-based index of the minimum or maximum.                                                                              |
| `var(a, axis?, ddof?)`, `std(a, axis?, ddof?)`     | Compute population variance or standard deviation by default. Use `np.std(prices, undefined, 1)` for sample standard deviation.        |
| `quantile(a, q, axis?)`, `percentile(a, p, axis?)` | Use linear interpolation. `q` runs from 0 to 1 and `p` from 0 to 100.                                                                  |
| `average(values, weights)`                         | Compute a weighted mean of a vector. Weights must have a nonzero sum.                                                                  |
| `cumsum(a)`, `diff(a)`, `movingAverage(a, window)` | Running totals, consecutive differences and rolling means for vectors.                                                                 |
| `interp(x, xp, fp)`                                | Linearly interpolate between samples. Coordinates `xp` must increase strictly. Out-of-range queries return the nearest endpoint value. |

### Matrices

Use `dot` for two equal-length vectors and `matmul` for a matrix times a vector or a matrix. `linalg.norm` returns the Euclidean norm of a vector or the Frobenius norm of a matrix.

For a square matrix, `linalg.det` gives its determinant, `linalg.inv` its inverse and `linalg.solve` solves a linear system.

```javascript
const np = maplebirch.numpy;
// A tea and two snacks cost 11. Three teas and a snack cost 13.
const [tea, snack] = np.linalg.solve(
  [
    [1, 2],
    [3, 1]
  ],
  [11, 13]
); // 3 and 4
```

> [!CAUTION]
> These operations suit small game datasets. Allow for rounding errors when comparing JavaScript floating-point values. A singular matrix has no inverse and cannot yield a unique solution.

### Random distributions and saves

```javascript
const np = maplebirch.numpy;
// Read the current story state again after loading or undoing a turn.
V.cafe ??= {};
V.cafe.rng ??= { seed: 42 };
const rng = maplebirch.tool.rand.create(V.cafe.rng);
const sampler = np.random.from(rng);
V.cafe.visits = Math.max(0, Math.round(sampler.normal(20, 4)));
```

`np.random` uses `Math.random()` by default. `from` accepts a source whose `unit()` returns a value in `[0, 1)`.

Save only the generator state and the outcome in `V`. Read `V.cafe.visits` when redrawing the interface to avoid advancing gameplay randomness.

| Operation                           | Use                                                                 |
| ----------------------------------- | ------------------------------------------------------------------- |
| `normal(mean = 0, std = 1, size?)`  | Normal distribution. Each sample consumes two draws.                |
| `uniform(low = 0, high = 1, size?)` | Uniform distribution.                                               |
| `integers(low, high?, size?)`       | The upper bound is exclusive. `integers(6)` draws from 0 through 5. |
| `exponential(scale = 1, size?)`     | Exponential distribution for waiting times.                         |

Omit `size` for a single number. `normal(20, 4, 7)` draws seven samples.

`normal(20, 4, [7, 2])` produces a table of seven days with two shifts each.

## Configuration and API reference

| Field               | Type          | Required | Default                        | Notes / example          |
| ------------------- | ------------- | -------- | ------------------------------ | ------------------------ |
| `sum(values, axis)` | array, number | —        | omit axis to reduce all values | Reduce the selected axis |
| `shape(values)`     | array         | —        | —                              | Return dimensions        |

## Troubleshooting

- Wrong axis? Check `shape` first.
- Matrix multiplication fails? Check the inner dimensions.
- Need stable results after load? Save the sampled values.
