// ./src/modules/NPC/SidebarConfig/base_layers.ts

import maplebirch from '../../../core';
import ImageLoader from '../../DoL/ImageLoader';
import Layer from './Layer';

import type { LayerOptions } from '../Sidebar/Model';
import dol from '../../../host/DoL';

const base_layers = {
  nnpc_body: {
    masksrcfn: (options: LayerOptions) => {
      if (options.maplebirch.nnpc.model) return options.maplebirch.nnpc.close_up_mask;
      return undefined;
    },
    srcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      if (nnpc.model) return 'img/body/base-classic.png';
      const selected = dol.variables.options.maplebirch.npcsidebar.display[nnpc.name];
      if (!selected || selected === 'none') return;
      const art = maplebirch.npc.Clothes.art.get(nnpc.name, selected);
      if (!art) return;
      return art.body;
    },
    showfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.show;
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
      if (nnpc.model) {
        const path = `img/face/${nnpc.facestyle}/base-head.png`;
        return ImageLoader.load(path) === false ? 'img/body/base-head.png' : path;
      }
      return Layer.art(nnpc)?.parts.head?.img;
    },
    showfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.show;
    },
    zfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      if (!nnpc.model) {
        const zIndex = Layer.art(nnpc)?.parts.head?.zIndex;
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
  nnpc_hands: Layer.portrait('hands'),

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
    showfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return nnpc.show && nnpc.model;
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
      return nnpc.show && nnpc.model && nnpc.arm_left !== 'none';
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
      return nnpc.show && nnpc.model && nnpc.arm_right !== 'none';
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
      return nnpc.crotch_visible && !!nnpc.penis && !strapon && nnpc.show && nnpc.model;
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

  nnpc_freckles: {
    masksrcfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.close_up_mask;
    },
    srcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return `img/face/${nnpc.facestyle}/freckles.png`;
    },
    showfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return !!nnpc.freckles && nnpc.show && nnpc.model;
    },
    zfn: (options: LayerOptions) => {
      return maplebirch.char.ZIndices.faceFreckles + options.maplebirch.nnpc.position;
    },
    dxfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dxfn;
    },
    dyfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dyfn;
    },
    filters: ['nnpc_tan']
  },

  nnpc_ears: {
    masksrcfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.close_up_mask;
    },
    srcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return `img/face/${nnpc.facestyle}/ears.png`;
    },
    showfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return nnpc.ears_position === 'front' && nnpc.show && nnpc.model;
    },
    zfn: (options: LayerOptions) => {
      return maplebirch.char.ZIndices.ears + options.maplebirch.nnpc.position;
    },
    dxfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dxfn;
    },
    dyfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dyfn;
    },
    filters: ['nnpc_tan']
  },

  nnpc_eyes: {
    masksrcfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.close_up_mask;
    },
    srcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return `img/face/${nnpc.facestyle}/${nnpc.facevariant}/eyes.png`;
    },
    showfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return nnpc.show && nnpc.model;
    },
    zfn: (options: LayerOptions) => {
      return maplebirch.char.ZIndices.eyes + options.maplebirch.nnpc.position;
    },
    dxfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dxfn;
    },
    dyfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dyfn;
    },
    filters: ['nnpc_tan']
  },

  nnpc_sclera: {
    masksrcfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.close_up_mask;
    },
    srcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return `img/face/${nnpc.facestyle}/${nnpc.facevariant}/sclera.png`;
    },
    showfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return nnpc.show && nnpc.model;
    },
    zfn: (options: LayerOptions) => {
      return maplebirch.char.ZIndices.sclera + options.maplebirch.nnpc.position;
    },
    dxfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dxfn;
    },
    dyfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dyfn;
    }
  },

  nnpc_iris: {
    masksrcfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.close_up_mask;
    },
    srcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return `img/face/${nnpc.facestyle}/${nnpc.facevariant}/iris.png`;
    },
    showfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return nnpc.show && nnpc.model;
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

  nnpc_eyelids: {
    masksrcfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.close_up_mask;
    },
    srcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return `img/face/${nnpc.facestyle}/${nnpc.facevariant}/eyelids.png`;
    },
    showfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return nnpc.show && nnpc.model;
    },
    zfn: (options: LayerOptions) => {
      return maplebirch.char.ZIndices.eyelids + options.maplebirch.nnpc.position;
    },
    dxfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dxfn;
    },
    dyfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dyfn;
    },
    filters: ['nnpc_tan'],
    animationfn: (options: LayerOptions) => {
      return options.blink ? 'blink' : '';
    }
  },

  nnpc_lashes: {
    masksrcfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.close_up_mask;
    },
    srcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return `img/face/${nnpc.facestyle}/${nnpc.facevariant}/lashes.png`;
    },
    showfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return nnpc.show && nnpc.model;
    },
    zfn: (options: LayerOptions) => {
      return maplebirch.char.ZIndices.lashes + options.maplebirch.nnpc.position;
    },
    dxfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dxfn;
    },
    dyfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.dyfn;
    },
    filters: ['nnpc_tan'],
    animationfn: (options: LayerOptions) => {
      return options.blink ? 'blink' : '';
    }
  },

  nnpc_brows: {
    masksrcfn: (options: LayerOptions) => {
      return options.maplebirch.nnpc.close_up_mask;
    },
    srcfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return `img/face/${nnpc.facestyle}/${nnpc.facevariant}/brow-top.png`;
    },
    showfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return nnpc.show && nnpc.model;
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
      return `img/face/${nnpc.facestyle}/mouth-smile.png`;
    },
    showfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return nnpc.show && nnpc.model;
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
      return !!nnpc.show_hair && !!nnpc.hair_sides_type && nnpc.show && nnpc.model;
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
      return !!nnpc.show_hair && !!nnpc.hair_fringe_type && nnpc.show && nnpc.model;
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
      return !!nnpc.show_hair && !!nnpc.hair_sides_type && nnpc.show && nnpc.model;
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

export default base_layers;
