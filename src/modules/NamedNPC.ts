// ./src/modules/NamedNPC.ts

import maplebirch, { MaplebirchCore } from '../core';
import type { ScopedLog } from '../infra/Diagnostics';
import type { Translation } from '../services/Translator';
import NPCSchedules, { ScheduleConfig, ScheduleBuilder } from './NamedNPCAddon/NPCSchedules';
import NPCClothes from './NamedNPCAddon/NPCClothes';
import type { OutfitSetConfig } from './NamedNPCAddon/NPCClothes/NPCOutfitSets';
import type { BootTask } from '../services/AddonPlugin';
import NPCSidebar, { type NPCSidebarBootConfig } from './NamedNPCAddon/NPCSidebar';
import NPCFluids from './NamedNPCAddon/NPCFluids';
import NPCTransformation, { type NPCTransformationConfig } from './NamedNPCAddon/NPCTransformation';
import NPCPregnancy, { type NPCPregnancyConfig, type NPCPregnancyState } from './NamedNPCAddon/NPCPregnancy';
import { bodyDefaults, setupNPCData, isPossible } from './NamedNPCAddon/NPCUtils';
import { clamp, clone, merge } from '../utils';
import dol from '../host/DoL';

type LanguageCode = 'CN' | 'EN';
type PronounCode = 'm' | 'f' | 'i' | 'n' | 't';
type TranslationInput = Map<string, Translation> | Record<string, Translation>;
type NPCBootEntry = [NPCData, NPCConfig?, TranslationInput?];

interface NPCBootConfig {
  NamedNPC?: NPCBootEntry[];
  Stats?: Record<string, NPCStatConfig>;
  Sidebar?: NPCSidebarBootConfig;
  Transformation?: Record<string, Record<string, NPCTransformationConfig>>;
  Pregnancy?: Record<string, NPCPregnancyConfig>;
}

const vanillaList = new Set(
  'Avery|Bailey|Briar|Charlie|Darryl|Doren|Eden|Gwylan|Harper|Jordan|Kylar|Landry|Leighton|Mason|Morgan|River|Robin|Sam|Sirris|Whitney|Winter|Black Wolf|Niki|Quinn|Remy|Alex|Great Hawk|Wren|Sydney|Ivory Wraith|Zephyr'.split(
    '|'
  )
);

export interface NPCData {
  nam: string;
  gender?: 'm' | 'f' | 'h' | 'n' | 'none';
  pronoun?: PronounCode;
  title?: string;
  description?: string;
  fullDescription?: string;
  type?: string;
  adult?: number;
  teen?: number;
  age?: number;
  insecurity?: string;
  chastity?: { penis: string; vagina: string; anus: string };
  virginity?: Record<string, boolean>;
  hair_side_type?: string;
  hair_fringe_type?: string;
  hair_position?: string;
  hair_sides_length?: number;
  hair_fringe_length?: number;
  eyeColour?: string;
  hairColour?: string;
  bottomsize?: number;
  skincolour?: number;
  init?: number;
  intro?: number;
  penis?: string;
  penissize?: number;
  penisdesc?: string;
  vagina?: string;
  breastsize?: number;
  breastdesc?: string;
  ballssize?: number;
  outfits?: string[];
  pregnancy?: NPCPregnancyState | null;
  pregnancyAvoidance?: number;
  [key: string]: any;
}

export interface NPCConfig {
  love?: { maxValue: number };
  loveAlias?: [string, string] | (() => string | [string, string]);
  important?: boolean | (() => boolean);
  special?: boolean | (() => boolean);
  loveInterest?: boolean | (() => boolean);
  romance?: (() => boolean)[];
  [key: string]: unknown;
}

export interface NPCStatConfig {
  min?: number;
  max?: number;
  default?: number;
  position?: number | 'first' | 'last' | false;
  [key: string]: unknown;
}

