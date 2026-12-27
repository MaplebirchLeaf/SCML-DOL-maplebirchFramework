import type { Passage } from '@scml/types/sugarcube-2-ModLoader/SugarCube2';
import type { ModBootJson, ModInfo } from '@scml/types/sugarcube-2-ModLoader/ModLoader';
import type { JSZipLikeReadOnlyInterface } from '@scml/types/sugarcube-2-ModLoader/JSZipLikeReadOnlyInterface';
import type { ModZipReader } from '@scml/types/sugarcube-2-ModLoader/ModZipReader';
import type { SC2DataManager } from '@scml/types/sugarcube-2-ModLoader/SC2DataManager';
import type { ModUtils } from '@scml/types/sugarcube-2-ModLoader/Utils';
import styles from '@/styles/Framework.css?raw';
import type { default as ModLoader, Replacement } from '../host/ModLoader';
import type Resources from '../host/Resources';
import type SugarCube from '../host/SugarCube';
import type Emitter from '../infra/Emitter';
import Catalog from '../infra/Catalog';
import Hooks from '../infra/Hooks';
import Diagnostics from '../infra/Diagnostics';
import type GUIControl from './GUIControl';
import type IndexedDB from './IndexedDB';
import type Modules from './Modules';
import type Translator from './Translator';
import Files, { type FileConfig, type FileItem } from './AddonPlugin/Files';

type AddonParams = FileConfig & Record<string, unknown>;

interface AddonPluginConfig {
  params?: AddonParams;
}

export interface BootTask<T = unknown> {
  modName: string;
  modInfo: ModInfo;
  modZip: ModZipReader;
  config: T;
}

export type BootHandler<T = unknown> = (task: BootTask<T>) => void | Promise<void>;

export interface AddonServices {
  translator(): Translator;
  gui(): GUIControl;
}

export class AddonPlugin extends Hooks<[BootTask], void> {
  public get resources(): Resources {
    return this.modloader!.resources;
  }

  public replace(content: string, replacements: Replacement[], label = 'replace'): string {
    return this.modloader!.replace(content, replacements, label);
  }
  public readonly info: Catalog<string, { addonName: string; mod: ModInfo; modZip: ModZipReader }>;
  public readonly modList: string[] = [];
  public readonly jsFiles: FileItem[];
  public readonly moduleFiles: FileItem[];
  private readonly disabledMods = new Set<string>();
  public readonly styles = [styles];
  public readonly blockedPassages = new Set<string>();
  public readonly excludedMods = new Set<string>();
  public readonly bindings: (keyof SugarCube['scope'])[] = [];
  public readonly constants: (keyof SugarCube['scope'])[] = [];
  private readonly bootQueue = new Map<string, BootTask[]>();
  private readonly files: Files;

  private bootReady = false;

  public constructor(
    modloader: ModLoader,
    readonly sugarcube: SugarCube,
    readonly events: Emitter,
    readonly idb: IndexedDB,
    readonly modules: Modules,
    private readonly services: AddonServices
  ) {
    super(modloader, 'continue');
    this.info = new Catalog(modloader);
    this.files = new Files(modules, () => this.services.gui().disabledScripts, this.log.bind(this));
    this.jsFiles = this.files.scripts;
    this.moduleFiles = this.files.modules;
    this.events.once(':sugarcube', () => {
      const { Save } = this.sugarcube.require();
      this.bridge(':historyupdate');
      Save.onSave.add((saveObj, details) => void this.events.trigger(':onSave', this.sugarcube.save(saveObj, details)));
      Save.onLoad.add(saveObj => {
        const save = this.sugarcube.save(saveObj);
        void this.events.trigger(':onLoad', save);
        save.use(save.V, () => this.modules.run('load'));
      });
    });
    this.log('框架开始初始化流程', 'INFO');
    this.modUtils.getAddonPluginManager().registerAddonPlugin('maplebirch', 'maplebirchAddon', this);
    this.SC2DataManager.getModLoadController().addLifeTimeCircleHook('maplebirchFramework', this);
    const modName = this.modUtils.getNowRunningModName();
    if (!modName) return;
    const modInfo = this.modUtils.getMod(modName);
    if (!modInfo) return;
    modInfo.modRef = this;
    this.log('框架初始化流程结束', 'INFO');
  }

