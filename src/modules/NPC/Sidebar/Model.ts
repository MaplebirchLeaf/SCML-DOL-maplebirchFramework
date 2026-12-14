import maplebirch from '../../../core';
import dol from '../../../host/DoL';
import type NPCManager from '../../NPC';
import Layer from '../SidebarConfig/Layer';
import { transformationDefaults } from '../SidebarConfig/transformation_layers';
import Outfit from './Outfit';

import type { NPCData } from '../../NPC';
import type { NPCClothesSlot, NPCSidebarClothing } from './Outfit';

export type NPCBodyData = Pick<
  NPCData,
  | 'penis'
  | 'vagina'
  | 'virginity'
  | 'hair_side_type'
  | 'hair_fringe_type'
  | 'hair_position'
  | 'hair_sides_length'
  | 'hair_fringe_length'
  | 'eyeColour'
  | 'hairColour'
  | 'penissize'
  | 'breastsize'
  | 'ballssize'
>;

export interface NPCSidebarState extends Partial<typeof transformationDefaults> {
  name: string;
  show: boolean;
  model: boolean;
  position: number;
  dxfn: number;
  dyfn: number;
  skincolour: number;
  skin_type: string;
  freckles: boolean;
  facestyle: string;
  facevariant: string;
  ears_position: string;
  close_up_mask: string;
  hide_all: boolean;
  hide_head_acc: boolean;
  hide_leash: boolean;
  hood_down: boolean;
  show_hair: boolean;
  clothes: Record<NPCClothesSlot, NPCSidebarClothing>;
  bodydata: NPCBodyData;
  tf_filters?: Record<string, CanvasLayerFilter>;
  head_mask: string[];
  upper_mask: string[];
  lower_mask: string[];
  legs_mask: string[];
  feet_mask: string[];
  fringe_mask_src: string | null;
  feet_clip_src: string | null;
  upper_tucked: boolean;
  lower_tucked: boolean;
  crotch_visible: boolean;
  crotch_exposed: boolean;
  arm_left: string;
  arm_right: string;
  handheld_position: string | null;
  handheld_animation: string;
  handheld_overhead: boolean | null;
  alt_sleeve_state: boolean | null;
  high_waist_suspenders: boolean | null;
  hood_mask: boolean | null;
  zarms: number;
  zupper: number;
  zupperleft: number;
  zupperright: number;
  lust: number;
  breasts: string;
  breast_size: number;
  penis: string | false;
  penis_size: number;
  balls: boolean;
  genitals_chastity: boolean;
  eye_colour: string;
  hair_colour: string;
  hair_sides_type: string;
  hair_fringe_type: string;
  hair_position: string;
  hair_sides_position: string;
  hair_sides_length: string;
  hair_fringe_length: string;
  drip_mouth: string;
  calculate_penis_bulge(target?: NPCSidebarState): number;
  [key: string]: unknown;
}

export interface LayerOptions {
  filters?: Record<string, CanvasLayerFilter>;
  blink?: boolean;
  maplebirch: {
    nnpc: NPCSidebarState;
    previous?: NPCSidebarState;
  };
}

// 画布预处理前可能还没有 nnpc，图层回调读取的是填充后的 LayerOptions。
export type NPCSidebarOptions = {
  filters?: Record<string, any>;
  maplebirch?: {
    nnpc?: Record<string, any>;
    previous?: Record<string, any>;
    [key: string]: any;
  };
  [key: string]: any;
};

const hair_length_list = ['short', 'shoulder', 'chest', 'navel', 'thighs', 'feet'] as const;

export default class Model {
  private static selected(): [string, string?] {
    const sidebar = dol.variables.options.maplebirch.npcsidebar;
    const nearby = dol.variables.npc;
    const names = Array.isArray(nearby) ? nearby.filter((name: unknown): name is string => typeof name === 'string' && !!name && dol.setup.NPCNameList.includes(name)).reverse() : [];
    const primary = names.includes(sidebar.primary_npc) ? sidebar.primary_npc : (names[0] ?? '');
    const selected_secondary = names.includes(sidebar.secondary_npc) && sidebar.secondary_npc !== primary ? sidebar.secondary_npc : undefined;
    const secondary = sidebar.second_model ? (selected_secondary ?? names.find(name => name !== primary)) : undefined;
    return [primary, secondary];
  }

