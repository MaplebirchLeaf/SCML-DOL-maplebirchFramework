import { append, cover, merge } from '../../../utils';
import type DoLDynamic from '../Dynamic';
import { OrderedCatalog } from '../../../infra/Catalog';
import Event, { type EventOptions } from '../../Dynamic/Event';
import dol from '../Host';

export interface WeatherEventOptions extends EventOptions {
  condition?: () => boolean;
  onEnter?: () => void;
  onExit?: () => void;
  [key: string]: any;
}

export interface WeatherTypeConfig {
  name: string;
  iconType?: string | (() => string);
  value: number;
  probability: {
    summer: number;
    winter: number;
    spring: number;
    autumn: number;
  };
  cloudCount: {
    small: () => number;
    large: () => number;
  };
  tanningModifier: number;
  overcast: number | (() => number);
  precipitationIntensity: number;
  visibility: number;
}

export interface WeatherException {
  date: () => DateTime;
  duration: number;
  weatherType: string;
  temperature?: number;
}

interface ModificationConfig {
  patch: any;
  mode: 'concat' | 'replace' | 'merge';
}

// prettier-ignore
const weatherFields: Record<string, () => any> = {
  weather:   () => Weather.name,
  temp:      () => Weather.temperature,
  precip:    () => Weather.precipitation,
  season:    () => Time.season,
  hour:      () => Time.hour,
  dayState:  () => Weather.dayState,
  bloodMoon: () => Weather.bloodMoon,
  freezing:  () => Weather.isFreezing,
  overcast:  () => Weather.overcast,
  fog:       () => Weather.fog
};

const weatherSources = [
  (key: string) => Reflect.get(dol.variables, key),
  (key: string) => Reflect.get(dol.temporary, key),
  (key: string) => Reflect.get(Weather, key),
  (key: string) => Reflect.get(Time, key)
];

class WeatherEvent extends Event {
  private condition?: () => boolean;
  private onEnter?: () => void;
  private onExit?: () => void;
  private readonly fields: [string, any][];
  public constructor(id: string, options: WeatherEventOptions, manager: DoLDynamic) {
    super(id, options, manager, 'weather');
    this.condition = options.condition;
    this.onEnter = options.onEnter;
    this.onExit = options.onExit;
    this.fields = Object.entries(options).filter(([key]) => !['condition', 'onEnter', 'onExit', 'once', 'priority', 'cooldown'].includes(key));
  }

  public tryMatch(): boolean {
    return this.evaluate('condition', () => (!this.condition || !!this.condition()) && this.fields.every(([key, value]) => this.matchField(key, value)));
  }

  private matchField(key: string, value: any): boolean {
    if (Object.hasOwn(weatherFields, key)) return this.matchValue(weatherFields[key](), value);
    for (const read of weatherSources) {
      try {
        const current = read(key);
        if (current !== undefined) return this.matchValue(current, value);
      } catch (error) {
        this.log(`[WeatherEvent:${this.id}] ${key} 读取失败`, 'WARN', error);
      }
    }
    return false;
  }

  private matchValue(current: any, value: any): boolean {
    if (Array.isArray(value)) return value.includes(current);
    if (value && typeof value === 'object') {
      if (value.min != null && current < value.min) return false;
      if (value.max != null && current > value.max) return false;
      return true;
    }
    return current === value;
  }

  public executeEnter(): boolean {
    return this.fire(this.onEnter);
  }

  public executeExit(): void {
    this.invoke('onExit', this.onExit);
  }
}

export class WeatherManager {
  private readonly weatherEvents = new OrderedCatalog<WeatherEvent>();
  private readonly activeEvents: Set<string> = new Set();
  private readonly exceptions: WeatherException[] = [];
  private readonly weatherTypes: WeatherTypeConfig[] = [];
  private readonly layerModifications: Map<string, ModificationConfig[]> = new Map();
  private readonly effectModifications: Map<string, ModificationConfig[]> = new Map();
  private readonly log: (message: string, level?: string, ...objects: any[]) => void;