export const NamedNPC = (core => {
  const insecurity = ['weak', 'looks', 'ethics', 'skill'] as const;
  const eyeColour = ['purple', 'dark blue', 'light blue', 'amber', 'hazel', 'green', 'red', 'pink', 'grey', 'light grey', 'lime green'] as const;
  const hairColour = ['red', 'black', 'brown', 'lightbrown', 'blond', 'platinumblond', 'strawberryblond', 'ginger'] as const;

  // prettier-ignore
  const virginityTypes = {
    anal       : true,
    oral       : true,
    penile     : true,
    vaginal    : true,
    handholding: true,
    temple     : false,
    kiss       : true
  } as const;

  // prettier-ignore
  const pronounsMap = {
    m: {
      CN: { he: '他', his: '他的', hers: '他的', him: '他', himself: '他自己', man: '男人', boy: '男孩', men: '男人们' },
      EN: { he: 'he', his: 'his', hers: 'his', him: 'him', himself: 'himself', man: 'man', boy: 'boy', men: 'men' }
    },
    f: {
      CN: { he: '她', his: '她的', hers: '她的', him: '她', himself: '她自己', man: '女人', boy: '女孩', men: '女人们' },
      EN: { he: 'she', his: 'her', hers: 'hers', him: 'her', himself: 'herself', man: 'woman', boy: 'girl', men: 'women' }
    },
    i: {
      CN: { he: '它', his: '它的', hers: '它的', him: '它', himself: '它自己', man: '那个东西', boy: '小家伙', men: '它们' },
      EN: { he: 'it', his: 'its', hers: 'its', him: 'it', himself: 'itself', man: 'thing', boy: 'little one', men: 'them' }
    },
    n: {
      CN: { he: '他', his: '他的', hers: '他的', him: '他', himself: '他自己', man: '人', boy: '孩子', men: '人们' },
      EN: { he: 'they', his: 'their', hers: 'theirs', him: 'them', himself: 'themself', man: 'person', boy: 'kid', men: 'people' }
    },
    t: {
      CN: { he: '他们', his: '他们的', hers: '他们的', him: '他们', himself: '他们自己', man: '人', boy: '孩子们', men: '大家' },
      EN: { he: 'they', his: 'their', hers: 'theirs', him: 'them', himself: 'themselves', man: 'people', boy: 'kids', men: 'everyone' }
    }
  } as const;

  // prettier-ignore
  const bodyPartMap = {
    penis: {
      CN: [['细小阴茎','废物阴茎','可怜阴茎','小小阴茎','迷你阴茎','微型阴茎'],'阴茎',['厚重肉棒','笨重肉棒','大号肉棒','粗大肉棒','狰狞肉棒','肥厚肉棒'],['硕大肉棒','庞大肉棒','巨大肉棒','极大肉棒','超大肉棒','宏伟肉棒']],
      EN: [['tiny penis','pathetic cock','little penis','small penis','mini penis','micro penis'],'penis',['thick cock','hefty cock','big cock','large cock','veiny cock','meaty cock'],['massive cock','huge cock','humongous cock','immense cock','gigantic cock','enormous cock']]
    },
    breast: {
      CN: ['乳头', '微隆的', '小巧的', '偏小的', '坚挺的', '适中的', '饱满的', '硕大的', '丰腴的', '高耸的', '巨大的', '庞大的', '宏伟的'],
      EN: ['nipple', 'budding', 'tiny', 'small', 'pert', 'modest', 'full', 'large', 'ample', 'massive', 'huge', 'gigantic', 'enormous']
    },
    bottom: {
      CN: ['纤巧的', '苗条的', '适中的', '软弹的', '柔软的', '圆润的', '丰满的', '硕大的', '巨大的'],
      EN: ['slender', 'slim', 'modest', 'cushioned', 'soft', 'round', 'plump', 'large', 'huge']
    },
    balls: {
      CN: [['未发育的', '极小的'], ['小巧的', '玲珑的'], '', ['饱满的', '有弹性的'], ['硕大的', '沉重的', '肥硕的'], ['巨大的', '夸张的', '宏伟的']],
      EN: [['undeveloped', 'tiny'], ['dainty', 'compact'], '', ['full', 'resilient'], ['large', 'heavy', 'massive'], ['huge', 'exaggerated', 'enormous']]
    }
  } as const;

  class NamedNPC {
    public nam: string;
    public gender: 'm' | 'f' | 'h' | 'n' | 'none';
    public title: string;
    public description: string;
    declare public fullDescription?: string;
    public type: string;
    public adult: number;
    public teen: number;
    public age: number;
    public insecurity: string;
    public chastity: { penis: string; vagina: string; anus: string };
    public virginity: Record<string, boolean>;
    public hair_side_type: string;
    public hair_fringe_type: string;
    public hair_position: string;
    public hair_sides_length: number;
    public hair_fringe_length: number;
    public eyeColour: string;
    public hairColour: string;
    public pronoun: PronounCode;
    public pronouns: Record<string, string> = {};
    public bottomsize: number;
    public skincolour: number;
    public init: number;
    public intro: number;
    public penis!: string;
    public penissize!: number;
    public penisdesc!: string;
    public vagina!: string;
    public breastsize!: number;
    public breastdesc!: string;
    public breastsdesc!: string;
    public bottomdesc!: string;
    public ballsdesc!: string;
    public ballssize!: number;
    public outfits!: string[];
    public pregnancy: NPCPregnancyState;
    public pregnancyAvoidance?: number;
    public descCache: Record<string, string> = {};

    public constructor(manager: NPCManager, data: NPCData) {
      if (!data.nam) manager.log('NamedNPC必须存在nam', 'ERROR');
      this.nam = data.nam;
      this.gender = data.gender ?? ((['m', 'f', 'h', 'n'] as const).either([0.47, 0.47, 0.05, 0.01]) as 'm' | 'f' | 'h' | 'n');
      this.title = data.title ?? 'none';
      this.description = data.description ?? this.nam;
      if (data.fullDescription !== undefined) this.fullDescription = data.fullDescription;
      this.type = data.type ?? 'human';
      this.adult = data.adult ?? 0;
      this.teen = data.teen ?? 0;
      this.age = data.age ?? 0;
      if (!this.adult && !this.teen) {
        this.adult = Math.random(1);
        this.teen = this.adult ? 0 : 1;
      }
      this.insecurity = data.insecurity ?? ([...insecurity].either() as string);
      this.chastity = typeof data.chastity === 'object' ? data.chastity : { penis: '', vagina: '', anus: '' };
      this.virginity = typeof data.virginity === 'object' ? data.virginity : { ...virginityTypes };
      this.hair_side_type = data.hair_side_type ?? 'default';
      this.hair_fringe_type = data.hair_fringe_type ?? 'default';
      this.hair_position = data.hair_position ?? 'back';
      this.hair_sides_length = typeof data.hair_sides_length === 'number' && Number.isFinite(data.hair_sides_length) ? data.hair_sides_length : bodyDefaults.hair_sides_length;
      this.hair_fringe_length = typeof data.hair_fringe_length === 'number' && Number.isFinite(data.hair_fringe_length) ? data.hair_fringe_length : bodyDefaults.hair_fringe_length;
      this.eyeColour = data.eyeColour ?? ([...eyeColour].either() as string);
      this.hairColour = data.hairColour ?? ([...hairColour].either() as string);
      this.pronoun = data.pronoun ?? (['m', 'f', 'i', 'n', 't'].includes(this.gender) ? (this.gender as PronounCode) : (['m', 'f'].either() as PronounCode));
      if (this.gender !== 'none') this.setPronouns();
      this.setBodyTraits(data);
      this.bottomsize = data.bottomsize ?? Math.random(4);
      this.descCache = clone(data.descCache ?? {});
      this.breastsdesc = data.breastsdesc ?? '';
      this.bodyPartdescription();
      this.pregnancy = clone(data.pregnancy ?? {});
      this.pregnancyAvoidance = data.pregnancyAvoidance;
      this.skincolour = data.skincolour ?? 0;
      this.init = data.init ?? 0;
      this.intro = data.intro ?? 0;
    }

    public setPronouns() {
      const lang: LanguageCode = maplebirch.services.translator.language === 'CN' ? 'CN' : 'EN';
      const pronoun = (this.pronoun in pronounsMap ? this.pronoun : 'n') as PronounCode;
      const base = pronounsMap[pronoun][lang];
      const useI18N = lang === 'CN' && core.host.modLoader.modUtils.getModListNameNoAlias().includes('ModI18N') && vanillaList.has(this.nam) && ['m', 'f'].includes(pronoun);
      this.pronouns = useI18N ? { ...base, his: base.he, hers: base.he } : { ...base };
    }

    public setBodyTraits(data: NPCData) {
      switch (this.gender) {
        case 'm':
          this.penis = data.penis ?? 'clothed';
          this.penissize = data.penissize ?? Math.random(1, 3);
          this.penisdesc = data.penisdesc ?? 'penis';
          this.vagina = data.vagina ?? 'none';
          this.breastsize = data.breastsize ?? 0;
          this.breastdesc = data.breastdesc ?? 'none';
          this.ballssize = data.ballssize ?? Math.random(2, 4);
          break;
        case 'f':
          this.penis = data.penis ?? 'none';
          this.penissize = data.penissize ?? 0;
          this.penisdesc = data.penisdesc ?? 'none';
          this.vagina = data.vagina ?? 'clothed';
          this.breastsize = data.breastsize ?? Math.random(1, 3);
          this.breastdesc = data.breastdesc ?? 'breasts';
          this.ballssize = data.ballssize ?? 0;
          break;
        case 'h':
          this.penis = data.penis ?? 'clothed';
          this.penissize = data.penissize ?? Math.random(1, 3);
          this.penisdesc = data.penisdesc ?? 'penis';
          this.vagina = data.vagina ?? 'clothed';
          this.breastsize = data.breastsize ?? Math.random(1, 3);
          this.breastdesc = data.breastdesc ?? 'breasts';
          this.ballssize = data.ballssize ?? Math.random(2, 4);
          break;
        case 'n':
        default:
          this.penis = 'none';
          this.penissize = 0;
          this.penisdesc = 'none';
          this.vagina = 'none';
          this.breastsize = 0;
          this.breastdesc = 'none';
          this.ballssize = 0;
          break;
      }
      this.outfits = Array.isArray(data.outfits) ? data.outfits : [];
      let defaultOutfit = 'femaleDefault';
      switch (this.gender) {
        case 'm':
          defaultOutfit = 'maleDefault';
          break;
        case 'f':
          defaultOutfit = 'femaleDefault';
          break;
        case 'h':
          defaultOutfit = 'hermDefault';
          break;
        case 'n':
          defaultOutfit = 'neutralDefault';
          break;
      }
      if (!this.outfits.includes(defaultOutfit)) this.outfits.push(defaultOutfit);
    }

    public bodyPartdescription() {
      const cache = (this.descCache ??= {});
      const lang: LanguageCode = maplebirch.services.translator.language === 'CN' ? 'CN' : 'EN';
      const bottomSuffixMap = {
        CN: ['屁股', '臀部', '臀部'],
        EN: [' ass', ' bum', ' butt']
      } as const;
      const ballsSuffixMap = {
        CN: ['睾丸', '睾丸', '蛋蛋'],
        EN: ['testicles', 'balls']
      } as const;
      const pick = (value: unknown): string => (Array.isArray(value) ? (value.either() as string) : ((value ?? '') as string));
      const cached = (key: string, factory: () => string): string => (cache[key] ||= factory());
      const generated = (part: string, value: string): boolean => Object.keys(cache).some(key => key.startsWith(`${part}_`) && cache[key] === value);
      const Part = (part: keyof typeof bodyPartMap, index: number): string => pick((bodyPartMap[part][lang] ?? [])[index]);
      const Suffix = (suffixMap: Record<LanguageCode, readonly string[]>): string => pick(suffixMap[lang]);
      const Combined = (key: string, part: keyof typeof bodyPartMap, index: number, suffixMap: Record<LanguageCode, readonly string[]>): string =>
        cached(key, () => {
          const prefix = Part(part, index);
          const suffix = Suffix(suffixMap);
          return prefix ? `${prefix}${suffix}` : suffix;
        });
      if (this.penisdesc === 'penis' || generated('penis', this.penisdesc) || (!this.penisdesc && this.penis !== 'none' && this.penissize > 0)) {
        const sizeIndex = clamp(this.penissize, 1, bodyPartMap.penis[lang].length) - 1;
        this.penisdesc = cached(`penis_${lang}_${this.penissize}`, () => Part('penis', sizeIndex));
      }
      if (!this.breastdesc || ['breasts', 'none'].includes(this.breastdesc) || generated('breast', this.breastdesc)) {
        const breastIndex = clamp(this.breastsize, 1, bodyPartMap.breast[lang].length) - 1;
        this.breastdesc = cached(`breast_${lang}_${breastIndex}`, () => {
          const raw = Part('breast', breastIndex);
          if (lang === 'CN') return breastIndex === 0 ? raw : `${raw}乳房`;
          return breastIndex === 0 ? raw : `${raw} breast`;
        });
      }
      const breastDesc = this.breastdesc;
      if (!this.breastsdesc || generated('breastsdesc', this.breastsdesc))
        this.breastsdesc = cached(`breastsdesc_${lang}_${breastDesc}`, () => (lang === 'CN' ? breastDesc : breastDesc.endsWith('s') ? breastDesc : `${breastDesc}s`));
      if (this.bottomsize != null) this.bottomdesc = Combined(`bottom_${lang}_${this.bottomsize}`, 'bottom', this.bottomsize, bottomSuffixMap);
      if (this.ballssize > 0) {
        const sizeIndex = this.ballssize - 1;
        this.ballsdesc = Combined(`balls_${lang}_${this.ballssize}`, 'balls', sizeIndex, ballsSuffixMap);
      }
    }
  }

  const appliedData = new WeakMap<object, NPCData>();

  function applyData(manager: NPCManager, npc: NPCData) {
    const patch = manager.data.get(npc.nam)?.Patch;
    if (!patch || appliedData.get(npc) === patch) return;
    if (vanillaList.has(npc.nam) || npc.init !== 1) merge(npc, clone(patch));
    else for (const [key, value] of Object.entries(patch)) if (npc[key] === undefined) npc[key] = clone(value);
    appliedData.set(npc, patch);
  }

  function add(manager: NPCManager, npcData: NPCData, config: NPCConfig = {}, translationsData?: TranslationInput): boolean {
    if (!npcData || !npcData.nam) {
      manager.log('提供的NPC数据无效', 'ERROR');
      return false;
    }
    const npcName = npcData.nam;
    let npcConfig = clone(config);
    const existing = manager.data.get(npcName);
    if (!npcConfig || typeof npcConfig !== 'object') npcConfig = {};
    if (!existing && !vanillaList.has(npcName) && Object.keys(npcConfig).length === 0) npcConfig.love = { maxValue: 50 };
    const patch = existing ? merge(clone(existing.Patch), clone(npcData)) : clone(npcData);
    const newNPC = existing?.Data ?? new NamedNPC(manager, clone(npcData));
    if (existing) merge(newNPC, clone(npcData));
    for (const [statName, config] of Object.entries(manager.customStats)) {
      if (existing && !Object.prototype.hasOwnProperty.call(npcData, statName)) continue;
      Object.defineProperty(newNPC, statName, { value: npcData[statName] ?? config.default ?? 0, writable: true, configurable: true, enumerable: true });
    }
    if (translationsData instanceof Map) {
      for (const [key, value] of translationsData) core.services.translator.set(key, value);
    } else if (translationsData && typeof translationsData === 'object') {
      for (const key in translationsData) if (Object.prototype.hasOwnProperty.call(translationsData, key)) core.services.translator.set(key, translationsData[key]);
    }
    manager.data.set(npcName, { Data: newNPC, Config: existing ? merge(clone(existing.Config), npcConfig) : npcConfig, Patch: patch });
    manager.log(`成功注入NPC: ${npcName}`, 'DEBUG');
    return true;
  }

  function updateNPCNameList(manager: NPCManager) {
    if (!Array.isArray(dol.setup.NPCNameList)) dol.setup.NPCNameList = [];
    const modNPCNames = Array.from(manager.data.keys());
    dol.setup.NPCNameList = [...new Set([...dol.setup.NPCNameList, ...modNPCNames].filter((name): name is string => typeof name === 'string' && name.trim() !== '').map(name => name.trim()))];
    const savedNPCNames = Array.isArray(dol.variables.NPCName) ? dol.variables.NPCName.map((npc: NPCData | null | undefined) => npc?.nam) : [];
    manager.NPCNameList = [...new Set([...savedNPCNames, ...dol.setup.NPCNameList].filter((name): name is string => typeof name === 'string' && name.trim() !== ''))];
    dol.variables.NPCNameList = [...(savedNPCNames.length ? savedNPCNames : dol.setup.NPCNameList)];
    return manager.NPCNameList;
  }

  function clearInvalidNPC(manager: NPCManager) {
    manager.log('开始解析NPC...', 'DEBUG', clone(dol.variables.NPCName), clone(dol.setup.NPCNameList));
    if (!Array.isArray(dol.variables.NPCName)) {
      dol.variables.NPCName = [];
      updateNPCNameList(manager);
      return false;
    }
    const oldLength = dol.variables.NPCName.length;

    const validNameSet = new Set(
      [...Array.from(vanillaList), ...(Array.isArray(dol.setup.NPCNameList) ? dol.setup.NPCNameList : []), ...Array.from(manager.data.keys())]
        .filter((name): name is string => typeof name === 'string' && name.trim() !== '')
        .map(name => name.trim().toLowerCase())
    );

    const removedNPCNames: string[] = [];

    dol.variables.NPCName = dol.variables.NPCName.filter((npc: { nam?: string } | null | undefined) => {
      if (typeof npc?.nam !== 'string') return false;
      const name = npc.nam.trim();
      if (!name) return false;
      const valid = validNameSet.has(name.toLowerCase());
      if (!valid) removedNPCNames.push(name);
      return valid;
    });

    if (dol.variables.maplebirch?.npc) {
      Object.keys(dol.variables.maplebirch.npc).forEach(npcKey => {
        if (!validNameSet.has(npcKey.trim().toLowerCase())) delete dol.variables.maplebirch.npc[npcKey];
      });
    }

    updateNPCNameList(manager);
    const cleanedCount = oldLength - dol.variables.NPCName.length;
    if (cleanedCount > 0) manager.log(`清理了 ${cleanedCount} 个无效NPC: ${removedNPCNames.join(', ')}`, 'DEBUG');
    return cleanedCount > 0;
  }

  function onUpdate(manager: NPCManager) {
    let addedCount = 0;
    let skippedCount = 0;
    if (!Array.isArray(dol.variables.NPCName)) dol.variables.NPCName = [];
    updateNPCNameList(manager);
    const savedNPCNameSet = new Set(dol.variables.NPCName.map((npc: { nam?: string }) => npc?.nam).filter((name: string): name is string => typeof name === 'string' && name.trim() !== ''));

    for (const [npcName, npcEntry] of manager.data) {
      if (savedNPCNameSet.has(npcName)) {
        const npc = dol.variables.NPCName.find((entry: NPCData) => entry.nam === npcName);
        if (npc) applyData(manager, npc);
        skippedCount++;
        continue;
      }
      const npc = clone(npcEntry.Data);
      appliedData.set(npc, npcEntry.Patch);
      dol.variables.NPCName.push(npc);
      savedNPCNameSet.add(npcName);
      addedCount++;
      manager.log(`注入模组NPC到内部状态: ${npcName}`, 'DEBUG');
    }

    updateNPCCProxy(manager);
    setupNameTranslations();
    manager.log(`更新完成: 添加 ${addedCount} 个NPC, 跳过 ${skippedCount} 个重复NPC`, 'DEBUG');
    return true;
  }

  function setupNameTranslations() {
    const npcNameText =
      typeof dol.setup.NPCNameList_cn_name === 'string'
        ? dol.setup.NPCNameList_cn_name
        : 'Avery,艾弗里|Bailey,贝利|Briar,布莱尔|Charlie,查里|Darryl,达里尔|Doren,多伦|Eden,伊甸|Gwylan,格威岚|Harper,哈珀|Jordan,约旦|Kylar,凯拉尔|Landry,兰德里|Leighton,礼顿|Mason,梅森|Morgan,摩根|River,瑞沃|Robin,罗宾|Sam,萨姆|Sirris,西里斯|Whitney,惠特尼|Winter,温特|Black Wolf,黑狼|Niki,尼奇|Quinn,奎恩|Remy,雷米|Alex,艾利克斯|Great Hawk,巨鹰|Wren,伦恩|Sydney,悉尼|Ivory Wraith,象牙怨灵|Zephyr,泽菲尔|Night Monster,夜魔|Nona,诺娜|Lake couple,湖边情侣|the witch,巫女|Taylor,泰勒|Casey,凯西|Sterling,斯特林|Cass,卡斯';
    npcNameText.split('|').forEach(pair => {
      const [enName, cnName] = pair.split(',').map(name => name?.trim());
      if (enName && cnName) core.services.translator.set(enName, { EN: enName, CN: cnName });
    });
  }

  function updateNPCdata(manager: NPCManager) {
    if (!Array.isArray(dol.setup.loveInterestNpc)) dol.setup.loveInterestNpc = [];
    if (!dol.setup.loveAlias || typeof dol.setup.loveAlias !== 'object') dol.setup.loveAlias = {};
    for (const [npcName, npcEntry] of manager.data) {
      const config = npcEntry.Config ?? {};
      setupLoveAlias(npcName, config.loveAlias);
      if (typeof config === 'object') {
        const checks = [
          ['important', manager.type.importantNPCs],
          ['special', manager.type.specialNPCs],
          ['loveInterest', manager.type.loveInterestNpcs]
        ] as const;
        checks.forEach(([key, arr]) => {
          const value = typeof config[key] === 'function' ? config[key]() : config[key];
          if (value === true && !arr.includes(npcName)) arr.push(npcName);
        });
        setupRomanceCondition(manager, npcName, config);
      }
    }
    dol.setup.loveInterestNpc = [...new Set([...dol.setup.loveInterestNpc, ...manager.type.loveInterestNpcs])];
  }

  function setupLoveAlias(npcName: string, loveAliasConfig: NPCConfig['loveAlias']) {
    if (typeof loveAliasConfig === 'function') {
      dol.setup.loveAlias[npcName] = () => {
        const alias = loveAliasConfig();
        return Array.isArray(alias) && alias.length >= 2 ? lanSwitch(alias[0], alias[1]) : alias;
      };
    } else if (Array.isArray(loveAliasConfig) && loveAliasConfig.length >= 2) {
      const [enAlias, cnAlias] = loveAliasConfig;
      dol.setup.loveAlias[npcName] = () => lanSwitch(enAlias, cnAlias);
    } else {
      dol.setup.loveAlias[npcName] = () => lanSwitch('Affection', '好感');
    }
  }

  function setupRomanceCondition(manager: NPCManager, npcName: string, config: NPCConfig) {
    if (Array.isArray(config.romance)) {
      manager.romanceConditions[npcName] = config.romance;
    } else if (manager.type.loveInterestNpcs.includes(npcName) && !manager.romanceConditions[npcName]) {
      const npcKey = npcName.toLowerCase().replace(/\s+/g, '');
      manager.romanceConditions[npcName] = [() => (dol.variables[npcKey + 'Seen'] ?? []).includes('romance')];
    }
  }

  function updateNPCCProxy(manager: NPCManager) {
    if (!dol.characters.npc || typeof dol.characters.npc !== 'object') dol.characters.npc = {};
    updateNPCNameList(manager);
    const npcNames = new Set(manager.NPCNameList);
    if (manager.NPCNameList.some(name => Object.getOwnPropertyDescriptor(dol.characters.npc, name)?.configurable === false)) {
      const current = dol.characters.npc;
      const replacement = Object.create(Object.getPrototypeOf(current));
      for (const key of Reflect.ownKeys(current)) {
        if (typeof key === 'string' && npcNames.has(key)) continue;
        const descriptor = Object.getOwnPropertyDescriptor(current, key);
        if (descriptor) Object.defineProperty(replacement, key, descriptor);
      }
      dol.characters.npc = replacement;
    }
    for (const name of manager.NPCNameList) {
      if (Object.prototype.hasOwnProperty.call(dol.characters.npc, name)) continue;
      Object.defineProperty(dol.characters.npc, name, {
        get: () => (Array.isArray(dol.variables.NPCName) ? dol.variables.NPCName.find((npc: { nam?: string }) => npc?.nam === name) : undefined),
        set: val => {
          if (!Array.isArray(dol.variables.NPCName)) dol.variables.NPCName = [];
          const index = dol.variables.NPCName.findIndex((npc: { nam?: string }) => npc?.nam === name);
          const npc = val && typeof val === 'object' ? val : { nam: name };
          npc.nam ??= name;
          if (index >= 0) dol.variables.NPCName[index] = npc;
          else dol.variables.NPCName.push(npc);
          updateNPCNameList(manager);
        },
        configurable: true,
        enumerable: true
      });
    }
  }

  function convertNPCs(manager: NPCManager) {
    if (!Array.isArray(dol.variables.NPCName)) return;
    dol.variables.NPCName.forEach((npc, i) => {
      if (!npc?.nam) return;
      for (const [stat, config] of Object.entries(manager.customStats)) if (!Number.isFinite(npc[stat])) npc[stat] = config.default ?? 0;
      if (npc instanceof NamedNPC) return;
      const newNpc = new NamedNPC(manager, npc);
      Object.keys(npc).forEach(key => {
        if (key !== 'nam' && !Object.prototype.hasOwnProperty.call(newNpc, key)) (newNpc as Record<string, any>)[key] = (npc as Record<string, any>)[key];
      });
      const patch = appliedData.get(npc);
      if (patch) appliedData.set(newNpc, patch);
      dol.variables.NPCName[i] = newNpc;
    });
    updateNPCNameList(manager);
  }

  // prettier-ignore
  Object.defineProperties(NamedNPC, {
    add    : { value: add },
    apply  : { value: applyData },
    get    : { value: updateNPCNameList },
    clear  : { value: clearInvalidNPC },
    update : { value: onUpdate },
    setup  : { value: updateNPCdata },
    proxy  : { value: updateNPCCProxy },
    convert: { value: convertNPCs }
  });

  // prettier-ignore
  return NamedNPC as typeof NamedNPC & {
    add    : typeof add;
    apply  : typeof applyData;
    get    : typeof updateNPCNameList;
    clear  : typeof clearInvalidNPC;
    update : typeof onUpdate;
    setup  : typeof updateNPCdata;
    proxy  : typeof updateNPCCProxy;
    convert: typeof convertNPCs;
  };
})(maplebirch);

