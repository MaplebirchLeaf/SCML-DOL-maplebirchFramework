import Diagnostics from '../../../infra/Diagnostics';
import Hooks from '../../../infra/Hooks';
import maplebirch from '../../../core';
import type { ScopedLog } from '../../../infra/Diagnostics';
import type { Translation } from '../../../services/Translator';
import type Character from '../Character';
import { AnimalMacros, AnimalTransforms, type NativeHistoryEntry, SuppressConditions, BuildUpdaters, type DecayCondition, type SuppressCondition, type BuildUpdater } from './Transformation/Config';
import dol, { type DoLVariables } from '../Host';

interface Part {
  name: string;
  tfRequired: number;
  default?: string;
  label?: string | (() => string);
  [key: string]: any;
}

interface TransformData {
  level: number;
  build: number;
}

type TransformHook = (options: any, model?: CanvasModel) => void;
type TransformMessage = Record<string, { up: string[]; down: string[] }>;
type TranslationInput = Record<string, Translation> | Map<string, Translation>;

interface TransformationHooks {
  pre?: TransformHook;
  post?: TransformHook;
  layers?: CanvasLayerMap | (() => CanvasLayerMap);
}

interface ChimeraOption {
  name: string;
  part: string;
  sources: readonly string[];
  label: string | (() => string);
}

interface EntryOptions extends TransformationHooks {
  build?: number;
  level?: number;
  update?: number[];
  icon?: string;
  message?: TransformMessage;
  decay?: boolean;
  decayConditions?: DecayCondition[];
  suppress?: boolean;
  suppressConditions?: SuppressCondition[];
  combat?: TransformationHooks;
  chimeras?: ChimeraOption[];
  translations?: TranslationInput;
}

interface TransformationOption extends EntryOptions {
  parts: Part[];
  traits?: Part[];
}

interface NativeTransformation {
  name?: string;
  parts?: Part[];
  traits?: Part[];
  [key: string]: any;
}

class Entry {
  public type: string;
  public parts: Part[];
  public traits?: Part[];
  public build: number;
  public level: number;
  public update?: number[];
  private readonly iconSource?: string;
  public message?: TransformMessage;

  public get icon(): string {
    const icon = this.iconSource;
    return icon?.startsWith('<') ? icon : icon ? `<<iconUi '${icon}'>>` : '';
  }

  public constructor(type: string, parts: Part[], traits?: Part[], options?: EntryOptions) {
    this.type = type;
    this.parts = parts;
    this.traits = traits;
    this.build = options?.build ?? 100;
    this.level = options?.level ?? 6;
    this.update = options?.update;
    this.iconSource = options?.icon;
    this.message = options?.message;
  }
}

class Transformation {
  private get log(): ScopedLog {
    return this.manager.log;
  }
  private config: Map<string, Entry> = new Map();
  private readonly native = new Set<string>();
  private readonly chimeraConfig = new Map<string, ChimeraOption>();
  public readonly decayConditions: Record<string, DecayCondition[]> = {};
  public readonly suppressConditions: Record<string, SuppressCondition[]> = { ...SuppressConditions };
  public readonly buildUpdaters: Record<string, BuildUpdater> = { ...BuildUpdaters };
  public readonly animalTransforms = [...AnimalTransforms];
  public readonly animalMacros = { ...AnimalMacros };
  public readonly historyTransforms: NativeHistoryEntry[] = [];
  public readonly coexistConditions: Array<() => boolean> = [];
  public readonly protectConditions: Array<() => boolean> = [() => dol.variables.worn.neck.name === 'familiar collar' && dol.variables.worn.neck.cursed === 1];
  public readonly hooks = {
    change: new Hooks<[context: { readonly name: string; change: number }], void>(),
    update: new Hooks<[stage: 'before' | 'alter' | 'after', transformation: Transformation], void>(),
    divine: new Hooks<[context: { widget?: [string, number] }], void>(),
    setup: new Hooks<[context: { transformations: NativeTransformation[] }], void>(),
    clear: new Hooks<[valid: { names: Set<string>; traits: Set<string> }], void>()
  };

  public gain?: (change: number) => number;
  private decaying = false;

