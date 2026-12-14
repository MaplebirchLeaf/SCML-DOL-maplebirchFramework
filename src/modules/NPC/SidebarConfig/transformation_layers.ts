// ./src/modules/NPC/SidebarConfig/transformation_layers.ts

import maplebirch from '../../../core';
import Layer from './Layer';

import type { LayerOptions } from '../Sidebar/Model';

class Form {
  public static z(name: string) {
    return (maplebirch.char.ZIndices as Record<string, number>)[name];
  }
  public static enabled(value: unknown) {
    return typeof value === 'string' && value.length > 0 && value !== 'disabled' && value !== 'hidden';
  }

  public static filters(type: string, part: string, hair = true) {
    return (options: LayerOptions): CanvasLayerFilter[] => {
      const filter = options.maplebirch.nnpc.tf_filters?.[`${type}_${part}`];
      return filter ? [filter] : hair ? ['nnpc_hair'] : [];
    };
  }

  public static basic(overrides: LayerConfig = {}) {
    const { masksrcfn, ...layerOverrides } = overrides;
    return {
      animation: 'idle',
      dxfn: (options: LayerOptions) => options.maplebirch.nnpc.dxfn,
      dyfn: (options: LayerOptions) => options.maplebirch.nnpc.dyfn,
      masksrcfn: (options: LayerOptions) => Layer.mask(options, masksrcfn ? masksrcfn(options) : Layer.kaijuMask(options)),
      ...layerOverrides
    };
  }

  public static part(type: string, folder: string, name: string, overrides: LayerConfig = {}) {
    return Form.basic({
      filtersfn: Form.filters(type, name),
      srcfn: (options: LayerOptions) => {
        const value = options.maplebirch.nnpc[`${type}_${name}_type`];
        return `img/transformations/${type}/${folder}/${folder === name ? value : `${name}-${value}`}.png`;
      },
      showfn: (options: LayerOptions) => {
        const data = options.maplebirch.nnpc;
        return !!data.show && !!data.show_tf && !!data.model && !data.hide_all && Form.enabled(data[`${type}_${name}_type`]);
      },
      zfn: (options: LayerOptions) => Form.z('lower') + options.maplebirch.nnpc.position,
      ...overrides
    });
  }

  public static wings(side: 'left' | 'right', type: string, hair: boolean) {
    return Form.basic({
      filtersfn: Form.filters(type, 'wings', hair),
      srcfn: (options: LayerOptions) => {
        const data = options.maplebirch.nnpc;
        const state = data[`${type}_wing_${side}`];
        return `img/transformations/${type}/wings-${state}/${data[`${type}_wings_type`]}${state === 'cover' ? `-${side}` : ''}.png`;
      },
      showfn: (options: LayerOptions) => {
        const data = options.maplebirch.nnpc;
        return !!data.show && !!data.show_tf && !!data.model && !data.hide_all && Form.enabled(data[`${type}_wings_type`]);
      },
      zfn: (options: LayerOptions) => {
        const data = options.maplebirch.nnpc;
        const layer = data[`${type}_wing_${side}`] === 'cover' ? 'tailPenisCover' : data[`${type}_wings_layer`] === 'back' ? 'over_head_back' : 'backhair';
        return Form.z(layer) + data.position;
      },
      masksrcfn: (options: LayerOptions) => {
        const data = options.maplebirch.nnpc;
        const costume = Layer.kaijuMask(options);
        if (costume) return costume;
        return data[`${type}_wing_${side}`] === 'cover' ? undefined : `img/face/masks/${side}.png`;
      }
    });
  }

  public static halo(side: 'back' | 'front', type: string) {
    return Form.basic({
      filtersfn: Form.filters(type, 'halo'),
      srcfn: (options: LayerOptions) => {
        const data = options.maplebirch.nnpc;
        return `img/transformations/${type}/halo/${data[`${type}_halo_type`]}-${side}.png`;
      },
      showfn: (options: LayerOptions) => {
        const data = options.maplebirch.nnpc;
        return !!data.show && !!data.show_tf && !!data.model && !data.hide_all && Form.enabled(data[`${type}_halo_type`]);
      },
      dyfn: (options: LayerOptions) => {
        const data = options.maplebirch.nnpc;
        return data.dyfn + (data.angel_halo_lower && Form.enabled(data.angel_halo_type) ? 15 : 0);
      },
      zfn: (options: LayerOptions) => {
        const data = options.maplebirch.nnpc;
        const lowered = data.angel_halo_lower && Form.enabled(data.angel_halo_type);
        return Form.z(side === 'back' ? (lowered ? 'head_back' : 'over_head_back') : lowered ? 'over_head' : 'old_over_upper') + data.position;
      }
    });
  }