class NPCManager {
  public readonly log!: ScopedLog;
  public readonly data = new Map<string, { Data: InstanceType<typeof NamedNPC>; Config: NPCConfig; Patch: NPCData }>();
  public NPCNameList: string[] = [];

  public readonly Transformation: NPCTransformation;
  public readonly Pregnancy: NPCPregnancy;

  // prettier-ignore
  public readonly type: Record<'loveInterestNpcs' | 'importantNPCs' | 'specialNPCs', string[]> = {
    loveInterestNpcs: [],
    importantNPCs   : [],
    specialNPCs     : []
  };

  public readonly customStats: Record<string, NPCStatConfig> = {};

  // prettier-ignore
  public readonly romanceConditions: { [key: string]: (() => boolean)[] } = {
    Robin       : [() => dol.variables.robinromance === 1],
    Whitney     : [() => dol.variables.whitneyromance === 1, () => dol.characters.npc.Whitney.state !== 'dungeon'],
    Kylar       : [() => dol.variables.kylarenglish >= 1, () => dol.characters.npc.Kylar.state !== 'prison'],
    Sydney      : [() => dol.variables.sydneyromance === 1],
    Eden        : [() => dol.variables.syndromeeden === 1],
    Avery       : [() => dol.variables.auriga_artefact, () => dol.characters.npc.Avery.state !== 'dismissed'],
    'Black Wolf': [() => dol.variables.syndromewolves === 1, () => hasSexStat('deviancy', 3)],
    'Great Hawk': [() => dol.variables.syndromebird === 1],
    Alex        : [() => dol.variables.farm_stage >= 7, () => dol.variables.alex_countdown === undefined],
    Gwylan      : [() => dol.variables.gwylanSeen?.includes('partners') || dol.variables.gwylanSeen?.includes('romance')]
  };

