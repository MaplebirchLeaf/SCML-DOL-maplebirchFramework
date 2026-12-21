import { dataParser, isRecord } from '../../../../utils/config';
import { weightedIndex } from '../../../../utils/array';
import Diagnostics from '../../../../infra/Diagnostics';
import type { Condition } from '../Clothes';
import type NPCManager from '../../NPC';
import type { ScheduleEntry } from '../Schedule';
import { clone } from '../../../../utils';
import dol from '../../Host';
import Outfit, { clothes_slots, type NPCClothesSlot, type NPCSidebarClothing } from '../Sidebar/Outfit';

type WardrobeClothing = Partial<NPCSidebarClothing>;
export type WardrobeItem = Partial<Record<NPCClothesSlot, WardrobeClothing>>;
type WardrobeFallback = WardrobeItem | (() => WardrobeItem);

type WardrobeWetness = 'dry' | 'damp' | 'wet' | 'soaked';
type WardrobeWetnessResolver = WardrobeWetness | ((schedule: Readonly<ScheduleEntry>) => WardrobeWetness);

interface WardrobeWearOptions {
  when?: Condition;
  temporary?: boolean;
  wetness?: WardrobeWetnessResolver;
}

interface WardrobeConditionGroup {
  location?: string | readonly string[];
  passage?: string | readonly string[];
  hours?: readonly [from: number, to: number];
}

type WardrobeWeightedChoice = readonly [key: string, weight: number];
type WardrobeChoice = string | readonly WardrobeWeightedChoice[];
type OutfitSource = string | (() => string);

interface WearRule extends WardrobeWearOptions {
  outfit: string | ((roll: number) => string);
}

interface CurrentWearRule {
  key: string;
  wetness?: WardrobeWetnessResolver;
}

interface WetnessRule {
  wetness: WardrobeWetnessResolver;
  when?: Condition;
}

interface WardrobeProfile {
  sets: Map<string, () => string>;
  locations: Map<string, WearRule[]>;
  global: WearRule[];
  wetness: WetnessRule[];
  baseModifiers: WardrobeModifier[];
  modifiers: WardrobeModifier[];
}

interface WardrobeContext {
  slot?: number;
  npcName: string;
  activity?: string;
  location: string;
  key: string;
  wetness: WardrobeWetness;
}

type WardrobeModifier = (clothes: WardrobeItem, context: WardrobeContext) => void;

const alpha: Record<WardrobeWetness, number> = {
  dry: 1,
  damp: 0.9,
  wet: 0.7,
  soaked: 0.5
};

const slots = ['upper', 'lower', 'under_upper', 'under_lower'] as const;

class Wardrobe {
  private readonly templates: Record<string, WardrobeItem> = {
    naked: Object.fromEntries(clothes_slots.map(slot => [slot, { index: 0, name: 'naked', type: ['naked'] }]))
  };
  private readonly outfits = new Map<string, CurrentWearRule & { active?: WearRule; seed: number }>();
  private readonly profiles = new Map<string, WardrobeProfile>();
  private readonly conditions = new Map<string, () => boolean>();

  public constructor(private readonly manager: NPCManager) {
    manager.core.on(':onLoad', () => this.outfits.clear());
  }

  public async load(modName: string, filePath: string): Promise<void> {
    try {
      const modZip = this.manager.core.host.modLoader.modUtils.getModZip(modName);
      if (!modZip) throw new Error(`未找到模组: ${modName}`);
      const file = modZip.zip.file(filePath);
      if (!file) throw new Error(`未找到文件: ${filePath}`);
      const parse = dataParser(filePath);
      if (!parse) throw new Error(`不支持的文件格式: ${filePath}`);
      const data = parse(await file.async('string'));
      if (!isRecord(data)) throw new Error('无法解析衣柜配置');
      this.addTemplates(data as Record<string, WardrobeItem>);
    } catch (e) {
      this.manager.log(`加载侧边栏衣柜配置失败: ${Diagnostics.message(e)}`, 'ERROR');
    }
  }

