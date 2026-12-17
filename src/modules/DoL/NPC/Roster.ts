import dol, { type DoLSetup, type DoLVariables } from '../Host';
import { clone, fill, merge } from '../../../utils';
import type NPCManager from '../NPC';
import type { NPCBase } from '../NPC';
import { NamedNPC, type NPCData } from './NamedNPC';

export type NPCPregnancyRange = number | readonly [min: number, max: number];

export interface NPCPregnancyCycleConfig {
  days?: NPCPregnancyRange;
  dangerousDay?: number;
  fertileLeadDays?: NPCPregnancyRange;
  pills?: 'contraceptive' | 'fertility' | null;
  analEnabled?: boolean;
  avoidance?: number;
}

export interface NPCPregnancyState {
  enabled?: boolean;
  analEnabled?: boolean;
  cycleDaysTotal?: number;
  cycleDay?: number;
  cycleDangerousDay?: number;
  fertileLeadDays?: number;
  pills?: 'contraceptive' | 'fertility' | null;
  [key: string]: unknown;
}

export interface NPCPregnancyConfig {
  canBePregnant?: boolean;
  canImpregnatePlayer?: boolean;
  cycle?: NPCPregnancyCycleConfig;
}

export default class NPCRoster {
  private childrenEnabled = false;

  public constructor(private readonly manager: NPCManager) {}

  public hookMacros(): void {
    const { manager, copyTypeFields } = this;
    const appearance = manager.Sidebar.appearance;
    const persistentFields = ['birth', 'name_known', ...appearance.fields];
    const {
      trigger,
      tool: { macro }
    } = manager.core;
    macro.wrap(
      'initnpc',
      function (next) {
        const npc = dol.characters.npc[this.args[0]];
        const fresh = npc.init === 0;
        const result = next();
        if (fresh) {
          manager.social.fillStats(npc);
          void trigger(':npcInit', npc.nam);
          $(this.output).wiki('<<maplebirchNPCinit _nam>>');
        }
        return result;
      },
      ':storyinit'
    );
    macro.after(
      'npc',
      function () {
        const source = dol.characters.npc[this.args[0]];
        const target = dol.variables.NPCList[dol.variables.index];
        if (source.birth != null) target.birth = source.birth;
        copyTypeFields(source, target);
        void trigger(':npcInject', this.args[0], dol.variables.index);
        $(this.output).wiki('<<maplebirchNPCinject _nam _npcno>>');
      },
      ':storyinit'
    );
    macro.wrap(
      'saveNPC',
      function (next) {
        const [slot, key] = this.args;
        if (typeof key !== 'string' || !key) return next();
        const vars = dol.variables;
        const previous = vars.per_npc[key];
        const result = next();
        const saved = vars.per_npc[key];
        if (saved !== previous) {
          const npc = vars.NPCList[slot];
          saved.portraitSeed = npc.portraitSeed = appearance.seed(npc, slot);
          if (key.includes(':')) saved.per = npc.per = key;
        }
        return result;
      },
      ':storyinit'
    );
    macro.after(
      'updateNPC',
      function () {
        const npc: NPCBase = this.args[0];
        if (!npc.per?.includes(':')) return;
        const saved = dol.variables.per_npc[npc.per];
        for (const key of persistentFields) {
          if (npc[key] !== undefined) saved[key] = npc[key];
        }
      },
      ':storyinit'
    );
    macro.after(
      'clearNPC',
      function () {
        const key = this.args[0];
        if (!key) return;
        const id = 'per:' + key;
        const data = dol.variables.maplebirch;
        delete data.npc?.[id];
        if (data.relations) data.relations = data.relations.filter(link => link.from !== id && link.to !== id);
      },
      ':storyinit'
    );
    macro.after('npcNamed', () => this.populate(), ':storyinit');
    manager.core.on(
      ':language',
      () => {
        for (const npc of dol.variables.NPCName ?? []) {
          if (manager.vanilla.has(npc.nam)) continue;
          npc.setPronouns();
          npc.describeBody();
        }
      },
      'Named NPC Desc'
    );
  }

