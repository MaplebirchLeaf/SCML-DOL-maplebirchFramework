import { clone, mergefn as mergeFn } from '../../utils';
import dol from '../../host/DoL';
import type Character from '../Character';
import type { ModelTarget } from '../Character';
import Face from './Canvas/Face';
import Hair from './Canvas/Hair';
import Mask from './Canvas/Mask';

interface LayerEntry {
  target: ModelTarget<CanvasModelOptions>;
  layers: CanvasLayerMap;
}

export default class Canvas {
  public readonly face: Face;
  public readonly hair = new Hair(this);
  public readonly mask = new Mask();
  private readonly layers: LayerEntry[] = [];
  private model?: CanvasModelConstructor;

  public constructor(private readonly character: Character) {
    this.face = new Face(character);
  }

  public init(): void {
    this.face.init();
    this.character.use(
      'pre',
      options => {
        this.face.apply(options);
        this.hair.apply(options);
      },
      'main'
    );
    this.character.use({ hair_sides_close_up: {}, hair_fringe_close_up: {} }, 'main');
  }

  public add(input: CanvasLayerMap, target: ModelTarget<CanvasModelOptions>, pet?: boolean): void {
    const layers = this.guarded(input);
    this.layers.push({ target, layers });
    this.extend(target, layers);
    if (pet) this.character.pet.use(layers);
  }

  public guarded(layers: CanvasLayerMap): CanvasLayerMap {
    return Object.fromEntries(
      Object.entries(layers).map(([name, layer]) => {
        const { showfn, srcfn, src } = layer;
        if (!showfn || (srcfn ?? src) == null) return [name, layer];
        return [
          name,
          {
            ...layer,
            srcfn(options: any) {
              if (!showfn.call(this, options)) return '';
              return srcfn ? srcfn.call(this, options) : src;
            }
          }
        ];
      })
    );
  }

  public matches<T extends CanvasModel | CanvasModelOptions>(target: ModelTarget<T>, model?: T) {
    const name = model?.name ?? '';
    return typeof target === 'function' ? target(name, model) : Array.isArray(target) ? target.includes(name) : target === name;
  }

  private layersFor(options: CanvasModelOptions) {
    let layers = options.layers;
    for (const entry of this.layers) {
      if (!this.matches(entry.target, options)) continue;
      // CanvasModel 会深拷贝所有图层，这里只隔离需要合并的原版图层。
      if (layers === options.layers) layers = { ...layers };
      for (const key in entry.layers) if (layers[key] && layers[key] === options.layers[key]) layers[key] = clone(layers[key]);
      mergeFn(layers, (_key: any, value: any, depth: number) => depth <= 3 && value != null, entry.layers);
    }
    return layers === options.layers ? options : { ...options, layers: this.hair.split(layers) };
  }

  // 晚于模型创建的图层只补一次。保留已有实例、动画与原版图层缓存。
  private extend(target: ModelTarget<CanvasModelOptions>, layers: CanvasLayerMap) {
    if (!this.model) return;
    for (const slots of Object.values(dol.renderer.CanvasModelCaches)) {
      for (const model of Object.values(slots as Record<string, CanvasModel>)) {
        if (model.name === this.character.pet.modelName || !this.matches(target, model)) continue;
        const missing = Object.keys(layers).filter(name => !model.layers[name]);
        if (!missing.length) continue;
        const ordered = this.hair.split({ ...model.layers, ...Object.fromEntries(missing.map(name => [name, layers[name]])) });
        const added = new this.model({
          name: model.name,
          width: model.width,
          height: model.height,
          layers: Object.fromEntries(missing.map(name => [name, ordered[name]]))
        });
        Object.assign(model.layers, added.layers);
        for (const name of this.hair.layers) {
          if (!missing.includes(name + '_close_up') || !model.layers[name]) continue;
          const layer = model.layers[name];
          layer.masksrcfn = ordered[name].masksrcfn;
          if (layer.defaultOptions) layer.defaultOptions.masksrcfn = layer.masksrcfn;
        }
        model.layerList = Object.keys(ordered).map(name => model.layers[name]);
      }
    }
  }

  public install<T extends CanvasModelConstructor>(BaseCanvasModel: T): T {
    this.hair.install();
    this.model = BaseCanvasModel;
    const { character } = this;
    // 原版静态 create 在类内引用原构造器，改走共享缓存且读取当前构造器的 locateModel。
    return class extends BaseCanvasModel {
      static create(id: string, slot?: string) {
        return dol.renderer.locateModel(id, slot);
      }

      constructor(...args: any[]) {
        const [options] = args as [CanvasModelOptions];
        if (options.name === 'main') character.pet.capture(options);
        if (options.name !== character.pet.modelName) args[0] = character.canvas.layersFor(options);
        super(...args);
        const { preprocess, postprocess } = this;
        this.preprocess = options => {
          character.process('before', options, this);
          preprocess.call(this, options);
          character.process('pre', options, this);
        };
        this.postprocess = options => {
          postprocess.call(this, options);
          character.process('post', options, this);
        };
      }
    } as T;
  }
}