  public get(key: string): WardrobeItem | undefined {
    const template = this.templates[key];
    return template ? clone(template) : undefined;
  }

  public set(key: string, template: WardrobeItem): void {
    this.templates[key] = clone(template);
  }

  public has(key: string): boolean {
    return Object.hasOwn(this.templates, key);
  }

  public when(name: string, group?: WardrobeConditionGroup, condition?: Condition): () => boolean {
    if (!group) {
      const condition = this.conditions.get(name);
      if (!condition) throw new Error(`衣柜条件不存在: ${name}`);
      return condition;
    }
    if (!name.trim() || this.conditions.has(name)) throw new Error(`衣柜条件名称无效或重复: ${name}`);
    if (group.hours && group.hours.some(hour => !Number.isInteger(hour) || hour < 0 || hour > 23)) throw new Error(`衣柜条件小时范围无效: ${name}`);
    const match = (expected: string | readonly string[], actual: string): boolean => (typeof expected === 'string' ? expected === actual : expected.includes(actual));
    const predicate = () => {
      if (group.location && !match(group.location, dol.variables.location)) return false;
      if (group.passage && !match(group.passage, this.manager.core.host.sugarcube.passage?.title ?? '')) return false;
      if (group.hours) {
        const [from, to] = group.hours;
        const hour = dol.variables.time.hour;
        if (from <= to ? hour < from || hour > to : hour < from && hour > to) return false;
      }
      return this.manager.Clothes.matches(condition);
    };
    this.conditions.set(name, predicate);
    return predicate;
  }

  public bySet(npcName: string, ...mappings: Readonly<Record<string, string>>[]): void {
    const { sets } = this.profile(npcName);
    for (const mapping of mappings) {
      for (const set of Object.keys(mapping)) sets.set(set, () => mapping[set]);
    }
  }

  public wear(npcName: string, location: string | readonly string[], choice: WardrobeChoice, options?: Condition | WardrobeWearOptions): void {
    let outfit: WearRule['outfit'];
    if (typeof choice === 'string') {
      if (!this.has(choice)) {
        this.manager.log(`侧边栏服装配置 ${choice} 不存在`, 'WARN');
        return;
      }
      outfit = choice;
    } else {
      const keys: string[] = [];
      const weights: number[] = [];
      let total = 0;
      for (const [key, weight] of choice) {
        if (!this.has(key)) {
          this.manager.log(`侧边栏服装配置 ${key} 不存在`, 'WARN');
        } else if (!Number.isFinite(weight) || weight <= 0) {
          this.manager.log(`侧边栏服装配置 ${key} 的随机权重无效`, 'WARN');
        } else {
          keys.push(key);
          weights.push(weight);
          total += weight;
        }
      }
      if (!keys.length) return;
      outfit = roll => keys[weightedIndex(weights, total, roll)];
    }
    const profile = this.profile(npcName);
    const locations = typeof location === 'string' ? [location] : location;
    const rule: WearRule = options != null && typeof options === 'object' && !Array.isArray(options) ? { ...options, outfit } : { outfit, when: options };
    for (const item of locations) {
      const rules = item === '*' ? profile.global : this.location(profile, item);
      rules.push(rule);
    }
  }

  public wet(npcName: string, wetness: WardrobeWetnessResolver, when?: Condition): void {
    this.profile(npcName).wetness.push({ wetness, when });
  }

  public layer(npcName: string, source: OutfitSource, cond?: Condition): void {
    if (typeof source === 'string' && !this.has(source)) {
      this.manager.log(`侧边栏服装配置 ${source} 不存在`, 'WARN');
      return;
    }
    this.base(npcName, clothes => {
      if (!this.manager.Clothes.matches(cond)) return;
      this.put(clothes, typeof source === 'function' ? source() : source);
    });
  }