  public readonly NamedNPC: typeof NamedNPC = NamedNPC;
  public readonly Schedule: typeof NPCSchedules = NPCSchedules;
  public readonly Clothes: NPCClothes;
  public readonly Sidebar: typeof NPCSidebar = NPCSidebar;
  public readonly fluids: NPCFluids = Object.seal(new NPCFluids());

  public constructor(readonly core: MaplebirchCore) {
    this.Clothes = Object.seal(new NPCClothes(this));
    this.Transformation = Object.seal(new NPCTransformation(this));
    this.Pregnancy = Object.seal(new NPCPregnancy(this));
    this.core.services.addonPlugin.hook<NPCBootConfig>('npc', task => this.config(task));
    this.core.tool.onInit(() => this.NamedNPC.proxy(this));
    this.core.tool.onInit(() => this.Pregnancy.init());
    this.core.on(
      ':language',
      () => {
        if (!Array.isArray(dol.variables.NPCName)) return;
        for (const npc of dol.variables.NPCName) {
          if (typeof npc.setPronouns === 'function') npc.setPronouns();
          if (typeof npc.bodyPartdescription === 'function') npc.bodyPartdescription();
        }
      },
      'Named NPC Desc'
    );
  }

  public add(npcData: NPCData, config: NPCConfig = {}, translationsData?: TranslationInput) {
    return this.NamedNPC.add(this, npcData, config, translationsData);
  }