  public static refresh(manager: NPCManager): void {
    const model = dol.renderer.CanvasModelCaches?.main?.sidebar as CanvasModel | undefined;
    if (!model?.canvas) return;
    const rendered = [model.options?.maplebirch?.nnpc, model.options?.maplebirch?.previous] as Array<Record<string, any> | undefined>;
    const changed = Model.selected().some((name, index) => {
      const npc = rendered[index];
      if (!name) return !!npc?.name;
      return npc?.name !== name || Outfit.changed(npc.clothes, manager.Clothes.wardrobe.worn(name));
    });
    if (changed) model.redraw();
  }

  private static primary(options: NPCSidebarOptions, name: string) {
    options.maplebirch ??= {};
    options.maplebirch.nnpc ??= {};
    options.filters ??= {};

    const nnpc = options.maplebirch.nnpc;
    const npcsidebar = dol.variables.options.maplebirch.npcsidebar;

    nnpc.name = name;
    nnpc.show = !!npcsidebar.show;
    nnpc.model = !!npcsidebar.model && dol.setup.NPCNameList.includes(nnpc.name);

    nnpc.position = npcsidebar.position === 'front' ? 300 : -300;
    nnpc.dxfn = npcsidebar.dxfn ?? -48;
    nnpc.dyfn = npcsidebar.dyfn ?? -8;
    nnpc.freckles = !!npcsidebar.freckles;
    const styles = Object.values(dol.setup.faceStyleOptions ?? {});
    nnpc.facestyle = styles.includes(npcsidebar.facestyle) ? npcsidebar.facestyle : 'default';
    const variants = Object.values(dol.setup.faceVariantOptions?.[nnpc.facestyle] ?? {});
    nnpc.facevariant = variants.includes(npcsidebar.facevariant) ? npcsidebar.facevariant : 'default';
    nnpc.ears_position = npcsidebar.ears ?? 'back';
    nnpc.close_up_mask = maplebirch.char.mask(npcsidebar.mask, npcsidebar.rotation);

    nnpc.hide_all = false;
    nnpc.hide_head_acc = false;
    nnpc.hide_leash = false;
    nnpc.hood_down = false;
    nnpc.show_hair = true;
    nnpc.clothes = Outfit.empty();

    return nnpc;
  }