  public apply(clothes: WardrobeItem, slot: NPCClothesSlot, item: WardrobeClothing): void {
    clothes[slot] = clone(item);
  }

  public put(clothes: WardrobeItem, key: string, slots?: NPCClothesSlot | readonly NPCClothesSlot[]): void {
    const template = this.templates[key];
    if (!template) {
      this.manager.log(`侧边栏服装配置 ${key} 不存在`, 'WARN');
      return;
    }
    if (slots == null) {
      this.merge(clothes, template);
      return;
    }
    for (const slot of typeof slots === 'string' ? [slots] : slots) {
      const item = template[slot];
      if (item != null) this.apply(clothes, slot, item);
    }
  }

  public strip(clothes: WardrobeItem, slot: NPCClothesSlot | readonly NPCClothesSlot[]): void {
    const naked = this.templates.naked;
    for (const key of typeof slot === 'string' ? [slot] : slot) {
      if (naked[key] != null) clothes[key] = clone(naked[key]);
    }
  }

  public base(npcName: string, modifier: WardrobeModifier): void {
    this.profile(npcName).baseModifiers.push(modifier);
  }

  public modify(npcName: string, modifier: WardrobeModifier): void {
    this.profile(npcName).modifiers.push(modifier);
  }

  public worn(npcName: string, fallback?: WardrobeFallback, slot?: number): WardrobeItem {
    return this.resolve(npcName, slot, fallback ?? (() => clone(this.templates.naked)))!;
  }

  public resolve(npcName: string, slot?: number, fallback?: WardrobeFallback): WardrobeItem | undefined {
    const profile = this.profiles.get(npcName);
    if (!profile) return typeof fallback === 'function' ? fallback() : fallback;
    const ordinary = npcName.startsWith('type:');
    const worn = (slot == null ? undefined : dol.variables.NPCList[slot]?.clothes) ?? (ordinary ? undefined : dol.characters.npc[npcName]?.clothes);
    const set = worn?.set;
    if (set === 'naked') return profile.sets.has(set) || fallback ? clone(this.templates.naked) : undefined;
    const undies = Outfit.underwear(set);
    const schedule: ScheduleEntry = ordinary ? { location: dol.variables.location } : this.manager.Schedule.get(npcName).current;
    const selected = undies ? undefined : (this.match(profile.locations.get(schedule.location)) ?? this.match(profile.global));
    const mapping = profile.sets.get(set);
    let rule: CurrentWearRule | undefined;
    if (!selected && mapping) rule = { key: mapping() };
    else if (!undies) rule = this.choose(npcName, selected, ordinary, slot);
    if (rule && !this.has(rule.key)) {
      this.manager.log(`侧边栏服装配置 ${rule.key} 不存在`, 'WARN');
      rule = undefined;
    }
    if (!rule && !fallback) return;
    const wetness = this.resolveWet(schedule, this.match(profile.wetness)?.wetness ?? rule?.wetness);
    const context: WardrobeContext = {
      npcName,
      slot,
      location: schedule.location,
      activity: schedule.activity,
      key: rule?.key ?? 'naked',
      wetness
    };
    const clothes = clone(this.templates.naked);
    if (!rule && fallback) this.merge(clothes, typeof fallback === 'function' ? fallback() : fallback);
    if (!undies) this.runModifiers(profile.baseModifiers, clothes, context, '基层服装配置');
    if (rule && rule.key !== 'naked') this.merge(clothes, this.templates[rule.key]);
    if (!undies) this.runModifiers(profile.modifiers, clothes, context, '动态服装修改');
    if (worn?.upper?.name === 'naked') this.strip(clothes, ['over_upper', 'upper', 'under_upper']);
    if (worn?.lower?.name === 'naked') this.strip(clothes, ['over_lower', 'lower', 'under_lower']);
    if (worn?.feet?.name === 'naked') this.strip(clothes, 'feet');
    this.applyWet(clothes, wetness);
    return clothes;
  }