  public addSchedule(npcName: string, config: ScheduleConfig | ScheduleBuilder) {
    return this.Schedule.set(npcName, config);
  }

  public addStats(statsObject: Record<string, NPCStatConfig>) {
    if (!statsObject || typeof statsObject !== 'object') return;
    for (const statName in statsObject) {
      if (Object.prototype.hasOwnProperty.call(statsObject, statName)) {
        const statConfig = statsObject[statName];
        const clonedConfig = clone(statConfig);
        this.customStats[statName] = this.customStats[statName] ? merge(this.customStats[statName], clonedConfig) : clonedConfig;
      }
    }
  }

  public addClothes(...configs: OutfitSetConfig[]) {
    return this.Clothes.outfitSets.add(...configs);
  }

  public injectModNPCs() {
    this.NamedNPC.clear(this);
    this.NamedNPC.update(this);
    this.NamedNPC.setup(this);
    this.NamedNPC.convert(this);
    this.Clothes.outfitSets.recover();
    this.Pregnancy.inject();
  }

  public vanillaNPCConfig(npcConfig: Record<string, NPCConfig>) {
    if (!npcConfig || typeof npcConfig !== 'object') return {};
    const Config = clone(npcConfig);
    for (const [npcName, npcEntry] of this.data) {
      const modConfig = npcEntry.Config;
      if (modConfig && Object.keys(modConfig).length > 0) {
        const configClone = clone(modConfig);
        ['loveAlias', 'loveInterest', 'romance'].forEach(key => delete configClone[key]);
        for (const key of ['important', 'special'] as const) {
          if (typeof configClone[key] === 'function') configClone[key] = configClone[key]();
        }
        for (const stat of Object.values(configClone)) {
          if (stat && typeof stat === 'object' && 'name' in stat && typeof stat.name === 'string') stat.name = this.core.services.translator.auto(stat.name);
        }
        if (Config[npcName]) {
          Config[npcName] = merge(Config[npcName], configClone);
          this.log(`合并NPC配置: ${npcName}`, 'DEBUG');
        } else {
          Config[npcName] = configClone;
          this.log(`添加新NPC配置: ${npcName}`, 'DEBUG');
        }
      }
    }
    for (const [npcName, config] of Object.entries(Config)) {
      if (config.important && Array.isArray(dol.temporary.importantNpcOrder)) dol.temporary.importantNpcOrder.pushUnique(npcName);
      if (config.special && Array.isArray(dol.temporary.specialNPCs)) dol.temporary.specialNPCs.pushUnique(npcName);
    }
    return (dol.temporary.npcConfig = Config);
  }

