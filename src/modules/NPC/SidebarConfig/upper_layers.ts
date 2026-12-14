// ./src/modules/NPC/SidebarConfig/upper_layers.ts

import maplebirch from '../../../core';
import Layer from './Layer';

import type { LayerOptions } from '../Sidebar/Model';

const upper_layers = {
  nnpc_over_upper_main: Layer.clothes('over_upper', 'main'),
  nnpc_over_upper_acc: Layer.clothes('over_upper', 'acc'),
  nnpc_over_upper_detail: Layer.clothes('over_upper', 'detail'),
  nnpc_over_upper_breasts: Layer.breasts('over_upper', 'main'),
  nnpc_over_upper_leftarm: Layer.arm('over_upper', 'left', {
    zfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return maplebirch.char.ZIndices.over_upper_arms + (nnpc.arm_left === 'cover' ? 0.9 : 0) + nnpc.position;
    }
  }),
  nnpc_over_upper_rightarm: Layer.arm('over_upper', 'right', {
    zfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return maplebirch.char.ZIndices.over_upper_arms + (['cover', 'hold'].includes(nnpc.arm_right) ? 0.9 : 0) + nnpc.position;
    }
  }),
  nnpc_over_upper_back: Layer.back('over_upper', {
    zfn: (options: LayerOptions) => {
      return maplebirch.char.ZIndices.back_lower - 10 + options.maplebirch.nnpc.position;
    }
  }),

  nnpc_upper_main: Layer.clothes('upper', 'main', {
    masksrcfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.upper_mask;
    },

    zfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      if (nnpc.clothes.upper.name === 'cocoon') return maplebirch.char.ZIndices.over_head + nnpc.position;
      return nnpc.zupper;
    }
  }),

  nnpc_upper_acc: Layer.clothes('upper', 'acc', {
    masksrcfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.upper_mask;
    },

    zfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.zupper;
    }
  }),

  nnpc_upper_detail: Layer.clothes('upper', 'detail', {
    zfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.zupper;
    }
  }),

  nnpc_upper_breasts: Layer.breasts('upper', 'main', {
    zfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.zupper;
    }
  }),

  nnpc_upper_breasts_acc: Layer.breasts('upper', 'acc', {
    zfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.zupper;
    }
  }),

  nnpc_upper_breasts_detail: Layer.breasts('upper', 'detail', {
    zfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.zupper;
    }
  }),

  nnpc_upper_leftarm: Layer.arm('upper', 'left', {
    zfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.zupperleft;
    }
  }),

  nnpc_upper_rightarm: Layer.arm('upper', 'right', {
    zfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.zupperright;
    }
  }),

  nnpc_upper_leftarm_acc: Layer.armAccessory('upper', 'left', {
    zfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.zupperleft;
    }
  }),

  nnpc_upper_rightarm_acc: Layer.armAccessory('upper', 'right', {
    zfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.zupperright;
    }
  }),

  nnpc_upper_back: Layer.back('upper', {
    zfn: (options: LayerOptions) => {
      return maplebirch.char.ZIndices.back_lower + options.maplebirch.nnpc.position;
    }
  }),

  nnpc_under_upper_main: Layer.clothes('under_upper', 'main'),
  nnpc_under_upper_acc: Layer.clothes('under_upper', 'acc'),
  nnpc_under_upper_breasts: Layer.breasts('under_upper', 'main'),
  nnpc_under_upper_breasts_acc: Layer.breasts('under_upper', 'acc'),

  nnpc_under_upper_breasts_detail: Layer.breasts('under_upper', 'detail', {
    zfn: (options: LayerOptions) => {
      return maplebirch.char.ZIndices.under_upper + options.maplebirch.nnpc.position;
    }
  }),

  nnpc_under_upper_leftarm: Layer.arm('under_upper', 'left', {
    zfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return nnpc.arm_left === 'cover' ? nnpc.zupperleft - 1 : maplebirch.char.ZIndices.under_upper_arms + nnpc.position;
    }
  }),
  nnpc_under_upper_rightarm: Layer.arm('under_upper', 'right', {
    zfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return ['cover', 'hold'].includes(nnpc.arm_right) ? nnpc.zupperright - 1 : maplebirch.char.ZIndices.under_upper_arms + nnpc.position;
    }
  }),
  nnpc_under_upper_leftarm_acc: Layer.armAccessory('under_upper', 'left', {
    zfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return nnpc.arm_left === 'cover' ? nnpc.zupperleft - 1 : maplebirch.char.ZIndices.under_upper_arms + nnpc.position;
    }
  }),
  nnpc_under_upper_rightarm_acc: Layer.armAccessory('under_upper', 'right', {
    zfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return ['cover', 'hold'].includes(nnpc.arm_right) ? nnpc.zupperright - 1 : maplebirch.char.ZIndices.under_upper_arms + nnpc.position;
    }
  }),
  nnpc_under_upper_back: Layer.back('under_upper')
};

export default upper_layers;
