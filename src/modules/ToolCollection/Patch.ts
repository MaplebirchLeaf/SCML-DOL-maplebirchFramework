import Catalog from '../../infra/Catalog';

export type PatchPhase = 'init' | 'state';

export interface PatchDefinition<T extends object = object> {
  api: T;
  available?: () => boolean;
  init?: () => void;
  state?: () => void;
}

class Patch<Extensions extends Record<string, object> = Record<never, never>> {
  private readonly definitions = new Catalog<string, PatchDefinition>();

  public constructor(private readonly report: (name: string, error: unknown) => void) {}

  public add<Name extends string, T extends object>(name: Name, definition: PatchDefinition<T>): this & Readonly<Record<Name, T>> {
    if (!name.trim() || name in this || !this.definitions.add(name, definition)) {
      const error = new Error(`Patch already registered or invalid: ${name}`);
      this.report(name, error);
      throw error;
    }
    Object.defineProperty(this, name, { enumerable: true, get: () => definition.api });
    return this as this & Readonly<Record<Name, T>>;
  }

  public get<Name extends keyof Extensions>(name: Name): Extensions[Name] | undefined;
  public get<T extends object = object>(name: string): T | undefined;
  public get<T extends object = object>(name: string): T | undefined {
    return this.definitions.get(name)?.api as T | undefined;
  }

  public require<Name extends keyof Extensions>(name: Name): Extensions[Name];
  public require<T extends object = object>(name: string): T;
  public require<T extends object = object>(name: string): T {
    const extension = this.definitions.get(name)?.api;
    if (!extension) throw new Error(`Patch extension is not registered: ${name}`);
    return extension as T;
  }

  public has(name: string): boolean {
    return this.definitions.has(name);
  }

  public names(): string[] {
    return [...this.definitions.entries.keys()];
  }

  public apply(phase: PatchPhase): void {
    for (const [name, definition] of this.definitions.entries) {
      const callback = definition[phase];
      if (!callback) continue;
      const check = definition.available;
      try {
        if (!check || check()) callback();
      } catch (error) {
        this.report(name, error);
      }
    }
  }
}

export default Patch;
