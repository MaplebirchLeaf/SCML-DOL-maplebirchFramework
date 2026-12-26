import maplebirch from '../../../../core';
import dol from '../../Host';
import type { NPCSidebarOptions } from './Model';
import Layer from './Layers/Layer';
import base, { portraits } from './Layers/Base';
import fluids from './Layers/Fluids';
import head from './Layers/Head';
import face from './Layers/Face';
import neck from './Layers/Neck';
import upper from './Layers/Upper';
import lower from './Layers/Lower';
import hands from './Layers/Hands';
import handheld from './Layers/Handheld';
import legs from './Layers/Legs';
import feet from './Layers/Feet';
import transformation from './Layers/Transformation';

const modelLayers = {
  ...base,
  ...fluids,
  ...head,
  ...face,
  ...neck,
  ...upper,
  ...lower,
  ...hands,
  ...handheld,
  ...legs,
  ...feet,
  ...transformation,
  nnpc_genitals: Layer.clothes('genitals', 'main', {
    srcfn: (options: NPCSidebarOptions) => {
      const nnpc = options.maplebirch!.nnpc!;
      const genitals = nnpc.clothes.genitals;
      return `img/clothes/genitals/${genitals.variable}/${genitals.integrity}.png`;
    },

    showfn: (options: NPCSidebarOptions) => {
      const nnpc = options.maplebirch!.nnpc!;
      const clothes = nnpc.clothes;
      if (clothes.genitals.index <= 0) return false;
      if (clothes.genitals.mainImage === 0) return false;
      if (Array.isArray(clothes.genitals.hideUnderLower) && clothes.genitals.hideUnderLower.includes(clothes.under_lower?.name)) return false;
      return true;
    },

    zfn: (options: NPCSidebarOptions) => {
      const nnpc = options.maplebirch!.nnpc!;
      return (nnpc.crotch_exposed ? maplebirch.char.ZIndices.penis_chastity + 0.1 : maplebirch.char.ZIndices.penisunderclothes + 0.1) + nnpc.position;
    }
  })
};

const npcLayers = {
  ...portraits,
  nnpc_sidebar: {
    ...Layer.offset,
    srcfn: (options: NPCSidebarOptions) => maplebirch.char.canvas.source(options.maplebirch!.nnpc!.portrait),
    showfn: (options: NPCSidebarOptions) => {
      const nnpc = options.maplebirch!.nnpc!;
      return nnpc.show && !!nnpc.portrait;
    },

    zfn: (options: NPCSidebarOptions) => {
      return options.maplebirch!.nnpc!.position;
    },

    animation: 'idle'
  }
};

export default class Layers {
  public static readonly main = Layers.build();

  private static build(): CanvasLayerMap {
    const layers: CanvasLayerMap = { ...npcLayers };
    for (const [name, layer] of Object.entries<LayerConfig>(modelLayers)) {
      const show = layer.showfn;
      layers[name] = {
        ...layer,
        showfn(options: NPCSidebarOptions) {
          const npc = options.maplebirch!.nnpc!;
          return npc.show && npc.model && (!show || show.call(this, options));
        }
      };
    }
    return { ...layers, ...Layers.previous(layers) };
  }

  private static previous(layers: Record<string, any>) {
    const sidebar = new WeakMap<object, NPCSidebarOptions>();
    const remap_filters = (value: unknown) => (Array.isArray(value) ? value.map(Layer.previousFilter) : value);
    const result: Record<string, any> = {};
    for (const [name, layer] of Object.entries(layers)) {
      const copy = { ...layer };
      if (copy.filters) copy.filters = remap_filters(copy.filters);
      for (const [key, fn] of Object.entries(copy)) {
        if (typeof fn !== 'function' || !key.endsWith('fn')) continue;
        copy[key] = function (options: NPCSidebarOptions, ...args: any[]) {
          const previous = options.maplebirch?.previous;
          if (!previous) return key === 'showfn' ? false : undefined;
          let option = sidebar.get(previous);
          if (!option) {
            option = { maplebirch: { nnpc: previous }, blink: options.blink };
            sidebar.set(previous, option);
          }
          const value = fn.call(this, option, ...args);
          return key === 'filtersfn' ? remap_filters(value) : value;
        };
      }
      result[`nnpc_previous_${name.replace(/^nnpc_/, '')}`] = copy;
    }
    return result;
  }

  public static orient(options: NPCSidebarOptions, model?: CanvasModel): void {
    if (!model) return;
    const settings = dol.variables.options.maplebirch.npcsidebar;
    for (const layer of model.layerList) {
      if (!layer.show || !layer.name?.startsWith('nnpc_')) continue;
      const second = layer.name.startsWith('nnpc_previous_');
      const npc = second ? options.maplebirch?.previous : options.maplebirch?.nnpc;
      const flip = second ? settings.secondary_flip : settings.primary_flip;
      const base = model.layers[second ? 'nnpc_previous_body' : 'nnpc_body'];
      const root = npc?.portrait ? layer.src : base?.show && base.src;
      if (layer.npcFlip !== flip || layer.npcRoot !== root || layer.npcModel !== npc?.model) delete layer.cachedImage;
      layer.npcFlip = flip;
      layer.npcRoot = root;
      layer.npcModel = npc?.model;
    }
  }

