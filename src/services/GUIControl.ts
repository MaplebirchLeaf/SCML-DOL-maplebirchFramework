import type { IDBPObjectStore } from 'idb';
import type { ModSubUiAngularJsModeExportInterface } from '@scml/types/Mod_SubUiAngularJs/ModSubUiAngularJsModeExportInterface';
import type { ModSubUiAngularJsService } from '@scml/types/Mod_LoaderGui/ModSubUiAngularJsService';
import type ModLoader from '../host/ModLoader';
import type Emitter from '../infra/Emitter';
import Gui from '@/twee/Gui.twee?raw';
import { widgets } from '../utils/string';
import { Config, Languages } from './../constants';
import type IndexedDB from './IndexedDB';
import type { default as Modules, DependencyInfo } from './Modules';
import type Translator from './Translator';

type ModuleType = 'protected' | 'exposed' | 'module';

interface ModuleInfo {
  name: string;
  type: ModuleType;
  source: string;
  protected: boolean;
  lifecycle: boolean;
  dependencies: string[];
}

interface ModuleDisabledRecord {
  name: string;
  source: string;
}

interface ModulesSettings {
  enabled: ModuleInfo[];
  disabled: ModuleInfo[];
}

interface ModulesStore {
  disabled: ModuleDisabledRecord[];
}

interface ScriptStore {
  disabled: string[];
}

type ChangeValues = {
  Language: { Language: string };
  DEBUG: { enabled: boolean; level: string };
  toggleModule: ModulesSettings;
  toggleScript: { enabled: string[]; disabled: string[] };
};

type ChangeArgs = { [K in keyof ChangeValues]: [action: K, data: ChangeValues[K]] }[keyof ChangeValues];

interface GuiData {
  onChange(...args: ChangeArgs): Promise<void>;
  Language: string;
  moduleText: string;
  enabledModules: ModuleInfo[];
  disabledModules: ModuleInfo[];
  enabledScripts: string[];
  disabledScripts: string[];
  text: typeof Config;
}

interface GuiController {
  data: GuiData;
  translation(text: string[]): string;
  $onInit(): void;
}

interface GuiScope {
  $ctrl: GuiController;
  $applyAsync(): void;
  $on(event: string, handler: () => void): void;
  t(text: string[]): string;
  languages: Array<{ code: string; readonly name: string }>;
  selectedEnabledModule: number;
  selectedDisabledModule: number;
  selectedEnabledScript: number;
  selectedDisabledScript: number;
  clearDatabase(): Promise<void>;
  feedback?: string[];
  copyDiagnostics(): Promise<void>;
  isDEBUG(): boolean;
  typeLabel(type: ModuleType): string;
  changeLanguage(): void;
  setDebug(enabled: boolean): void;
  selectModule(index: number, listType: 'enabled' | 'disabled'): void;
  toggleModule(action: 'enable' | 'disable'): void;
  selectScript(index: number, listType: 'enabled' | 'disabled'): void;
  toggleScript(action: 'enable' | 'disable'): void;
}

interface SettingRecord<T = unknown> {
  key: string;
  value: T;
}

interface ScriptSource {
  jsFiles: Array<{ modName: string; filePath: string }>;
}

interface DebugPanel {
  button: string;
  dialog: string;
  create(refresh: () => void): { destroy(): void };
}

export class GUIControl {
  public readonly panels: Record<string, DebugPanel> = {};
  public gameVersion?: () => string;
  public enabledModules: ModuleInfo[] = [];
  public disabledModules: ModuleInfo[] = [];
  public enabledScripts: string[] = [];
  public disabledScripts: string[] = [];
  private modSubUiAngularJsService: ModSubUiAngularJsService;

  private static moduleType(info: DependencyInfo): ModuleType {
    return info.protected ? 'protected' : info.exposed ? 'exposed' : 'module';
  }

  private static canToggle(module: ModuleInfo): boolean {
    return !module.protected && (module.type !== 'exposed' || module.lifecycle);
  }

