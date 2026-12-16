import maplebirch from '../../../../core';
import dol from '../../Host';
import Layer from './Layers/Layer';
import type { NPCBase } from '../../NPC';
import type { WardrobeItem } from '../Clothes/Wardrobe';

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
  public static basic(npc: NPCBase, random: InstanceType<typeof maplebirch.tool.rand>): WardrobeItem {
    const clothes: WardrobeItem = {};
    for (const slot of ['upper', 'lower', 'feet'] as const) {
      const items = dol.setup.clothes[slot];
      const worn = npc.clothes?.[slot];
      let index = worn?.name ? items.findIndex((item: NPCSidebarClothing) => item.name === worn.name) : -1;
      const match = items[index];
      if (!match || index <= 0 || match.outfitPrimary || match.outfitSecondary || match.exposed || match.one_piece || match.mainImage === 0) {
        const name = slot === 'feet' ? 'trainers' : random.pick(slot === 'upper' ? ['t-shirt', 'hoodie'] : ['jeans', 'trousers']);
        index = items.findIndex((item: NPCSidebarClothing) => item.name === name);
      }
      const item = items[index];
      if (!item) continue;
      const colours = item.colour_options?.filter((key: string) => key !== 'custom');
      clothes[slot] = { index, name: item.name, colour: colours?.includes(worn?.colour) ? worn.colour : random.pick(colours ?? []) };
    }
    return clothes;
  }

  private static index(slot: NPCClothesSlot, item: Partial<NPCSidebarClothing>) {
    if (item.name && item.variable) return window.clothesIndex(slot, item);
    return item.index ?? 0;
  }

  private static combine(setupData: NPCSidebarClothing, data: Partial<NPCSidebarClothing>, index: number): NPCSidebarClothing {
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

  private static worn(clothes_data: WardrobeItem, filters: Record<string, CanvasLayerFilter>) {
    const clothes = {} as Record<NPCClothesSlot, any>;

    for (const slot of clothes_slots) {
      const data = clothes_data[slot] ?? {};
      const index = Outfit.index(slot, data);
      const setup_data = dol.setup.clothes[slot][index] ?? dol.setup.clothes[slot][0] ?? { type: [] };

      clothes[slot] = Outfit.combine(setup_data, data, index);
      clothes[slot].integrity = window.integrityKeyword(clothes[slot], slot);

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
      integrity: window.integrityKeyword(data, slot)
    };
  }

  private static exposed(state: unknown): boolean {
    return state === 0 || (typeof state === 'string' && state !== '' && state !== 'clothed' && state !== 'none');
  }

  private static combat(nnpc: Record<string, any>) {
    if (dol.variables.combat !== 1) return;
    const npc = dol.variables.NPCList[nnpc.slot];
    if (!npc) return;
    if (Outfit.exposed(npc.chest)) upper_combat_slots.forEach(slot => (nnpc.clothes[slot] = Outfit.naked(slot)));
    if (Outfit.exposed(npc.penis) || Outfit.exposed(npc.vagina)) lower_combat_slots.forEach(slot => (nnpc.clothes[slot] = Outfit.naked(slot)));
  }

  public static dress(filters: Record<string, CanvasLayerFilter>, nnpc: Record<string, any>, npcData: any) {
    nnpc.clothes = Outfit.worn(nnpc.outfit, filters);
    if (nnpc.named) Outfit.combat(nnpc);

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

    nnpc.handheld_position = nnpc.arm_right === 'hold' ? 'hold' : handheld_position === 'right_cover' ? 'right_cover' : null;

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
