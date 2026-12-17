import type { MaplebirchCore } from '../core';
import type { ScopedLog } from '../infra/Diagnostics';
import Lifecycle, { type LifecycleTarget } from '../infra/Lifecycle';

export { StateManager, type StateEventOptions } from './Dynamic/State';

export interface Timer {
  last?: number;
  elapsed?: number;
}

class Dynamic extends Lifecycle<string, LifecycleTarget> {
  public readonly log: ScopedLog;

  public constructor(readonly core: MaplebirchCore) {
    super(core.host.modLoader);
    this.log = core.infra.diagnostics.scoped('dynamic');
  }

  public get now(): number {
    return this.core.SugarCube.State.turns;
  }

  public timer(key: string): Timer {
    const vars = this.core.SugarCube.State.variables;
    const state = (vars.maplebirch ??= {}) as { timers?: Record<string, Timer> };
    return ((state.timers ??= {})[key] ??= {});
  }

  public Init(): void {
    for (const [name, feature] of this.items) this.execute(feature, 'Init', `dynamic:${name}`);
  }
}

export default Dynamic;
