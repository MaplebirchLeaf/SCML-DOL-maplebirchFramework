import maplebirch from '../../../core';
import dol from '../../../host/DoL';
import Model, { type NPCSidebarOptions } from './Model';
import Portraits from './Portraits';
import Layer from '../SidebarConfig/Layer';
import base_layers from '../SidebarConfig/base_layers';
import fluids_layers from '../SidebarConfig/fluids_layers';
import head_layers from '../SidebarConfig/head_layers';
import face_layers from '../SidebarConfig/face_layers';
import neck_layers from '../SidebarConfig/neck_layers';
import upper_layers from '../SidebarConfig/upper_layers';
import lower_layers from '../SidebarConfig/lower_layers';
import hands_layers from '../SidebarConfig/hands_layers';
import handheld_layers from '../SidebarConfig/handheld_layers';
import legs_layers from '../SidebarConfig/legs_layers';
import feet_layers from '../SidebarConfig/feet_layers';
import transformation_layers from '../SidebarConfig/transformation_layers';

const npc_layers = {
  ...base_layers,
  ...fluids_layers,
  ...head_layers,
  ...face_layers,
  ...neck_layers,
  ...upper_layers,
  ...lower_layers,
  ...hands_layers,
  ...handheld_layers,
  ...legs_layers,
  ...feet_layers,
  ...transformation_layers,
  nnpc_genitals: Layer.clothes('genitals', 'main', {
    srcfn: (options: NPCSidebarOptions) => {
      const nnpc = options.maplebirch!.nnpc!;
      const genitals = nnpc.clothes.genitals;
      return `img/clothes/genitals/${genitals.variable}/${genitals.integrity}.png`;
    },

    showfn: (options: NPCSidebarOptions) => {
      const nnpc = options.maplebirch!.nnpc!;
      const clothes = nnpc.clothes;
      if (!nnpc.show || !nnpc.model) return false;
      if (!clothes?.genitals) return false;
      if (clothes.genitals.index <= 0) return false;
      if (clothes.genitals.mainImage === 0) return false;
      if (Array.isArray(clothes.genitals.hideUnderLower) && clothes.genitals.hideUnderLower.includes(clothes.under_lower?.name)) return false;
      return true;
    },

    zfn: (options: NPCSidebarOptions) => {
      const nnpc = options.maplebirch!.nnpc!;
      return (nnpc.crotch_exposed ? maplebirch.char.ZIndices.penis_chastity + 0.1 : maplebirch.char.ZIndices.penisunderclothes + 0.1) + nnpc.position;
    }
  }),

  nnpc_sidebar: {
    srcfn: (options: NPCSidebarOptions) => {
      const nnpc = options.maplebirch!.nnpc!;
      const selected = dol.variables.options.maplebirch.npcsidebar.display[nnpc.name];
      if (!selected || selected === 'none' || maplebirch.npc.Clothes.art.has(nnpc.name, selected)) return '';
      return Portraits.resolve(nnpc, selected);
    },

    showfn: (options: NPCSidebarOptions) => {
      const nnpc = options.maplebirch!.nnpc!;
      return !!nnpc.show && !nnpc.model && !!nnpc.name && dol.setup.NPCNameList.includes(nnpc.name);
    },

    zfn: (options: NPCSidebarOptions) => {
      return options.maplebirch!.nnpc!.position;
    },

    animation: 'idle'
  }
};

export default class Layers {
  public static readonly main = { ...npc_layers, ...Layers.previous(npc_layers) };

  private static previous(layers: Record<string, any>) {
    const remap_filters = (value: unknown) => (Array.isArray(value) ? value.map(Layer.previousFilter) : value);
    const result: Record<string, any> = {};
    for (const [name, layer] of Object.entries(layers)) {
      const copy = { ...layer };
      if (copy.filters) copy.filters = remap_filters(copy.filters);
      for (const [key, fn] of Object.entries(copy)) {
        if (typeof fn !== 'function' || !key.endsWith('fn')) continue;
        copy[key] = function (options: NPCSidebarOptions, ...args: any[]) {
          if (!options.maplebirch?.previous) return key === 'showfn' ? false : undefined;
          const value = fn.call(this, Model.previous(options), ...args);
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