  private static body(options: NPCSidebarOptions, nnpc: Record<string, any>) {
    const filters = options.filters!;
    const bodydata = nnpc.bodydata;
    const clothes = nnpc.clothes;
    const npc = dol.characters.npc[nnpc.name];
    const combat_lust =
      dol.variables.combat === 1 && dol.variables.NPCList.some(npc => npc.fullDescription === nnpc.name) && dol.variables.enemyarousalmax > 0
        ? ((dol.variables.enemyarousal ?? 0) / dol.variables.enemyarousalmax) * 100
        : 0;
    nnpc.lust = Math.clamp(Math.max(npc?.lust ?? 0, combat_lust), 0, 100);

    nnpc.breasts = !clothes.upper.type?.includes('naked') || !clothes.under_upper.type?.includes('naked') ? 'cleavage' : 'default';
    nnpc.breast_size = [0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 5, 5, 6][Math.round(bodydata.breastsize ?? 0)] ?? 0;

    const has_penis = bodydata.penis != null && bodydata.penis !== 'none';
    const penis_state = nnpc.lust >= 60 ? 'hard' : 'soft';
    const penis_virgin = has_penis && bodydata.virginity?.penile === true ? '-virgin-' : '-';

    nnpc.penis_size = has_penis ? Math.clamp(Math.round(bodydata.penissize ?? 1), 1, 4) + 2 : 0;
    nnpc.balls = has_penis && (bodydata.ballssize ?? 0) > 0;
    nnpc.penis = has_penis ? `${penis_state}${penis_virgin}${nnpc.penis_size}` : false;
    nnpc.genitals_chastity = clothes.genitals.type?.includes('chastity');

    filters.nnpc_tan = dol.setup.colours.getSkinFilter(nnpc.skin_type, nnpc.skincolour);
    nnpc.eye_colour = bodydata.eyeColour;
    filters.nnpc_eyes = Layer.colour(dol.setup.colours.eyes_map, nnpc.eye_colour, 'eyes');

    nnpc.hair_colour = bodydata.hairColour;
    filters.nnpc_brows = Layer.colour(dol.setup.colours.hair_map, nnpc.hair_colour, 'brows');
    filters.nnpc_hair = Layer.colour(dol.setup.colours.hair_map, nnpc.hair_colour, 'hair');
    filters.nnpc_hair_fringe = Layer.colour(dol.setup.colours.hair_map, nnpc.hair_colour, 'hair_fringe');

    const hairstyle = dol.setup.hairstyles.sides.find((style: any) => style.variable === bodydata.hair_side_type);
    const head_index = Outfit.index('head', clothes.head);
    const head_type = dol.setup.clothes.head[head_index]?.head_type;

    nnpc.hair_sides_type = hairstyle?.alt_head_type?.includes(head_type) ? hairstyle.alt : bodydata.hair_side_type;
    nnpc.hair_fringe_type = bodydata.hair_fringe_type;
    nnpc.hair_position = bodydata.hair_position;
    nnpc.hair_sides_length = hair_length_list[Math.trunc((bodydata.hair_sides_length ?? 0) / 200)] ?? 'short';
    nnpc.hair_sides_position = nnpc.hair_position;
    nnpc.hair_fringe_length = hair_length_list[Math.trunc((bodydata.hair_fringe_length ?? 0) / 200)] ?? 'short';

    nnpc.calculate_penis_bulge = (target = nnpc) => {
      const clothes = target.clothes;
      const penis_size = target.penis_size ?? 0;
      const lust = target.lust ?? 0;
      if (clothes.under_lower?.type?.includes('strap-on')) return (clothes.under_lower.size ?? 0) * 3;
      const compressed = !!target.penis && clothes.genitals?.type?.includes('hidden');
      if (!target.penis || compressed) return 0;
      if (clothes.genitals?.type?.includes('cage')) return Math.max(0, penis_size);
      const erection = lust >= 80 ? 3 : lust >= 60 ? 2 : 1;
      return Math.max(0, (penis_size - 1) * erection);
    };
  }

  private static masks(nnpc: Record<string, any>) {
    const clothes = nnpc.clothes;
    const close_up_mask = nnpc.close_up_mask;

    nnpc.head_mask = [close_up_mask];
    nnpc.upper_mask = [close_up_mask];
    nnpc.lower_mask = [close_up_mask];
    nnpc.legs_mask = [close_up_mask];
    nnpc.feet_mask = [close_up_mask];

    const hair_tails = ['curly pigtails', 'fluffy ponytail', 'thick sidetail', 'thick twintails', 'ribbon tail', 'thick sidetail', 'thick ponytail', 'half-up'];
    const thick_tails = ['scorpion tails', 'thick pigtails', 'thick twintails'];
    const fur_cap = ['furcap f', 'furcap m'];

    if (clothes.upper.mask_img === 1 && clothes.upper.name === 'cocoon') nnpc.head_mask.push('img/clothes/upper/cocoon/mask.png');

    if (clothes.over_head.mask_img === 1 && !(nnpc.hood_down && clothes.over_head.hood && clothes.over_head.outfitSecondary !== undefined)) {
      nnpc.head_mask.push(`img/clothes/over-head/${clothes.over_head.variable}/mask.png`);
    }

    if (clothes.head.mask_img === 1 && !(nnpc.hood_down && clothes.head.hood && clothes.head.outfitSecondary !== undefined)) {
      const ponytail = (clothes.head.mask_img_ponytail === 1 && hair_tails.includes(nnpc.hair_sides_type)) || (thick_tails.includes(nnpc.hair_sides_type) && fur_cap.includes(clothes.head.variable));
      nnpc.head_mask.push(`img/clothes/head/${clothes.head.variable}/${ponytail ? 'mask-ponytail' : 'mask'}.png`);
    }

    if (clothes.handheld.mask_img === 1) nnpc.head_mask.push(`img/clothes/handheld/${clothes.handheld.variable}/mask.png`);

    if (nnpc.hair_sides_type === 'fro' && nnpc.hair_fringe_type === 'fro') {
      nnpc.fringe_mask_src = `img/hair/fringe/${nnpc.hair_fringe_type}/mask.png`;
    } else {
      nnpc.fringe_mask_src = null;
    }

    if (clothes.upper.mask_img === 1) nnpc.upper_mask.push(`img/clothes/upper/${clothes.upper.variable}/${clothes.upper.integrity}.png`);
    if (clothes.lower.mask_img === 1) nnpc.lower_mask.push(`img/clothes/lower/${clothes.lower.variable}/${clothes.lower.integrity}.png`);

    if (nnpc.lower_tucked && !clothes.lower.notuck && !clothes.feet.notuck) {
      nnpc.feet_clip_src = `img/clothes/feet/${clothes.feet.variable}/mask.png`;
      nnpc.lower_mask.push(nnpc.feet_clip_src);
      nnpc.legs_mask.push(nnpc.feet_clip_src);
    } else if (!clothes.feet.notuck) {
      nnpc.legs_mask.push(`img/clothes/feet/${clothes.feet.variable}/mask.png`);
    } else {
      nnpc.feet_clip_src = null;
    }
  }

