import maplebirch from '../../../../../core';
import Layer from './Layer';

import type { LayerOptions } from '../Model';

export const portraits = {
  nnpc_body: {
    masksrcfn: (options: LayerOptions) => {
      if (options.maplebirch.nnpc.model) return options.maplebirch.nnpc.close_up_mask;
      return undefined;
    },
    srcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      if (nnpc.model) return 'img/body/base-classic.png';
      return nnpc.art?.body;
    },
    showfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return nnpc.show && (nnpc.model || !!nnpc.art?.body);
    },
    zfn: (options: LayerOptions) => {
      return maplebirch.char.ZIndices.base + options.maplebirch.nnpc.position;
    },
    dxfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.model ? options.maplebirch.nnpc.dxfn : 0;
    },
    dyfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.model ? options.maplebirch.nnpc.dyfn : 0;
    },
    filtersfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.model ? ['nnpc_tan'] : [];
    },
    animation: 'idle'
  },

  nnpc_head: {
    masksrcfn: (options: LayerOptions) => {
      if (options.maplebirch.nnpc.model) return options.maplebirch.nnpc.close_up_mask;
      return undefined;
    },
    srcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return nnpc.model ? nnpc.head : nnpc.art?.parts.head?.img;
    },
    showfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return nnpc.show && (nnpc.model || !!nnpc.art?.parts.head);
    },
    zfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      if (!nnpc.model) {
        const zIndex = nnpc.art?.parts.head?.zIndex;
        if (typeof zIndex === 'number') return zIndex;
      }
      return (nnpc.model ? maplebirch.char.ZIndices.basehead : maplebirch.char.ZIndices.head) + nnpc.position;
    },
    dxfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.model ? options.maplebirch.nnpc.dxfn : 0;
    },
    dyfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.model ? options.maplebirch.nnpc.dyfn : 0;
    },
    filtersfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.model ? ['nnpc_tan'] : [];
    },
    animation: 'idle'
  },

  nnpc_face: Layer.portrait('face'),
  nnpc_neck: Layer.portrait('neck'),
  nnpc_upper: Layer.portrait('upper'),
  nnpc_lower: Layer.portrait('lower'),
  nnpc_legs: Layer.portrait('legs'),
  nnpc_feet: Layer.portrait('feet'),
  nnpc_hands: Layer.portrait('hands')
};