  public constructor(private manager: Character) {
    const { macro } = manager.core.tool;
    const applyChange = this.change.bind(this);
    macro.wrap(
      'transform',
      function (next) {
        const { transformation: tf } = manager;
        const [name, change] = this.args;
        if (tf.decaying && change < 0 && (tf.protected || tf.decayConditions[name])) return;
        const context = { name, change };
        tf.hooks.change.execute(context);
        if (!context.change) return;
        if (tf.config.has(name) || (context.change > 0 && tf.suppressConditions[name] && (tf.protected || tf.customAnimals))) {
          applyChange(name, tf.gain?.(context.change) ?? context.change);
          return;
        }
        if (change === context.change) return next();
        this.args[1] = context.change;
        try {
          return next();
        } finally {
          this.args[1] = change;
        }
      },
      'storyinit'
    );
    macro.after(
      'mirrorTransformation',
      function () {
        if (!manager.transformation.config.size) return;
        const grid = $(this.output).find('.settingsGrid');
        const menu = $('<div>').wiki('<<maplebirchTransformationMirror>>');
        const forms = menu.children('.settingsToggleItem');
        const extra = menu.children('.chimera');
        if (extra.length) {
          const native = grid.find('.chimera').first();
          if (native.length) native.removeClass('hide').append(extra.children('.tf-part-item'));
          else forms.first().append(extra);
        }
        const layers = grid.children('.no-numberify').first();
        if (layers.length) layers.before(forms);
        else grid.append(forms);
        if (manager.core.SugarCube.Engine.isRendering()) grid.on('change', 'select.macro-listbox', () => $.wiki('<<updatesidebarimg true>>'));
      },
      'storyinit'
    );
    for (const [name] of Object.values(this.animalMacros)) {
      macro.after(
        name,
        function () {
          if (this.args[0] !== 99) return;
          const tf = manager.transformation;
          if (!tf.customAnimals) return;
          dol.variables.physicalTransform = Number(dol.setup.transformations.some((form: NativeTransformation) => form.type === 'physicalTransform' && form.level > 0));
          tf.traits();
        },
        'storyinit'
      );
    }
    macro.wrap(
      'revealTransformations',
      next => {
        if (!this.spareWings) return next();
        const result = next();
        const { tfPartsHidden, transformationParts } = dol.variables;
        for (const name of Object.keys(tfPartsHidden)) {
          if (tfPartsHidden[name].wings === 'hideLater') tfPartsHidden[name].wings = transformationParts[name].wings = 'hidden';
        }
        dol.temporary.unhidden = Object.keys(tfPartsHidden).some(name => Object.values(tfPartsHidden[name]).includes('hideLater'));
        return result;
      },
      'storyinit'
    );
    macro.wrap('transformationStateUpdate', next => this.daily(next), 'storyinit');
    macro.wrap('transformationAlteration', next => this.alter(next), 'storyinit');
    manager.core.tool.defineS('transform-hint', (name: string, colour: string) => {
      if (dol.variables.settings?.blindStatsEnabled) return;
      const fragment = document.createDocumentFragment();
      const label = document.createElement('span');
      label.className = colour;
      label.textContent = manager.core.t(name);
      fragment.append(' | ', label);
      return fragment;
    });
  }

  private get protected(): boolean {
    return this.coexist || this.protectConditions.some(condition => condition());
  }

  private get customAnimals(): boolean {
    for (const entry of this.config.values()) if (entry.type === 'physical') return true;
    return false;
  }

  public get coexist(): boolean {
    return this.coexistConditions.some(condition => condition());
  }

  public wikifier(widget: string, ...args: any[]): any {
    return this.manager.core.SugarCube.Wikifier.wikifyEval(`<<${widget}${args.length ? ` ${args.join(' ')}` : ''}>>`);
  }

