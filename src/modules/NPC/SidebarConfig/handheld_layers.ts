// ./src/modules/NPC/SidebarConfig/handheld_layers.ts

import maplebirch from '../../../core';
import Layer from './Layer';

import type { LayerOptions } from '../Sidebar/Model';

const handheld_layers = {
  nnpc_handheld_main: Layer.handheld('main', {
    filtersfn: (options: LayerOptions) => {
      const handheld = options.maplebirch.nnpc.clothes.handheld;
      if (handheld.variable === 'feather' && handheld.colour === 'grey') return ['nnpc_hair'];
      return ['nnpc_handheld'];
    },

    animationfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.handheld_animation;
    }
  }),

  nnpc_handheld_acc: Layer.handheld('acc'),
  nnpc_handheld_detail: Layer.handheld('detail'),

  nnpc_handheld_left: {
    masksrcfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.close_up_mask;
    },

    srcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const handheld = nnpc.clothes.handheld;
      const cover = nnpc.arm_left === 'cover' ? 'left-cover' : 'left';
      const directory = handheld.type.includes('prop') ? 'props' : 'handheld';
      const category =
        directory === 'props'
          ? (handheld.type.find((type: string) => ['food', 'ingredient', 'recipe', 'tending', 'antique', 'sex toy', 'child toy', 'book', 'furniture'].includes(type)) || 'general') + '/'
          : '';
      return `img/clothes/${directory}/${category}${handheld.variable}/${cover}.png`;
    },

    showfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const handheld = nnpc.clothes.handheld;
      return handheld.index > 0 && handheld.leftImage === 1 && nnpc.arm_left !== 'none' && !nnpc.hide_all && nnpc.show && nnpc.model;
    },

    zfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      if (nnpc.arm_left === 'cover') return maplebirch.char.ZIndices.hands + nnpc.position;
      return nnpc.zarms + 0.2;
    },

    dxfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dxfn;
    },

    dyfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dyfn;
    },

    filters: ['nnpc_handheld']
  },

  nnpc_handheld_left_acc: {
    masksrcfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.close_up_mask;
    },

    srcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const handheld = nnpc.clothes.handheld;
      const cover = nnpc.arm_left === 'cover' ? 'left-cover' : 'left';
      const directory = handheld.type.includes('prop') ? 'props' : 'handheld';
      const category =
        directory === 'props'
          ? (handheld.type.find((type: string) => ['food', 'ingredient', 'recipe', 'tending', 'antique', 'sex toy', 'child toy', 'book', 'furniture'].includes(type)) || 'general') + '/'
          : '';
      return `img/clothes/${directory}/${category}${handheld.variable}/${cover}-acc.png`;
    },

    showfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const handheld = nnpc.clothes.handheld;
      return handheld.index > 0 && handheld.leftImage === 1 && handheld.accessory === 1 && nnpc.arm_left !== 'none' && !nnpc.hide_all && nnpc.show && nnpc.model;
    },

    zfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      if (nnpc.arm_left === 'cover') return maplebirch.char.ZIndices.hands + nnpc.position;
      return nnpc.zarms + 0.2;
    },

    dxfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dxfn;
    },

    dyfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dyfn;
    },

    filters: ['nnpc_handheld_acc']
  },

  nnpc_handheld_back: Layer.back('handheld'),

  nnpc_handheld_back_acc: Layer.backAccessory('handheld', {
    zfn: (options: LayerOptions) => {
      return maplebirch.char.ZIndices.over_head_back + options.maplebirch.nnpc.position;
    }
  })
};

export default handheld_layers;
