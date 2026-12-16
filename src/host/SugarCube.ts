import type { Passage } from '@scml/types/sugarcube-2-ModLoader/SugarCube2';
import type { StateAPI, StateMoment, TwineSugarCube } from '../types/twine-sugarcube';
import type Diagnostics from '../infra/Diagnostics';
import { clone, isRecord } from '../utils/object';

export interface SaveDetails {
  date?: number;
  title?: string;
  idx?: unknown;
  metadata?: { saveName?: string; [key: string]: unknown };
  [key: string]: unknown;
}

export interface SaveState {
  history?: StateMoment[];
  delta?: unknown;
  [key: string]: unknown;
}

export interface SaveDatabase {
  updateSettings?(key: 'warnSave' | 'warnLoad' | 'warnDelete'): boolean;
  getItem(slot: number): Promise<{ data?: SaveState } | null | undefined>;
  getSaveDetails(): Promise<Array<{ slot: number; data?: SaveDetails }> | null | undefined>;
  setItem(slot: number, save: SaveState, details?: SaveDetails): Promise<boolean | void>;
}

export interface SaveCompression {
  isCompressionEnabled?(): boolean;
  disableCompression?(): void;
  enableCompression?(): void;
}

export interface SaveObject {
  state: { history: StateMoment[]; index?: number; [key: string]: unknown };
  [key: string]: unknown;
}

export class Save {
  private static replace(target: Record<string, unknown>, source: Record<string, unknown>): void {
    for (const key of Object.keys(target)) delete target[key];
    for (const [key, value] of Object.entries(source)) Object.defineProperty(target, key, { value, writable: true, configurable: true, enumerable: true });
  }

  public readonly saveObj: SaveObject;

  public constructor(
    private readonly state: StateAPI,
    saveObj: unknown,
    public readonly details?: unknown
  ) {
    if (
      !isRecord(saveObj) ||
      !isRecord(saveObj.state) ||
      !Array.isArray(saveObj.state.history) ||
      !saveObj.state.history.length ||
      !saveObj.state.history.every((moment: unknown) => isRecord(moment) && typeof moment.title === 'string' && isRecord(moment.variables))
    ) {
      throw new Error('Save history is missing or invalid');
    }
    this.saveObj = saveObj as SaveObject;
  }

  public get V(): Record<string, unknown> {
    const { history, index } = this.saveObj.state;
    return history[index ?? history.length - 1]?.variables ?? history[history.length - 1].variables;
  }

  public use<Result>(variables: Record<string, unknown>, callback: () => Result): Result {
    if (!isRecord(variables)) throw new Error('Save variables must be an object');
    const runtime = this.state.variables;
    const backup = { ...runtime };
    let completed = false;
    try {
      Save.replace(runtime, clone(variables));
      const result = callback();
      if (result != null && (typeof result === 'object' || typeof result === 'function') && 'then' in result && typeof result.then === 'function') {
        void Promise.resolve(result).catch(error => console.error('Save.use rejected an asynchronous callback:', error));
        throw new Error('Save.use callback must be synchronous');
      }
      Save.replace(variables, clone(runtime));
      completed = true;
      return result;
    } finally {
      if (variables !== runtime || !completed) Save.replace(runtime, backup);
    }
  }
}

export type StoryScope = MaplebirchStory;

export class SugarCube {
  public scope!: StoryScope;
  public runtime: TwineSugarCube | undefined;
  public passage: Passage = null!;

  private readonly error = new WeakMap<(...args: unknown[]) => unknown, (...args: unknown[]) => unknown>();

  public captureErrors(handler: (...args: unknown[]) => unknown, diagnostics: Diagnostics): (...args: unknown[]) => unknown {
    const installed = this.error.get(handler);
    if (installed) return installed;
    const passage = () => this.runtime?.State.passage;
    const wrapper = function (this: unknown, ...args: unknown[]): unknown {
      try {
        const location = passage();
        const message = args[1] == null ? 'unknown error' : String(args[1]);
        const source = typeof args[2] === 'string' ? args[2] : '';
        diagnostics.write(`${location ? `(:: ${location}): ` : ''}${message}${source ? `\n${source}` : ''}`, 'ERROR', 'sugarcube');
      } catch (error) {
        console.warn('SugarCube 报错采集失败：', error);
      }
      return handler.apply(this, args);
    };
    this.error.set(handler, wrapper);
    this.error.set(wrapper, wrapper);
    return wrapper;
  }

  public require(): TwineSugarCube {
    if (!this.runtime) throw new Error('SugarCube runtime is not ready.');
    return this.runtime;
  }

  public save(saveObj: unknown, details?: unknown): Save {
    return new Save(this.require().State, saveObj, details);
  }
}

export default SugarCube;
