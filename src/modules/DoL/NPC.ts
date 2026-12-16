import type { MaplebirchCore } from '../../core';
import type { ChildRecord } from './Story';
import type { ScopedLog } from '../../infra/Diagnostics';
import type { Translation } from '../../services/Translator';
import type { BootTask } from '../../services/AddonPlugin';
import { clone, fill, merge } from '../../utils';
import dol, { type DoLVariables } from './Host';
import { NamedNPC, type NPCData } from './NPC/NamedNPC';
import Memory from './NPC/Memory';
import { Profile } from './NPC/Profile';
import NPCRoster, { type NPCPregnancyConfig } from './NPC/Roster';
import NPCSocial, { type SocialConfig, type NPCStatConfig } from './NPC/Social';
import Schedule, { type ScheduleConfig, type ScheduleBuilder } from './NPC/Schedule';
import NPCClothes from './NPC/Clothes';
import NPCSidebar, { type NPCSidebarBootConfig } from './NPC/Sidebar';
import NPCFluids from './NPC/Fluids';
import NPCTransformation, { type NPCTransformationConfig } from './NPC/Transformation';

export type { Profile, NPCSidebarBootConfig, NPCTransformationConfig };
export type { PregnancyRecord as NPCPregnancyRecord, ChildRecord as NPCChildRecord } from './Story';
export type { MemoryEntry, MemoryKey, MemoryMap } from './NPC/Memory';
export type { NPCPregnancyConfig } from './NPC/Roster';
export type { ScheduleConfig, ScheduleEntry, ScheduleBuilder, ScheduleCondition, ScheduleTime, ScheduleLocation, DailyScheduleConfig, SpecialScheduleConfig, EnhancedDate } from './NPC/Schedule';
export { NamedNPC, type NPCData, type NPCStatConfig };

export type PronounCode = 'm' | 'f' | 'i' | 'n' | 't';

export interface NPCBase {
  per?: string;
  childId?: number;
  type?: string;
  gender?: 'm' | 'f' | 'h' | 'n' | 'none';
  pronoun?: PronounCode | 'none';
  skinTone?: '' | 'r' | 'g' | 'y' | 'b';
  skinShade?: 'light' | 'medium' | 'dark' | 'gyaru';
  faceFreckles?: boolean;
  bodyFreckles?: 'none' | 'upper' | 'full';
  facestyle?: string;
  facevariant?: string;
  blush?: number;
  tears?: number;
  lipstick_colour?: string;
  eyeshadow_colour?: string;
  mascara_colour?: string;
  blusher_colour?: string;
  ears_position?: 'front' | 'back';
  name?: string;
  name_known?: number | boolean;
  description?: string;
  fullDescription?: string;
  adult?: number;
  teen?: number;
  age?: number;
  [key: string]: any;
}

export interface NPCTypeConfig {
  model?: boolean;
  name?: string;
  data?: Record<string, unknown>;
  match?: (npc: Readonly<NPCBase>, slot: number) => boolean;
  child?: { base: ChildRecord['species']; data?: Record<string, unknown> };
}

export interface NPCConfig extends SocialConfig {
  pregnancy?: NPCPregnancyConfig;
  schedule?: ScheduleConfig | ScheduleBuilder;
}

type TranslationInput = Map<string, Translation> | Record<string, Translation>;
type NPCBootEntry = [NPCData, NPCConfig?, TranslationInput?];

interface NPCBootConfig {
  Types?: Record<string, NPCTypeConfig>;
  NamedNPC?: NPCBootEntry[];
  Stats?: Record<string, NPCStatConfig | number>;
  Sidebar?: NPCSidebarBootConfig;
  Transformation?: Record<string, Record<string, NPCTransformationConfig>>;
}

class NPCManager {
  public readonly log!: ScopedLog;
  public readonly data = new Map<string, { Data: NPCData; Config: NPCConfig }>();
  public readonly types = new Map<string, NPCTypeConfig>();
  public readonly vanilla = new Set<string>();
  public readonly customStats: Record<string, NPCStatConfig> = Object.create(null);
  private readonly memories = new Map<string, Memory>();
  public readonly groups: Record<'loveInterestNpcs' | 'importantNPCs' | 'specialNPCs', string[]> = {
    loveInterestNpcs: [],
    importantNPCs: [],
    specialNPCs: []
  };

  public readonly NamedNPC = NamedNPC;
  public readonly Schedule = Schedule;
  public readonly Sidebar = NPCSidebar;
  public readonly fluids: NPCFluids;
  public readonly Clothes: NPCClothes;
  public readonly Transformation: NPCTransformation;
  public readonly social: NPCSocial;
  private readonly roster: NPCRoster;

  public constructor(readonly core: MaplebirchCore) {
    this.Clothes = Object.seal(new NPCClothes(this));
    this.Transformation = Object.seal(new NPCTransformation(this));
    this.social = Object.seal(new NPCSocial(this));
    this.roster = Object.seal(new NPCRoster(this));
    this.fluids = Object.seal(new NPCFluids(this.core.dynamic.Time));
    this.core.services.addonPlugin.hook<NPCBootConfig>('npc', task => this.boot(task));
  }