  public bridge(source: string, target = source): void {
    $(document).on(source, (_, ...args) => void this.events.trigger(target, ...args));
  }

  public get SC2DataManager(): SC2DataManager {
    return this.modloader!.modSC2DataManager;
  }

  public get modUtils(): ModUtils {
    return this.modloader!.modUtils;
  }

  public config(modInfo: ModInfo): AddonPluginConfig | undefined {
    return modInfo.bootJson?.addonPlugin?.find(plugin => plugin.modName === 'maplebirch' && plugin.addonName === 'maplebirchAddon') as AddonPluginConfig | undefined;
  }

  public hook<T>(name: string, handler: BootHandler<T>): boolean {
    if (!this.add(name, handler as BootHandler)) {
      this.log(`Boot 配置处理器已注册: ${name}`, 'WARN');
      return false;
    }
    if (this.bootReady) void this.flush(name);
    return true;
  }

  public async canLoadThisMod(bootJson: ModBootJson, _zip: JSZipLikeReadOnlyInterface): Promise<boolean> {
    if (this.excludedMods.has(bootJson.name)) {
      this.disabledMods.add(bootJson.name);
      return false;
    }
    return true;
  }

  public async afterInjectEarlyLoad(): Promise<void> {
    for (const name of this.excludedMods) if (!this.disabledMods.has(name)) await this.modloader!.disabled(name);
    await this.loadFiles();
    await this.files.run('Module');
    this.log('所有模块注册完成，开始预初始化', 'INFO');
    await this.events.trigger(':indexedDB');
    await this.idb.init();
    this.LevelName = (await this.idb.loadLogLevel()) === true ? 'DEBUG' : 'INFO';
    await this.events.trigger(':idbReady');
    await this.services.translator().preload();
    await this.modules.run('pre');
  }

  public async ModLoaderLoadEnd(): Promise<void> {
    await this.services.gui().init();
    await this.events.trigger(':modLoaderEnd');
  }

  public async afterEarlyLoad(): Promise<void> {
    this.modloader!.resources.clear();
    await this.events.trigger(':addon:early', this);
  }

  public async registerMod(addonName: string, modInfo: ModInfo, modZip: ModZipReader): Promise<void> {
    this.info.remove(modInfo.name);
    this.info.add(modInfo.name, { addonName, mod: modInfo, modZip });
    const params = this.config(modInfo)?.params;
    if (!params) return;
    if (Object.keys(params).length && !this.modList.includes(modInfo.name)) this.modList.push(modInfo.name);
    for (const [name, config] of Object.entries(params)) {
      if (name === 'module' || name === 'script' || config == null) continue;
      const task: BootTask = { modName: modInfo.name, modInfo, modZip, config };
      if (this.bootReady) await this.dispatch(name, task);
      else this.queue(name, task);
    }

    if (this.files.started) await this.files.load(modInfo.name, modZip, params);
  }

  public async afterRegisterMod2Addon(): Promise<void> {
    await this.files.run('Script');
  }

  public async beforePatchModToGame(): Promise<void> {
    await this.events.trigger(':addon:prepare', this);
    await this.flushBoot();
    await this.events.trigger(':import');
    await this.events.trigger(':addon:zones', this);
  }

