import dol from '../../Host';
import { isKey } from '../../../../utils/config';

type Text = string | (() => string);

export interface PillConfig {
  cn_name?: Text;
  description: Text;
  warning_label: Text;
  icon?: string;
  indicators?: string[] | (() => string[]);
  owned: () => number;
  doseTaken: () => number;
  canTake: () => boolean;
  take: () => void;
}

class Pills {
  public static readonly data: Record<string, PillConfig> = Object.create(null);
  private static installed = false;

  private static text(value?: Text): string {
    return typeof value === 'function' ? value() : (value ?? '');
  }

  public static add(name: string, config: PillConfig): void {
    if (!isKey(name) || !config || !['owned', 'doseTaken', 'canTake', 'take'].every(key => typeof Reflect.get(config, key) === 'function')) throw new TypeError(`Invalid pill registration: ${name}`);
    Pills.data[name] = config;
  }

  public static apply(): void {
    const entries = Object.entries(Pills.data);
    if (!entries.length) return;
    const pills: { name: string; type: string }[] = dol.setup.pills;
    for (const [name, config] of entries) {
      const index = pills.findIndex(item => item.name === name);
      if (index >= 0 && pills[index].type !== 'maplebirch pill') throw new Error(`Pill name already exists: ${name}`);
      const item = {
        name,
        get cn_name() {
          return Pills.text(config.cn_name) || name;
        },
        get description() {
          return Pills.text(config.description);
        },
        get warning_label() {
          return Pills.text(config.warning_label);
        },
        type: 'maplebirch pill',
        subtype: name,
        shape: 'pill',
        icon: config.icon ?? 'img/misc/icon/pill-collection.png',
        get indicators() {
          return typeof config.indicators === 'function' ? config.indicators() : (config.indicators ?? []);
        },
        effects: [],
        autoTake: () => false,
        owned: config.owned,
        doseTaken: config.doseTaken,
        overdose: () => 0,
        display_condition: () => (config.owned() > 0 ? 1 : 0),
        take_condition: () => (config.owned() > 0 && config.canTake() ? 1 : 0)
      };
      if (index >= 0) pills[index] = item;
      else pills.push(item);
    }
    if (Pills.installed) return;
    const host = window;
    if (typeof host.onTakeClick !== 'function' || typeof host.onAutoTakeClick !== 'function' || typeof host.initPillContextButtons !== 'function')
      throw new Error('Original medicine drawer functions are unavailable');
    const take = host.onTakeClick;
    const auto = host.onAutoTakeClick;
    const context = host.initPillContextButtons;
    host.onTakeClick = (name, type) => {
      const config = Pills.data[name];
      if (!config) return take.call(host, name, type);
      if (config.owned() > 0 && config.canTake()) config.take();
    };
    host.onAutoTakeClick = (name, type) => {
      if (!Object.hasOwn(Pills.data, name)) return auto.call(host, name, type);
    };
    host.initPillContextButtons = item => {
      context.call(host, item);
      if (Object.hasOwn(Pills.data, item.name)) {
        document.getElementById('hpi_take_every_morning')?.classList.add('hidden');
        document.getElementById('hpi_take_pills')?.classList.add('hpi_take_me_single');
      }
    };
    Pills.installed = true;
  }
}

export default Pills;
