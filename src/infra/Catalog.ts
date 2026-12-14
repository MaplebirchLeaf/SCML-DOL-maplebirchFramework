// ./src/infra/Catalog.ts

import type ModLoader from '../host/ModLoader';
import Diagnostics from './Diagnostics';

export class Catalog<Key, Value> extends Diagnostics {
  protected readonly items = new Map<Key, Value>();

  public constructor(modloader?: ModLoader, entries: Iterable<readonly [Key, Value]> = []) {
    super(modloader);
    for (const [key, value] of entries) this.items.set(key, value);
  }

  public add(key: Key, value: Value): boolean {
    if (this.items.has(key)) return false;
    this.items.set(key, value);
    return true;
  }

  public remove(key: Key): boolean {
    return this.items.delete(key);
  }

  public get(key: Key): Value | undefined {
    return this.items.get(key);
  }

  public has(key: Key): boolean {
    return this.items.has(key);
  }

  public list(): Value[] {
    return [...this.items.values()];
  }

  public clear(): void {
    this.items.clear();
  }

  public get entries(): ReadonlyMap<Key, Value> {
    return this.items;
  }
}

export class OrderedCatalog<T> extends Catalog<string, T> {
  private snapshot: readonly { name: string; value: T; order: number }[] = [];

  public constructor(modloader?: ModLoader) {
    super(modloader);
  }

  public get ordered() {
    return this.snapshot;
  }

  public override add(name: string, value: T, order = 0): boolean {
    if (!super.add(name, value)) return false;
    this.snapshot = [...this.snapshot, { name, value, order }].sort((a, b) => a.order - b.order);
    return true;
  }

  public override remove(name: string): boolean {
    if (!super.remove(name)) return false;
    this.snapshot = this.snapshot.filter(entry => entry.name !== name);
    return true;
  }

  public override clear(): void {
    super.clear();
    this.snapshot = [];
  }
}

export default Catalog;