  public bindTypes(): void {
    const { manager } = this;
    const { scope } = manager.core.host.sugarcube;
    const store = scope.storeNPC;
    scope.storeNPC = (slot, name) => {
      const key = store(slot, name);
      if (key != null) this.copyTypeFields(dol.variables.NPCList[slot], dol.variables.storedNPCs![key].npc);
      return key;
    };
    for (const macro of ['generateNPC', 'generateBEAST']) {
      manager.core.tool.macro.after(
        macro,
        function () {
          const slot = Number(this.args[0]) - 1;
          const npc = dol.variables.NPCList[slot];
          if (!npc || (npc.type !== 'human' && manager.setType(npc))) return;
          for (const [type, config] of manager.types) {
            if (config.match?.(npc, slot)) {
              manager.setType(npc, type);
              return;
            }
          }
          if (npc.type === 'human') manager.setType(npc);
        },
        ':storyinit'
      );
    }
  }

  private readonly copyTypeFields = (source: NPCBase, target: NPCBase): void => {
    const data = source.type && this.manager.types.get(source.type)?.data;
    if (!data) return;
    for (const [key, value] of Object.entries(data)) {
      if (target[key] === undefined) target[key] = clone(source[key] === undefined ? value : source[key]);
    }
  };

  public extend({ baseNNPC, NPCNameList, namedNpcDefaults, NPCNameList_cn_name, pregnancy }: DoLSetup): void {
    const { vanilla, data, core } = this.manager;
    Object.assign(baseNNPC, this.manager.Sidebar.appearance.defaults);
    const cycles = new Map<string, NPCPregnancyCycleConfig>();
    const size = NPCNameList.length;
    for (const name of NPCNameList) vanilla.add(name);

    for (const [nam, { Data, Config }] of data) {
      if (!vanilla.has(nam)) {
        NPCNameList.push(nam);
        namedNpcDefaults.push({ nam, type: Data.type ?? 'human' });
      }
      const options = Config.pregnancy;
      if (!options) continue;
      if (options.canBePregnant !== false) pregnancy.canBePregnant.pushUnique(nam);
      if (options.canImpregnatePlayer) pregnancy.canImpregnatePlayer.pushUnique(nam);
      if (options.cycle) cycles.set(nam, options.cycle);
    }
    if (NPCNameList.length !== size) initCNPC();
    if (cycles.size) this.configureCycles(cycles);

    const names =
      NPCNameList_cn_name ??
      'Avery,艾弗里|Bailey,贝利|Briar,布莱尔|Charlie,查里|Darryl,达里尔|Doren,多伦|Eden,伊甸|Gwylan,格威岚|Harper,哈珀|Jordan,约旦|Kylar,凯拉尔|Landry,兰德里|Leighton,礼顿|Mason,梅森|Morgan,摩根|River,瑞沃|Robin,罗宾|Sam,萨姆|Sirris,西里斯|Whitney,惠特尼|Winter,温特|Black Wolf,黑狼|Niki,尼奇|Quinn,奎恩|Remy,雷米|Alex,艾利克斯|Great Hawk,巨鹰|Wren,伦恩|Sydney,悉尼|Ivory Wraith,象牙怨灵|Zephyr,泽菲尔|Night Monster,夜魔|Nona,诺娜|Lake couple,湖边情侣|the witch,巫女|Taylor,泰勒|Casey,凯西|Sterling,斯特林|Cass,卡斯';
    for (const pair of names.split('|')) {
      const [EN, CN] = pair.split(',').map(name => name.trim());
      if (EN && CN) core.services.translator.set(EN, { EN, CN });
    }
  }

  private populate(saved?: Map<string, NPCData>): void {
    for (const [name, { Data }] of this.manager.data) {
      const npc = saved ? saved.get(name) : dol.characters.npc[name];
      if (this.manager.vanilla.has(name)) {
        if (!npc) continue;
        const { birth } = npc;
        merge(npc, clone(Data));
        if (saved && birth !== undefined) npc.birth = birth;
      } else if (saved && npc) {
        fill(npc, Data);
      } else {
        const fields = clone(Data);
        this.manager.setType(fields);
        const pregnancy = npc?.pregnancy;
        const created = Object.assign(npc ?? clone(dol.setup.baseNNPC), new NamedNPC(fields), fields);
        if (pregnancy && !Data.pregnancy) created.pregnancy = pregnancy;
        saved?.set(name, created);
      }
    }
  }

