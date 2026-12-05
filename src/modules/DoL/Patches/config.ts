export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function isKey(key: unknown): key is string {
  return typeof key === 'string' && key.trim().length > 0 && !['__proto__', 'constructor', 'prototype'].includes(key);
}

export type PatchText = string | readonly string[];

export function isText(value: unknown): value is PatchText {
  return typeof value === 'string' || (Array.isArray(value) && value.length === 2 && typeof value[0] === 'string' && typeof value[1] === 'string');
}