export default {
  nnpc_breasts: {
    masksrcfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.close_up_mask;
    },
    srcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      if (!nnpc.breasts) return '';
      const breastType = nnpc.breasts === 'cleavage' && (nnpc.breast_size ?? 0) >= 3 ? 'clothed' : 'breasts';
      return `img/body/breasts/${breastType}-${nnpc.breast_size ?? 0}.png`;
    },
    zfn: (options: LayerOptions) => {
      return maplebirch.char.ZIndices.breasts + options.maplebirch.nnpc.position;
    },
    dxfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dxfn;
    },
    dyfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dyfn;
    },
    filters: ['nnpc_tan'],
    animation: 'idle'
  },

  nnpc_leftarm: {
    masksrcfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.close_up_mask;
    },
    srcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      if (nnpc.arm_left === 'cover') return 'img/body/left-arm-cover.png';
      return 'img/body/left-arm-idle-classic.png';
    },
    showfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return nnpc.arm_left !== 'none';
    },
    zfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return nnpc.arm_left === 'cover' ? maplebirch.char.ZIndices.left_cover_arm + nnpc.position : maplebirch.char.ZIndices.armsidle + nnpc.position;
    },
    dxfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dxfn;
    },
    dyfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dyfn;
    },
    filters: ['nnpc_tan'],
    animation: 'idle'
  },

  nnpc_rightarm: {
    masksrcfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.close_up_mask;
    },
    srcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      if (nnpc.arm_right === 'idle') return 'img/body/right-arm-idle-classic.png';
      if (nnpc.arm_right === 'cover' || nnpc.arm_right === 'hold') return `img/body/right-arm-${nnpc.arm_right}.png`;
      return '';
    },
    showfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return nnpc.arm_right !== 'none';
    },
    zfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return nnpc.arm_right === 'cover' || nnpc.arm_right === 'hold' ? maplebirch.char.ZIndices.right_cover_arm + nnpc.position : maplebirch.char.ZIndices.armsidle + nnpc.position;
    },
    dxfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dxfn;
    },
    dyfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dyfn;
    },
    filters: ['nnpc_tan'],
    animation: 'idle'
  },

  nnpc_penis: {
    masksrcfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.close_up_mask;
    },

    srcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      if (!nnpc.name) return '';
      if (nnpc.genitals_chastity) return 'img/body/penis/chastity.png';
      const underLower = nnpc.clothes.under_lower;
      if (underLower.type?.includes('strap-on') && underLower.state === 'waist') return '';
      const folder = nnpc.balls ? 'penis' : 'penis-no-balls';
      return `img/body/${folder}/${nnpc.penis}.png`;
    },

    showfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const underLower = nnpc.clothes.under_lower;
      const strapon = underLower.type?.includes('strap-on') && underLower.state === 'waist';
      return nnpc.crotch_visible && !!nnpc.penis && !strapon;
    },

    zfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      if (!nnpc.crotch_exposed) return maplebirch.char.ZIndices.penisunderclothes + nnpc.position;
      return (nnpc.genitals_chastity ? maplebirch.char.ZIndices.penis_chastity : maplebirch.char.ZIndices.penis) + nnpc.position;
    },

    dxfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dxfn;
    },

    dyfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dyfn;
    },

    filters: ['nnpc_tan'],
    animation: 'idle'
  },

  nnpc_freckles_base: Layer.native('freckles_base'),
  nnpc_freckles_left_arm: Layer.native('freckles_left_arm'),
  nnpc_freckles_right_arm: Layer.native('freckles_right_arm'),
  nnpc_freckles: Layer.native('freckles'),
  nnpc_freckles_blush: Layer.native('freckles_blush'),
  nnpc_freckles_blusher: Layer.native('freckles_blusher'),
  nnpc_ears: Layer.native('ears'),
  nnpc_eyes: Layer.native('eyes'),
  nnpc_sclera: Layer.native('sclera', ''),

  nnpc_iris: {
    masksrcfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.close_up_mask;
    },
    srcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return `img/face/${nnpc.facestyle}/${nnpc.facevariant}/iris.png`;
    },
    zfn: (options: LayerOptions) => {
      return maplebirch.char.ZIndices.iris + options.maplebirch.nnpc.position;
    },
    dxfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dxfn;
    },
    dyfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dyfn;
    },
    filters: ['nnpc_eyes'],
    animation: 'idle'
  },

  nnpc_eyelids: Layer.native('eyelids', 'tan', true),
  nnpc_lashes: Layer.native('lashes', 'tan', true),
  nnpc_makeup_eyeshadow: Layer.native('makeup_eyeshadow', 'eyeshadow', true),
  nnpc_makeup_mascara: Layer.native('makeup_mascara', 'mascara', true),
  nnpc_makeup_blusher: Layer.native('makeup_blusher'),

  nnpc_brows: {
    masksrcfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.close_up_mask;
    },
    srcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return nnpc.brow;
    },
    zfn: (options: LayerOptions) => {
      return maplebirch.char.ZIndices.brow + options.maplebirch.nnpc.position;
    },
    dxfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dxfn;
    },
    dyfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dyfn;
    },
    filters: ['nnpc_brows']
  },

  nnpc_mouth: {
    masksrcfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.close_up_mask;
    },
    srcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return nnpc.mouthImage;
    },
    zfn: (options: LayerOptions) => {
      return maplebirch.char.ZIndices.mouth + options.maplebirch.nnpc.position;
    },
    dxfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dxfn;
    },
    dyfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dyfn;
    },
    filters: ['nnpc_tan']
  },

  nnpc_makeup_lipstick: Layer.native('makeup_lipstick', 'lipstick'),
  nnpc_blush: Layer.native('blush'),
  nnpc_tears: Layer.native('tears', ''),

  nnpc_hair_sides: {
    masksrcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return Layer.mask(options, Layer.kaijuMask(options) || nnpc.head_mask);
    },
    srcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return `img/hair/sides/${nnpc.hair_sides_type}/${nnpc.hair_sides_length}.png`;
    },
    showfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return !!nnpc.show_hair && !!nnpc.hair_sides_type;
    },
    zfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return (nnpc.hair_sides_position === 'front' ? maplebirch.char.ZIndices.hair_forward : maplebirch.char.ZIndices.backhair) + nnpc.position;
    },
    dxfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dxfn;
    },
    dyfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dyfn;
    },
    filters: ['nnpc_hair'],
    animation: 'idle'
  },

  nnpc_hair_fringe: {
    masksrcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const headMask = nnpc.head_mask.some(mask => mask !== nnpc.close_up_mask) ? nnpc.head_mask : nnpc.fringe_mask_src || undefined;
      return Layer.mask(options, Layer.kaijuMask(options) || headMask);
    },
    srcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return `img/hair/fringe/${nnpc.hair_fringe_type}/${nnpc.hair_fringe_length}.png`;
    },
    showfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return !!nnpc.show_hair && !!nnpc.hair_fringe_type;
    },
    zfn: (options: LayerOptions) => {
      return maplebirch.char.ZIndices.front_hair + options.maplebirch.nnpc.position;
    },
    dxfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dxfn;
    },
    dyfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dyfn;
    },
    filters: ['nnpc_hair_fringe'],
    animation: 'idle'
  },

  nnpc_hair_extra: {
    masksrcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return Layer.mask(options, Layer.kaijuMask(options) || nnpc.head_mask);
    },
    srcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      const hairs = [
        'default',
        'loose',
        'curl',
        'defined curl',
        'drill ringlets',
        'neat',
        'dreads',
        'afro pouf',
        'thick ponytail',
        'all down',
        'half up',
        'messy ponytail',
        'ruffled',
        'half up twintails',
        'princess wave',
        'space buns',
        'sleek',
        'bedhead',
        'classic',
        'cornrows',
        'french curls',
        'jellyfish bob',
        'princess ponytail'
      ];
      const path = `img/hair/back/${nnpc.hair_sides_type}`;
      if (nnpc.hair_sides_length === 'feet' && [...hairs, 'straight'].includes(nnpc.hair_sides_type)) return `${path}/feet.png`;
      if (nnpc.hair_sides_length === 'thighs' && hairs.includes(nnpc.hair_sides_type)) return `${path}/thighs.png`;
      if (nnpc.hair_sides_length === 'navel' && nnpc.hair_sides_type === 'messy ponytail') return `${path}/navel.png`;
      return '';
    },
    showfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return !!nnpc.show_hair && !!nnpc.hair_sides_type;
    },
    zfn: (options: LayerOptions) => {
      return maplebirch.char.ZIndices.backhair + options.maplebirch.nnpc.position;
    },
    dxfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dxfn;
    },
    dyfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dyfn;
    },
    filters: ['nnpc_hair'],
    animation: 'idle'
  }
};
