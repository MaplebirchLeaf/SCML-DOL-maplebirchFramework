// ./src/modules/NPC/SidebarConfig/feet_layers.ts

import maplebirch from '../../../core';
import Layer from './Layer';

import type { LayerOptions } from '../Sidebar/Model';

const feet_layers = {
  nnpc_feet_main: Layer.clothes('feet', 'main', {
    zfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const tucked = nnpc.lower_tucked && !nnpc.clothes.lower.notuck && !nnpc.clothes.feet.notuck;
      if (tucked) return maplebirch.char.ZIndices.lower_tucked_feet + nnpc.position;
      return maplebirch.char.ZIndices.feet + nnpc.position;
    }
  }),

  nnpc_feet_acc: Layer.clothes('feet', 'acc', {
    zfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const tucked = nnpc.lower_tucked && !nnpc.clothes.lower.notuck && !nnpc.clothes.feet.notuck;
      if (tucked) return maplebirch.char.ZIndices.lower_tucked_feet + nnpc.position;
      return maplebirch.char.ZIndices.feet + nnpc.position;
    }
  }),

  nnpc_feet_details: Layer.clothes('feet', 'detail'),
  nnpc_feet_back: Layer.back('feet'),
  nnpc_feet_back_acc: Layer.backAccessory('feet')
};

export default feet_layers;
