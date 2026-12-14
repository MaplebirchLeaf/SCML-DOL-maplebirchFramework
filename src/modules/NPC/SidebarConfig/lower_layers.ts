// ./src/modules/NPC/SidebarConfig/lower_layers.ts

import maplebirch from '../../../core';
import Layer from './Layer';

import type { LayerOptions } from '../Sidebar/Model';

const lower_layers = {
  nnpc_over_lower_main: Layer.clothes('over_lower', 'main'),
  nnpc_over_lower_acc: Layer.clothes('over_lower', 'acc'),
  nnpc_over_lower_detail: Layer.clothes('over_lower', 'detail'),
  nnpc_over_lower_back: Layer.back('over_lower'),

  nnpc_lower_main: Layer.clothes('lower', 'main', {
    masksrcfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.lower_mask;
    },

    zfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const lower = nnpc.clothes.lower;
      const base = lower.type.includes('overalls') || lower.type.includes('covered') ? maplebirch.char.ZIndices.lower_cover : maplebirch.char.ZIndices.lower;
      const fallback = lower.high_img ? maplebirch.char.ZIndices.lower_high : base;
      return Layer.zIndex(maplebirch.char.ZIndices, lower, fallback) + nnpc.position;
    }
  }),

  nnpc_lower_acc: Layer.clothes('lower', 'acc', {
    masksrcfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.lower_mask;
    },

    srcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const clothes = nnpc.clothes;
      const lower = clothes.lower;
      const folder = Layer.folder('lower');
      const secondary = clothes.upper.name === 'school blouse' && lower.name.includes('pinafore') ? '-under' : '';
      const integrity = lower.accessory_integrity_img ? `-${lower.integrity}` : secondary;
      const pattern = lower.pattern && lower.pattern_layer === 'secondary' ? `-${lower.pattern.replace(/ /g, '-')}` : '';
      return `img/clothes/${folder}/${lower.variable}/acc${integrity}${pattern}.png`;
    },

    zfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const lower = nnpc.clothes.lower;
      const fallback =
        lower.name.includes('ballgown') || lower.name.includes('pinafore')
          ? maplebirch.char.ZIndices.upper_top
          : lower.type.includes('overalls') || lower.type.includes('covered')
            ? maplebirch.char.ZIndices.lower_cover
            : maplebirch.char.ZIndices.lower;
      return Layer.zIndex(maplebirch.char.ZIndices, lower, fallback) + nnpc.position;
    }
  }),

  nnpc_lower_detail: Layer.clothes('lower', 'detail', {
    masksrcfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.lower_mask;
    },

    zfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const lower = nnpc.clothes.lower;
      const fallback = lower.type.includes('overalls') ? maplebirch.char.ZIndices.lower_high : maplebirch.char.ZIndices.lower;
      return Layer.zIndex(maplebirch.char.ZIndices, lower, fallback) + nnpc.position;
    }
  }),

  nnpc_lower_breasts: Layer.breasts('lower', 'main', {
    zfn: (options: LayerOptions) => {
      return maplebirch.char.ZIndices.lower_high + options.maplebirch.nnpc.position;
    }
  }),

  nnpc_lower_breasts_acc: Layer.breasts('lower', 'acc', {
    zfn: (options: LayerOptions) => {
      return maplebirch.char.ZIndices.lower_high + options.maplebirch.nnpc.position;
    }
  }),

  nnpc_lower_penis: {
    masksrcfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.close_up_mask;
    },

    srcfn: (options: LayerOptions) => {
      const lower = options.maplebirch.nnpc.clothes.lower;
      const folder = Layer.folder('lower');
      return `img/clothes/${folder}/${lower.variable}/penis.png`;
    },

    showfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const lower = nnpc.clothes.lower;
      return lower.penis_img === 1 && nnpc.calculate_penis_bulge(nnpc) - 6 > 0 && nnpc.show && nnpc.model;
    },

    zfn: (options: LayerOptions) => {
      return maplebirch.char.ZIndices.lower_top + options.maplebirch.nnpc.position;
    },

    dxfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dxfn;
    },

    dyfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dyfn;
    },

    filters: ['nnpc_lower'],
    animation: 'idle'
  },

  nnpc_lower_penis_acc: {
    masksrcfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.close_up_mask;
    },

    srcfn: (options: LayerOptions) => {
      const lower = options.maplebirch.nnpc.clothes.lower;
      const folder = Layer.folder('lower');
      return `img/clothes/${folder}/${lower.variable}/acc-penis.png`;
    },

    showfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const lower = nnpc.clothes.lower;
      return lower.penis_acc_img === 1 && lower.accessory === 1 && nnpc.calculate_penis_bulge(nnpc) - 6 > 0 && nnpc.show && nnpc.model;
    },

    zfn: (options: LayerOptions) => {
      return maplebirch.char.ZIndices.lower_top + options.maplebirch.nnpc.position;
    },

    dxfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dxfn;
    },

    dyfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dyfn;
    },

    filters: ['nnpc_lower_acc'],
    animation: 'idle'
  },

  nnpc_lower_back: Layer.back('lower', {
    zfn: (options: LayerOptions) => {
      return maplebirch.char.ZIndices.back_lower + options.maplebirch.nnpc.position;
    }
  }),

  nnpc_lower_back_acc: Layer.backAccessory('lower', {
    zfn: (options: LayerOptions) => {
      return maplebirch.char.ZIndices.back_lower + options.maplebirch.nnpc.position;
    }
  }),

  nnpc_under_lower_main: Layer.clothes('under_lower', 'main', {
    zfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      if (nnpc.clothes.lower.high_img) return maplebirch.char.ZIndices.under_lower_high + nnpc.position;
      return maplebirch.char.ZIndices.under_lower + nnpc.position;
    }
  }),

  nnpc_under_lower_acc: Layer.clothes('under_lower', 'acc'),
  nnpc_under_lower_detail: Layer.clothes('under_lower', 'detail'),

  nnpc_under_lower_penis: {
    masksrcfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.close_up_mask;
    },

    srcfn: (options: LayerOptions) => {
      const underLower = options.maplebirch.nnpc.clothes.under_lower;
      const folder = Layer.folder('under_lower');
      return `img/clothes/${folder}/${underLower.variable}/penis.png`;
    },

    showfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const underLower = nnpc.clothes.under_lower;
      return underLower.penis_img === 1 && nnpc.calculate_penis_bulge(nnpc) > 0 && nnpc.show && nnpc.model;
    },

    zfn: (options: LayerOptions) => {
      return maplebirch.char.ZIndices.under_lower_top + options.maplebirch.nnpc.position;
    },

    dxfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dxfn;
    },

    dyfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dyfn;
    },

    filters: ['nnpc_under_lower'],
    animation: 'idle'
  },

  nnpc_under_lower_penis_acc: {
    masksrcfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.close_up_mask;
    },

    srcfn: (options: LayerOptions) => {
      const underLower = options.maplebirch.nnpc.clothes.under_lower;
      const folder = Layer.folder('under_lower');
      return `img/clothes/${folder}/${underLower.variable}/acc-penis.png`;
    },

    showfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const underLower = nnpc.clothes.under_lower;
      return underLower.penis_acc_img === 1 && underLower.accessory === 1 && nnpc.calculate_penis_bulge(nnpc) > 0 && nnpc.show && nnpc.model;
    },

    zfn: (options: LayerOptions) => {
      return maplebirch.char.ZIndices.under_lower_top + options.maplebirch.nnpc.position;
    },

    dxfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dxfn;
    },

    dyfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dyfn;
    },

    filters: ['nnpc_under_lower_acc'],
    animation: 'idle'
  }
};

export default lower_layers;