  public add(name: string, type: string, options: TransformationOption): this {
    const entry = new Entry(type, options.parts, options.traits, options);
    this.config.set(name, entry);

    if (type === 'physical' && options.decay !== false && !this.decayConditions[name])
      this.decayConditions[name] = options.decayConditions ?? [() => dol.variables.maplebirch?.transformation?.[name]?.build >= 1];
    if (type === 'physical' && options.suppress !== false && !this.suppressConditions[name])
      this.suppressConditions[name] = options.suppressConditions ?? [(sourceName: string) => sourceName !== name];

    for (const [model, hooks] of [
      ['main', options],
      ['combatMainPc', options.combat]
    ] as const) {
      if (!hooks) continue;
      if (hooks.pre) this.manager.use('pre', hooks.pre, model);
      if (hooks.post) this.manager.use('post', hooks.post, model);
      const layers = hooks.layers;
      if (typeof layers === 'function') this.manager.core.tool.onInit(() => this.manager.use(layers(), model, { pet: model === 'main' }));
      else if (layers) this.manager.use(layers, model, { pet: model === 'main' });
    }
    for (const chimera of options.chimeras ?? []) this.chimeraConfig.set(`${chimera.name}_${chimera.part}`, chimera);

    if (options.translations) {
      const translations = options.translations instanceof Map ? options.translations.entries() : Object.entries(options.translations);
      for (const [key, value] of translations) {
        try {
          this.manager.core.services.translator.set(key, value);
        } catch (error) {
          this.log(`设置翻译键失败: ${key} - ${Diagnostics.message(error)}`, 'ERROR');
        }
      }
    }

    return this;
  }

  public get chimeras() {
    return [...this.chimeraConfig.values()].map(chimera => ({ ...chimera, label: typeof chimera.label === 'function' ? chimera.label() : chimera.label }));
  }

  public get chimeraDefaults(): Record<string, Record<string, boolean>> {
    const defaults: Record<string, Record<string, boolean>> = {};
    for (const { name, part } of this.chimeraConfig.values()) (defaults[name] ??= {})[part] = true;
    return defaults;
  }

  public get chimeraOptions(): Record<string, boolean> {
    return Object.fromEntries(
      [...this.chimeraConfig].map(([key, { sources, part }]) => [
        key,
        sources.every(source => {
          const value = dol.variables.transformationParts?.[source]?.[part];
          return typeof value === 'string' && value !== 'disabled' && value !== 'hidden';
        })
      ])
    );
  }

  public inject(): void {
    if (!this.native.size) for (const tf of dol.setup.transformations) this.native.add(tf.name === 'fallenangel' ? 'fallenAngel' : tf.name);
    const transformations: NativeTransformation[] = dol.setup.transformations.filter((tf: NativeTransformation) => !tf.name || !this.config.has(tf.name === 'fallenangel' ? 'fallenAngel' : tf.name));
    for (const [name, entry] of this.config) {
      if (!entry?.type) continue;
      transformations.push({
        name,
        get level() {
          return dol.variables.maplebirch?.transformation?.[name]?.level ?? 0;
        },
        get build() {
          return dol.variables.maplebirch?.transformation?.[name]?.build ?? 0;
        },
        type: `${entry.type}Transform`,
        parts: entry.parts || [],
        traits: entry.traits || []
      });
    }

    const context = { transformations };
    this.hooks.setup.execute(context);
    dol.setup.transformations = context.transformations;
    this.state();
  }

  public state(): void {
    const state = ((dol.variables.maplebirch ??= {}).transformation ??= {});
    for (const [name, entry] of this.config) {
      const { level } = (state[name] ??= { level: 0, build: 0 });
      if (entry.parts?.length) {
        dol.variables.transformationParts[name] ??= {};
        for (const part of entry.parts) {
          if (part?.name && !(part.name in dol.variables.transformationParts[name]))
            dol.variables.transformationParts[name][part.name] = level >= part.tfRequired ? part.default || 'default' : 'disabled';
        }
      }
      if (entry.traits?.length) {
        dol.variables.transformationParts.traits ??= {};
        for (const trait of entry.traits) {
          if (trait?.name && !(trait.name in dol.variables.transformationParts.traits))
            dol.variables.transformationParts.traits[trait.name] = level >= trait.tfRequired ? trait.default || 'default' : 'disabled';
        }
      }
    }
    for (const [name, parts] of Object.entries(this.chimeraDefaults)) {
      const chimera = (dol.variables.chimera ??= {});
      chimera[name] = { ...parts, ...chimera[name] };
    }
    this.clean();
  }

