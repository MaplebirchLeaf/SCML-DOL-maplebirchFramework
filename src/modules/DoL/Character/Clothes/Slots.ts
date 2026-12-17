import type { MaplebirchCore } from '../../../../core';
import dol from '../../Host';
import { clone } from '../../../../utils/object';
import { isKey, isRecord } from '../../../../utils/config';

export interface SlotConfig {
  module?: string;
  from?: string;
  omit?: string[];
  layers?: Record<string, boolean>;
}

abstract class Slots {
  private static readonly identity = new Set(['slot', 'index', 'name', 'variable', 'modder', 'type', 'integrity', 'integrity_max']);
  private static readonly reserved = new Set(['all', 'space', 'name', 'isolated', 'unlocked', 'transfer', 'index', 'type', 'colors', 'positions', 'location', 'sleeves', 'facevariant']);

  private readonly definitions = new Map<string, SlotConfig>();
  private readonly extra = new Set<string>();
  protected mounted = false;

  public constructor(protected readonly core: MaplebirchCore) {}

  private static isSlot(id: unknown): id is string {
    return isKey(id) && /^[a-z][a-z_]*$/.test(id) && !Slots.reserved.has(id);
  }

  public get slots(): readonly string[] {
    return [...this.extra];
  }

  public slot(id: string, config: SlotConfig): boolean {
    if (this.mounted || !Slots.isSlot(id) || this.definitions.has(id) || !isRecord(config)) return false;
    if (config.module !== undefined && !isKey(config.module)) return false;
    if (config.from !== undefined && (!Slots.isSlot(config.from) || config.from === id)) return false;
    if (config.omit !== undefined && (!config.from || !Array.isArray(config.omit) || !config.omit.every(key => isKey(key) && !Slots.identity.has(key)))) return false;
    if (config.layers !== undefined && (!isRecord(config.layers) || !Object.values(config.layers).every(value => typeof value === 'boolean'))) return false;
    this.definitions.set(id, clone(config));
    return true;
  }

  protected applySlots(): void {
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
      } else if (clothes[id]?.[0]?.name !== 'naked') {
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
    const { scope } = this.core.host.sugarcube;
    const { getWornClothingSetItems, wardrobeTabGroupList: groups } = scope;
    scope.getWornClothingSetItems = () => {
      const items = getWornClothingSetItems();
      for (const id of this.extra) if (layers.all.includes(id)) items[id] = dol.variables.worn[id].name;
      return items;
    };
    if (groups) {
      const { core } = this;
      groups.push(
        Array.from(this.extra, id => ({
          id,
          get label() {
            return core.auto(id).replaceAll('_', ' ');
          }
        }))
      );
    }
    this.restoreSlots(dol.variables);
    for (const moment of this.core.SugarCube.State.history) this.restoreSlots(moment.variables);
    this.core.on(':onLoad', save => {
      for (const moment of save.saveObj.state.history) this.restoreSlots(moment.variables);
    });
    this.core.tool.macro.after('tryOnReset', () => this.snapshot(dol.variables), ':storyinit');
  }

  protected restoreSlots(v: Record<string, any>): void {
    if (!v.worn) return;
    for (const id of this.extra) {
      const empty = dol.setup.clothes[id][0];
      v.worn[id] ??= clone(empty);
      if (v.carried) v.carried[id] ??= clone(empty);
      if (v.store) v.store[id] ??= [];
      if (v.wardrobe) v.wardrobe[id] ??= [];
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