  public static tail(type: string, hair: boolean, overrides: LayerConfig = {}) {
    return Form.part(type, 'tail', 'tail', {
      filtersfn: Form.filters(type, 'tail', hair),
      srcfn: (options: LayerOptions) => {
        const data = options.maplebirch.nnpc;
        const state = type === 'demon' ? data.demon_tail_state : 'idle';
        return `img/transformations/${type}/tail-${state}/${data[`${type}_tail_type`]}.png`;
      },
      zfn: (options: LayerOptions) => {
        const data = options.maplebirch.nnpc;
        const layer = type === 'demon' && ['cover', 'flaunt'].includes(data.demon_tail_state ?? '') ? 'tailPenisCover' : data[`${type}_tail_layer`] === 'back' ? 'tail' : 'back_lower';
        return Form.z(layer) + data.position;
      },
      ...overrides
    });
  }

  public static ears(type: string, hair: boolean, overrides: LayerConfig = {}) {
    return Form.part(type, 'ears', 'ears', {
      filtersfn: Form.filters(type, 'ears', hair),
      masksrcfn: (options: LayerOptions) => {
        const data = options.maplebirch.nnpc;
        return Layer.kaijuMask(options) || (!data.hide_head_acc ? data.head_mask : undefined);
      },
      zfn: (options: LayerOptions) => {
        const data = options.maplebirch.nnpc;
        if (data.hide_head_acc) return Form.z('over_head') + data.position;
        return (data.tf_ears_layer === 'front' ? Form.z('front_hair') + 1 : Form.z('basehead')) + data.position;
      },
      ...overrides
    });
  }

  public static horns(type: string, offset = 0) {
    return Form.part(type, 'horns', 'horns', {
      filtersfn: Form.filters(type, 'horns'),
      masksrcfn: (options: LayerOptions) => {
        const data = options.maplebirch.nnpc;
        return Layer.kaijuMask(options) || (data[`${type}_horns_layer`] === 'front' ? undefined : data.head_mask);
      },
      zfn: (options: LayerOptions) => {
        const data = options.maplebirch.nnpc;
        return Form.z(data[`${type}_horns_layer`] === 'front' ? 'over_head' : 'horns') + offset + data.position;
      }
    });
  }
}

export const transformationDefaults = {
  show_tf: false,
  tf_ears_layer: 'back',
  angel_wings_type: 'disabled',
  angel_wing_right: 'idle',
  angel_wing_left: 'idle',
  angel_wings_layer: 'front',
  angel_halo_type: 'disabled',
  angel_halo_lower: false,
  fallen_wings_type: 'disabled',
  fallen_wing_right: 'idle',
  fallen_wing_left: 'idle',
  fallen_wings_layer: 'front',
  fallen_halo_type: 'disabled',
  demon_wings_type: 'disabled',
  demon_wings_state: 'idle',
  demon_wings_layer: 'front',
  demon_tail_type: 'disabled',
  demon_tail_state: 'idle',
  demon_tail_layer: 'front',
  demon_horns_type: 'disabled',
  demon_horns_layer: 'back',
  wolf_tail_type: 'disabled',
  wolf_tail_layer: 'front',
  wolf_ears_type: 'disabled',
  wolf_pits_type: 'disabled',
  wolf_pubes_type: 'disabled',
  wolf_cheeks_type: 'disabled',
  cat_tail_type: 'disabled',
  cat_tail_layer: 'front',
  cat_ears_type: 'disabled',
  cow_horns_type: 'disabled',
  cow_horns_layer: 'back',
  cow_tail_type: 'disabled',
  cow_tail_layer: 'front',
  cow_ears_type: 'disabled',
  bird_wings_type: 'disabled',
  bird_wing_right: 'idle',
  bird_wing_left: 'idle',
  bird_wings_layer: 'front',
  bird_tail_type: 'disabled',
  bird_tail_layer: 'front',
  bird_eyes_type: 'disabled',
  bird_malar_type: 'disabled',
  bird_plumage_type: 'disabled',
  bird_pubes_type: 'disabled',
  fox_tail_type: 'disabled',
  fox_tail_layer: 'front',
  fox_ears_type: 'disabled',
  fox_cheeks_type: 'disabled'
};