  public clear(vars: DoLVariables): void {
    const parts = vars.transformationParts;
    if (!parts || !this.config.size) return;
    const shared = new Set<string>();
    for (const tf of dol.setup.transformations) {
      if (this.native.has(tf.name) || !this.config.has(tf.name)) for (const trait of tf.traits ?? []) shared.add(trait.name);
    }
    for (const [name, entry] of this.config) {
      if (this.native.has(name)) continue;
      delete parts[name];
      for (const trait of entry.traits ?? []) if (!shared.has(trait.name)) delete parts.traits?.[trait.name];
    }
  }

  private clean(): void {
    const state = dol.variables.maplebirch?.transformation;
    if (!state) return;
    const valid = { names: new Set(this.config.keys()), traits: new Set<string>() };
    if (Array.isArray(dol.setup.transformations)) for (const tf of dol.setup.transformations) if (tf?.name) valid.names.add(tf.name === 'fallenangel' ? 'fallenAngel' : tf.name);
    this.hooks.clear.execute(valid);
    for (const name of Object.keys(state)) if (!valid.names.has(name)) delete state[name];
  }

  private change(name: string, change: number): void {
    const updater = this.buildUpdaters[name];
    if (updater) updater(change);
    else {
      const config = this.config.get(name);
      const data = dol.variables.maplebirch?.transformation?.[name];
      if (config && data) data.build = Math.clamp(data.build + change, 0, config.build);
    }
    if (change <= 0 || !this.suppressConditions[name] || this.protected) return;
    for (const [target, conditions] of Object.entries(this.suppressConditions)) {
      if (target !== name && conditions.every(condition => condition(name))) this.wikifier('transform', JSON.stringify(target), -change);
    }
  }

  public updateTransform(name: string): void {
    const entry = this.config.get(name);
    if (!entry) return;

    const data = dol.variables.maplebirch?.transformation?.[name];
    if (!data) return;
    const build = data.build ?? 0;
    const level = data.level ?? 0;
    const maxLevel = entry.level ?? 6;
    if (!Array.isArray(entry.update)) return;
    const thresholds = entry.update;
    if (level < maxLevel && build >= thresholds[level]) {
      data.level = level + 1;
      this._updateParts(name, level, level + 1);
      if (dol.variables.timeMessages && !dol.variables.timeMessages.includes(`${name}Up${level + 1}`)) dol.variables.timeMessages.push(`${name}Up${level + 1}`);
    } else if (level > 0 && build < thresholds[level - 1]) {
      data.level = level - 1;
      this._updateParts(name, level, level - 1);
      if (dol.variables.timeMessages && !dol.variables.timeMessages.includes(`${name}Down${level}`)) dol.variables.timeMessages.push(`${name}Down${level}`);
    }
  }

  public _updateParts(name: string, oldLevel: number, newLevel: number): void {
    const entry = this.config.get(name);
    if (!entry?.parts) return;

    dol.variables.transformationParts[name] ??= {};

    for (const part of entry.parts) {
      if (!part.name || part.tfRequired === undefined) continue;
      if (newLevel >= part.tfRequired && oldLevel < part.tfRequired) {
        dol.variables.transformationParts[name][part.name] = part.default || 'default';
      } else if (newLevel < part.tfRequired && oldLevel >= part.tfRequired) {
        dol.variables.transformationParts[name][part.name] = 'disabled';
      }
    }

    if (!entry.traits) return;
    dol.variables.transformationParts.traits ??= {};
    for (const trait of entry.traits) {
      if (!trait.name || trait.tfRequired === undefined) continue;
      if (newLevel >= trait.tfRequired && oldLevel < trait.tfRequired) {
        dol.variables.transformationParts.traits[trait.name] = trait.default || 'default';
      } else if (newLevel < trait.tfRequired && oldLevel >= trait.tfRequired) {
        dol.variables.transformationParts.traits[trait.name] = 'disabled';
      }
    }

    this.traits();
  }

  private traits(): void {
    const managed = new Set([...this.config.values()].flatMap(entry => entry.traits?.map(trait => trait.name) ?? []));
    const shared = new Map<string, { owners: number; enabled: boolean; value: string }>();
    for (const transform of dol.setup.transformations ?? []) {
      for (const trait of transform.traits ?? []) {
        if (!managed.has(trait.name)) continue;
        const state = shared.get(trait.name) ?? { owners: 0, enabled: false, value: 'default' };
        state.owners++;
        if (transform.level >= trait.tfRequired) {
          state.enabled = true;
          state.value = trait.default ?? 'default';
        }
        shared.set(trait.name, state);
      }
    }
    const parts = dol.variables.transformationParts?.traits;
    if (!parts) return;
    for (const [name, state] of shared) {
      if (state.owners < 2) continue;
      if (!state.enabled) parts[name] = 'disabled';
      else if (parts[name] !== 'hidden') parts[name] = state.value;
    }
  }

