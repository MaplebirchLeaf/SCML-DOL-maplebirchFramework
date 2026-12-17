import { compileCondition, isKey, isKeyList, isRecord, isText, type LocalizedText } from '../../../utils/config';
import type { ModBootJson } from '@scml/types/sugarcube-2-ModLoader/ModLoader';
import Diagnostics from '../../../infra/Diagnostics';
import Slots from './Clothes/Slots';
import { clone } from '../../../utils/object';
import dol, { type DoLVariables } from '../Host';

const addon = 'ModdedClothesAddon';
type SlotFile = { key: string; filePath: string };
type AddonParams = { clothes?: SlotFile[]; patch?: string[] };

type Condition = string | (() => boolean);
export interface OutfitConfig {
  module?: string;
  pieces: (string | { slot: string; name: string })[];
  text: LocalizedText;
  hint?: LocalizedText;
  icon: string;
  shop: string[];
  requirements: Condition;
  restoreWhen?: Condition;
  unlockOnRestore?: boolean;
}

type Outfit = Omit<OutfitConfig, 'requirements' | 'restoreWhen'> & { requirements: () => boolean; restoreWhen?: () => boolean };

class Clothes extends Slots {
  private readonly added = new Set<string>();
  private readonly sets = new Map<string, Outfit>();

  public prepare(): void {
    const { core } = this;
    for (const name of core.modUtils.getModListNameNoAlias()) {
      const mod = core.modUtils.getMod(name);
      if (!mod) continue;
      const configs = core.services.addonPlugin.config(mod)?.params?.framework;
      if (!configs) continue;
      try {
        const entries = Array.isArray(configs) ? configs : [configs];
        const clothes = entries.map(entry => entry?.clothes).filter(entry => entry?.files !== undefined || entry?.patch !== undefined);
        if (clothes.length) Clothes.merge(mod.bootJson, clothes);
      } catch (error) {
        core.log(`服装配置加载失败: ${name} - ${Diagnostics.message(error)}`, 'ERROR', error);
      }
    }
  }

  private static merge(boot: ModBootJson, configs: { files?: unknown; patch?: unknown }[]): void {
    const version = boot.dependenceInfo?.find(dep => dep.modName === addon)?.version;
    if (!version) throw new Error(`framework.clothes 需要声明 ${addon} 依赖`);
    const plugins = boot.addonPlugin!;
    const existing = plugins.find(plugin => plugin.modName === addon && plugin.addonName === addon);
    const params = { ...existing?.params } as AddonParams;
    const clothes = [...(params.clothes ?? [])];
    for (const { files, patch } of configs) {
      if (files !== undefined) {
        for (const item of this.files(boot, files)) {
          if (!clothes.some(entry => entry.key === item.key && entry.filePath === item.filePath)) clothes.push(item);
        }
        params.clothes = clothes;
      }
      if (patch !== undefined) {
        if (!isKeyList(patch)) throw new Error('clothes.patch 需要文件路径数组');
        params.patch = [...new Set([...(params.patch ?? []), ...patch])];
      }
    }
    if (existing) existing.params = params;
    else plugins.push({ modName: addon, addonName: addon, modVersion: version, params });
  }

  private static files(boot: ModBootJson, directory: unknown): SlotFile[] {
    if (!isKey(directory)) throw new Error('clothes.files 需要服装目录名');
    const prefix = directory.replace(/\/+$/, '') + '/';
    const slots: SlotFile[] = [];
    for (const filePath of (boot.additionFile ?? []).filter(path => path.startsWith(prefix)).sort()) {
      const match = /^([a-z][a-z_]*)\.json5?$/.exec(filePath.slice(prefix.length));
      if (match && isKey(match[1])) slots.push({ key: match[1], filePath });
    }
    if (!slots.length) throw new Error(`服装目录没有部位文件: ${prefix}`);
    return slots;
  }

  private static isCondition(value: unknown): boolean {
    return typeof value === 'function' || isKey(value);
  }

  private static label(value: LocalizedText): string {
    return typeof value === 'string' ? value : window.lanSwitch(value[0], value[1]);
  }

  public set(id: string, data: OutfitConfig): boolean {
    if (
      this.mounted ||
      !isKey(id) ||
      this.sets.has(id) ||
      !isRecord(data) ||
      !isText(data.text) ||
      !isKey(data.icon) ||
      !Clothes.isCondition(data.requirements) ||
      !isKeyList(data.shop) ||
      !data.shop.length ||
      !Array.isArray(data.pieces) ||
      !data.pieces.length ||
      !data.pieces.every(piece => isKey(piece) || (isRecord(piece) && isKey(piece.name) && isKey(piece.slot))) ||
      (data.module !== undefined && !isKey(data.module)) ||
      (data.hint !== undefined && !isText(data.hint)) ||
      (data.restoreWhen !== undefined && !Clothes.isCondition(data.restoreWhen)) ||
      (data.unlockOnRestore !== undefined && typeof data.unlockOnRestore !== 'boolean')
    )
      return false;
    try {
      this.sets.set(id, {
        ...clone(data),
        requirements: compileCondition(data.requirements),
        restoreWhen: data.restoreWhen === undefined ? undefined : compileCondition(data.restoreWhen)
      });
    } catch (error) {
      this.core.log(`Invalid clothing set ${id}: ${String(error)}`, 'WARN');
      return false;
    }
    return true;
  }

