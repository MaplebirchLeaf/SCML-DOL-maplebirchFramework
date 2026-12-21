import maplebirch from '../../../../../core';
import { clone } from '../../../../../utils';

import type { ArtPart } from '../../Clothes/Art';
import type { LayerOptions } from '../Model';
import type { NPCSidebarClothing, NPCClothesSlot } from '../Outfit';
import dol from '../../../Host';

type ClothesType = 'main' | 'acc' | 'detail';
type Side = 'left' | 'right';
export default class Layer {
  public static readonly offset = {
    dxfn: (options: LayerOptions) => options.maplebirch.nnpc.dxfn,
    dyfn: (options: LayerOptions) => options.maplebirch.nnpc.dyfn
  };

  public static isAlt(clothes: NPCSidebarClothing, part?: string): boolean {
    if ((clothes.altposition ?? clothes.alt) !== 'alt') return false;
    return part == null || !clothes.altdisabled?.includes(part);
  }

  public static zIndex(zIndices: Record<string, number>, clothes: NPCSidebarClothing, fallback: number): number {
    const configured = clothes.zIndex;
    return typeof configured === 'string' && Number.isFinite(zIndices[configured]) ? zIndices[configured] : fallback;
  }

  public static native(key: string, filter = 'tan', blink = false) {
    const layer = () => dol.renderer.CanvasModels.main.layers[key];
    return {
      showfn: ({ maplebirch: { nnpc } }: LayerOptions) => layer().showfn?.(nnpc) ?? true,
      srcfn: ({ maplebirch: { nnpc } }: LayerOptions) => {
        const pose = key === 'freckles_left_arm' && nnpc.arm_left === 'hold' ? { arm_left: 'idle', body_type: nnpc.body_type } : nnpc;
        return layer().srcfn(pose);
      },
      zfn: ({ maplebirch: { nnpc } }: LayerOptions) => (layer().zfn?.(nnpc) ?? layer().z) + nnpc.position,
      brightnessfn: (options: LayerOptions) => layer().brightnessfn?.(options.maplebirch.nnpc) ?? 0,
      masksrcfn: (options: LayerOptions) => options.maplebirch.nnpc.close_up_mask,
      ...Layer.offset,
      filters: filter ? ['nnpc_' + filter] : [],
      animationfn: (options: LayerOptions) => (blink && options.blink ? 'blink' : layer().animation)
    };
  }

  public static previousFilter(name: PropertyKey): PropertyKey {
    return typeof name === 'string' && name.startsWith('nnpc_') ? `nnpc_previous_${name.slice(5)}` : name;
  }

