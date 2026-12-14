import maplebirch from '../../../core';
import dol from '../../../host/DoL';
import Layer from '../SidebarConfig/Layer';
import type { NPCSidebarOptions } from './Model';

// prettier-ignore
const clothes_slots = [
  'head', 'face', 'neck', 'upper', 'lower', 'feet', 'legs', 'handheld',
  'genitals', 'under_upper', 'under_lower', 'over_head', 'over_upper', 'over_lower', 'hands'
] as const;

export type NPCClothesSlot = (typeof clothes_slots)[number];
export interface NPCSidebarClothing {
  index: number;
  name: string;
  variable: string;
  type: string[];
  integrity: string;
  setup?: NPCSidebarClothing;
  alpha?: number;
  alt?: string;
  altposition?: string;
  altdisabled?: string[];
  altsleeve?: string;
  state?: string;
  state_top?: string;
  colour?: string;
  colourCustom?: string;
  accessory_colour?: string;
  accessory_colourCustom?: string;
  accessory_colour_sidebar?: string;
  accessory?: number;
  accessory_integrity_img?: number;
  mainImage?: number;
  accImage?: number;
  leftImage?: number;
  rightImage?: number;
  coverImage?: number;
  coverBackImage?: number;
  back_img?: number;
  back_img_acc?: number;
  back_img_colour?: string;
  back_img_acc_colour?: string;
  back_integrity_img?: number;
  breast_img?: number | Record<number, number>;
  breast_acc_img?: number | Record<number, number>;
  breast_pattern?: number;
  sleeve_img?: number;
  sleeve_acc_img?: number;
  sleeve_colour?: string;
  penis_img?: number;
  penis_acc_img?: number;
  mask_img?: number;
  pattern?: string;
  pattern_layer?: string;
  holdPosition?: string;
  hoodposition?: string;
  hood?: number;
  has_collar?: number;
  high_img?: number;
  notuck?: number;
  outfitPrimary?: Partial<Record<NPCClothesSlot, string>>;
  outfitSecondary?: string[];
  set?: string;
  zIndex?: string | number;
}

const upper_combat_slots: NPCClothesSlot[] = ['over_upper', 'upper', 'under_upper'];
const lower_combat_slots: NPCClothesSlot[] = ['over_lower', 'lower', 'under_lower', 'legs', 'feet'];

export default class Outfit {
  public static changed(rendered: Record<string, any> | undefined, current: Record<string, any>): boolean {
    if (!rendered) return true;
    const keys = ['name', 'variable', 'state', 'state_top', 'colour', 'colourCustom', 'accessory_colour', 'accessory_colourCustom', 'altposition', 'pattern', 'accessory', 'altsleeve', 'alpha'];
    return clothes_slots.some(slot => {
      const item = current[slot] ?? {};
      if (rendered[slot]?.index !== Outfit.index(slot, item)) return true;
      if (Object.hasOwn(item, 'integrity') && rendered[slot]?.integrity !== Outfit.integrity(item, slot)) return true;
      return keys.some(key => Object.hasOwn(item, key) && rendered[slot]?.[key] !== item[key]);
    });
  }

  public static index(slot: NPCClothesSlot, clothes: any) {
    const fallback = Number.isFinite(clothes?.index) && clothes.index >= 0 ? clothes.index : 0;
    if (typeof window.clothesIndex !== 'function' || !clothes?.name || !clothes.variable) return fallback;

    try {
      const index = window.clothesIndex(slot, clothes);
      return Number.isFinite(index) && index >= 0 ? index : fallback;
    } catch (error) {
      maplebirch.npc.log('NPC 服装索引计算失败', 'WARN', error);
      return fallback;
    }
  }

  private static combine(setupData: NPCSidebarClothing, data: NPCSidebarClothing, index: number): NPCSidebarClothing {
    const alt = data.altposition ?? data.alt ?? setupData.altposition ?? setupData.alt ?? 'none';
    return {
      ...setupData,
      ...data,
      index,
      setup: setupData,
      type: data.type ?? setupData.type ?? [],
      altdisabled: data.altdisabled ?? setupData.altdisabled ?? [],
      alt,
      altposition: alt
    };
  }

  private static integrity(clothes: any, slot: NPCClothesSlot) {
    const fn = window.integrityKeyword;
    if (typeof fn === 'function') {
      try {
        return fn(clothes, slot);
      } catch (error) {
        maplebirch.npc.log('NPC 服装完整度计算失败', 'WARN', error);
        return clothes.integrity ?? 'full';
      }
    }
    return clothes.integrity ?? 'full';
  }