  public constructor(private readonly manager: DoLDynamic) {
    this.log = (...args) => manager.log(...args);
    $(document).on(':onWeatherChange', (_, change) => void manager.core.trigger(':onWeather', change));
    manager.Time.add('onTimeTravel', 'maplebirch:refreshWeather', { action: () => void manager.core.trigger(':onWeather'), priority: 100 });
    manager.core.on(':onLoad', () => this.activeEvents.clear());
    manager.core.on(':onWeather', () => this.checkEvents(), 'weather change');
  }

  private checkEvents(): void {
    for (const { value: event } of this.weatherEvents.ordered) {
      const wasActive = this.activeEvents.has(event.id);
      const isActive = event.tryMatch();
      if (isActive && !wasActive && event.ready()) {
        this.activeEvents.add(event.id);
        const succeeded = event.executeEnter();
        if (!succeeded) this.activeEvents.delete(event.id);
        else if (event.once) this.remove(event.id);
      } else if (!isActive && wasActive) {
        this.activeEvents.delete(event.id);
        event.executeExit();
      }
    }
  }

  public add(id: string, options: WeatherEventOptions): boolean {
    const event = new WeatherEvent(id, options, this.manager);
    return this.weatherEvents.add(id, event, -event.priority);
  }

  public remove(id: string): boolean {
    this.activeEvents.delete(id);
    return this.weatherEvents.remove(id);
  }

  private static apply(target: any, modifications: ModificationConfig[]): void {
    for (const { patch, mode } of modifications) {
      if (mode === 'concat') append(target, patch);
      else if (mode === 'replace') cover(target, patch);
      else merge(target, patch);
    }
  }

  public addLayer(layerName: string, patch: any, mode: ModificationConfig['mode'] = 'replace'): this {
    if (!this.layerModifications.has(layerName)) this.layerModifications.set(layerName, []);
    this.layerModifications.get(layerName)!.push({ patch, mode });
    return this;
  }

  public addEffect(effectName: string, patch: any, mode: ModificationConfig['mode'] = 'replace'): this {
    if (!this.effectModifications.has(effectName)) this.effectModifications.set(effectName, []);
    this.effectModifications.get(effectName)!.push({ patch, mode });
    return this;
  }

  public bindLayers(layers: typeof Weather.Renderer.Layers): void {
    const add = layers.add.bind(layers);
    let first = true;
    layers.add = (params: any) => {
      if (first) {
        first = false;
        void this.manager.core.trigger(':modifyWeather');
      }
      const modifications = this.layerModifications.get(params.name);
      if (modifications) {
        this.layerModifications.delete(params.name);
        params = { ...params };
        WeatherManager.apply(params, modifications);
      }
      for (const [name, changes] of this.effectModifications) {
        const effect = Weather.Renderer.Effects.effects.get(name);
        if (effect) WeatherManager.apply(effect, changes);
      }
      this.effectModifications.clear();
      return add(params);
    };
  }

  public addWeatherData(data: WeatherException | WeatherTypeConfig): boolean | void {
    if ('date' in data) {
      this.exceptions.push(data);
      this.log(`暂存天气例外: ${data.weatherType}`, 'DEBUG');
      return;
    }
    this.weatherTypes.push(data);
    this.log(`暂存天气类型: ${data.name}`, 'DEBUG');
    return true;
  }

  public Init(): void {
    if (this.exceptions.length) {
      dol.setup.WeatherExceptions.push(...this.exceptions);
      this.exceptions.length = 0;
    }
    if (this.weatherTypes.length) {
      const types = dol.setup.WeatherGeneration.weatherTypes;
      for (const weather of this.weatherTypes) {
        if (!types.some((type: WeatherTypeConfig) => type.name === weather.name)) types.push(weather);
      }
      this.weatherTypes.length = 0;
    }
    this.log('天气事件系统已激活', 'DEBUG');
  }
}
