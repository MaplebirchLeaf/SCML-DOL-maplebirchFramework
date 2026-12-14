import BaseDynamic, { type StateManager } from '../Dynamic';
import type { TimeManager } from './Dynamic/Time';
import type { WeatherManager } from './Dynamic/Weather';

export type { TimeData, TimeEventType, TimeEventOptions, TimeTravelOptions } from './Dynamic/Time';
export type { WeatherEventOptions, WeatherTypeConfig, WeatherException } from './Dynamic/Weather';

type DynamicTask = (...args: any[]) => any;

class DoLDynamic extends BaseDynamic {
  public get State(): StateManager {
    return this.get('State') as StateManager;
  }

  public get Time(): TimeManager {
    return this.get('Time') as TimeManager;
  }

  public get Weather(): WeatherManager {
    return this.get('Weather') as WeatherManager;
  }

  public override Init(): void {
    super.Init();
    Dynamic.task = (fn: DynamicTask, name: string) => this.fixDynamicTask(fn, name);
  }

  private fixDynamicTask(fn: DynamicTask, name: string): DynamicTask {
    const task = (...args: any[]) => {
      try {
        return fn.apply(this, args);
      } catch (error) {
        console.error(`[Dynamic.task] Error in task '${name}':`, error);
        return null;
      }
    };
    Object.defineProperty(task, 'toString', { value: () => name, writable: true, configurable: true });
    if (Dynamic.stage === Dynamic.Stage.Settled) {
      try {
        task();
      } catch (error) {
        console.warn('Encountered an unexpected critical error while performing a dynamic render task', name, error);
      }
    } else {
      Dynamic.tasks.push(task);
    }
    return task;
  }
}

export default DoLDynamic;
