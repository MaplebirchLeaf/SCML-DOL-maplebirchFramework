import maplebirch from '../../core';
import type { ScopedLog } from '../../infra/Diagnostics';
import { clamp } from '../../utils/array';

export interface RandState {
  seed: number | null;
  history: number[];
  index: number;
}

class Random {
  public static readonly log: ScopedLog = maplebirch.infra.diagnostics.scoped('rand');

  public static seedOf(key: string): number {
    let seed = 2166136261;
    for (const ch of key) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
    return seed >>> 0;
  }

  public static create(state: Partial<RandState> = {}): Random {
    return new Random(state);
  }

  public readonly log = Random.log;
  public readonly state: RandState;

  private readonly maxHistory = 100;
  private readonly modulus = 0x100000000;

  public constructor(state: Partial<RandState> = {}) {
    this.state = state as RandState;
    this.normalize();
  }

  public reset(seed: number = Date.now()): void {
    const value = Math.trunc(Number(seed));
    this.state.seed = Number.isFinite(value) ? value >>> 0 : Date.now() >>> 0;
    this.state.history = [];
    this.state.index = 0;
  }

  public unit(): number {
    return this.next() / this.modulus;
  }

  public int(min: number, max?: number): number {
    const first = max === undefined ? 0 : Math.floor(min);
    const last = max === undefined ? Math.max(0, Math.floor(Number(min) || 0)) : Math.floor(max);
    return Math.min(first, last) + Math.floor(this.unit() * (Math.abs(last - first) + 1));
  }

  public percent(): number {
    return this.int(1, 100);
  }

  public pick<T>(items: readonly T[]): T | undefined {
    return items.length ? items[this.int(items.length - 1)] : undefined;
  }

  public pluck<T>(items: T[]): T | undefined {
    return items.length ? items.splice(this.int(items.length - 1), 1)[0] : undefined;
  }

  public shuffle<T>(items: T[]): T[] {
    for (let i = items.length - 1; i > 0; i--) {
      const j = this.int(i);
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }

  public back(steps = 1): void {
    if (steps <= 0) return;
    this.state.index = Math.max(0, this.state.index - Math.floor(steps));
  }

  public forward(steps = 1): void {
    if (steps <= 0) return;
    this.state.index = Math.min(this.state.history.length, this.state.index + Math.floor(steps));
  }

  public get seed(): number | null {
    return this.state.seed;
  }

  public set seed(value: number) {
    this.reset(value);
  }

  public get history(): number[] {
    return [...this.state.history];
  }

  public get index(): number {
    return this.state.index;
  }

  private next(): number {
    if (this.state.seed === null) this.reset();
    if (this.state.index < this.state.history.length) return this.state.history[this.state.index++];
    this.state.seed = (Math.imul(this.state.seed!, 1664525) + 1013904223) >>> 0;
    this.state.history.push(this.state.seed);
    if (this.state.history.length > this.maxHistory) {
      this.state.history.shift();
      this.state.index = Math.max(0, this.state.index - 1);
    }
    this.state.index++;
    return this.state.seed;
  }

  private normalize(): void {
    const seed = Math.trunc(Number(this.state.seed));
    this.state.seed = Number.isFinite(seed) ? seed >>> 0 : null;
    if (Array.isArray(this.state.history)) {
      this.state.history = this.state.history
        .map(value => Math.trunc(Number(value)))
        .filter(Number.isFinite)
        .map(value => value >>> 0)
        .slice(-this.maxHistory);
    } else {
      this.state.history = [];
    }
    this.state.index = clamp(Math.trunc(this.state.index), 0, this.state.history.length);
  }
}

export default Random;
