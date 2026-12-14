// ./src/modules/NPC/SidebarConfig/neck_layers.ts

import maplebirch from '../../../core';
import Layer from './Layer';

import type { LayerOptions } from '../Sidebar/Model';

const neck_layers = {
  nnpc_neck_main: Layer.clothes('neck', 'main', {
    masksrcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      if (nnpc.high_waist_suspenders) return [nnpc.close_up_mask, 'img/clothes/neck/suspenders/mask.png'];
      return nnpc.close_up_mask;
    },

    srcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const neck = nnpc.clothes.neck;
      const upper = nnpc.clothes.upper;
      const collar =
        neck.has_collar === 1 && upper.has_collar === 1 && !(upper.name === 'dress shirt' && Layer.isAlt(upper))
          ? '-nocollar'
          : neck.name === 'sailor ribbon' && upper.name === 'serafuku'
            ? '-serafuku'
            : '';
      const pattern = neck.pattern && !['tertiary', 'secondary'].includes(neck.pattern_layer ?? '') ? `-${neck.pattern.replace(/ /g, '-')}` : '';
      const alt = Layer.isAlt(neck) ? '-alt' : '';
      return `img/clothes/neck/${neck.variable}/${neck.integrity}${collar}${pattern}${alt}.png`;
    },

    showfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const neck = nnpc.clothes.neck;
      return neck.index > 0 && neck.mainImage !== 0 && !nnpc.hide_all && nnpc.show && nnpc.model;
    },

    zfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const fallback = nnpc.hood_mask ? maplebirch.char.ZIndices.collar : maplebirch.char.ZIndices.neck;
      return Layer.zIndex(maplebirch.char.ZIndices, nnpc.clothes.neck, fallback) + nnpc.position;
    }
  }),

  nnpc_neck_acc: Layer.clothes('neck', 'acc', {
    srcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const neck = nnpc.clothes.neck;
      const integrity = neck.accessory_integrity_img ? `-${neck.integrity}` : '';
      const pattern = neck.pattern && neck.pattern_layer === 'secondary' ? `-${neck.pattern.replace(/ /g, '-')}` : '';
      const alt = Layer.isAlt(neck) ? '-alt' : '';
      return `img/clothes/neck/${neck.variable}/acc${integrity}${pattern}${alt}.png`;
    },

    showfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const neck = nnpc.clothes.neck;
      return neck.index > 0 && neck.accImage !== 0 && neck.accessory === 1 && !nnpc.hide_leash && !nnpc.hide_all && nnpc.show && nnpc.model;
    },

    zfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const head = nnpc.clothes.head;
      const upper = nnpc.clothes.upper;
      const covered = head.mask_img === 1 && !(upper.hoodposition === 'down' && head.hood && head.outfitSecondary != null);
      const fallback = covered ? maplebirch.char.ZIndices.collar : maplebirch.char.ZIndices.neck;
      return Layer.zIndex(maplebirch.char.ZIndices, nnpc.clothes.neck, fallback) + nnpc.position;
    },

    dyfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return (nnpc.high_waist_suspenders ? -8 : 0) + nnpc.dyfn;
    }
  })
};

export default neck_layers;