  private static readonly shapes = new WeakMap<HTMLCanvasElement, { axis: number; right: number; face: number }>();
  private static readonly masks = new WeakMap<HTMLCanvasElement, Path2D>();

  private static shape(root: HTMLCanvasElement, width: number, model: boolean) {
    const cached = Layers.shapes.get(root);
    if (cached) return cached;
    const pixels = root.getContext('2d')!.getImageData(0, 0, width, root.height).data;
    const used = new Uint8Array(width);
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i]) used[(i >> 2) % width] = 1;

    const middle = width >> 1;
    const face = model && !used[middle] ? used.indexOf(1, middle) : -1;
    const left = used.indexOf(1);
    const right = used.lastIndexOf(1, face > 0 ? middle : width - 1);
    const shape = { axis: right >= 0 ? left + right + 1 : width, right, face };
    Layers.shapes.set(root, shape);
    return shape;
  }

  private static closeUp(source: HTMLCanvasElement, width: number, right: number, face: number): Path2D {
    const cached = Layers.masks.get(source);
    if (cached) return cached;
    const path = new Path2D();
    const size = face - right;
    const height = source.height;
    for (let frame = 0; frame < source.width; frame += width) {
      path.rect(frame + face, 0, width - face, height);
      const data = source.getContext('2d')!.getImageData(frame + right + 1, 0, size, height).data;
      const queue: number[] = [];
      for (let i = size - 1; i < size * height; i += size) queue.push(i);
      while (queue.length) {
        const i = queue.pop()!;
        if (!data[i * 4 + 3]) continue;
        data[i * 4 + 3] = 0;
        const x = i % size;
        path.rect(frame + right + 1 + x, Math.floor(i / size), 1, 1);
        queue.push(i - size, i + size);
        if (x) queue.push(i - 1, i - 1 - size, i - 1 + size);
        if (x + 1 < size) queue.push(i + 1, i + 1 - size, i + 1 + size);
      }
    }
    Layers.masks.set(source, path);
    return path;
  }

  private static portrait(image: HTMLCanvasElement, layer: LayerConfig, { rects }: { rects: { subspriteWidth: number } }) {
    const width = rects.subspriteWidth;
    const root = layer.npcRoot && dol.renderer.ImageCaches[layer.npcRoot];
    const shape = root && Layers.shape(root, width, layer.npcModel);
    if (shape && shape.face > 0 && shape.right >= 0) {
      const ctx = image.getContext('2d')!;
      ctx.save();
      ctx.clip(Layers.closeUp(layer.image, width, shape.right, shape.face));
      ctx.clearRect(0, 0, image.width, image.height);
      ctx.restore();
    }
    if (!layer.npcFlip) return image;
    const axis = shape?.axis ?? width;
    const start = Math.max(0, axis - width);
    const size = Math.min(width, axis) - start;
    const target = dol.renderer.createCanvas(image.width, image.height);
    target.scale(-1, 1);
    for (let frame = 0; frame < image.width; frame += width) {
      const x = Math.min(frame, image.width - width);
      target.drawImage(image, x + start, 0, size, image.height, -x - axis + start, 0, size, image.height);
    }
    return target.canvas;
  }

  public static installMask(): void {
    const pipeline = dol.renderer.RenderingPipeline;
    if (pipeline.some((step: { name: string }) => step.name === 'npc-drip-mask')) return;
    const index = pipeline.findIndex((step: { name: string }) => step.name === 'mask');
    if (index < 0) return;
    pipeline.push({
      name: 'npc-portrait',
      condition: (layer: LayerConfig) => layer.npcModel || layer.npcFlip,
      render: Layers.portrait
    });
    const masks = new WeakMap<object, Map<string, HTMLCanvasElement>>();
    pipeline.splice(index, 0, {
      name: 'npc-drip-mask',
      condition: (layer: any) => !!layer.repeat_mask && layer.mask?.width > 0,
      render(image: HTMLCanvasElement, layer: any, context: any) {
        const source = layer.mask;
        let cached = masks.get(source);
        if (!cached) masks.set(source, (cached = new Map()));
        const key = `${image.width}|${image.height}`;
        let mask = cached.get(key);
        if (!mask) {
          const stencil = dol.renderer.createCanvas(image.width, image.height);
          for (let x = 0; x < image.width; x += source.width) stencil.drawImage(source, x, 0);
          mask = stencil.canvas;
          if (cached.size >= 8) cached.clear();
          cached.set(key, mask!);
        }
        context.layer = { ...layer, mask, maskOffsets: [] };
        return image;
      }
    });
  }

  public static pet(slot: 'nnpc' | 'previous'): CanvasLayerMap {
    const previous = 'nnpc_previous_';
    return Object.fromEntries(Object.entries(Layers.main).filter(([name]) => (slot === 'previous' ? name.startsWith(previous) : name.startsWith('nnpc_') && !name.startsWith(previous))));
  }
}