  public restore(vars: DoLVariables): void {
    const { NPCNameList } = dol.setup;
    const saved = new Map<string, NPCData>();
    for (const npc of vars.NPCName ?? []) if (npc?.nam && !saved.has(npc.nam)) saved.set(npc.nam, npc);
    this.populate(saved);
    const names: string[] = [];
    const missing: string[] = [];
    for (const name of NPCNameList) (saved.has(name) ? names : missing).push(name);
    if (missing.length) dol.setup.NPCNameList = [...names, ...missing];
    vars.NPCNameList = names;
    vars.NPCName = names.map(name => saved.get(name)!);
  }

  public addChildType(id: string, base: string): void {
    const { scope } = this.manager.core.host.sugarcube;
    const { childBaseSpecies, playerSpeciesPregnancyEnabled, offspringSpecies, createPregnancy, randomCarrierTypes } = scope;
    dol.setup.pregnancy.typesEnabled.pushUnique(id);
    if (randomCarrierTypes.includes(base)) randomCarrierTypes.pushUnique(id);
    if (this.childrenEnabled) return;
    this.childrenEnabled = true;
    const child = (type: string) => this.manager.types.get(type)?.child;
    const model = (type: string) => child(type)?.base ?? type;
    scope.childBaseSpecies = type => childBaseSpecies(model(type));
    scope.playerSpeciesPregnancyEnabled = type => playerSpeciesPregnancyEnabled(model(type));
    scope.offspringSpecies = (donor, carrier) => {
      const result = offspringSpecies(model(donor), model(carrier));
      if (child(donor)?.base === result) return donor;
      if (child(carrier)?.base === result) return carrier;
      return result;
    };
    scope.createPregnancy = (carrier, carrierType, donor, donorType, possible, ...args) => {
      const base = model(donorType);
      const config = child(donorType) ?? child(carrierType);
      const donors = possible?.map(item => ({ ...item, species: model(item.species) }));
      const record = createPregnancy(carrier, model(carrierType), donor, base, donors, ...args);
      if (config?.base === base && config.data) {
        for (const entry of getChildrenOf(record)) fill(entry, config.data);
      }
      return record;
    };
  }

  private configureCycles(cycles: Map<string, NPCPregnancyCycleConfig>): void {
    this.manager.core.tool.macro.wrap(
      'npcPregnancyUpdater',
      next => {
        const fresh = new Set<string>();
        const zero = new Set<string>();
        for (const name of cycles.keys()) {
          const npc = dol.characters.npc[name];
          if (npc?.pregnancy?.enabled === undefined) fresh.add(name);
          if (npc?.pregnancyAvoidance === 0) zero.add(name);
        }
        const result = next();
        for (const [name, config] of cycles) {
          const npc = dol.characters.npc[name];
          if (!npc) continue;
          if (fresh.has(name) && npc.pregnancy?.enabled) NPCRoster.applyCycle(npc, config);
          if (zero.has(name)) npc.pregnancyAvoidance = 0;
        }
        return result;
      },
      ':storyinit'
    );
  }

  private static applyCycle(npc: NPCData, config: NPCPregnancyCycleConfig): void {
    const state = npc.pregnancy!;
    if (config.days !== undefined) {
      state.cycleDaysTotal = this.range(config.days);
      state.cycleDay = random(1, state.cycleDaysTotal);
    }
    if (config.dangerousDay !== undefined) state.cycleDangerousDay = config.dangerousDay;
    if (config.fertileLeadDays !== undefined) state.fertileLeadDays = this.range(config.fertileLeadDays);
    if (config.pills !== undefined) state.pills = config.pills;
    if (config.analEnabled !== undefined) state.analEnabled = config.analEnabled;
    if (config.avoidance !== undefined) npc.pregnancyAvoidance = config.avoidance;
  }

  private static range(value: NPCPregnancyRange): number {
    return typeof value === 'number' ? value : random(value[0], value[1]);
  }
}
