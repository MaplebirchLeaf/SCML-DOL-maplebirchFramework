import type { MaplebirchCore } from '../../core';
import type { ScopedLog } from '../../infra/Diagnostics';
import Hooks from '../../infra/Hooks';
import Clothes from './Character/Clothes';
import Canvas from './Character/Canvas';
import Hair from './Character/Canvas/Hair';
import dol, { type DoLVariables } from './Host';
import Pet from './Character/Pet';
import Transformation from './Character/Transformation';

export type { OutfitConfig } from './Character/Clothes';
export type { SlotConfig } from './Character/Clothes/Slots';

export type ProcessType = 'before' | 'pre' | 'post';
export type ModelTarget<TModel = CanvasModel | CanvasModelOptions> = string | string[] | ((modelName: string, model?: TModel) => boolean);
export type ProcessHandler = (options: any, model?: CanvasModel) => void;

interface LayerUseOptions {
  pet?: boolean;
}

class Character {
  public readonly log!: ScopedLog;
  public readonly clothes: Clothes;
  public readonly canvas = new Canvas(this);
  private readonly processors: Record<ProcessType, Hooks<[CanvasModelOptionsData, CanvasModel | undefined], void>>;
  private nextProcessor = 0;
  public readonly pet: Pet;
  public readonly transformation: Transformation;

  public constructor(readonly core: MaplebirchCore) {
    const addon = core.services.addonPlugin;
    addon.bindings.push('getClothingTraitOptions', 'getWornClothingSetItems');
    addon.constants.push('wardrobeTabGroupList');
    this.processors = {
      before: new Hooks(core.host.modLoader, 'continue'),
      pre: new Hooks(core.host.modLoader, 'continue'),
      post: new Hooks(core.host.modLoader, 'continue')
    };
    this.core.once(':indexedDB', () => this.core.idb('faces', { keyPath: 'path' }));
    this.core.once(':idbReady', () => this.canvas.face.restore());
    this.clothes = new Clothes(this.core);
    this.pet = new Pet(this);
    this.transformation = new Transformation(this);
  }

  public clear(vars: DoLVariables): void {
    this.canvas.face.clear(vars);
    this.clothes.clear(vars);
    this.transformation.clear(vars);
  }

  private colourKeys(palette: object) {
    return Object.keys(palette).filter(key => key !== 'random' && !key.startsWith('colorWheelTemporary') && !key.endsWith(' possessed'));
  }

  public naturalColours(kind: 'hair' | 'eyes'): string[] {
    const palette = dol.setup.colours[kind + '_map'];
    return this.colourKeys(palette).filter(key => palette[key].natural);
  }

  public colours(kind: 'hair' | 'eyes' | 'lipstick' | 'eyeshadow' | 'mascara' | 'blusher', current?: string | number) {
    const { colours } = dol.setup;
    const palette = kind === 'blusher' ? { 'rosy pink': colours.blusher[0] } : colours[kind + '_map'];
    const keys = this.colourKeys(palette);
    const hair = kind === 'hair';
    if (hair) keys.push(...Hair.aliases.keys());
    const choices = new Map<string, { key: string | number; name: string; css: string }>();
    if ((hair || kind === 'eyes') && current != null && !keys.includes(String(current))) {
      choices.set('default', { key: current, name: String(current || this.core.t('colour.default')), css: '' });
    }
    for (const key of keys) {
      const entry = palette[hair ? (Hair.aliases.get(key) ?? key) : key];
      const colour = kind === 'mascara' ? entry.csstext : key;
      if (choices.has(colour) && current !== key) continue;
      const label = this.core.t('colour.' + colour);
      const name = label.startsWith('[') ? (entry.name_cap ?? key) : label;
      const css = hair || kind === 'eyes' ? entry.csstext : kind + '-' + key.replaceAll(' ', '-');
      choices.set(colour, { key, name, css });
    }
    return [...choices.values()];
  }

  public get ZIndices() {
    return ZIndices;
  }

  public mask(...args: Parameters<Canvas['mask']['draw']>): string {
    return this.canvas.mask.draw(...args);
  }

  public use(type: ProcessType, handler: ProcessHandler, target?: ModelTarget<CanvasModel>): this;
  public use(layers: CanvasLayerMap, target?: ModelTarget<CanvasModelOptions>, options?: LayerUseOptions): this;
  public use(...args: [ProcessType, ProcessHandler, ModelTarget<CanvasModel>?] | [CanvasLayerMap, ModelTarget<CanvasModelOptions>?, LayerUseOptions?]): this {
    if (typeof args[0] === 'string') {
      const type = args[0];
      const handler = args[1];
      const target = args[2] ?? 'main';
      this.processors[type].add(`${type}:${++this.nextProcessor}`, (options, model) => {
        if (this.canvas.matches(target, model)) handler(options, model);
      });
      return this;
    }
    this.canvas.add(args[0], args[1] ?? 'main', args[2]?.pet);
    return this;
  }

  public process(type: ProcessType, options: CanvasModelOptionsData, model?: CanvasModel) {
    this.processors[type].execute(options, model);
  }

  public preInit() {
    const { core, pet } = this;
    this.canvas.init();
    core.once(':addon:early', () => this.clothes.prepare());
    core.once(':passagestart', () => this.clothes.init());
    core.on(':variable', () => this.clothes.restore());
    core.tool.macro.after('updatesidebarimg', () => void pet.sync());
    core.on(':passageend', () => void pet.sync());
  }

  public Init(): void {
    void this.transformation.inject();
  }

  public loadInit() {
    this.transformation.state();
  }
}

export default Character;