  public static folder(text: string): string {
    return text
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/([A-Z])/g, '-$1')
      .replace(/[\s\-_]+/g, '-')
      .toLowerCase();
  }

  public static colour(dict: Record<string, { canvasfilter: CanvasLayerFilter }>, key: string, prefilterName?: string) {
    const record = dict[key];
    if (!record) return {};
    const filter = clone(record.canvasfilter);
    if (prefilterName) dol.renderer.mergeLayerData(filter, dol.setup.colours.sprite_prefilters[prefilterName], true);
    return filter;
  }

  public static headMask(options: LayerOptions, back = false) {
    const nnpc = options.maplebirch.nnpc;
    const costume = Layer.kaijuMask(options);
    if (costume) return [nnpc.close_up_mask, costume];
    const handheld = nnpc.clothes.handheld;
    if (handheld?.mask_img === 1) return [nnpc.close_up_mask, `img/clothes/handheld/${handheld.variable}/mask.png`];
    return back ? Layer.mask(options, nnpc.head_mask) : nnpc.close_up_mask;
  }

  private static filters(slot: NPCClothesSlot, type: ClothesType, clothes: NPCSidebarClothing) {
    if (type === 'detail') return [];
    const altFilterSwap = Layer.isAlt(clothes) && clothes.altdisabled?.includes('filter');
    if (type === 'main') return altFilterSwap ? [`nnpc_${slot}_acc`] : [`nnpc_${slot}`];
    if (type === 'acc') return altFilterSwap ? [`nnpc_${slot}`] : [`nnpc_${slot}_acc`];
    return [];
  }

  public static kaijuMask(options: LayerOptions): string | undefined {
    if (options.maplebirch.nnpc.clothes?.over_upper?.name === 'kaiju costume') return 'img/clothes/over-upper/kaiju/mask.png';
  }

  public static mask(options: LayerOptions, mask?: CanvasLayerMaskSrc): CanvasLayerMaskSrc {
    const clip = options.maplebirch.nnpc.close_up_mask;
    const masks = (Array.isArray(mask) ? mask : [mask]).filter((item): item is CanvasLayerMask => item != null && item !== clip);
    return masks.length ? [{ path: clip, convert: true }, ...masks] : clip;
  }

  public static portrait(part: Exclude<ArtPart, 'head'>) {
    return {
      ...Layer.offset,
      srcfn: (options: LayerOptions) => {
        const nnpc = options.maplebirch.nnpc;
        return nnpc.art?.parts[part]?.img;
      },

      showfn: (options: LayerOptions) => {
        const nnpc = options.maplebirch.nnpc;
        if (!nnpc.show || nnpc.model) return false;
        return nnpc.art?.parts[part] != null;
      },

      zfn: (options: LayerOptions) => {
        const nnpc = options.maplebirch.nnpc;
        const zIndex = nnpc.art?.parts[part]?.zIndex;
        if (typeof zIndex === 'number' && Number.isFinite(zIndex)) return zIndex;
        return maplebirch.char.ZIndices[part === 'face' ? 'facebase' : part] + nnpc.position;
      }
    };
  }

  public static base(slot: NPCClothesSlot, overrides: LayerConfig = {}) {
    const { masksrcfn, ...layerOverrides } = overrides;
    return {
      wornfn: (options: LayerOptions) => {
        const { integrity, alt, index } = options.maplebirch.nnpc.clothes[slot];
        return { slot, integrity, alt, index };
      },

      masksrcfn: (options: LayerOptions) => {
        if (!slot.startsWith('over_')) {
          const mask = Layer.kaijuMask(options);
          if (mask) return [options.maplebirch.nnpc.close_up_mask, mask];
        }
        if (typeof masksrcfn === 'function') return masksrcfn(options);
        return options.maplebirch.nnpc.close_up_mask;
      },

      alphafn: (options: LayerOptions) => {
        return options.maplebirch.nnpc.clothes[slot].alpha ?? 1;
      },

      zfn: (options: LayerOptions) => {
        return maplebirch.char.ZIndices[slot] + options.maplebirch.nnpc.position;
      },

      dxfn: (options: LayerOptions) => {
        return options.maplebirch.nnpc.dxfn;
      },

      dyfn: (options: LayerOptions) => {
        return options.maplebirch.nnpc.dyfn;
      },

      animation: 'idle',

      ...layerOverrides
    };
  }

  public static clothes(slot: NPCClothesSlot, type: ClothesType, overrides: LayerConfig = {}) {
    return Layer.base(slot, {
      srcfn: (options: LayerOptions) => {
        const nnpc = options.maplebirch.nnpc;
        const clothes = nnpc.clothes[slot];
        const folder = Layer.folder(slot);
        if (type === 'detail') {
          const alt = Layer.isAlt(clothes, 'full') ? '-alt' : '';
          const pattern = clothes.pattern ? clothes.pattern.replace(/ /g, '-') : '';
          return `img/clothes/${folder}/${clothes.variable}/${pattern}${alt}.png`;
        }
        const down = (nnpc.hood_down || clothes.hoodposition === 'down') && clothes.hoodposition != null && clothes.outfitPrimary?.head != null;
        const alt = type === 'main' ? Layer.isAlt(clothes, 'full') : type === 'acc' ? Layer.isAlt(clothes, 'acc') : false;
        let pattern = '';
        let prefix = '';
        let suffix = '';
        if (type === 'main') {
          pattern = clothes.pattern && !['secondary', 'tertiary'].includes(clothes.pattern_layer ?? '') ? `-${clothes.pattern.replace(/ /g, '-')}` : '';
          prefix = clothes.integrity;
          suffix = down ? '-down' : alt ? '-alt' : '';
        } else if (type === 'acc') {
          pattern = clothes.pattern && clothes.pattern_layer === 'secondary' ? `-${clothes.pattern.replace(/ /g, '-')}` : '';
          prefix = `acc${clothes.accessory_integrity_img ? `-${clothes.integrity}` : ''}`;
          suffix = down ? '-down' : alt ? '-alt' : '';
        }
        return `img/clothes/${folder}/${clothes.variable}/${prefix}${pattern}${suffix}.png`;
      },

      showfn: (options: LayerOptions) => {
        const nnpc = options.maplebirch.nnpc;
        const clothes = nnpc.clothes[slot];
        if (nnpc.hide_all || clothes.index <= 0) return false;
        if (type === 'detail') return clothes.mainImage !== 0 && !!clothes.pattern && clothes.pattern_layer === 'tertiary';
        if (type === 'acc') return clothes.accImage !== 0 && clothes.accessory === 1;
        if (type === 'main') return clothes.mainImage !== 0;
        return false;
      },

      filtersfn: (options: LayerOptions) => {
        const clothes = options.maplebirch.nnpc.clothes[slot];
        return Layer.filters(slot, type, clothes);
      },

      ...overrides
    });
  }

  public static breasts(slot: NPCClothesSlot, type: ClothesType, overrides: LayerConfig = {}) {
    return Layer.clothes(slot, type, {
      masksrcfn: (options: LayerOptions) => {
        const nnpc = options.maplebirch.nnpc;
        const clothes = nnpc.clothes[slot];
        const folder = Layer.folder(slot);
        if (type === 'main' && clothes.mask_img === 1) return [nnpc.close_up_mask, `img/clothes/${folder}/${clothes.variable}/mask-${clothes.integrity}.png`];
        return nnpc.close_up_mask;
      },

      srcfn: (options: LayerOptions) => {
        const nnpc = options.maplebirch.nnpc;
        const clothes = nnpc.clothes[slot];
        const folder = Layer.folder(slot);
        let breastSize: number;
        if (type === 'acc') {
          breastSize =
            typeof clothes.breast_acc_img === 'object'
              ? clothes.breast_acc_img[nnpc.breast_size]
              : typeof clothes.breast_img === 'object'
                ? clothes.breast_img[nnpc.breast_size]
                : Math.min(nnpc.breast_size, 6);
        } else {
          breastSize = typeof clothes.breast_img === 'object' ? clothes.breast_img[nnpc.breast_size] : Math.min(nnpc.breast_size, 6);
        }
        if (type === 'detail') {
          const pattern = clothes.pattern ? `-${clothes.pattern.replace(/ /g, '-')}` : '';
          return `img/clothes/${folder}/${clothes.variable}/${breastSize}${pattern}.png`;
        }
        const alt = type === 'main' && Layer.isAlt(clothes, 'breasts');
        let pattern = '';
        let extension = '';
        if (type === 'main') {
          pattern = clothes.pattern && !['tertiary', 'secondary'].includes(clothes.pattern_layer ?? '') ? `-${clothes.pattern.replace(/ /g, '-')}` : '';
        } else if (type === 'acc') {
          pattern = clothes.pattern && clothes.pattern_layer === 'secondary' ? `-${clothes.pattern.replace(/ /g, '-')}` : '';
          extension = '-acc';
        }
        return `img/clothes/${folder}/${clothes.variable}/${breastSize}${extension}${pattern}${alt ? '-alt' : ''}.png`;
      },

      showfn: (options: LayerOptions) => {
        const nnpc = options.maplebirch.nnpc;
        const clothes = nnpc.clothes[slot];
        if (nnpc.hide_all || clothes.index <= 0) return false;
        if (type === 'detail') return typeof clothes.breast_acc_img === 'object' && clothes.breast_acc_img[nnpc.breast_size] != null && !!clothes.pattern && !!clothes.breast_pattern;
        if (type === 'acc') {
          return (
            (typeof clothes.breast_acc_img === 'object' && clothes.breast_acc_img[nnpc.breast_size] != null) ||
            (clothes.breast_acc_img === 1 && typeof clothes.breast_img === 'object' && clothes.breast_img[nnpc.breast_size] != null)
          );
        }
        if (type === 'main') return typeof clothes.breast_img === 'object' && clothes.breast_img[nnpc.breast_size] != null;
        return false;
      },

      ...overrides
    });
  }

  private static sleeveFilter(slot: NPCClothesSlot, colour: string | undefined, clothes: NPCSidebarClothing) {
    const altFilterSwap = Layer.isAlt(clothes) && clothes.altdisabled?.includes('filter');
    switch (colour) {
      case undefined:
      case '':
      case 'primary':
        return altFilterSwap ? [`nnpc_${slot}_acc`] : [`nnpc_${slot}`];
      case 'secondary':
        return altFilterSwap ? [`nnpc_${slot}`] : [`nnpc_${slot}_acc`];
      case 'pattern':
        switch (clothes.pattern_layer) {
          case 'tertiary':
            return [];
          case 'secondary':
            return [`nnpc_${slot}_acc`];
          default:
            return [`nnpc_${slot}`];
        }
      default:
        return [];
    }
  }

  private static armState(options: LayerOptions, side: Side) {
    const nnpc = options.maplebirch.nnpc;
    const arm = nnpc[`arm_${side}`];
    if (arm === 'cover') return 'cover';
    if (side === 'right' && nnpc.handheld_position === 'hold') return 'hold';
    if (side === 'right' && nnpc.handheld_position === 'right_cover') return 'cover';
    return arm === 'idle' ? 'idle' : arm;
  }

  public static arm(slot: NPCClothesSlot, side: Side, overrides: LayerConfig = {}) {
    return Layer.base(slot, {
      srcfn: (options: LayerOptions) => {
        const nnpc = options.maplebirch.nnpc;
        const clothes = nnpc.clothes[slot];
        const folder = Layer.folder(slot);
        const altPosition = Layer.isAlt(clothes, 'sleeves');
        const altSleeve = nnpc.alt_sleeve_state && clothes.altsleeve === 'alt';
        const alt = altPosition ? '-alt' : '';
        const rolled = altSleeve ? '-rolled' : '';
        const pattern = clothes.sleeve_colour === 'pattern' && clothes.pattern ? `-${clothes.pattern.replace(/ /g, '-')}` : '';
        return `img/clothes/${folder}/${clothes.variable}/${side}-${Layer.armState(options, side)}${alt}${pattern}${rolled}.png`;
      },

      showfn: (options: LayerOptions) => {
        const nnpc = options.maplebirch.nnpc;
        const clothes = nnpc.clothes[slot];
        return clothes.index > 0 && clothes.sleeve_img === 1 && nnpc[`arm_${side}`] !== 'none' && !nnpc.hide_all;
      },

      zfn: (options: LayerOptions) => {
        const nnpc = options.maplebirch.nnpc;
        const cover = nnpc[`arm_${side}`] === 'cover' || nnpc[`arm_${side}`] === 'hold';
        return (cover ? maplebirch.char.ZIndices[`${slot}_arms_cover`] : maplebirch.char.ZIndices[`${slot}_arms`]) + nnpc.position;
      },

      filtersfn: (options: LayerOptions) => {
        const clothes = options.maplebirch.nnpc.clothes[slot];
        return Layer.sleeveFilter(slot, clothes.sleeve_colour, clothes);
      },

      ...overrides
    });
  }

  public static armAccessory(slot: NPCClothesSlot, side: Side, overrides: LayerConfig = {}) {
    return Layer.base(slot, {
      srcfn: (options: LayerOptions) => {
        const nnpc = options.maplebirch.nnpc;
        const clothes = nnpc.clothes[slot];
        const folder = Layer.folder(slot);
        const altPosition = Layer.isAlt(clothes, 'sleeves') && !clothes.altdisabled?.includes('sleeve_acc');
        const suffix = altPosition ? '-alt-acc' : '-acc';
        return `img/clothes/${folder}/${clothes.variable}/${side}-${Layer.armState(options, side)}${suffix}.png`;
      },

      showfn: (options: LayerOptions) => {
        const nnpc = options.maplebirch.nnpc;
        const clothes = nnpc.clothes[slot];
        return clothes.index > 0 && clothes.sleeve_acc_img === 1 && nnpc[`arm_${side}`] !== 'none' && !nnpc.hide_all;
      },

      zfn: (options: LayerOptions) => {
        return maplebirch.char.ZIndices[`${slot}_arms`] + options.maplebirch.nnpc.position;
      },

      filtersfn: (options: LayerOptions) => {
        const clothes = options.maplebirch.nnpc.clothes[slot];
        return Layer.sleeveFilter(slot, clothes.accessory_colour_sidebar, clothes);
      },

      ...overrides
    });
  }

  private static backFilter(slot: NPCClothesSlot, colour: string | undefined) {
    switch (colour) {
      case 'none':
        return [];
      case '':
      case undefined:
      case 'primary':
        return [`nnpc_${slot}`];
      case 'secondary':
        return [`nnpc_${slot}_acc`];
      default:
        return [];
    }
  }

  public static back(slot: NPCClothesSlot, overrides: LayerConfig = {}) {
    return Layer.base(slot, {
      srcfn: (options: LayerOptions) => {
        const nnpc = options.maplebirch.nnpc;
        const clothes = nnpc.clothes[slot];
        const folder = Layer.folder(slot);
        const altPosition = Layer.isAlt(clothes, 'back');
        const prefix = altPosition ? 'back-alt' : 'back';
        const suffix = clothes.back_integrity_img ? `-${clothes.integrity}` : '';
        const pattern = clothes.pattern && !['tertiary', 'secondary'].includes(clothes.pattern_layer ?? '') ? `-${clothes.pattern.replace(/ /g, '-')}` : '';
        return `img/clothes/${folder}/${clothes.variable}/${prefix}${suffix}${pattern}.png`;
      },

      showfn: (options: LayerOptions) => {
        const nnpc = options.maplebirch.nnpc;
        const clothes = nnpc.clothes[slot];
        if (nnpc.hide_all || clothes.index <= 0) return false;
        if (slot === 'handheld' && ['none', 'cover'].includes(nnpc.arm_right) && nnpc.clothes.handheld.coverBackImage === 0) return false;
        const down = (nnpc.hood_down || nnpc.clothes.upper.hoodposition === 'down') && clothes.hood && clothes.outfitSecondary != null;
        return clothes.back_img === 1 && !down;
      },

      zfn: (options: LayerOptions) => {
        return maplebirch.char.ZIndices.over_head_back + options.maplebirch.nnpc.position;
      },

      filtersfn: (options: LayerOptions) => {
        const clothes = options.maplebirch.nnpc.clothes[slot];
        return Layer.backFilter(slot, clothes.back_img_colour);
      },

      ...overrides
    });
  }

  public static backAccessory(slot: NPCClothesSlot, overrides: LayerConfig = {}) {
    return Layer.base(slot, {
      srcfn: (options: LayerOptions) => {
        const nnpc = options.maplebirch.nnpc;
        const clothes = nnpc.clothes[slot];
        const folder = Layer.folder(slot);
        const altPosition = Layer.isAlt(clothes, 'back');
        const prefix = altPosition ? 'back-alt' : 'back';
        const suffix = clothes.back_integrity_img ? `-${clothes.integrity}` : '';
        const pattern = clothes.pattern && clothes.pattern_layer === 'secondary' ? `-${clothes.pattern.replace(/ /g, '-')}` : '';
        return `img/clothes/${folder}/${clothes.variable}/${prefix}${suffix}${pattern}-acc.png`;
      },

      showfn: (options: LayerOptions) => {
        const nnpc = options.maplebirch.nnpc;
        const clothes = nnpc.clothes[slot];
        if (nnpc.hide_all || clothes.index <= 0) return false;
        if (slot === 'handheld' && nnpc.arm_right !== 'hold') return false;
        const down = (nnpc.hood_down || nnpc.clothes.upper.hoodposition === 'down') && clothes.hood && clothes.outfitSecondary != null;
        return clothes.back_img_acc === 1 && !down;
      },

      zfn: (options: LayerOptions) => {
        return maplebirch.char.ZIndices.head_back + options.maplebirch.nnpc.position;
      },

      filtersfn: (options: LayerOptions) => {
        const clothes = options.maplebirch.nnpc.clothes[slot];
        return Layer.backFilter(slot, clothes.back_img_acc_colour);
      },

      ...overrides
    });
  }

  private static handSuffix(options: LayerOptions, side: Side) {
    const nnpc = options.maplebirch.nnpc;
    if (side === 'left') return `left-${nnpc.arm_left}`;
    if (nnpc.handheld_position === 'hold') return 'right-hold';
    if (nnpc.handheld_position === 'right_cover') return 'right-cover';
    return `right-${nnpc.arm_right}`;
  }

  public static hand(side: Side, type: ClothesType, overrides: LayerConfig = {}) {
    return Layer.base('hands', {
      srcfn: (options: LayerOptions) => {
        const nnpc = options.maplebirch.nnpc;
        const hands = nnpc.clothes.hands;
        const suffix = Layer.handSuffix(options, side);
        const folder = Layer.folder('hands');
        if (type === 'detail') {
          const pattern = hands.pattern ? `-${hands.pattern.replace(/ /g, '-')}` : '';
          return `img/clothes/${folder}/${hands.variable}/${suffix}${pattern}.png`;
        }
        let pattern = '';
        let extension = '';
        if (type === 'main') pattern = hands.pattern && !['tertiary', 'secondary'].includes(hands.pattern_layer ?? '') ? `-${hands.pattern.replace(/ /g, '-')}` : '';
        else if (type === 'acc') {
          pattern = hands.pattern && hands.pattern_layer === 'secondary' ? `-${hands.pattern.replace(/ /g, '-')}` : '';
          extension = '-acc';
        }
        return `img/clothes/${folder}/${hands.variable}/${suffix}${pattern}${extension}.png`;
      },

      showfn: (options: LayerOptions) => {
        const nnpc = options.maplebirch.nnpc;
        const hands = nnpc.clothes.hands;
        const arm = nnpc[`arm_${side}`];
        const image = `${side}Image` as const;
        if (arm === 'none' || nnpc.hide_all || hands.index <= 0) return false;
        if (type === 'detail') return hands[image] === 1 && hands.pattern_layer === 'tertiary' && !!hands.pattern;
        if (type === 'acc') return hands[image] === 1 && hands.accessory === 1;
        if (type === 'main') return hands[image] === 1;
        return false;
      },

      zfn: (options: LayerOptions) => {
        const nnpc = options.maplebirch.nnpc;
        const arm = nnpc[`arm_${side}`];
        const cover = arm === 'cover' || (side === 'right' && arm === 'hold');
        return cover ? maplebirch.char.ZIndices.hands + nnpc.position : nnpc.zarms + 0.2;
      },

      dxfn: (options: LayerOptions) => {
        return options.maplebirch.nnpc.dxfn;
      },

      dyfn: (options: LayerOptions) => {
        return options.maplebirch.nnpc.dyfn;
      },

      filters: type === 'main' ? ['nnpc_hands'] : type === 'acc' ? ['nnpc_hands_acc'] : [],

      animation: 'idle',

      ...overrides
    });
  }

  public static handheld(type: ClothesType, overrides: LayerConfig = {}) {
    return Layer.clothes('handheld', type, {
      srcfn: (options: LayerOptions) => {
        const nnpc = options.maplebirch.nnpc;
        const handheld = nnpc.clothes.handheld;
        const directory = handheld.type.includes('prop') ? 'props' : 'handheld';
        const category =
          directory === 'props'
            ? (handheld.type.find((item: string) => ['food', 'ingredient', 'recipe', 'tending', 'antique', 'sex toy', 'child toy', 'book', 'furniture'].includes(item)) || 'general') + '/'
            : '';
        const pose = directory === 'handheld' ? `right-${nnpc.arm_right}` : nnpc.arm_right === 'cover' && nnpc.handheld_position !== 'right_cover' ? 'right-cover' : 'right';
        if (type === 'detail') {
          const pattern = handheld.pattern ? `-${handheld.pattern.replace(/ /g, '-')}` : '';
          return `img/clothes/${directory}/${category}${handheld.variable}/${pose}${pattern}.png`;
        }
        let pattern = '';
        let extension = '';
        if (type === 'main') pattern = handheld.pattern && !['tertiary', 'secondary'].includes(handheld.pattern_layer ?? '') ? `-${handheld.pattern.replace(/ /g, '-')}` : '';
        else if (type === 'acc') {
          pattern = handheld.pattern && handheld.pattern_layer === 'secondary' ? `-${handheld.pattern.replace(/ /g, '-')}` : '';
          extension = '-acc';
        }
        return `img/clothes/${directory}/${category}${handheld.variable}/${pose}${pattern}${extension}.png`;
      },

      showfn: (options: LayerOptions) => {
        const nnpc = options.maplebirch.nnpc;
        const handheld = nnpc.clothes.handheld;
        if (nnpc.hide_all || handheld.index <= 0) return false;
        const arm = nnpc.arm_right !== 'none';
        const cover = nnpc.arm_right === 'cover' && !['right_cover', 'cover_both'].includes(handheld.holdPosition ?? '') ? handheld.coverImage !== 0 : true;
        if (type === 'detail') return arm && cover && handheld.pattern_layer === 'tertiary' && !!handheld.pattern;
        if (type === 'acc') return arm && cover && handheld.accessory === 1;
        if (type === 'main') return arm && cover;
        return false;
      },

      zfn: (options: LayerOptions) => {
        const nnpc = options.maplebirch.nnpc;
        const handheld = nnpc.clothes.handheld;
        return nnpc.handheld_overhead || handheld.type.includes('prop') ? maplebirch.char.ZIndices.old_over_upper + nnpc.position : maplebirch.char.ZIndices.handheld + nnpc.position;
      },

      ...overrides
    });
  }
}