  public async PatchModToGame_start(): Promise<void> {
    await this.events.trigger(':addon:patch', this);
    const accessors = [...new Set(this.bindings)].map(
      name => `get ${name}() { return typeof ${name} === 'undefined' ? undefined : ${name}; }, set ${name}(fn) { ${name} = fn; if (Object.hasOwn(window, '${name}')) window.${name} = fn; }`
    );
    for (const name of new Set(this.constants)) accessors.push(`${name}: typeof ${name} === 'undefined' ? undefined : ${name}`);
    this.modloader!.defineTwineAsset(
      'script',
      'maplebirch/sugarcube-bridge.js',
      `(function(maplebirch) {
        'use strict';
        const host = maplebirch.host.sugarcube;
        host.runtime = {Browser,Config,Dialog,Engine,Fullscreen,Has,L10n,Macro,Passage,Save,Scripting,Setting,SimpleAudio,State,Story,UI,UIBar,DebugBar,Util,Visibility,Wikifier,session,settings,setup,storage,version};
        host.scope = {${accessors.join(',\n')}};
        if (typeof throwError === 'function') throwError = host.captureErrors(throwError, maplebirch.infra.diagnostics);
        void maplebirch.trigger(':sugarcube');
      })(window.maplebirch);`
    );
    this.modloader!.defineTwineAsset('style', 'maplebirch-styles.css', this.styles.join('\n'));
  }

  public async afterPatchModToGame(): Promise<void> {
    await this.events.trigger(':addon:patched', this);
  }

  public async afterPreload(): Promise<void> {
    await this.events.trigger(':addon:preload', this);
  }

  public async whenSC2StoryReady(): Promise<void> {
    await this.events.trigger(':storyready');
  }

  public async whenSC2PassageInit(passage: Passage): Promise<void> {
    this.sugarcube.passage = passage;
    await this.events.trigger(':passageinit', passage);
  }

  public async whenSC2PassageStart(passage: Passage, content: HTMLDivElement): Promise<void> {
    if (!this.sugarcube.passage || this.blockedPassages.has(this.sugarcube.passage.title)) return;
    this.modules.run('init');
    await this.events.trigger(':passagestart', passage, content);
  }

  public async whenSC2PassageRender(passage: Passage, content: HTMLDivElement): Promise<void> {
    await this.events.trigger(':passagerender', passage, content);
  }

  public async whenSC2PassageDisplay(passage: Passage, content: HTMLDivElement): Promise<void> {
    await this.events.trigger(':passagedisplay', passage, content);
  }

  public async whenSC2PassageEnd(passage: Passage, content: HTMLDivElement): Promise<void> {
    await this.events.trigger(':passageend', passage, content);
  }

  private async loadFiles(): Promise<void> {
    for (const modName of this.modUtils.getModListNameNoAlias()) {
      try {
        const mod = this.modUtils.getMod(modName);
        if (!mod) continue;
        if (mod.bootJson.dependenceInfo?.some(dep => dep.modName === 'maplebirch') && !this.modList.includes(mod.name)) this.modList.push(mod.name);
        const params = this.config(mod)?.params;
        if (!params) continue;
        const modZip = this.modUtils.getModZip(modName);
        if (modZip) await this.files.load(modName, modZip, params);
      } catch (error) {
        this.log(`加载模组脚本失败: ${modName} - ${Diagnostics.message(error)}`, 'ERROR', error);
      }
    }
  }

  private async flushBoot(): Promise<void> {
    this.bootReady = true;
    for (const name of this.bootQueue.keys()) {
      if (!this.has(name)) {
        this.log(`Boot 配置等待处理器: ${name}`, 'DEBUG');
        continue;
      }
      await this.flush(name);
    }
  }

  private queue(name: string, task: BootTask): void {
    const tasks = this.bootQueue.get(name);
    if (tasks) {
      tasks.push(task);
    } else {
      this.bootQueue.set(name, [task]);
    }
  }

  private async flush(name: string): Promise<void> {
    const tasks = this.bootQueue.get(name);
    if (!this.has(name) || !tasks?.length) return;
    this.bootQueue.delete(name);
    for (const task of tasks) await this.call(name, task);
  }

  private async dispatch(name: string, task: BootTask): Promise<void> {
    if (!this.has(name)) {
      this.queue(name, task);
      return;
    }
    await this.call(name, task);
  }
}

export default AddonPlugin;
