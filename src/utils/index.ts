import { clone, equal, merge, append, cover, mergeFn, appendFn, coverFn, fill } from './object';
import { contains, randomNumber as random, randomPick as either, clamp } from './array';
import { convert } from './string';
import { SelectCase } from './selector';

export type { Numeric, Shape, Shaped, Vector, Matrix } from './numpy/array';

export { escapeHtmlText, widgets } from './string';
export * from './binary';
export { clone, equal, merge, append, cover, mergeFn as mergefn, appendFn as appendfn, coverFn as coverfn, fill, contains, random, either, clamp, convert, SelectCase };

export const publicUtils = Object.freeze({
  fill,
  clone,
  equal,
  merge,
  append,
  cover,
  mergefn: mergeFn,
  appendfn: appendFn,
  coverfn: coverFn,
  contains,
  random,
  either,
  SelectCase,
  convert,
  clamp
});