const transformation_layers = {
  nnpc_wolf_tail: Form.tail('wolf', true),
  nnpc_wolf_ears: Form.ears('wolf', true),
  nnpc_wolf_cheeks: Form.part('wolf', 'cheeks', 'cheeks'),
  nnpc_wolf_pits: Form.part('wolf', 'hirsute', 'pits', { zfn: (options: LayerOptions) => Form.z('hirsute') + options.maplebirch.nnpc.position }),
  nnpc_wolf_pubes: Form.part('wolf', 'hirsute', 'pubes', { zfn: (options: LayerOptions) => Form.z('hirsute') + options.maplebirch.nnpc.position }),

  nnpc_cat_tail: Form.tail('cat', true),
  nnpc_cat_ears: Form.ears('cat', true),

  nnpc_cow_horns: Form.horns('cow', 1),
  nnpc_cow_ear_left: Form.ears('cow', true, {
    zfn: (options: LayerOptions) => Form.z('horns') + options.maplebirch.nnpc.position,
    masksrcfn: (options: LayerOptions) => Layer.kaijuMask(options) || 'img/face/masks/left.png'
  }),
  nnpc_cow_ear_right: Form.ears('cow', true, {
    zfn: (options: LayerOptions) => Form.z('ears') + 0.5 + options.maplebirch.nnpc.position,
    masksrcfn: (options: LayerOptions) => Layer.kaijuMask(options) || 'img/face/masks/right.png'
  }),
  nnpc_cow_tag: Form.ears('cow', false, {
    src: 'img/transformations/cow/ears/tag.png',
    srcfn: undefined,
    filtersfn: () => [],
    zfn: (options: LayerOptions) => Form.z('facewear') + options.maplebirch.nnpc.position
  }),
  nnpc_cow_tail: Form.tail('cow', true),

  nnpc_bird_wings_right: Form.wings('right', 'bird', true),
  nnpc_bird_wings_left: Form.wings('left', 'bird', true),
  nnpc_bird_tail: Form.tail('bird', true),
  nnpc_bird_eyes: Form.part('bird', 'eyes', 'eyes', {
    zfn: (options: LayerOptions) => Form.z('irisacc') + options.maplebirch.nnpc.position,
    masksrcfn: (options: LayerOptions) => {
      const data = options.maplebirch.nnpc;
      const iris = { path: `img/face/${data.facestyle}/${data.facevariant}/iris.png`, convert: true };
      const costume = Layer.kaijuMask(options);
      return costume ? [iris, costume] : iris;
    }
  }),
  nnpc_bird_malar: Form.part('bird', 'feathers', 'malar'),
  nnpc_bird_plumage: Form.part('bird', 'feathers', 'plumage'),
  nnpc_bird_pubes: Form.part('bird', 'feathers', 'pubes', { zfn: (options: LayerOptions) => Form.z('hirsute') + options.maplebirch.nnpc.position }),

  nnpc_fox_tail: Form.tail('fox', true),
  nnpc_fox_ears: Form.ears('fox', true),
  nnpc_fox_cheeks: Form.part('fox', 'cheeks', 'cheeks'),

  nnpc_angel_wings_right: Form.wings('right', 'angel', true),
  nnpc_angel_wings_left: Form.wings('left', 'angel', true),
  nnpc_angel_halo_back: Form.halo('back', 'angel'),
  nnpc_angel_halo_front: Form.halo('front', 'angel'),

  nnpc_fallen_wings_right: Form.wings('right', 'fallen', true),
  nnpc_fallen_wings_left: Form.wings('left', 'fallen', true),
  nnpc_fallen_halo_back: Form.halo('back', 'fallen'),
  nnpc_fallen_halo_front: Form.halo('front', 'fallen'),

  nnpc_demon_wings: Form.basic({
    filtersfn: Form.filters('demon', 'wings'),
    srcfn: (options: LayerOptions) => `img/transformations/demon/wings-${options.maplebirch.nnpc.demon_wings_state}/${options.maplebirch.nnpc.demon_wings_type}.png`,
    showfn: (options: LayerOptions) => {
      const data = options.maplebirch.nnpc;
      return !!data.show && !!data.show_tf && !!data.model && !data.hide_all && Form.enabled(data.demon_wings_type) && !Form.enabled(data.bird_wings_type);
    },
    zfn: (options: LayerOptions) => {
      const data = options.maplebirch.nnpc;
      const layer = ['cover', 'flaunt'].includes(data.demon_wings_state ?? '') ? 'tailPenisCover' : data.demon_wings_layer === 'back' ? 'head_back' : 'backhair';
      return Form.z(layer) + data.position;
    }
  }),
  nnpc_demon_tail: Form.tail('demon', true),
  nnpc_demon_horns: Form.horns('demon')
};

export default transformation_layers;