  public constructor(
    readonly idb: IndexedDB,
    readonly modloader: ModLoader,
    readonly events: Emitter,
    readonly modules: Modules,
    readonly translator: Translator,
    private readonly addon: () => ScriptSource | undefined
  ) {
    this.modSubUiAngularJsService = modloader.modLoaderGui.getModSubUiAngularJsService();
    this.events.once(':indexedDB', () => this.idb.define('settings', { keyPath: 'key' }));
    this.events.once(':idbReady', () => this.indexdb());
  }

  private async indexdb(): Promise<void> {
    const modNames = await this.modNames();
    await this.idb.with(['settings'], 'readwrite', async tx => {
      const store = tx.objectStore('settings');
      if (!(await store.get('DEBUG'))) await store.put({ key: 'DEBUG', value: false });
      if (!(await store.get('Language'))) await store.put({ key: 'Language', value: navigator.language.includes('zh') ? 'CN' : 'EN' });
      await this.modulesStore(store, modNames);
      await this.scriptsStore(store, modNames);
    });
    await this.loadSettings(modNames);
  }

  public async init(): Promise<void> {
    await this.loadSettings(await this.modNames());
    this.modSubUiAngularJsService.addLifeTimeCallback('maplebirchFrameworkAddon-GUIControl', { whenCreate: this.whenCreate.bind(this) });
  }

