// ./src/infra/Hooks.ts

import type ModLoader from '../host/ModLoader';
import { OrderedCatalog } from './Catalog';

export type HookCallback<Args extends unknown[] = unknown[], Result = unknown> = (...args: Args) => Result | Promise<Result>;
export type HookErrorPolicy = 'throw' | 'continue';

export class Hooks<Args extends unknown[] = unknown[], Result = unknown> extends OrderedCatalog<HookCallback<Args, Result>> {
  public constructor(
    modloader?: ModLoader,
    private readonly onError: HookErrorPolicy = 'throw'
  ) {
    super(modloader);
  }

  public execute(...args: Args): Result[] {
    const results: Result[] = [];
    for (const { name, value: callback } of this.ordered) {
      try {
        const result = callback(...args);
        if (result && typeof (result as PromiseLike<unknown>).then === 'function') {
          void Promise.resolve(result).catch(error => this.record(`Hook asynchronous failure: ${name}`, 'ERROR', 'hooks', error));
          throw new Error(`Hook must be synchronous: ${name}`);
        }
        results.push(result as Result);
      } catch (error) {
        this.record(`Hook execution failed: ${name}`, 'ERROR', 'hooks', error);
        if (this.onError === 'throw') throw error;
      }
    }
    return results;
  }

  public async call(name: string, ...args: Args): Promise<Awaited<Result> | undefined> {
    const hook = this.get(name);
    if (!hook) return undefined;
    try {
      return await hook(...args);
    } catch (error) {
      this.record(`Hook execution failed: ${name}`, 'ERROR', 'hooks', error);
      if (this.onError === 'throw') throw error;
      return undefined;
    }
  }
}

export default Hooks;