  private alter(next: () => unknown) {
    const daily = this.decaying;
    this.decaying = false;
    if (daily) {
      if (!this.protected) {
        for (const [name, conditions] of Object.entries(this.decayConditions)) {
          if (conditions.every(condition => condition())) this.wikifier('transform', JSON.stringify(name), -1);
        }
      }
      this.hooks.update.execute('alter', this);
    }
    if (this.customAnimals || this.coexist || this.hooks.divine.entries.size) this.select();
    else next();
    for (const [name, entry] of this.config) if (entry.type !== 'physical') this.updateTransform(name);
    if (this.config.size) this.traits();
    if (daily) {
      this.hooks.update.execute('after', this);
      const spare = this.spareWings;
      if (spare !== undefined) dol.temporary.excludeWings = spare;
    }
  }

  private get spareWings(): boolean | undefined {
    const parts: Record<string, { wings?: string }> = dol.variables.transformationParts;
    for (const name of this.config.keys()) {
      const wings = parts[name]?.wings;
      if (!wings || wings === 'disabled') continue;
      const pairs = Object.values(parts).filter(part => part.wings && part.wings !== 'disabled');
      return pairs.length > 1 && pairs.some(part => part.wings !== 'hidden');
    }
  }

  private select(): void {
    if (dol.variables.settings.transformDivineEnabled) {
      const context: { widget?: [string, number] } = {};
      if ((dol.variables.demonbuild >= 5 && dol.variables.specialTransform !== 1) || (dol.variables.demon >= 1 && dol.variables.specialTransform === 1)) {
        context.widget = ['demonTransform', dol.variables.demon];
      } else if ((dol.variables.angelbuild >= 5 && dol.variables.specialTransform !== 1) || (dol.variables.angel >= 1 && dol.variables.specialTransform === 1)) {
        context.widget = ['angelTransform', dol.variables.angel];
      } else if (dol.variables.fallenangel >= 2) {
        context.widget = ['fallenButNotOut', dol.variables.fallenangel];
      }
      this.hooks.divine.execute(context);
      if (context.widget) this.wikifier(...context.widget);
    }

    const transforms = [...this.animalTransforms];
    for (const [name, entry] of this.config) {
      if (entry.type !== 'physical') continue;
      transforms.push({
        name,
        level: () => dol.variables.maplebirch?.transformation?.[name]?.level ?? 0,
        build: () => dol.variables.maplebirch?.transformation?.[name]?.build ?? 0
      });
    }

    dol.variables.physicalTransform = Number(transforms.some(transform => transform.level() > 0));
    try {
      if (dol.variables.settings.transformAnimalEnabled) {
        const candidates = transforms
          .map(transform => ({ name: transform.name, level: transform.level(), build: transform.build() }))
          .filter(transform => Number.isFinite(transform.level) && Number.isFinite(transform.build));
        const coexist = this.coexist;
        let active = candidates;
        if (!coexist) {
          const maxLevel = Math.max(...candidates.map(transform => transform.level));
          const maxBuild = Math.max(...candidates.map(transform => transform.build));
          const highest = maxLevel > 0 ? candidates.filter(transform => transform.level === maxLevel) : candidates.filter(transform => transform.build >= 5 && transform.build === maxBuild);
          active = maxLevel > 0 || highest.length === 1 ? highest.slice(0, 1) : [];
        }

        for (const transform of active) {
          if (coexist) dol.variables.physicalTransform = transform.level > 0 ? 1 : 0;
          const native = this.animalMacros[transform.name];
          if (native) {
            const [macro, level] = native;
            this.wikifier(macro, level());
          } else {
            this.updateTransform(transform.name);
          }
        }
      }
    } finally {
      dol.variables.physicalTransform = Number(transforms.some(transform => transform.level() > 0));
    }
  }

