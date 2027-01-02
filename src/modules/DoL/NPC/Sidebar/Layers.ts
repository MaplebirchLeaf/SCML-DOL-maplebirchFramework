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

type Sprite = HTMLCanvasElement | HTMLImageElement | ImageBitmap;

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

  private static readonly shapes = new WeakMap<Sprite, { width: number; model: boolean; axis: number; right: number; face: number }>();
  private static readonly masks = new WeakMap<Sprite, { width: number; right: number; face: number; path: Path2D }>();
  private static readonly unreadable = new WeakSet<Sprite>();

  private static reader(source: Sprite) {
    if (Layers.unreadable.has(source)) return;
    const canvas: HTMLCanvasElement = dol.renderer.ensureCanvas(source);
    const context = canvas.getContext('2d');
    if (!context) return;
    return (x: number, width: number) => {
      try {
        return context.getImageData(x, 0, width, canvas.height).data;
      } catch (error) {
        if (!(error instanceof DOMException && error.name === 'SecurityError')) throw error;
        Layers.unreadable.add(source);
      }
    };
  }

  private static shape(root: Sprite, width: number, model: boolean) {
    const cached = Layers.shapes.get(root);
    if (cached && cached.width === width && cached.model === model) return cached;
    const pixels = Layers.reader(root)?.(0, width);
    if (!pixels) return;
    const used = new Uint8Array(width);
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i]) used[(i >> 2) % width] = 1;

    const middle = width >> 1;
    const face = model && !used[middle] ? used.indexOf(1, middle) : -1;
    const left = used.indexOf(1);
    const right = used.lastIndexOf(1, face > 0 ? middle : width - 1);
    const shape = { width, model, axis: right >= 0 ? left + right + 1 : width, right, face };
    Layers.shapes.set(root, shape);
    return shape;
  }

  private static closeUp(source: Sprite, width: number, right: number, face: number) {
    const cached = Layers.masks.get(source);
    if (cached && cached.width === width && cached.right === right && cached.face === face) return cached.path;
    const read = Layers.reader(source);
    if (!read) return;
    const path = new Path2D();
    const size = face - right;
    const height = source.height;
    for (let frame = 0; frame < source.width; frame += width) {
      path.rect(frame + face, 0, width - face, height);
      const data = read(frame + right + 1, size);
      if (!data) return;
      const spans: number[] = [];
      const scan = (y: number, from: number, to: number) => {
        const row = y * size;
        for (let x = from; x <= to; x++) {
          if (!data[(row + x) * 4 + 3]) continue;
          let start = x;
          while (start > 0 && data[(row + start - 1) * 4 + 3]) start--;
          while (x + 1 < size && data[(row + x + 1) * 4 + 3]) x++;
          data.fill(0, (row + start) * 4, (row + x + 1) * 4);
          path.rect(frame + right + 1 + start, y, x - start + 1, 1);
          spans.push(y, Math.max(0, start - 1), Math.min(size - 1, x + 1));
        }
      };
      for (let y = 0; y < height; y++) scan(y, size - 1, size - 1);
      while (spans.length) {
        const to = spans.pop()!;
        const from = spans.pop()!;
        const y = spans.pop()!;
        if (y > 0) scan(y - 1, from, to);
        if (y + 1 < height) scan(y + 1, from, to);
      }
    }
    Layers.masks.set(source, { width, right, face, path });
    return path;
  }

  private static portrait(image: HTMLCanvasElement, layer: LayerConfig, { rects }: { rects: { subspriteWidth: number } }) {
    const width = rects.subspriteWidth;
    const root = layer.npcRoot && (layer.npcRoot === layer.src ? layer.image : dol.renderer.ImageCaches[layer.npcRoot]);
    const shape = root && Layers.shape(root, width, layer.npcModel);
    const mask = shape && shape.face > 0 && shape.right >= 0 && Layers.closeUp(layer.image, width, shape.right, shape.face);
    if (mask) {
      const ctx = image.getContext('2d')!;
      ctx.save();
      ctx.clip(mask);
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
