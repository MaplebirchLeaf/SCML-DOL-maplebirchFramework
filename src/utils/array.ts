import ModLoader from '../host/ModLoader';

export type ContainsMode = 'all' | 'any' | 'none';

export type ContainsOptions = {
  case?: boolean;
  compare?: (item: unknown, value: unknown) => boolean;
  deep?: boolean;
};

class Lists {
  private static readonly lodash = ModLoader.getLodash();
  public static contains(array: readonly unknown[], value: unknown, mode: ContainsMode = 'all', options: ContainsOptions = {}): boolean {
    const { case: caseSensitive = true, compare, deep = false } = options;

    const match = (item: unknown, target: unknown): boolean => {
      if (compare) return compare(item, target);
      if (deep) return Lists.lodash.isEqual(item, target);
      if (!caseSensitive && typeof target === 'string' && typeof item === 'string') return item.toLowerCase() === target.toLowerCase();
      if (Number.isNaN(target)) return Number.isNaN(item);
      return item === target;
    };

    const values: unknown[] = Array.isArray(value) ? value : [value];

    switch (mode) {
      case 'all':
        return Lists.lodash.every(values, (targetValue: unknown) => Lists.lodash.some(array, (item: unknown) => match(item, targetValue)));
      case 'any':
        return Lists.lodash.some(values, (targetValue: unknown) => Lists.lodash.some(array, (item: unknown) => match(item, targetValue)));
      case 'none':
        return Lists.lodash.every(values, (targetValue: unknown) => !Lists.lodash.some(array, (item: unknown) => match(item, targetValue)));
      default:
        throw new Error(`Invalid mode: '${mode}'. Expected 'all', 'any' or 'none'.`);
    }
  }

  public static randomNumber(min?: number, max?: number, float = false): number {
    if (min == null && max == null) return Lists.lodash.random(0, 1, true);
    if (max == null) return Lists.lodash.random(0, min, false);
    return Lists.lodash.random(min, max, float);
  }

  public static weightedIndex(weights: readonly number[], total: number, roll: number): number {
    let last = -1;
    let remaining = roll * total;
    for (let i = 0; i < weights.length; i++) {
      if (weights[i] === 0) continue;
      last = i;
      remaining -= weights[i];
      if (remaining < 0) break;
    }
    return last;
  }

  public static randomPick<T>(items: readonly T[], weights: readonly number[] | null = null, allowNull = false): T | null | undefined {
    if (items.length === 0) return undefined;

    if (weights) {
      if (weights.length !== items.length) throw new Error(`weights length (${weights.length}) must match items length (${items.length})`);
      let total = 0;
      for (const weight of weights) {
        if (!Number.isFinite(weight) || weight < 0) throw new Error('weights must contain finite nonnegative values');
        total += weight;
      }
      if (!total) return undefined;
      if (!Number.isFinite(total)) throw new Error('total weight must be finite');
      return items[Lists.weightedIndex(weights, total, Lists.lodash.random(0, 1, true))];
    }

    if (allowNull && Lists.lodash.random(0, 1, true) < 1 / (items.length + 1)) return null;
    return Lists.lodash.sample(items);
  }

  public static clamp(value: unknown, min: number, max: number, fallback?: number): number {
    const low = Math.min(min, max);
    const high = Math.max(min, max);
    const number = Number(value);
    return Math.min(Math.max(Number.isFinite(number) ? number : (fallback ?? low), low), high);
  }
}

export const { contains, randomNumber, weightedIndex, randomPick, clamp } = Lists;
