// ./src/modules/NPC/SidebarConfig/legs_layers.ts

import maplebirch from '../../../core';
import Layer from './Layer';

import type { LayerOptions } from '../Sidebar/Model';

const legs_layers = {
  nnpc_legs_main: Layer.clothes('legs', 'main', {
    masksrcfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.legs_mask;
    },

    zfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const normal = (nnpc.clothes.under_lower.set === nnpc.clothes.under_upper.set || nnpc.clothes.under_lower.high_img === 1) && nnpc.clothes.legs.high_img !== 1 && nnpc.show && nnpc.model;
      if (normal) return maplebirch.char.ZIndices.legs + nnpc.position;
      return maplebirch.char.ZIndices.legs_high + nnpc.position;
    }
  }),

  nnpc_legs_acc: Layer.clothes('legs', 'acc', {
    masksrcfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.legs_mask;
    },

    zfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const normal = (nnpc.clothes.under_lower.set === nnpc.clothes.under_upper.set || nnpc.clothes.under_lower.high_img === 1) && nnpc.show && nnpc.model;
      if (normal) return maplebirch.char.ZIndices.legs + nnpc.position;
      return maplebirch.char.ZIndices.legs_high + nnpc.position;
    }
  }),

  nnpc_legs_detail: Layer.clothes('legs', 'detail'),
  nnpc_legs_back: Layer.back('legs'),
  nnpc_legs_back_acc: Layer.backAccessory('legs')
};

export default legs_layers;
