// ./src/modules/NPC/SidebarConfig/face_layers.ts

import maplebirch from '../../../core';
import Layer from './Layer';

import type { LayerOptions } from '../Sidebar/Model';

const face_layers = {
  nnpc_face_main: Layer.clothes('face', 'main', {
    zfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const face = nnpc.clothes.face;
      if (Layer.isAlt(face) && (face.type.includes('cool') || face.type.includes('glasses'))) return maplebirch.char.ZIndices.over_head + nnpc.position;
      return maplebirch.char.ZIndices.facewear + nnpc.position;
    }
  }),

  nnpc_face_acc: Layer.clothes('face', 'acc', {
    zfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const face = nnpc.clothes.face;
      if (Layer.isAlt(face) && (face.type.includes('cool') || face.type.includes('glasses'))) return maplebirch.char.ZIndices.over_head + nnpc.position;
      return maplebirch.char.ZIndices.facewear + nnpc.position;
    }
  }),

  nnpc_face_back: Layer.back('face'),
  nnpc_face_back_acc: Layer.backAccessory('face')
};

export default face_layers;
