import dol from '../Host';
import { clone, merge } from '../../../utils';
import type NPCManager from '../NPC';
import type { NPCData } from './NamedNPC';

export interface SocialConfig {
  love?: { maxValue: number };
  loveAlias?: [string, string] | (() => string | [string, string]);
  important?: boolean | (() => boolean);
  special?: boolean | (() => boolean);
  loveInterest?: boolean | (() => boolean);
  romance?: (() => boolean)[];
  memories?: string[];
  [key: string]: unknown;
}

export interface NPCStatConfig {
  min?: number;
  max?: number;
  default?: number;
  position?: number | 'first' | 'last' | false;
  [key: string]: unknown;
}

export default class NPCSocial {
  public constructor(private readonly manager: NPCManager) {}

  public relations(from: string, to: string): readonly string[] {
    return dol.variables.maplebirch.relations?.find(link => link.from === from && link.to === to)?.tags ?? [];
  }

  public relate(from: string, to: string, tag: string, enabled = true): boolean {
    if (from === to || !tag.trim() || [from, to].some(id => id !== 'pc' && !this.manager.get(id))) return false;
    const links = (dol.variables.maplebirch.relations ??= []);
    const link = links.find(item => item.from === from && item.to === to);
    if (!link) {
      if (enabled) links.push({ from, to, tags: [tag] });
      return enabled;
    }
    const index = link.tags.indexOf(tag);
    if (enabled ? index >= 0 : index < 0) return false;
    if (enabled) link.tags.push(tag);
    else link.tags.splice(index, 1);
    if (!link.tags.length) links.splice(links.indexOf(link), 1);
    return true;
  }

  public bindRelations(): void {
    const { data, vanilla, core } = this.manager;
    const romanceConditions = new Map<string, (() => boolean)[]>();
    for (const [name, { Config }] of data) {
      this.alias(name, Config.loveAlias);
      if (Config.memories?.length) this.manager.memory(name);
      if (Config.romance) romanceConditions.set(name, Config.romance);
      else if (!vanilla.has(name) && Config.loveInterest) {
        const memory = this.manager.memory(name);
        romanceConditions.set(name, [() => memory.has('romance')]);
      }
    }
    if (romanceConditions.size) {
      const { scope } = core.host.sugarcube;
      const original = scope.isPossibleLoveInterest;
      scope.isPossibleLoveInterest = name => romanceConditions.get(name)?.every(check => check()) ?? original(name);
    }
    this.wrapText();
  }

  private wrapText(): void {
    const { core, data, vanilla } = this.manager;
    const { macro } = core.tool;
    macro.wrap(
      'relationshiptext',
      function (next) {
        const temp = dol.temporary;
        const name = temp.npc;
        if (!data.has(name) || vanilla.has(name)) return next();
        const label = core.auto(name);
        const widget = name + 'relationshiptext';
        if (macro.Macro.has(widget)) {
          this.output.append(label);
          $(this.output).wiki(`<<${widget}>>`);
          return;
        }
        temp.npc = label;
        try {
          return next();
        } finally {
          temp.npc = name;
        }
      },
      ':storyinit'
    );
  }

  private alias(name: string, value: SocialConfig['loveAlias']): void {
    const aliases = dol.setup.loveAlias;
    if (!value) {
      aliases[name] ??= () => lanSwitch('Affection', '好感');
      return;
    }
    aliases[name] = () => {
      const text = typeof value === 'function' ? value() : value;
      return Array.isArray(text) ? lanSwitch(...text) : text;
    };
  }

  public collectGroups(): void {
    const { groups, data } = this.manager;
    const lists = [
      ['important', groups.importantNPCs],
      ['special', groups.specialNPCs],
      ['loveInterest', groups.loveInterestNpcs]
    ] as const;
    for (const [name, { Config }] of data) {
      for (const [key, list] of lists) {
        const value = Config[key];
        if (!value || list.includes(name) || (typeof value === 'function' && !value())) continue;
        list.push(name);
        if (key === 'loveInterest') dol.setup.loveInterestNpc.pushUnique(name);
      }
    }
  }

  public fillStats(npc: NPCData): void {
    const { customStats } = this.manager;
    for (const stat in customStats) npc[stat] ??= customStats[stat].default ?? 0;
  }

  public config(config: Record<string, SocialConfig>): void {
    const { core, data, vanilla } = this.manager;
    const { importantNpcOrder, specialNPCs } = dol.temporary;
    for (const [name, { Config }] of data) {
      const entry = clone(Config);
      for (const key of ['loveAlias', 'loveInterest', 'romance', 'memories', 'pregnancy']) delete entry[key];
      if (!Object.keys(entry).length) {
        if (!vanilla.has(name)) config[name] ??= { love: { maxValue: 50 } };
        continue;
      }
      for (const key of ['important', 'special'] as const) {
        if (typeof entry[key] === 'function') entry[key] = entry[key]();
      }
      for (const stat of Object.values(entry)) {
        if (stat && typeof stat === 'object' && 'name' in stat && typeof stat.name === 'string') stat.name = core.services.translator.auto(stat.name);
      }
      merge((config[name] ??= {}), entry);
    }
    for (const [name, entry] of Object.entries(config)) {
      if (entry.important) importantNpcOrder?.pushUnique(name);
      if (entry.special) specialNPCs?.pushUnique(name);
    }
  }

  public defaults(defaults: Record<string, NPCStatConfig>): void {
    const { importantNpcStats: order, npcOverrides } = dol.temporary;
    for (const [name, stat] of Object.entries(this.manager.customStats)) {
      const { position, ...config } = clone(stat);
      for (const key of ['value', 'name', 'activeIcon', 'inactiveIcon', 'color', 'iconOrientation', 'requirements']) {
        if (typeof config[key] === 'function') config[key] = config[key]();
      }
      if ('requirements' in config) npcOverrides[name] = { requirements: config.requirements, ...npcOverrides[name] };
      merge((defaults[name] ??= {}), config);
      if (position === false || order.includes(name)) continue;
      const index = position === 'first' ? 0 : position === 'last' ? order.length : (position ?? order.length - 1);
      order.splice(Math.max(0, index), 0, name);
    }
  }
}