  public applyStatDefaults(statDefaults: Record<string, NPCStatConfig>) {
    if (!statDefaults || typeof statDefaults !== 'object') return statDefaults || {};
    for (const statName in this.customStats) {
      if (Object.prototype.hasOwnProperty.call(this.customStats, statName)) {
        const customConfig = clone(this.customStats[statName]);
        for (const key of ['value', 'name', 'activeIcon', 'inactiveIcon', 'color', 'iconOrientation', 'requirements']) {
          if (typeof customConfig[key] === 'function') customConfig[key] = customConfig[key]();
        }
        if (Object.prototype.hasOwnProperty.call(customConfig, 'requirements')) {
          const overrides = dol.temporary.npcOverrides;
          overrides[statName] = { requirements: customConfig.requirements, ...overrides[statName] };
        }
        const position = customConfig.position;
        delete customConfig.position;
        if (statDefaults[statName]) {
          statDefaults[statName] = merge(statDefaults[statName], customConfig);
        } else {
          statDefaults[statName] = customConfig;
        }
        if (position !== false && !dol.temporary.importantNpcStats.includes(statName)) {
          let insertPosition: number;
          if (typeof position === 'number') {
            insertPosition = Math.clamp(position, 0, dol.temporary.importantNpcStats.length);
          } else if (position === 'first') {
            insertPosition = 0;
          } else if (position === 'last') {
            insertPosition = dol.temporary.importantNpcStats.length;
          } else {
            insertPosition = Math.max(0, dol.temporary.importantNpcStats.length - 1);
          }
          dol.temporary.importantNpcStats.splice(insertPosition, 0, statName);
        }
      }
    }
    return statDefaults;
  }

