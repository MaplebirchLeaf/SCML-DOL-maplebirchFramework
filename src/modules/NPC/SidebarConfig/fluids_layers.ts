// ./src/modules/NPC/SidebarConfig/fluids_layers.ts

import maplebirch from '../../../core';
import Layer from './Layer';

import type { LayerOptions, NPCSidebarState } from '../Sidebar/Model';

class Fluid {
  private static title(value: string) {
    return value
      .split('-')
      .map(part => part.charAt(0).toUpperCase() + part.slice(1))
      .join('');
  }

  public static faceVisible(nnpc: NPCSidebarState) {
    const type = nnpc.clothes.face?.type ?? [];
    return !type.includes('face_covering');
  }

  public static stain(file: string, prop: string, z: (nnpc: NPCSidebarState) => number, show?: (nnpc: NPCSidebarState) => boolean) {
    return {
      masksrcfn: (options: LayerOptions) => {
        return Layer.mask(options, Layer.kaijuMask(options));
      },
      srcfn: (options: LayerOptions) => {
        const nnpc = options.maplebirch.nnpc;
        return nnpc[prop] ? `img/body/cum/${file}-${nnpc[prop]}.png` : '';
      },
      showfn: (options: LayerOptions) => {
        const nnpc = options.maplebirch.nnpc;
        return nnpc.show && nnpc.model && !!nnpc[prop] && (show ? show(nnpc) : true);
      },
      zfn: (options: LayerOptions) => {
        return z(options.maplebirch.nnpc);
      },
      dxfn: (options: LayerOptions) => {
        return options.maplebirch.nnpc.dxfn;
      },
      dyfn: (options: LayerOptions) => {
        return options.maplebirch.nnpc.dyfn;
      },
      animation: 'idle'
    };
  }

  public static drip(file: string, prop: string, animation: string, z: (nnpc: NPCSidebarState) => number) {
    return {
      ...Fluid.stain(file, prop, z),
      repeat_mask: true,
      animationfn: (options: LayerOptions) => {
        const value = options.maplebirch.nnpc[prop];
        return value ? `${animation}${Fluid.title(String(value))}` : '';
      }
    };
  }
}

const fluids_layers = {
  nnpc_drip_vaginal: Fluid.drip('vaginal', 'drip_vaginal', 'VaginalCumDrip', nnpc => maplebirch.char.ZIndices.tears + nnpc.position),
  nnpc_drip_anal: Fluid.drip('anal', 'drip_anal', 'AnalCumDrip', nnpc => maplebirch.char.ZIndices.tears + nnpc.position),
  nnpc_drip_mouth: {
    ...Fluid.drip('mouth', 'drip_mouth', 'MouthCumDrip', nnpc => maplebirch.char.ZIndices.semen_cough + nnpc.position),
    showfn: (options: LayerOptions) => {
      const nnpc = options.maplebirch.nnpc;
      return nnpc.show && nnpc.model && !!nnpc.drip_mouth && Fluid.faceVisible(nnpc);
    }
  },

  nnpc_cum_chest: Fluid.stain('chest', 'cum_chest', nnpc => maplebirch.char.ZIndices.tears + nnpc.position),
  nnpc_cum_face: Fluid.stain('face', 'cum_face', nnpc => maplebirch.char.ZIndices.tears + nnpc.position),
  nnpc_cum_feet: Fluid.stain('feet', 'cum_feet', nnpc => maplebirch.char.ZIndices.feet + 0.2 + nnpc.position),
  nnpc_cum_leftarm: Fluid.stain(
    'left-arm',
    'cum_leftarm',
    nnpc => nnpc.zarms + 0.05,
    nnpc => nnpc.arm_left !== 'none' && nnpc.arm_left !== 'cover'
  ),
  nnpc_cum_rightarm: Fluid.stain(
    'right-arm',
    'cum_rightarm',
    nnpc => nnpc.zarms + 0.05,
    nnpc => nnpc.arm_right !== 'none' && nnpc.arm_right !== 'cover' && nnpc.arm_right !== 'hold'
  ),
  nnpc_cum_neck: Fluid.stain('neck', 'cum_neck', nnpc => maplebirch.char.ZIndices.tears + nnpc.position),
  nnpc_cum_thigh: Fluid.stain('thighs', 'cum_thigh', nnpc => maplebirch.char.ZIndices.tears + nnpc.position),
  nnpc_cum_tummy: Fluid.stain('tummy', 'cum_tummy', nnpc => maplebirch.char.ZIndices.tears + nnpc.position)
};

export default fluids_layers;
