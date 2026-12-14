// ./src/modules/Variables.ts

import maplebirch, { type MaplebirchCore } from '../core';
import type { ScopedLog } from '../infra/Diagnostics';
import { clone, fill } from '../utils';
import Diagnostics from '../infra/Diagnostics';
import dol from '../host/DoL';

const variableSources = ['gameStartOnly', 'variablesStart2', 'backComp'] as const;
export type VariableSource = (typeof variableSources)[number];

type OptionsData = Record<string, any>;

class Options {
  public define(...args: any[]) {
    const options = ((dol.variables.options ??= {}).maplebirch ??= {}) as OptionsData;
    const defaults = args.pop();
    if (defaults == null) return;
    const single = typeof defaults !== 'object';
    const keys = args.length ? args : Object.keys(defaults);
    for (const key of keys) {
      const value = !single && key in defaults ? defaults[key] : defaults;
      Variables.add(key, value);
      fill(options, { [key]: value });
      if (single) return options[key];
    }
    return options;
  }
}

interface HairStyleData {
  all?: { colors: [string, ...unknown[]][] };
}

interface HairGradientsReturn {
  fringe: Record<string, string[]>;
  sides: Record<string, string[]>;
}

class Variables {
  private static readonly OPTIONS_STORAGE_KEY = 'maplebirchFrameworkOptions';
  private static readonly moduleOptions: OptionsData = {};

  public static hairgradients(): HairGradientsReturn {
    const data: HairGradientsReturn = { fringe: {}, sides: {} };
    const hg = dol.setup.colours?.hairgradients_prototypes;
    if (!hg) return data;
    for (const section of ['fringe', 'sides'] as const) {
      for (const [style, hairstyles] of Object.entries(hg[section] || {})) {
        const colors = (hairstyles as HairStyleData).all?.colors;
        if (colors) data[section][style] = colors.map(color => color[0]);
      }
    }
    return data;
  }

  public static add(key: string, value: any): void {
    const current = this.moduleOptions[key];
    if (maplebirch.host.modLoader.lodash.isPlainObject(value) && maplebirch.host.modLoader.lodash.isPlainObject(current)) {
      fill(current, value);
      return;
    }
    this.moduleOptions[key] = clone(value);
  }

  // prettier-ignore
  public static get options(): OptionsData {
    const gradients = this.hairgradients();
    return {
      character: {
        mask     : 0,
        rotation : 0,
        pet      : { enabled: false, mask: 25, rotation: 0, scale: 1 },
        charArt  : { type: 'fringe' as const, select: 'low-ombre', value: gradients },
        closeUp  : { type: 'fringe' as const, select: 'low-ombre', value: clone(gradients) },
      },
      npcsidebar: {
        show         : false,
        model        : false,
        second_model : false,
        primary_npc  : '',
        secondary_npc: '',
        position     : 'back' as const,
        dxfn         : -48,
        dyfn         : -8,
        previous_dx  : -36,
        previous_dy  : -8,
        skin_type    : 'light',
        fluid_minutes: 60,
        facestyle    : 'default',
        facevariant  : 'default',
        freckles     : false,
        ears         : 'back',
        mask         : 30,
        rotation     : 0,
        pet          : { enabled: false, mask: 25, rotation: 0, scale: 1 },
        nnpc         : false,
        display      : {}
      },
      relationcount: 4,
      petLocked: false,

      ...this.moduleOptions
    };
  }

  public readonly log!: ScopedLog;
  public readonly options = new Options();

  constructor(readonly core: MaplebirchCore) {
    const { macro } = core.tool;
    for (const source of variableSources) macro.after(source, () => this.state(source), 'storyinit');
  }

  public readonly hairgradients = Variables.hairgradients;

  public optionsStorage(action: 'save' | 'restore' | 'reset' | 'load'): any | null {
    try {
      if (action === 'save') {
        localStorage.setItem(Variables.OPTIONS_STORAGE_KEY, JSON.stringify(dol.variables.options?.maplebirch ?? {}));
        return null;
      }

      if (action === 'reset') {
        localStorage.removeItem(Variables.OPTIONS_STORAGE_KEY);
        dol.variables.options ??= {};
        dol.variables.options.maplebirch = clone(Variables.options);
        void this.core.trigger(':options', action);
        return null;
      }

      const raw = localStorage.getItem(Variables.OPTIONS_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      const saved = this.core.host.modLoader.lodash.isPlainObject(parsed) ? parsed : null;

      if (action === 'restore' && saved) {
        dol.variables.options ??= {};
        dol.variables.options.maplebirch = saved;
        this.check();
        void this.core.trigger(':options', action);
      }

      return saved;
    } catch (error) {
      this.log(`框架设置存储处理失败: ${Diagnostics.message(error)}`, 'WARN');
      return null;
    }
  }

  public check() {
    dol.variables.options ??= {};
    const current = this.core.host.modLoader.lodash.isPlainObject(dol.variables.options.maplebirch) ? dol.variables.options.maplebirch : this.optionsStorage('load');
    dol.variables.options.maplebirch = fill(current ?? {}, Variables.options);
  }

  private state(source: VariableSource): void {
    // Start2 沿用开局页的 $options。
    if (source !== 'variablesStart2') this.check();
    const { tool, SugarCube } = this.core;
    dol.variables.maplebirch ??= {};
    tool.patch.apply('state');
    void this.core.trigger(':variable', source);
    new SugarCube.Wikifier(null, tool.zone.play('State'));
  }
}

export default Variables;
