import { load } from 'js-yaml';
export type LocalizedText = string | readonly string[];
export { isRecord } from './object';

class Config {
  private static readonly conditions = new Map<string, () => boolean>();
  public static isKey(key: unknown): key is string {
    return typeof key === 'string' && key.trim().length > 0 && !['__proto__', 'constructor', 'prototype'].includes(key);
  }

  public static isKeyList(value: unknown): value is string[] {
    return Array.isArray(value) && value.every(Config.isKey);
  }

  public static isText(value: unknown): value is LocalizedText {
    return typeof value === 'string' || (Array.isArray(value) && value.length === 2 && typeof value[0] === 'string' && typeof value[1] === 'string');
  }

  public static dataParser(path: string): ((text: string) => unknown) | undefined {
    if (/\.json$/i.test(path)) return JSON.parse;
    if (/\.ya?ml$/i.test(path)) return load;
  }

  public static compileCondition(expression: string | (() => boolean)): () => boolean {
    if (typeof expression === 'function') return expression;
    const cached = Config.conditions.get(expression);
    if (cached) return cached;

    const evaluate = new Function(`return (${expression});`) as () => unknown;
    const condition = (): boolean => Boolean(evaluate());
    Config.conditions.set(expression, condition);
    return condition;
  }
}

export const { isKey, isKeyList, isText, dataParser, compileCondition } = Config;