  public static empty() {
    return clothes_slots.reduce(
      (result, slot) => {
        result[slot] = { index: 0, name: '', type: [] };
        return result;
      },
      {} as Record<NPCClothesSlot, any>
    );
  }

  private static worn(name: string, options: NPCSidebarOptions) {
    const filters = options.filters!;
    const clothes_data = {
      ...Outfit.empty(),
      ...maplebirch.npc.Clothes.wardrobe.worn(name)
    };

    const clothes = {} as Record<NPCClothesSlot, any>;

    for (const slot of clothes_slots) {
      const data = clothes_data[slot] ?? {};
      const index = Outfit.index(slot, data);
      const setup_data = dol.setup.clothes[slot][index] ?? dol.setup.clothes[slot][0] ?? { type: [] };

      clothes[slot] = Outfit.combine(setup_data, data, index);
      clothes[slot].integrity = Outfit.integrity(clothes[slot], slot);

      const prefilter = setup_data.prefilter;
      const colour = clothes[slot].colour ?? clothes[slot].colour_sidebar ?? 'white';
      const acc = clothes[slot].accessory_colour ?? clothes[slot].accColour ?? clothes[slot].accessory_colour_sidebar ?? 'white';

      if (colour) filters[`nnpc_${slot}`] = Layer.colour(dol.setup.colours.clothes_map, colour, prefilter);
      if (acc) filters[`nnpc_${slot}_acc`] = Layer.colour(dol.setup.colours.clothes_map, acc, prefilter);
    }

    return clothes;
  }

  private static naked(slot: NPCClothesSlot) {
    const data = dol.setup.clothes[slot]?.[0] ?? { index: 0, name: 'naked', variable: 'naked', type: ['naked'] };
    return {
      ...data,
      index: 0,
      setup: data,
      type: data.type ?? ['naked'],
      integrity: Outfit.integrity(data, slot)
    };
  }

  private static exposed(state: unknown): boolean {
    return state === 0 || (typeof state === 'string' && state !== '' && state !== 'clothed' && state !== 'none');
  }

  private static combat(nnpc: Record<string, any>) {
    if (dol.variables.combat !== 1) return;
    const npc = dol.variables.NPCList.find(npc => npc.fullDescription === nnpc.name);
    if (!npc) return;
    if (Outfit.exposed(npc.chest)) upper_combat_slots.forEach(slot => (nnpc.clothes[slot] = Outfit.naked(slot)));
    if (Outfit.exposed(npc.penis) || Outfit.exposed(npc.vagina)) lower_combat_slots.forEach(slot => (nnpc.clothes[slot] = Outfit.naked(slot)));
  }

