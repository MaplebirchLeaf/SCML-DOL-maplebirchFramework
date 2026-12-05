import maplebirch from '../../../../core';
import type ToolCollection from '../../../ToolCollection';
import { clone } from '../../../../utils/object';
import dol from '../../../../host/DoL';
import { compileBooleanExpression } from '../../../../utils/condition';
import { isKey, isRecord, isText, type PatchText } from '../config';
import Manifest from './Manifest';

type Condition = string | (() => boolean);
export interface OutfitConfig {
  module?: string;
  pieces: (string | { slot: string; name: string })[];
  text: PatchText;
  hint?: PatchText;
  icon: string;
  shop: string[];
  requirements: Condition;
  restoreWhen?: Condition;
  unlockOnRestore?: boolean;
}
const condition = (value: Condition) => (typeof value === 'string' ? compileBooleanExpression(value) : value);
const label = (value: PatchText) => (typeof value === 'string' ? value : window.lanSwitch(value[0], value[1]));
const isCondition = (value: unknown) => typeof value === 'function' || isKey(value);

type Outfit = Omit<OutfitConfig, 'requirements' | 'restoreWhen'> & { requirements: () => boolean; restoreWhen?: () => boolean };

class ClothesAddon {
  private static readonly sets = new Map<string, Outfit>();

  public static install(tool: ToolCollection): void {
    tool.wrap('loadFiltersMenu', ClothesAddon.filters);
    tool.core.once(':addon:afterEarlyLoad', () => Manifest.apply(tool.core));
  }

  private static filters(next: () => unknown): unknown {
    const setup = dol.setup;
    const { shopDetails } = setup;
    const shop = dol.temporary.shopLocation;
    type Stock = Record<string, { shop: string[]; type: string[] }[]>;
    const clothes: Stock = setup.clothes;
    let stock: Stock | undefined;
    for (const [slot, items] of Object.entries(clothes)) {
      for (const [index, item] of items.entries()) {
        if (!item.shop.includes(shop)) continue;
        const type = item.type.filter(key => Object.hasOwn(shopDetails, key) && shopDetails[key]);
        if (type.length === item.type.length) continue;
        stock ??= { ...clothes };
        if (stock[slot] === items) stock[slot] = items.slice();
        stock[slot][index] = { ...item, type };
      }
    }
    if (!stock) return next();
    setup.clothes = stock;
    try {
      return next();
    } finally {
      setup.clothes = clothes;
    }
  }

  public static set(id: string, data: OutfitConfig): boolean {
    if (
      !isKey(id) ||
      ClothesAddon.sets.has(id) ||
      !isRecord(data) ||
      !isText(data.text) ||
      !isKey(data.icon) ||
      !isCondition(data.requirements) ||
      !Array.isArray(data.shop) ||
      !data.shop.length ||
      !data.shop.every(isKey) ||
      !Array.isArray(data.pieces) ||
      !data.pieces.length ||
      !data.pieces.every(piece => isKey(piece) || (isRecord(piece) && isKey(piece.name) && isKey(piece.slot))) ||
      (data.module !== undefined && !isKey(data.module)) ||
      (data.hint !== undefined && !isText(data.hint)) ||
      (data.restoreWhen !== undefined && !isCondition(data.restoreWhen)) ||
      (data.unlockOnRestore !== undefined && typeof data.unlockOnRestore !== 'boolean')
    )
      return false;
    try {
      ClothesAddon.sets.set(id, { ...clone(data), requirements: condition(data.requirements), restoreWhen: data.restoreWhen === undefined ? undefined : condition(data.restoreWhen) });
    } catch (error) {
      maplebirch.log(`Invalid clothing set ${id}: ${String(error)}`, 'WARN');
      return false;
    }
    return true;
  }

  public static available(): boolean {
    return dol.has('setup') && isRecord(dol.setup.specialClothesSets) && Array.isArray(dol.setup.specialClothes);
  }

  public static apply(): void {
    for (const [id, set] of ClothesAddon.sets) {
      if (set.module && !maplebirch.get(set.module)) continue;
      dol.setup.specialClothesSets[id] ??= {
        get text() {
          return label(set.text);
        },
        get hint() {
          return set.hint && label(set.hint);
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
        else dol.setup.specialClothes.push({ name, sets: [id] });
        if (typeof piece !== 'string') dol.setup.clothes[piece.slot]?.find((entry: { name: string }) => entry.name === name)?.shop?.pushUnique(...set.shop);
      }
    }
  }

  public static restore(): void {
    if (!Array.isArray(dol.variables.specialClothes)) return;
    const saved = new Set(dol.variables.specialClothes.map((entry: { name: string }) => entry.name));
    const missing = new Map<string, number>();
    for (const [id, set] of ClothesAddon.sets) {
      if ((set.module && !maplebirch.get(set.module)) || !Object.hasOwn(dol.setup.specialClothesSets, id) || (set.restoreWhen && !set.restoreWhen())) continue;
      for (const piece of set.pieces) {
        const name = typeof piece === 'string' ? piece : piece.name;
        if (!saved.has(name)) missing.set(name, Math.max(missing.get(name) ?? 0, set.unlockOnRestore && set.requirements() ? 3 : 0));
      }
    }
    for (const [name, unlocked] of missing) dol.variables.specialClothes.push({ name, unlocked });
  }
}

export default ClothesAddon;