  private async loadSettings(modNames: Set<string>): Promise<void> {
    await this.idb.with(['settings'], 'readonly', async tx => {
      const store = tx.objectStore('settings');
      const modulesRecord = (await store.get('Modules')) as SettingRecord<ModulesStore> | undefined;
      const scriptRecord = (await store.get('Script')) as SettingRecord<ScriptStore> | undefined;
      const modules = this.currentModules(modNames);
      const disabledModuleNames = this.modules.cascade(
        'disable',
        (modulesRecord?.value?.disabled ?? []).map(m => m.name)
      );
      const script_valid = (script: string) => {
        const modName = script.match(/^\[([^\]]+)\]:/)?.[1] || '';
        return !!modName && modNames.has(modName);
      };
      const scripts = [...new Set((this.addon()?.jsFiles ?? []).map(entry => `[${entry.modName}]:${entry.filePath}`).filter(script_valid))];
      const disabledScriptSet = new Set<string>((scriptRecord?.value?.disabled || []).filter(script_valid));
      this.enabledModules = modules.filter(m => !disabledModuleNames.has(m.name));
      this.disabledModules = modules.filter(m => disabledModuleNames.has(m.name));
      this.enabledScripts = scripts.filter(s => !disabledScriptSet.has(s));
      this.disabledScripts = scripts.filter(s => disabledScriptSet.has(s));
    });
  }

  private async modNames(): Promise<Set<string>> {
    const controller = this.modloader.loadController;
    const [enabled, hidden] = await Promise.all([controller.listModIndexDB(), controller.loadHiddenModList()]);
    return new Set([...this.modloader.modUtils.getModListNameNoAlias(), ...enabled, ...hidden]);
  }

  private currentModules(modNames: Set<string>): ModuleInfo[] {
    const graph = this.modules.dependencyGraph;
    return Object.entries(graph)
      .filter(([, info]) => !info.source || modNames.has(info.source))
      .map(([name, info]) => ({
        name,
        type: GUIControl.moduleType(info),
        source: info.source,
        protected: info.protected,
        lifecycle: info.lifecycle,
        dependencies: info.allDependencies.filter(dep => !graph[dep]?.protected)
      }));
  }

  public typeLabel(type: ModuleType): string {
    return `[${type[0].toUpperCase()}${type.slice(1)}]`;
  }

  private async modulesStore(store: IDBPObjectStore<unknown, string[], 'settings', 'readwrite'>, modNames: Set<string>): Promise<void> {
    const record = (await store.get('Modules')) as SettingRecord<ModulesStore> | undefined;
    const visible = new Map(this.currentModules(modNames).map(m => [m.name, m]));
    const next = new Map<string, ModuleDisabledRecord>();
    for (const item of record?.value?.disabled || []) {
      const rec = { name: item.name, source: item.source || '' };
      const module = visible.get(rec.name);
      if (module ? !module.protected : rec.source && modNames.has(rec.source)) next.set(rec.name, rec);
    }
    await store.put({ key: 'Modules', value: { disabled: Array.from(next.values()) } });
  }

  private async scriptsStore(store: IDBPObjectStore<unknown, string[], 'settings', 'readwrite'>, modNames: Set<string>): Promise<void> {
    const record = (await store.get('Script')) as SettingRecord<ScriptStore> | undefined;
    const disabled = new Set<string>();
    for (const script of record?.value?.disabled || []) {
      const modName = script.match(/^\[([^\]]+)\]:/)?.[1] || '';
      if (modName && modNames.has(modName)) disabled.add(script);
    }
    await store.put({ key: 'Script', value: { disabled: Array.from(disabled) } });
  }

  public async saveModules(enabled: ModuleInfo[], disabled: ModuleInfo[]): Promise<void> {
    const modNames = await this.modNames();
    const currentNames = new Set([...enabled, ...disabled].map(m => m.name));
    await this.idb.with(['settings'], 'readwrite', async tx => {
      const store = tx.objectStore('settings');
      const old = (await store.get('Modules')) as SettingRecord<ModulesStore> | undefined;
      const next = new Map<string, ModuleDisabledRecord>();
      for (const item of old?.value?.disabled || []) if (!currentNames.has(item.name) && item.source && modNames.has(item.source)) next.set(item.name, { name: item.name, source: item.source });
      for (const mod of disabled) if (GUIControl.canToggle(mod)) next.set(mod.name, { name: mod.name, source: mod.source || '' });
      await store.put({ key: 'Modules', value: { disabled: Array.from(next.values()) } });
    });
    await this.loadSettings(modNames);
  }

  public async setModuleStates(states: Readonly<Record<string, boolean>>): Promise<boolean> {
    const changes = Object.entries(states);
    if (changes.length === 0) return false;
    const modNames = await this.modNames();
    const modules = this.currentModules(modNames);
    const byName = new Map(modules.map(module => [module.name, module]));
    for (const [name, enabled] of changes) {
      const module = byName.get(name);
      if (!module || !GUIControl.canToggle(module) || typeof enabled !== 'boolean') throw new Error(`模块状态不可修改: ${name}`);
    }
    let changed = false;
    await this.idb.with(['settings'], 'readwrite', async tx => {
      const store = tx.objectStore('settings');
      const old = (await store.get('Modules')) as SettingRecord<ModulesStore> | undefined;
      const disabled = new Map((old?.value?.disabled ?? []).map(item => [item.name, item]));
      const before = this.modules.cascade('disable', disabled.keys());
      for (const [name, enabled] of changes) {
        const module = byName.get(name)!;
        if (enabled) disabled.delete(name);
        else disabled.set(name, { name, source: module.source });
      }
      const after = this.modules.cascade('disable', disabled.keys());
      for (const [name, enabled] of changes) if (after.has(name) === enabled) throw new Error(`模块依赖阻止状态修改: ${name}`);
      for (const module of modules) {
        if (Object.hasOwn(states, module.name)) continue;
        if (before.has(module.name) !== after.has(module.name)) throw new Error(`模块状态会影响未指定模块: ${module.name}`);
      }
      changed = modules.some(module => Object.hasOwn(states, module.name) && before.has(module.name) !== after.has(module.name));
      if (changed) await store.put({ key: 'Modules', value: { disabled: [...disabled.values()] } });
    });
    if (changed) {
      await this.loadSettings(modNames);
      if (!this.modules.initPhase.preInitCompleted) await this.modules.load();
    }
    return changed;
  }

  public async saveScripts(enabled: string[], disabled: string[]): Promise<void> {
    const modNames = await this.modNames();
    const currentScripts = new Set([...enabled, ...disabled]);
    await this.idb.with(['settings'], 'readwrite', async tx => {
      const store = tx.objectStore('settings');
      const old = (await store.get('Script')) as SettingRecord<ScriptStore> | undefined;
      const next = new Set<string>();
      for (const script of old?.value?.disabled || []) {
        const modName = script.match(/^\[([^\]]+)\]:/)?.[1] || '';
        if (!currentScripts.has(script) && modName && modNames.has(modName)) next.add(script);
      }
      for (const script of disabled) {
        const modName = script.match(/^\[([^\]]+)\]:/)?.[1] || '';
        if (modName && modNames.has(modName)) next.add(script);
      }
      await store.put({ key: 'Script', value: { disabled: Array.from(next) } });
    });
    await this.loadSettings(modNames);
  }

  public cascadeModules(action: 'enable' | 'disable', moduleName: string, modules: ModulesSettings): string[] {
    const candidates = action === 'enable' ? modules.disabled : modules.enabled;
    const names = new Set(candidates.map(module => module.name));
    return [...this.modules.cascade(action, [moduleName])].filter(name => names.has(name));
  }

  public get moduleList(): string {
    const result: string[] = [];
    Object.entries(this.modules.dependencyGraph).forEach(([name, info]) => {
      result.push(`${this.typeLabel(GUIControl.moduleType(info))} ${name} [${info.source || info.state}]`);
    });
    this.addon()?.jsFiles.forEach(entry => result.push(`[Script] ${entry.filePath} [${entry.modName}]`));
    return result.join('\n');
  }

  private diagnostics(): string {
    const { modUtils, diagnostics } = this.modloader;
    const names: string[] = modUtils.getModListNameNoAlias();
    return JSON.stringify(
      {
        game: this.gameVersion?.() || modUtils.getMod('GameVersion')?.version,
        modLoader: modUtils.version,
        language: this.translator.language,
        passage: typeof State !== 'undefined' ? State.passage : undefined,
        mods: names.map(name => ({ name, version: modUtils.getMod(name)?.version })),
        disabledModules: this.disabledModules.map(({ name, source }) => ({ name, source })),
        failedPatches: diagnostics.patches
          .filter(({ status }) => status !== 'applied')
          .map(({ kind, target, index, status, matches, expected }) => ({ kind, target, index, status, matches, expected }))
      },
      null,
      2
    );
  }

  private async whenCreate(Ref: ModSubUiAngularJsModeExportInterface): Promise<void> {
    const { translator, idb, modloader, panels } = this;
    const entries = Object.entries(panels);
    const typeLabel = this.typeLabel.bind(this);
    const cascadeModules = this.cascadeModules.bind(this);
    const diagnostics = this.diagnostics.bind(this);
    Ref.registryComponentModGuiConfig(ngModule => {
      const componentDef = {
        selector: 'maplebirch-control-component',
        componentName: 'maplebirchControlComponent',
        componentOptions: {
          bindings: { data: '<' },
          template: widgets(Gui)
            .replace('<!-- dialogs -->', () => entries.map(([, panel]) => panel.dialog).join(''))
            .replace('<!-- debug-buttons -->', () => entries.map(([, panel]) => panel.button).join('')),
          controller: [
            '$scope',
            function (this: GuiController, $scope: GuiScope) {
              $scope.t = this.translation = (text: string[]) => text[Languages.indexOf(translator.language)];
              const callOnChange = async (...args: ChangeArgs) => {
                try {
                  await $scope.$ctrl.data.onChange(...args);
                } catch (e) {
                  modloader.diagnostics.write(`Error in onChange: ${args[0]}`, 'ERROR', 'gui', e);
                }
              };

              $scope.clearDatabase = async () => {
                if (!window.confirm($scope.t(Config.ClearWarning))) return;
                $scope.feedback = (await idb.deleteDatabase()) ? Config.Cleared : Config.ClearFailed;
                $scope.$applyAsync();
              };
              $scope.copyDiagnostics = async () => {
                try {
                  await navigator.clipboard.writeText(diagnostics());
                  $scope.feedback = Config.Copied;
                } catch {
                  $scope.feedback = Config.CopyFailed;
                }
                $scope.$applyAsync();
              };
              for (const [name, panel] of entries) {
                const controller = panel.create(() => $scope.$applyAsync());
                Object.assign(this, { [name]: controller });
                $scope.$on('$destroy', () => controller.destroy());
              }

              this.$onInit = () => {
                $scope.languages = $scope.$ctrl.data.text.Languages.map((lang: string[]) => ({
                  code: lang[0],
                  get name() {
                    return translator.auto(lang[1]);
                  }
                }));
                $scope.isDEBUG = () => modloader.diagnostics.LevelName === 'DEBUG';
                $scope.selectedEnabledModule = -1;
                $scope.selectedDisabledModule = -1;
                $scope.selectedEnabledScript = -1;
                $scope.selectedDisabledScript = -1;
              };

              $scope.typeLabel = typeLabel;

              $scope.changeLanguage = async () => {
                await callOnChange('Language', { Language: $scope.$ctrl.data.Language });
                $scope.feedback = undefined;
                $scope.$applyAsync();
              };

              $scope.setDebug = enabled => void callOnChange('DEBUG', { enabled, level: enabled ? 'DEBUG' : 'INFO' });

              $scope.selectModule = (index: number, listType: 'enabled' | 'disabled') => {
                if (listType === 'enabled') {
                  $scope.selectedEnabledModule = $scope.selectedEnabledModule === index ? -1 : index;
                  $scope.selectedDisabledModule = -1;
                  return;
                }

                $scope.selectedDisabledModule = $scope.selectedDisabledModule === index ? -1 : index;
                $scope.selectedEnabledModule = -1;
              };

              $scope.toggleModule = (action: 'enable' | 'disable') => {
                const isEnable = action === 'enable';
                const { enabledModules: enabled, disabledModules: disabled } = $scope.$ctrl.data;
                const src = isEnable ? disabled : enabled;
                const dst = isEnable ? enabled : disabled;
                const module = src[isEnable ? $scope.selectedDisabledModule : $scope.selectedEnabledModule];
                if (!module) return;
                for (const name of cascadeModules(action, module.name, { enabled, disabled })) {
                  const index = src.findIndex(m => m.name === name);
                  dst.push(...src.splice(index, 1));
                }

                void callOnChange('toggleModule', { enabled, disabled });

                $scope.selectedEnabledModule = -1;
                $scope.selectedDisabledModule = -1;
              };

              $scope.selectScript = (index: number, listType: 'enabled' | 'disabled') => {
                if (listType === 'enabled') {
                  $scope.selectedEnabledScript = $scope.selectedEnabledScript === index ? -1 : index;
                  $scope.selectedDisabledScript = -1;
                  return;
                }

                $scope.selectedDisabledScript = $scope.selectedDisabledScript === index ? -1 : index;
                $scope.selectedEnabledScript = -1;
              };

              $scope.toggleScript = (action: 'enable' | 'disable') => {
                const isEnable = action === 'enable';
                const { enabledScripts: enabled, disabledScripts: disabled } = $scope.$ctrl.data;
                const src = isEnable ? disabled : enabled;
                const dst = isEnable ? enabled : disabled;
                const index = isEnable ? $scope.selectedDisabledScript : $scope.selectedEnabledScript;
                const script = src[index];
                if (!script) return;
                src.splice(index, 1);
                if (!dst.includes(script)) dst.push(script);
                void callOnChange('toggleScript', { enabled, disabled });
                $scope.selectedEnabledScript = -1;
                $scope.selectedDisabledScript = -1;
              };
            }
          ]
        }
      };

      ngModule.component(componentDef.componentName, componentDef.componentOptions);
      return componentDef;
    });

    Ref.addComponentModGuiConfig<GuiData>({
      selector: 'maplebirch-control-component',
      data: {
        onChange: async (...[action, data]: ChangeArgs) => {
          switch (action) {
            case 'Language':
              await translator.setLanguage(data.Language);
              await idb.with(['settings'], 'readwrite', async tx => await tx.objectStore('settings').put({ key: 'Language', value: data.Language }));
              break;
            case 'DEBUG':
              modloader.diagnostics.LevelName = data.level;
              await idb.with(['settings'], 'readwrite', async tx => await tx.objectStore('settings').put({ key: 'DEBUG', value: data.enabled }));
              break;
            case 'toggleModule':
              await this.saveModules(data.enabled, data.disabled);
              break;
            case 'toggleScript':
              await this.saveScripts(data.enabled, data.disabled);
              break;
          }
        },
        Language: translator.language,
        moduleText: this.moduleList,
        enabledModules: this.enabledModules.filter(GUIControl.canToggle),
        disabledModules: this.disabledModules.filter(GUIControl.canToggle),
        enabledScripts: this.enabledScripts,
        disabledScripts: this.disabledScripts,
        text: Config
      }
    });
  }
}

export default GUIControl;
