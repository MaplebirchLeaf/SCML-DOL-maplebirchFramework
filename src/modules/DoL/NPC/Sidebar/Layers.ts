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
    srcfn: (options: NPCSidebarOptions) => options.maplebirch!.nnpc!.portrait,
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

  public static installMask(): void {
    const pipeline = dol.renderer.RenderingPipeline;
    if (pipeline.some((step: { name: string }) => step.name === 'npc-drip-mask')) return;
    const index = pipeline.findIndex((step: { name: string }) => step.name === 'mask');
    if (index < 0) return;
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
