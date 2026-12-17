import BaseDynamic, { type StateManager } from '../Dynamic';
import type { TimeManager } from './Dynamic/Time';
import type { WeatherManager } from './Dynamic/Weather';

export type { DateRule, TimeData, TimeEventType, TimeEventOptions, TimeTravelOptions } from './Dynamic/Time';
export type { WeatherEventOptions, WeatherTypeConfig, WeatherException } from './Dynamic/Weather';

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

  public override get now(): number {
    return Time.date.timeStamp;
  }
}

export default DoLDynamic;
