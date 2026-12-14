// ./src/modules/NPC/SidebarConfig/head_layers.ts

import Layer from './Layer';

import type { LayerOptions } from '../Sidebar/Model';

const head_layers = {
  nnpc_over_head_main: Layer.clothes('over_head', 'main'),
  nnpc_over_head_acc: Layer.clothes('over_head', 'acc'),
  nnpc_over_head_back: Layer.back('over_head'),
  nnpc_over_head_back_acc: Layer.backAccessory('over_head'),

  nnpc_head_main: Layer.clothes('head', 'main', {
    srcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const head = nnpc.clothes.head;
      const integrity = head.accessory_integrity_img ? nnpc.clothes.upper.integrity : head.integrity;
      const pattern = head.pattern && !['tertiary', 'secondary'].includes(head.pattern_layer ?? '') ? `-${head.pattern.replace(/ /g, '-')}` : '';
      const alt = Layer.isAlt(head, 'full') ? '-alt' : '';
      return `img/clothes/head/${head.variable}/${integrity}${pattern}${alt}.png`;
    },

    showfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return nnpc.clothes.head.index > 0 && nnpc.clothes.head.mainImage !== 0 && !nnpc.hide_all && nnpc.show && nnpc.model;
    },

    masksrcfn: (options: LayerOptions) => Layer.headMask(options)
  }),

  nnpc_head_acc: Layer.clothes('head', 'acc', {
    srcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const head = nnpc.clothes.head;
      const integrity = head.accessory_integrity_img ? `-${nnpc.clothes.upper.integrity}` : '';
      const pattern = head.pattern && head.pattern_layer === 'secondary' ? `-${head.pattern.replace(/ /g, '-')}` : '';
      return `img/clothes/head/${head.variable}/acc${integrity}${pattern}.png`;
    },

    showfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const head = nnpc.clothes.head;
      return head.index > 0 && head.accImage !== 0 && head.accessory === 1 && !nnpc.hide_head_acc && !nnpc.hide_all && nnpc.show && nnpc.model;
    },

    masksrcfn: (options: LayerOptions) => Layer.headMask(options)
  }),

  nnpc_head_detail: Layer.clothes('head', 'detail', {
    srcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const head = nnpc.clothes.head;
      const pattern = head.pattern ? head.pattern.replace(/ /g, '-') : '';
      return `img/clothes/head/${head.variable}/${pattern}.png`;
    },

    showfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const head = nnpc.clothes.head;
      return head.index > 0 && head.mainImage !== 0 && head.pattern_layer === 'tertiary' && !!head.pattern && !nnpc.hide_all && nnpc.show && nnpc.model;
    },

    masksrcfn: (options: LayerOptions) => Layer.headMask(options)
  }),

  nnpc_head_back: Layer.back('head', { masksrcfn: (options: LayerOptions) => Layer.headMask(options, true) }),
  nnpc_head_back_acc: Layer.backAccessory('head', { masksrcfn: (options: LayerOptions) => Layer.headMask(options, true) })
};

export default head_layers;