  private static prepare(options: NPCSidebarOptions, nnpc: Record<string, any>) {
    if (!nnpc.name) return;
    const npc = dol.characters.npc[nnpc.name];
    nnpc.skincolour = npc.skincolour ?? 0;
    nnpc.skin_type = npc.skinType === 'ghost' ? 'wraith' : dol.variables.options.maplebirch.npcsidebar.skin_type;
    if (!nnpc.model) return;
    const npcData = dol.variables.maplebirch.npc[nnpc.name.toLowerCase()];
    if (!npcData) {
      nnpc.model = false;
      return;
    }
    Object.assign(nnpc, transformationDefaults);
    nnpc.tf_ears_layer = nnpc.ears_position ?? nnpc.tf_ears_layer;
    maplebirch.npc.Transformation.applyBody(nnpc);
    maplebirch.npc.Transformation.applySidebar(nnpc);
    Outfit.dress(options, nnpc, npcData);
    Model.body(options, nnpc);
    maplebirch.npc.fluids.setSprites(nnpc, npcData);
    Model.masks(nnpc);
  }

  public static preprocess(options: NPCSidebarOptions) {
    const sidebar = dol.variables.options.maplebirch.npcsidebar;
    const [primary, secondary] = Model.selected();
    const nnpc = Model.primary(options, primary);
    options.maplebirch!.previous = undefined;
    if (secondary) {
      const previous: Record<string, any> = {
        name: secondary,
        model: nnpc.model,
        position: sidebar.position === 'front' ? 0 : -600,
        dxfn: nnpc.dxfn + (sidebar.previous_dx ?? -36),
        dyfn: nnpc.dyfn + (sidebar.previous_dy ?? -8),
        hide_all: false,
        hide_head_acc: false,
        hide_leash: false,
        hood_down: false,
        show_hair: true
      };
      for (const key of ['show', 'freckles', 'facestyle', 'facevariant', 'ears_position', 'close_up_mask']) previous[key] = nnpc[key];
      options.maplebirch!.previous = previous;
      Model.prepare(Model.previous(options) as NPCSidebarOptions, previous);
    }
    Model.prepare(options, nnpc);
  }

  public static previous(options: NPCSidebarOptions) {
    const filters = new Proxy(options.filters!, {
      get: (target, key) => target[Layer.previousFilter(key) as any],
      set: (target, key, value) => {
        target[Layer.previousFilter(key) as any] = value;
        return true;
      }
    });
    return { ...options, filters, maplebirch: { ...options.maplebirch, nnpc: options.maplebirch!.previous } };
  }
}