  public vanillaInit(npcName: string) {
    const npc = dol.variables.NPCName?.find((entry: NPCData) => entry.nam === npcName);
    if (!npc) {
      this.log(`初始化NPC自定义属性失败，未找到NPC: ${npcName}`, 'WARN');
      return;
    }
    this.NamedNPC.apply(this, npc);
    for (const [stat, config] of Object.entries(this.customStats)) if (!Number.isFinite(npc[stat])) npc[stat] = config.default ?? 0;
    void this.core.trigger(':npcInit', npcName);
  }

  public vanillaInject(npcName: string, npcno: number) {
    void this.core.trigger(':npcInject', npcName, npcno);
  }

  private async config({ modName, modZip, config }: BootTask<NPCBootConfig>): Promise<void> {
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
    for (const [name, options] of Object.entries(config.Pregnancy ?? {})) this.Pregnancy.add(name, options);
    if (config.Sidebar) await this.Sidebar.config(this, modName, modZip, config.Sidebar);
  }

  public preInit() {
    this.Sidebar.init(this);
    this.core.tool.wrap(
      'npcPregnancyUpdater',
      next => {
        if (Array.isArray(dol.variables.NPCNameList) && dol.variables.NPCNameList.some(name => !dol.characters.npc?.[name])) this.NamedNPC.proxy(this);
        return next();
      },
      'storyinit'
    );
  }

  public Init(): void {
    // 先准备默认套装，避免恢复旧存档时将 neutralDefault／hermDefault 误判为失效。
    this.Clothes.outfitSets.init();
    if (!['Start', 'Downgrade Waiting Room'].includes(this.core.host.sugarcube.passage?.title)) this.injectModNPCs();
    else this.Pregnancy.inject();
    this.Schedule.init(this);
    this.Clothes.wardrobe.init();
    setupNPCData(this);
    if (!Array.isArray(dol.setup.loveInterestNpc)) dol.setup.loveInterestNpc = [];
    const original = isPossibleLoveInterest;
    isPossibleLoveInterest = name => isPossible(this, name, original);
  }

  public loadInit() {
    this.injectModNPCs();
    setupNPCData(this);
  }

  public postInit() {
    this.NamedNPC.setup(this);
    setupNPCData(this);
  }
}

export default NPCManager;
