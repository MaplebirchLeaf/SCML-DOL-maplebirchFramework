import type { MaplebirchCore } from '../../../../core';
import dol from '../../../../host/DoL';
import { clone } from '../../../../utils/object';
import { isKey, isRecord } from '../config';

export interface SlotConfig {
  module?: string;
  from?: string;
  omit?: string[];
  layers?: Record<string, boolean>;
}

const slotKey = (id: unknown): id is string => isKey(id) && /^[a-z][a-z_]*$/.test(id) && !['all', 'space', 'name', 'isolated', 'unlocked', 'transfer'].includes(id);
const identity = new Set(['slot', 'index', 'name', 'variable', 'modder', 'type', 'integrity', 'integrity_max']);

class Slots {
  private readonly definitions = new Map<string, SlotConfig>();
  public readonly extra = new Set<string>();
  private mounted = false;

  public constructor(private readonly core: MaplebirchCore) {}

  public add(id: string, config: SlotConfig): boolean {
    if (this.mounted || !slotKey(id) || this.definitions.has(id) || !isRecord(config)) return false;
    if (config.module !== undefined && !isKey(config.module)) return false;
    if (config.from !== undefined && (!slotKey(config.from) || config.from === id)) return false;
    if (config.omit !== undefined && (!config.from || !Array.isArray(config.omit) || !config.omit.every(key => isKey(key) && !identity.has(key)))) return false;
    if (config.layers !== undefined && (!isRecord(config.layers) || !Object.values(config.layers).every(value => typeof value === 'boolean'))) return false;
    this.definitions.set(id, clone(config));
    return true;
  }

  public apply(): void {
    if (this.mounted) return;
    this.mounted = true;
    const { clothes, clothes_all_slots: slots, clothingLayer: layers } = dol.setup;
    for (const [id, config] of this.definitions) {
      if (config.module && !this.core.get(config.module)) continue;
      if (Object.keys(config.layers ?? {}).some(layer => !Object.hasOwn(layers, layer) || !Array.isArray(layers[layer]))) {
        this.core.log(`服装部位 ${id} 指定了未知分组`, 'WARN');
        continue;
      }
      const { from } = config;
      if (from) {
        if (Object.hasOwn(clothes, id) || !slots.includes(from) || clothes[from]?.[0]?.name !== 'naked') {
          this.core.log(`无法从 ${from} 建立服装部位 ${id}`, 'WARN');
          continue;
        }
        clothes[id] = clothes[from].map((original: Record<string, unknown>) => {
          const item = clone(original);
          item.slot = id;
          for (const key of config.omit ?? []) delete item[key];
          return item;
        });
      }
      if (clothes[id]?.[0]?.name !== 'naked') {
        this.core.log(`服装部位 ${id} 缺少索引 0 的空衣物`, 'WARN');
        continue;
      }
      const added = !slots.includes(id);
      if (added) {
        slots.push(id);
        this.extra.add(id);
      }
      for (const [layer, members] of Object.entries(layers) as [string, string[]][]) {
        const include = config.layers?.[layer] ?? (added && (from ? members.includes(from) : layer === 'all'));
        if (include && !members.includes(id)) members.push(id);
        else if (config.layers?.[layer] === false && members.includes(id)) members.splice(members.indexOf(id), 1);
      }
    }
    if (!this.extra.size) return;
    for (const moment of this.core.SugarCube.State.history) this.restore(moment.variables);
    this.restore(dol.variables);
    this.core.on(':onLoad', save => {
      for (const moment of save.saveObj.state.history) this.restore(moment.variables);
    });
    this.core.tool.wrap(
      'clothinginit',
      next => {
        const result = next();
        this.restore(dol.variables);
        return result;
      },
      'storyinit'
    );
    this.core.tool.wrap(
      'tryOnReset',
      next => {
        const result = next();
        this.snapshot(dol.variables);
        return result;
      },
      'storyinit'
    );
    this.core.tool.wrap(
      'wardrobewear',
      next => {
        const result = next();
        for (const id of this.extra) dol.variables['wear_' + id] = 'none';
        return result;
      },
      'storyinit'
    );
  }

  public restore(v: Record<string, any>): void {
    if (!v.worn) return;
    for (const id of this.extra) {
      const empty = dol.setup.clothes[id][0];
      v.worn[id] ??= clone(empty);
      if (v.carried) v.carried[id] ??= clone(empty);
      if (v.store) v.store[id] ??= [];
      if (v.wardrobe) v.wardrobe[id] ??= [];
      v['wear_' + id] ??= 'none';
      for (const wardrobe of Object.values(v.wardrobes ?? {})) {
        if (isRecord(wardrobe) && Array.isArray(wardrobe.handheld)) wardrobe[id] ??= [];
      }
    }
    this.snapshot(v);
  }

  private snapshot(v: Record<string, any>): void {
    const trial = v.tryOn;
    if (!trial?.ownedStored || !trial.tryingOn) return;
    for (const id of this.extra) {
      trial.tryingOn[id] ??= null;
      if (trial.ownedStored[id] === undefined) trial.ownedStored[id] = clone(trial.tryingOn[id] ? dol.setup.clothes[id][0] : v.worn[id]);
    }
  }
}

export default Slots;