  private static hasTrait(key: string): boolean {
    const { shopDetails } = dol.setup;
    return Object.hasOwn(shopDetails, key) && !!shopDetails[key]?.name;
  }

  private indexShop(): void {
    const { scope } = this.core.host.sugarcube;
    const options = scope.getClothingTraitOptions;
    if (options) scope.getClothingTraitOptions = traits => options(traits.filter(Clothes.hasTrait));
    this.core.tool.macro.wrap(
      'clothingtrait',
      function (next) {
        if (Clothes.hasTrait(this.args[0])) return next();
      },
      ':storyinit'
    );

    const { clothes, clothingTraits } = dol.setup;
    const indexed = new Set(clothes.all);
    const traits = new Set<string>(clothingTraits);
    for (const [slot, items] of Object.entries(clothes)) {
      if (['all', 'over_head', 'over_upper', 'over_lower'].includes(slot) || !Array.isArray(items)) continue;
      for (const item of items) {
        if (!indexed.has(item)) {
          item.slot ??= slot;
          item.shop ??= [];
          clothes.all.push(item);
          indexed.add(item);
        }
        for (const type of item.type ?? []) traits.add(type);
      }
    }
    if (traits.size !== clothingTraits.length) dol.setup.clothingTraits = [...traits].sort();
  }

  public init(): void {
    if (this.mounted) return;
    this.mounted = true;
    this.indexShop();
    this.applySlots();
    for (const [id, set] of this.sets) {
      if (set.module && !this.core.get(set.module)) continue;
      dol.setup.specialClothesSets[id] ??= {
        get text() {
          return Clothes.label(set.text);
        },
        get hint() {
          return set.hint && Clothes.label(set.hint);
        },
        requirements: set.requirements,
        shop: [...set.shop],
        feat: false,
        icon: set.icon
      };
      for (const piece of set.pieces) {
        const name = typeof piece === 'string' ? piece : piece.name;
        const item = dol.setup.specialClothes.find((entry: { name: string }) => entry.name === name);
        if (item) item.sets.pushUnique(id);
        else {
          dol.setup.specialClothes.push({ name, sets: [id] });
          this.added.add(name);
        }
        if (typeof piece !== 'string') dol.setup.clothes[piece.slot]?.find((entry: { name: string }) => entry.name === name)?.shop?.pushUnique(...set.shop);
      }
    }
  }

  public clear(vars: DoLVariables): void {
    if (this.added.size && vars.specialClothes) vars.specialClothes = vars.specialClothes.filter(({ name }: { name: string }) => !this.added.has(name));
    for (const id of this.slots) {
      for (const outfit of vars.outfit ?? []) {
        delete outfit[id];
        delete outfit.colors?.[id];
        delete outfit.colors?.[id + 'custom'];
        delete outfit.positions?.[id];
      }
      for (const entries of [vars.worn, vars.carried, vars.store, vars.wardrobe, vars.tryOn?.tryingOn, vars.tryOn?.ownedStored]) delete entries?.[id];
      for (const wardrobe of Object.values(vars.wardrobes ?? {})) if (isRecord(wardrobe) && Array.isArray(wardrobe.handheld)) delete wardrobe[id];
    }
  }

  public restore(): void {
    if (!this.mounted) return;
    this.restoreSlots(dol.variables);
    const { specialClothes, shopView } = dol.variables;
    if (shopView?.traits?.length) shopView.traits = shopView.traits.filter(Clothes.hasTrait);
    if (!this.sets.size || !Array.isArray(specialClothes)) return;
    const saved = new Set(specialClothes.map((entry: { name: string }) => entry.name));
    const missing = new Map<string, number>();
    for (const [id, set] of this.sets) {
      if ((set.module && !this.core.get(set.module)) || !Object.hasOwn(dol.setup.specialClothesSets, id) || (set.restoreWhen && !set.restoreWhen())) continue;
      let level: number | undefined;
      for (const piece of set.pieces) {
        const name = typeof piece === 'string' ? piece : piece.name;
        if (saved.has(name)) continue;
        level ??= set.unlockOnRestore && set.requirements() ? 3 : 0;
        missing.set(name, Math.max(missing.get(name) ?? 0, level));
      }
    }
    for (const [name, unlocked] of missing) specialClothes.push({ name, unlocked });
  }
}

export default Clothes;