  private daily(next: () => unknown) {
    this.hooks.update.execute('before', this);
    this.decaying = true;
    try {
      next();
    } finally {
      this.decaying = false;
    }
    const vars = dol.variables;
    for (const tf of this.historyTransforms) if (tf.level() >= tf.max) vars.transformationHistory.pushUnique(tf.name);
    let physical = false;
    for (const [name, entry] of this.config) {
      const level = vars.maplebirch?.transformation?.[name]?.level ?? 0;
      if (level >= entry.level) vars.transformationHistory.pushUnique(name);
      if (entry.type === 'physical' && level > 0) physical = true;
    }
    if (!physical || vars.physicalTransform === 1) return;
    vars.physicalTransform = 1;
    if (vars.specialTransform === 1 || (vars.hypnosis_traits?.peace && vars.settings.hypnosisEnabled)) return;
    for (const name of this.config.keys()) {
      const parts = vars.transformationParts[name];
      for (const [part, value] of Object.entries(parts ?? {})) {
        if (value !== 'hidden' || ['pubes', 'pits'].includes(part)) continue;
        vars.effectsmessage = 1;
        if (vars.panicattacks >= 2) {
          parts[part] = 'default';
          vars.hiddenTransformMessage = 1;
        } else {
          this.wikifier('trauma', 15);
          vars.hiddenTransformMessage = 2;
        }
      }
    }
  }

  public message(
    key: string,
    tools: {
      element: (tag: string, text: any, className?: string) => void;
      wikifier: (macro: string, param: string) => void;
    }
  ): boolean {
    const match = key.match(/^(.+?)(Up|Down)(\d+)$/);
    if (!match) return false;

    const [, name, direction, levelStr] = match;
    const level = parseInt(levelStr, 10);
    const entry = this.config.get(name);

    if (!entry?.message) return false;

    const lang = maplebirch.services.translator.language as string;
    const messageArray = entry.message[lang]?.[direction.toLowerCase() as 'up' | 'down'];

    if (!messageArray) return false;

    const messageText = messageArray[level - 1];
    if (!messageText) return false;

    tools.element('span', messageText, 'gold');

    if (direction === 'Up' && level === entry.level) {
      const featName = name.charAt(0).toUpperCase() + name.slice(1);
      if (dol.setup.feats[featName]) tools.wikifier('earnFeat', `'${featName}'`);
    }

    return true;
  }

  public get icon(): string {
    if (!Array.isArray(dol.setup.transformations)) return '<<tficon "angel">>';
    const activeTfs = dol.setup.transformations.filter((tf: { parts?: any[]; level: number }) => tf.parts?.some((part: any) => tf.level >= part.tfRequired));
    if (activeTfs.length === 0) return '<<tficon "angel">>';
    let highestTf = activeTfs[0];
    for (let i = 1; i < activeTfs.length; i++) if (activeTfs[i].level > highestTf.level) highestTf = activeTfs[i];
    const tfName = highestTf.name;
    const icon = this.config.get(tfName)?.icon;
    if (icon) return icon;
    return `<<tficon '${tfName}'>>`;
  }

  public setTransform(name: string, level: number | null = null): void {
    const entry = this.config.get(name);
    if (!entry) return;

    const data: TransformData = dol.variables.maplebirch?.transformation?.[name];
    if (!data) return;

    const maxLevel = entry.level ?? 6;
    const oldLevel = data.level ?? 0;
    let newLevel: number;
    let newBuild: number;

    if (level == null) {
      newLevel = maxLevel;
    } else if (level <= 0) {
      newLevel = 0;
    } else {
      newLevel = Math.min(level, maxLevel);
    }

    if (newLevel === 0) {
      newBuild = 0;
    } else if (Array.isArray(entry.update) && newLevel > 0) {
      newBuild = entry.update[newLevel - 1];
    } else {
      newBuild = Math.round((newLevel / maxLevel) * (entry.build ?? 100));
    }

    data.level = newLevel;
    data.build = newBuild;
    this._updateParts(name, oldLevel, newLevel);
  }

  public part(partName: string): boolean {
    const transformations = dol.variables.transformationParts ?? {};
    return Object.entries(transformations).some(([name, parts]) => {
      if (name === 'traits' || !parts) return false;
      const value = (parts as Record<string, unknown>)[partName];
      return value !== undefined && value !== 'disabled';
    });
  }
}

export default Transformation;
