import maplebirch, { type MaplebirchCore } from '../../core';
import type { ScopedLog } from '../../infra/Diagnostics';
import { clone, cover, fill } from '../../utils';
import Diagnostics from '../../infra/Diagnostics';
import dol, { type DoLVariables } from './Host';
import Foodstuff from './ToolCollection/Patches/Foodstuff';
import Antiques from './ToolCollection/Patches/Antiques';

const variableSources = ['gameStartOnly', 'variablesStart2', 'backComp'] as const;
export type VariableSource = (typeof variableSources)[number];

type OptionsData = Record<string, any>;

class Options {
  public define(...args: any[]) {
    const defaults = args.pop();
    if (defaults == null) return;
    const options: OptionsData = (maplebirch.host.sugarcube.runtime && dol.variables.options?.maplebirch) ?? {};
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
  public static readonly OPTIONS_STORAGE_KEY = 'maplebirchFrameworkOptions';
  private static readonly moduleOptions: OptionsData = Object.create(null);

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
    const { isPlainObject } = maplebirch.lodash;
    if (isPlainObject(value) && isPlainObject(current)) {
      fill(current, value);
      return;
    }
    this.moduleOptions[key] = clone(value);
  }

  // prettier-ignore
  public static get options(): OptionsData {
    const gradients = this.hairgradients();
    return cover({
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
        fluid_minutes: 60,
        mask         : 30,
        rotation     : 0,
        pet          : { enabled: false, mask: 25, rotation: 0, scale: 1 },
        nnpc         : false,
        display      : {}
      },
      relationcount: 4,
      petLocked: false
    }, this.moduleOptions);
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

      const saved = action === 'reset' ? null : JSON.parse(localStorage.getItem(Variables.OPTIONS_STORAGE_KEY) ?? 'null');
      if (action !== 'reset' && !this.core.lodash.isPlainObject(saved)) return null;
      if (action === 'load') return saved;
      const options = (dol.variables.options ??= {});
      options.maplebirch = saved ? fill(saved, Variables.options) : clone(Variables.options);
      void this.core.trigger(':options', action);
      return saved;
    } catch (error) {
      this.log(`框架设置存储处理失败: ${Diagnostics.message(error)}`, 'WARN');
      return null;
    }
  }

  public check() {
    const options = (dol.variables.options ??= {});
    const current = this.core.lodash.isPlainObject(options.maplebirch) ? options.maplebirch : this.optionsStorage('load');
    options.maplebirch = fill(current ?? {}, Variables.options);
  }

  public clear(): void {
    const state = this.core.host.sugarcube.runtime?.State;
    if (!state) return;
    // SugarCube 导出使用段落历史，当前 V 是单独的活动副本。
    for (const { variables } of [state.active, ...state.history]) {
      const vars = variables as DoLVariables;
      if (!vars.maplebirch && !vars.options?.maplebirch) continue;
      this.core.npc.clear(vars);
      this.core.char.clear(vars);
      Foodstuff.clear(vars);
      Antiques.clear(vars);
      delete variables.maplebirch;
      delete vars.options?.maplebirch;
    }
  }

  private state(source: VariableSource): void {
    if (source !== 'variablesStart2') this.check();
    const { tool, SugarCube } = this.core;
    dol.variables.maplebirch ??= {};
    tool.patch.apply('state');
    void this.core.trigger(':variable', source);
    const widgets = tool.zone.play('State');
    if (widgets) new SugarCube.Wikifier(null, widgets);
  }
}

export default Variables;