  private choose(name: string, rule: WearRule | undefined, ordinary: boolean, slot?: number): CurrentWearRule | undefined {
    const { rand } = this.manager.core.tool;
    if (ordinary || rule?.temporary) {
      if (!rule) return;
      const { outfit, wetness } = rule;
      if (typeof outfit === 'string') return { key: outfit, wetness };
      const npc = !ordinary || slot == null ? undefined : dol.variables.NPCList[slot];
      const seed = npc ? this.manager.Sidebar.appearance.seed(npc, slot) : rand.seedOf(name);
      return { key: outfit(rand.create({ seed }).unit()), wetness };
    }
    const current = this.outfits.get(name);
    if (!rule || current?.active === rule) {
      if (current) current.active = rule;
      return current;
    }
    const random = rand.create({ seed: current?.seed ?? rand.seedOf(name) });
    const key = typeof rule.outfit === 'string' ? rule.outfit : rule.outfit(random.unit());
    const next = { active: rule, key, wetness: rule.wetness, seed: random.seed! };
    this.outfits.set(name, next);
    return next;
  }

  private runModifiers(modifiers: WardrobeModifier[], clothes: WardrobeItem, context: WardrobeContext, label: string): void {
    for (const modifier of modifiers) {
      try {
        modifier(clothes, context);
      } catch (e) {
        this.manager.log(`${context.npcName} ${label}失败: ${Diagnostics.message(e)}`, 'WARN');
      }
    }
  }

  private addTemplates(data: Record<string, WardrobeItem>): void {
    for (const [key, template] of Object.entries(data)) this.set(key, template);
  }

  private merge(clothes: WardrobeItem, layer: WardrobeItem): void {
    for (const [part, value] of Object.entries(layer)) if (value != null) clothes[part as NPCClothesSlot] = clone(value);
  }

  private match<T extends WearRule | WetnessRule>(rules?: T[]): T | undefined {
    if (!rules) return;
    for (let i = rules.length - 1; i >= 0; i--) {
      const rule = rules[i];
      if (this.manager.Clothes.matches(rule.when)) return rule;
    }
  }

  private resolveWet(schedule: ScheduleEntry, source?: WardrobeWetnessResolver): WardrobeWetness {
    try {
      const wetness: unknown = typeof source === 'function' ? source(schedule) : (source ?? 'dry');
      if (typeof wetness === 'string' && Object.hasOwn(alpha, wetness)) return wetness as WardrobeWetness;
      this.manager.log(`无效的 NPC 服装湿度: ${String(wetness)}`, 'WARN');
    } catch (e) {
      this.manager.log(`NPC 服装湿度计算失败: ${Diagnostics.message(e)}`, 'WARN');
    }
    return 'dry';
  }

  private applyWet(clothes: WardrobeItem, wetness: WardrobeWetness): void {
    if (wetness === 'dry') return;
    const wetAlpha = alpha[wetness];
    for (const slot of slots) {
      const item = clothes[slot];
      if (!item || item.index === 0 || item.type?.includes('naked')) continue;
      item.alpha = Math.min(typeof item.alpha === 'number' ? item.alpha : 1, wetAlpha);
    }
  }

  private profile(npcName: string): WardrobeProfile {
    let profile = this.profiles.get(npcName);
    if (!profile) {
      profile = {
        sets: new Map(),
        locations: new Map(),
        global: [],
        wetness: [],
        baseModifiers: [],
        modifiers: []
      };
      this.profiles.set(npcName, profile);
    }
    return profile;
  }

  private location(profile: WardrobeProfile, location: string): WearRule[] {
    let rules = profile.locations.get(location);
    if (!rules) {
      rules = [];
      profile.locations.set(location, rules);
    }
    return rules;
  }
}

export default Wardrobe;