  public add(npcData: NPCData, config: NPCConfig = {}, translationsData?: TranslationInput): boolean {
    if (!npcData || !npcData.nam) {
      this.log('提供的NPC数据无效', 'ERROR');
      return false;
    }
    const npcName = npcData.nam;
    const { schedule, ...options } = config;
    if (schedule) Schedule.set(npcName, schedule);
    const existing = this.data.get(npcName);
    if (existing) {
      merge(existing.Data, clone(npcData));
      const { memories, ...rest } = options;
      merge(existing.Config, clone(rest));
      if (memories) existing.Config.memories = [...new Set([...(existing.Config.memories ?? []), ...memories])];
    } else this.data.set(npcName, { Data: clone(npcData), Config: clone(options) });
    if (translationsData) {
      const entries = translationsData instanceof Map ? translationsData : Object.entries(translationsData);
      for (const [key, value] of entries) this.core.services.translator.set(key, value);
    }
    this.log(`成功注入NPC: ${npcName}`, 'DEBUG');
    return true;
  }

  public addType(type: string, config: NPCTypeConfig): void {
    if (!type.trim() || this.types.has(type)) throw new Error(`Invalid or duplicate NPC type: ${type}`);
    const { child } = config;
    if (child) {
      if (['human', 'wolf', 'wolfboy', 'wolfgirl', 'hawk', 'harpy'].includes(type)) throw new Error(`Cannot remap vanilla species: ${type}`);
      if (!['human', 'wolf', 'hawk'].includes(child.base)) throw new Error(`Invalid child base: ${child.base}`);
    }
    this.types.set(type, config);
    if (this.types.size === 1) this.core.once(':sugarcube', () => this.roster.bindTypes());
    if (child) this.core.once(':storyinit', () => this.roster.addChildType(type, child.base));
  }

  public setType(npc: NPCBase, type = npc.type): boolean {
    if (!type) return false;
    const config = this.types.get(type);
    if (!config) return false;
    npc.type = type;
    if (config.data) fill(npc, config.data);
    return true;
  }

  public profile(target: string | number | NPCBase = dol.variables.index): Profile | undefined {
    const npc = typeof target === 'string' ? dol.characters.npc[target] : typeof target === 'number' ? dol.variables.NPCList[target] : target;
    if (npc?.type) return new Profile(this, npc, typeof target === 'string' ? target : undefined);
  }

  public memory(name: string): Memory {
    const existing = this.memories.get(name);
    if (existing) return existing;
    if (!dol.setup.NPCNameList.includes(name)) throw new Error(`未知 NPC: ${name}`);
    const memory = new Memory(name, this);
    this.memories.set(name, memory);
    return memory;
  }

  public addStats(stats: Record<string, NPCStatConfig | number>): void {
    for (const [key, stat] of Object.entries(stats)) {
      const config = typeof stat === 'number' ? { default: stat, position: false as const } : stat;
      merge((this.customStats[key] ??= {}), clone(config));
    }
  }

  private inject(vars: DoLVariables): void {
    const records = ((vars.maplebirch ??= {}).npc ??= {});
    for (const npc of vars.NPCName) {
      if (!(npc instanceof NamedNPC)) Object.setPrototypeOf(npc, NamedNPC.prototype);
      this.setType(npc);
      this.social.fillStats(npc);
      const data = (records[npc.nam.toLowerCase()] ??= {});
      data.tucked ??= [false, false];
      this.Transformation.ensure(npc.nam);
      data.fluids ??= NPCFluids.create();
    }
    if (this.types.size) {
      for (const npc of vars.NPCList) if (npc) this.setType(npc);
      for (const npc of Object.values(vars.per_npc ?? {})) this.setType(npc);
      for (const { npc } of Object.values(vars.storedNPCs ?? {})) this.setType(npc);
    }
  }

  private async boot({ modName, modZip, config }: BootTask<NPCBootConfig>): Promise<void> {
    for (const [id, options] of Object.entries(config.Types ?? {})) this.addType(id, options);
    if (Array.isArray(config.NamedNPC)) {
      for (const entry of config.NamedNPC) {
        if (!Array.isArray(entry)) continue;
        const [data, options, translations] = entry;
        if (!data) continue;
        this.add(data, options ?? {}, translations);
      }
    }
    if (config.Stats) this.addStats(config.Stats);
    for (const [name, transformations] of Object.entries(config.Transformation ?? {})) {
      for (const [type, options] of Object.entries(transformations)) this.Transformation.add(name, type, options);
    }
    if (config.Sidebar) await this.Sidebar.loadAssets(this, modName, modZip, config.Sidebar);
  }

  public preInit(): void {
    this.core.once(':storyinit', () => {
      this.roster.extend(dol.setup);
      this.social.bindRelations();
    });
    this.Sidebar.mount(this);
    this.roster.hookMacros();
    Profile.wrapNames(this);
    Memory.defineMacros(this);
    this.core.on(':variable', () => this.inject(dol.variables));
  }

  public Init(): void {
    this.Clothes.outfitSets.addDefaults();
    this.Clothes.wardrobe.loadBuiltin();
    if (dol.variables.intro === 0) this.loadInit();
  }

  public loadInit(): void {
    const vars = dol.variables;
    this.roster.restore(vars);
    this.inject(vars);
    this.Clothes.outfitSets.recover();
  }

  public postInit(): void {
    this.social.collectGroups();
  }
}

export default NPCManager;
