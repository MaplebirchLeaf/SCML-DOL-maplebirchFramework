// ./src/compat/Prototype.ts

import { merge, append, cover, mergeFn, appendFn, coverFn, type MergeFilterFn } from '../utils/object';
import { contains, randomNumber, randomPick, clamp, type ContainsMode, type ContainsOptions } from '../utils/array';
import { convert, type ConvertMode } from '../utils/string';

function definePrototype<T extends object>(target: T, name: string, value: (...args: never[]) => unknown, override = false): void {
  if (!override && Object.prototype.hasOwnProperty.call(target, name)) {
    return;
  }

  Object.defineProperty(target, name, {
    value,
    enumerable: false,
    writable: true,
    configurable: true
  });
}

const nativeMathRandom = Math.random.bind(Math);

const mergeMethods = [
  ['merge', merge],
  ['append', append],
  ['cover', cover]
] as const;

const mergeFnMethods = [
  ['mergefn', mergeFn],
  ['appendfn', appendFn],
  ['coverfn', coverFn]
] as const;

function prototypeUtils(): void {
  for (const [name, fn] of mergeMethods) {
    definePrototype(Object, name, function (...sources: unknown[]) {
      return fn({}, ...sources);
    });

    definePrototype(Array, name, function (...sources: unknown[]) {
      return fn([], ...sources);
    });
  }

  for (const [name, fn] of mergeFnMethods) {
    definePrototype(Object, name, function (filterFn: MergeFilterFn | null, ...sources: unknown[]) {
      return fn({}, filterFn, ...sources);
    });
  }

  definePrototype(Array.prototype, 'contains', function (this: unknown[], value: unknown, mode: ContainsMode = 'any', options: ContainsOptions = {}) {
    return contains(this, value, mode, options);
  });

  definePrototype(Array.prototype, 'either', function (this: unknown[], weights?: number[], allowNull = false) {
    return randomPick(this, weights, allowNull);
  });

  definePrototype(
    String.prototype,
    'contains',
    function (
      this: string,
      value: string,
      options: {
        case?: boolean;
      } = {}
    ) {
      const source = String(this);
      const target = String(value);
      return options.case === false ? source.toLowerCase().includes(target.toLowerCase()) : source.includes(target);
    }
  );

  definePrototype(String.prototype, 'convert', function (this: string, mode: ConvertMode = 'lower', options: { delimiter?: string; acronym?: boolean } = {}) {
    return convert(String(this), mode, options);
  });

  definePrototype(
    Math,
    'random',
    function (min?: number, max?: number, float = false) {
      if (min == null && max == null) return nativeMathRandom();
      return randomNumber(min, max, float);
    },
    true
  );

  definePrototype(Math, 'clamp', function (value: unknown, min: number, max: number, fallback?: number) {
    return clamp(value, min, max, fallback);
  });
}

export default prototypeUtils;
