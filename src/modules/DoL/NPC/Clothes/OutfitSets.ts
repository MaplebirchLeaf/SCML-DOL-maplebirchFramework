import Diagnostics from '../../../../infra/Diagnostics';
import type NPCManager from '../../NPC';
import { NamedNPC } from '../NamedNPC';
import dol from '../../Host';

interface OutfitPartConfig {
  name: string;
  integrity_max?: number;
  word?: string;
  action?: string;
  readonly desc?: string;
}

export interface OutfitSetConfig {
  name: string;
  type?: string;
  gender?: string;
  outfit?: number;
  upper: string | OutfitPartConfig;
  lower: string | OutfitPartConfig;
  desc?: string;
}

interface OutfitSet {
  name: string;
  type: string;
  gender: string;
  outfit: number;
  clothes: {
    upper: Required<OutfitPartConfig>;
    lower: Required<OutfitPartConfig>;
  };
  desc: string;
}

class OutfitSets {
  public constructor(private readonly manager: NPCManager) {}

  public addDefaults(): void {
    try {
      this.add(
        {
          name: 'neutralDefault',
          type: 'default',
          gender: 'n',
          outfit: 0,
          upper: {
            name: 'shirt',
            word: 'a',
            action: 'lift',
            get desc() {
              return lanSwitch('shirt', '衬衫');
            }
          },
          lower: {
            name: 'cargo trousers',
            word: 'n',
            action: 'pull',
            get desc() {
              return lanSwitch('cargo trousers', '工装裤');
            }
          },
          get desc() {
            return lanSwitch('Shirt and cargo trousers', '衬衫和工装裤');
          }
        },
        {
          name: 'hermDefault',
          type: 'default',
          gender: 'h',
          outfit: 0,
          upper: {
            name: 'shirt',
            word: 'a',
            action: 'lift',
            get desc() {
              return lanSwitch('shirt', '衬衫');
            }
          },
          lower: {
            name: 'miniskirt',
            word: 'a',
            action: 'lift',
            get desc() {
              return lanSwitch('miniskirt', '迷你裙');
            }
          },
          get desc() {
            return lanSwitch('Shirt and miniskirt', '衬衫和迷你裙');
          }
        }
      );
    } catch (e) {
      this.manager.log(`OutfitSets 初始化失败: ${Diagnostics.message(e)}`, 'ERROR');
    }
  }

  public add(...configs: OutfitSetConfig[]): void {
    const outfits = this.data;
    const names = new Set(outfits.map(set => set.name));
    for (const config of configs) {
      const set = this.create(config);
      if (!set) continue;
      if (names.has(set.name)) {
        this.manager.log(`服装套装 ${set.name} 已存在，跳过添加`, 'WARN');
        continue;
      }
      outfits.push(set);
      names.add(set.name);
    }
  }

  public get data(): OutfitSet[] {
    dol.setup.npcClothesSets ??= [];
    return dol.setup.npcClothesSets;
  }

  public recover(): void {
    if (!dol.setup.npcClothesSets?.length) return;
    const { NPCName, NPCList, per_npc, storedNPCs } = dol.variables;
    const stored = Object.values(storedNPCs ?? {}).map(record => record.npc);
    const sets = new Set(this.data.map(set => set.name));
    const { Wikifier } = this.manager.core.SugarCube;
    for (const npc of new Set([...NPCName, ...NPCList, ...Object.values(per_npc ?? {}), ...stored])) {
      if (!npc || typeof npc !== 'object') continue;
      if (Array.isArray(npc.outfits)) {
        const available = npc.outfits.filter((name: string) => sets.has(name));
        if (available.length !== npc.outfits.length) npc.outfits = available.length ? available : undefined;
      }
      if (!npc.clothes?.set || sets.has(npc.clothes.set)) continue;
      delete npc.clothes;
      const temporary = dol.temporary;
      const previous = temporary.maplebirch_outfit_npc;
      temporary.maplebirch_outfit_npc = npc;
      try {
        const widget = npc instanceof NamedNPC ? '<<initNNPCClothes _maplebirch_outfit_npc.nam>>' : '<<generateNPCClothes _maplebirch_outfit_npc>>';
        new Wikifier(document.createDocumentFragment(), widget);
      } finally {
        if (previous === undefined) delete temporary.maplebirch_outfit_npc;
        else temporary.maplebirch_outfit_npc = previous;
      }
    }
  }

  private create(config: OutfitSetConfig): OutfitSet | undefined {
    if (!config?.name) return;
    const upper = typeof config.upper === 'string' ? { name: config.upper } : config.upper;
    const lower = typeof config.lower === 'string' ? { name: config.lower } : config.lower;
    if (!upper?.name || !lower?.name) {
      this.manager.log('衣物配置缺少 name 属性', 'ERROR');
      return;
    }
    return {
      name: config.name,
      type: config.type ?? 'custom',
      gender: config.gender ?? 'n',
      outfit: config.outfit ?? 0,
      clothes: {
        upper: this.createPart(upper, 'a', 'lift'),
        lower: this.createPart(lower, 'n', 'pull')
      },
      desc: config.desc ?? lanSwitch(`${upper.name} and ${lower.name}`, `${upper.name}和${lower.name}`)
    };
  }

  private createPart(config: OutfitPartConfig, word: string, action: string): Required<OutfitPartConfig> {
    return {
      name: config.name,
      integrity_max: config.integrity_max ?? 100,
      word: config.word ?? word,
      action: config.action ?? action,
      desc: config.desc ?? config.name
    };
  }
}

export default OutfitSets;