  public static dress(options: NPCSidebarOptions, nnpc: Record<string, any>, npcData: any) {
    nnpc.clothes = Outfit.worn(nnpc.name, options);
    Outfit.combat(nnpc);

    const clothes = nnpc.clothes;
    const all_slots = Array.isArray(dol.setup.clothes_all_slots) ? dol.setup.clothes_all_slots : clothes_slots;

    nnpc.hood_down = clothes.upper.hoodposition === 'down';
    nnpc.upper_tucked = !!npcData?.tucked?.[0] && !clothes.upper.notuck && clothes.upper.outfitPrimary == null;
    nnpc.lower_tucked = !!npcData?.tucked?.[1] && !clothes.feet.notuck && !clothes.lower.notuck;

    nnpc.handheld_animation = clothes.handheld.name?.includes('coin') ? 'coinFlip' : clothes.handheld.name === 'heart hand warmer' ? 'handWarmer' : 'idle';

    if ((clothes.lower.exposed ?? 0) >= 2 && (clothes.under_lower.exposed ?? 0) >= 1 && !String(clothes.legs.name ?? '').includes('tights')) {
      nnpc.crotch_visible = true;
      nnpc.crotch_exposed = true;
    } else if (clothes.lower.type?.includes('naked') && clothes.under_lower.type?.includes('naked')) {
      nnpc.crotch_visible = true;
      nnpc.crotch_exposed = false;
    } else {
      nnpc.crotch_visible = false;
      nnpc.crotch_exposed = false;
    }

    const hold_positions = all_slots.map((slot: string) => clothes[slot]?.holdPosition);
    const handheld_position = clothes.handheld?.holdPosition;

    nnpc.arm_left = ['left_cover', 'clutch', 'cover_both'].some(pos => hold_positions.includes(pos)) ? 'cover' : hold_positions.includes('left_hold') ? 'hold' : 'idle';

    nnpc.arm_right = ['right_cover', 'cover_both'].some(pos => hold_positions.includes(pos))
      ? 'cover'
      : ['right_hold', 'clutch'].some(pos => hold_positions.includes(pos)) || (clothes.handheld.name !== 'naked' && !['left_cover', 'left_idle', 'idle_both'].includes(handheld_position))
        ? 'hold'
        : 'idle';

    nnpc.handheld_position = nnpc.arm_right === 'hold' ? 'hold' : handheld_position === 'right_cover' ? 'right_cover' : null;

    if (clothes.over_upper.index) {
      nnpc.zarms = maplebirch.char.ZIndices.over_upper_arms - 0.1;
    } else if (clothes.upper.index) {
      nnpc.zarms =
        (nnpc.arm_left === 'cover' ? (nnpc.upper_tucked ? maplebirch.char.ZIndices.upper_arms_tucked : maplebirch.char.ZIndices.upper_arms) : maplebirch.char.ZIndices.under_upper_arms) - 0.1;
    } else if (clothes.under_upper.index) {
      nnpc.zarms = maplebirch.char.ZIndices.under_upper_arms - 0.1;
    } else {
      nnpc.zarms = maplebirch.char.ZIndices.armsidle;
    }

    if (clothes.under_upper.sleeve_img === 1) {
      nnpc.zarms = maplebirch.char.ZIndices.under_upper_arms - 0.1;
    } else if (clothes.upper.sleeve_img === 1) {
      nnpc.zarms =
        (nnpc.arm_left === 'cover' ? (nnpc.upper_tucked ? maplebirch.char.ZIndices.upper_arms_tucked : maplebirch.char.ZIndices.upper_arms) : maplebirch.char.ZIndices.under_upper_arms) - 0.1;
    }

    nnpc.zarms += nnpc.position;

    nnpc.zupper = (nnpc.upper_tucked ? maplebirch.char.ZIndices.upper_tucked : maplebirch.char.ZIndices.upper) + nnpc.position;
    nnpc.zupperleft = (nnpc.upper_tucked ? maplebirch.char.ZIndices.upper_arms_tucked : maplebirch.char.ZIndices.upper_arms) + nnpc.position;
    nnpc.zupperright = (nnpc.upper_tucked ? maplebirch.char.ZIndices.upper_arms_tucked : maplebirch.char.ZIndices.upper_arms) + nnpc.position;

    if (nnpc.arm_right === 'cover' || nnpc.arm_right === 'hold') nnpc.zupperright = maplebirch.char.ZIndices.right_cover_arm + 1 + nnpc.position;
    if (nnpc.arm_left === 'cover') nnpc.zupperleft = maplebirch.char.ZIndices.left_cover_arm + 1 + nnpc.position;

    nnpc.handheld_position = nnpc.arm_right === 'hold' ? 'hold' : clothes.handheld.holdPosition === 'right_cover' ? 'right_cover' : null;

    if (clothes.upper.name === 'cocoon') {
      nnpc.hide_all = true;
      nnpc.show_hair = false;
    }

    if (clothes.neck.name === 'familiar collar' && !clothes.neck.type?.includes('leash')) nnpc.hide_leash = true;

    if (clothes.handheld.zIndex === 'over_head' || clothes.handheld.type?.includes('rainproof') || ['right_cover', 'over_head'].includes(clothes.handheld.holdPosition)) {
      nnpc.handheld_overhead = true;
      nnpc.angel_halo_lower = nnpc.arm_right !== 'cover';
    } else {
      nnpc.handheld_overhead = null;
      nnpc.angel_halo_lower = false;
    }

    if (clothes.head.name === 'sage witch hat') {
      const ears = [nnpc.fox_ears_type, nnpc.wolf_ears_type, nnpc.cat_ears_type].some(value => typeof value === 'string' && !['disabled', 'hidden'].includes(value));
      if (ears) nnpc.hide_head_acc = true;
    }

    nnpc.alt_sleeve_state = clothes.upper.variable === 'schoolcardigan' && !Layer.isAlt(clothes.upper) ? null : true;

    nnpc.high_waist_suspenders =
      clothes.neck.name === 'suspenders' && !Layer.isAlt(clothes.neck) && ['retro shorts', 'retro trousers', 'baseball shorts', 'wide leg trousers'].includes(clothes.lower.name) ? true : null;

    nnpc.hood_mask = clothes.head.mask_img === 1 && !(nnpc.hood_down && clothes.head.hood && clothes.head.outfitSecondary !== undefined) ? true : null;
  }
}
