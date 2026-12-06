export { isRecord } from '../../../utils/object';

export function isKey(key: unknown): key is string {
  return typeof key === 'string' && key.trim().length > 0 && !['__proto__', 'constructor', 'prototype'].includes(key);
}

export function isKeyList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isKey);
}

export type PatchText = string | readonly string[];

export function isText(value: unknown): value is PatchText {
  return typeof value === 'string' || (Array.isArray(value) && value.length === 2 && typeof value[0] === 'string' && typeof value[1] === 'string');
}
