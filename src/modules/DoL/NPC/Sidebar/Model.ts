import maplebirch from '../../../../core';
import dol from '../../Host';
import { equal } from '../../../../utils';
import Portraits from './Portraits';
import Appearance from './Appearance';
import Hair from '../../Character/Canvas/Hair';
import type { ResolvedArt } from '../Clothes/Art';
import Layer from './Layers/Layer';
import { transformationDefaults } from './Layers/Transformation';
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
  slot?: number;
  art?: ResolvedArt;
  portrait?: string;
  head: string;
  brow: string;
  mouth: string;
  show: boolean;
  model: boolean;
  position: number;
  dxfn: number;
  dyfn: number;
  skin_tone: number;
  skin_type: string;
  freckles: boolean;
  show_face: boolean;
  mouthImage: string;
  blush: number;
  tears: number;
  lipstick_colour: string;
  eyeshadow_colour: string;
  mascara_colour: string;
  blusher_colour: string;
  bodyFreckles: 'none' | 'upper' | 'full';
  body_type: 'classic';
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

export type NPCSidebarOptions = {
  filters?: Record<string, any>;
  maplebirch?: {
    nnpc?: Record<string, any>;
    previous?: Record<string, any>;
    [key: string]: any;
  };
  [key: string]: any;
};

type Actor = NonNullable<ReturnType<typeof Model.actor>>;

export default class Model {
  private static plan() {
    const vars = dol.variables;
    const sidebar = vars.options.maplebirch.npcsidebar;
    const actors: Actor[] = [];
    if (!sidebar.show && !sidebar.pet.enabled) return actors;
    const names = Array.isArray(vars.npc) ? vars.npc : [];
    const slots = new Map<string, number>();
    for (let i = names.length - 1; i >= 0; i--) {
      const name = names[i];
      if (dol.setup.NPCNameList.includes(name) && !slots.has(name)) slots.set(name, vars.npcrow?.[i]);
    }
    const first = slots.has(sidebar.primary_npc) ? sidebar.primary_npc : slots.keys().next().value;
    const limit = sidebar.second_model ? 2 : 1;
    for (const name of new Set([first, sidebar.secondary_npc, ...slots.keys()])) {
      if (!name || !slots.has(name)) continue;
      const actor = Model.actor(slots.get(name), name);
      if (actor) actors.push(actor);
      if (actors.length === limit) return actors;
    }
    if (!sidebar.model) return actors;
    for (const [slot, npc] of vars.NPCList.entries()) {
      if (!npc?.type || !(npc.description || npc.fullDescription) || vars.npcrow?.includes(slot) || npc.childId != null) continue;
      const actor = Model.actor(slot);
      if (actor) actors.push(actor);
      if (actors.length === limit) break;
    }
    return actors;
  }

  private static monster(type: string): Partial<typeof transformationDefaults> | undefined {
    switch (type) {
      case 'wolfboy':
      case 'wolfgirl':
        return { wolf_ears_type: 'feral', wolf_tail_type: 'feral', wolf_cheeks_type: 'feral' };
      case 'harpy':
        return { bird_wings_type: 'default', bird_tail_type: 'default' };
      case 'horned man':
      case 'horned woman':
        return { demon_horns_type: 'default' };
      case 'catboy':
      case 'catgirl':
        return { cat_ears_type: 'default', cat_tail_type: 'default' };
      case 'foxboy':
      case 'foxgirl':
        return { fox_ears_type: 'default', fox_tail_type: 'default', fox_cheeks_type: 'default' };
      case 'cowgirl':
      case 'bullboy':
        return { cow_ears_type: 'default', cow_horns_type: 'default', cow_tail_type: 'default' };
    }
  }

  public static actor(slot: number | undefined, id?: string) {
    const vars = dol.variables;
    const sidebar = vars.options.maplebirch.npcsidebar;
    const scene = slot == null ? undefined : vars.NPCList[slot];
    const named = !!id;
    const npc = id ? dol.characters.npc[id] : scene;
    if (!npc?.type) return;
    const name = id ?? (npc.per ? 'per:' + npc.per : 'slot:' + slot);
    const type = scene?.type || npc.type;
    const skin_type = npc.skinType === 'ghost' ? 'wraith' : (npc.skinTone ?? '') + (npc.skinShade ?? 'light');
    const base = { name, slot, named, type, skin_type, show: sidebar.show };
    const form = Model.monster(type);
    const supported = maplebirch.npc.types.get(type)?.model ?? (type === 'human' || !!form);
    const { wardrobe, art } = maplebirch.npc.Clothes;
    const model = sidebar.model && supported;
    const configured = model && named ? wardrobe.resolve(name, slot) : undefined;
    if (!model || (named && !configured)) {
      if (!named) return;
      for (const key of Portraits.candidates(name, sidebar.display[name])) {
        const layers = art.get(name, key);
        if (layers && (layers.body || Object.keys(layers.parts).length)) return { ...base, model: false as const, art: layers };
        const portrait = Portraits.resolve(name, key);
        if (portrait) return { ...base, model: false as const, portrait };
      }
      return;
    }

    const seed = Appearance.seed(npc, slot, id);
    const bodydata: NPCBodyData = Appearance.resolve(npc, seed);
    if (named)
      Object.assign(bodydata, {
        penis: npc.penis,
        vagina: npc.vagina,
        virginity: { ...npc.virginity },
        penissize: npc.penissize,
        breastsize: npc.breastsize,
        ballssize: npc.ballssize
      });
    const monster = !!form || scene?.monster === 'monster';
    const outfit = configured ?? wardrobe.worn('type:' + type, () => Outfit.basic(npc, monster ? undefined : seed), slot);
    return {
      ...base,
      model: true as const,
      show_tf: !!form,
      ...form,
      skin_tone: npc.skincolour ?? 0,
      freckles: npc.faceFreckles ?? false,
      blush: npc.blush ?? 0,
      tears: npc.tears ?? 0,
      lipstick_colour: npc.lipstick_colour ?? '',
      eyeshadow_colour: npc.eyeshadow_colour ?? '',
      mascara_colour: npc.mascara_colour ?? '',
      blusher_colour: npc.blusher_colour ?? '',
      bodyFreckles: npc.bodyFreckles ?? 'none',
      facestyle: npc.facestyle ?? 'default',
      facevariant: npc.facevariant ?? 'default',
      ears_position: npc.ears_position ?? 'back',
      bodydata,
      outfit
    };
  }

  public static refresh(): void {
    const model = dol.renderer.CanvasModelCaches?.main?.sidebar as CanvasModel | undefined;
    if (!model?.canvas) return;
    const state = model.options.maplebirch;
    const actors = Model.plan();
    if (!actors.length && !state?.actors?.length) return;
    if (equal(state?.actors, actors)) return;
    if (state) state.pending = actors;
    model.redraw();
  }

  private static body(filters: Record<string, CanvasLayerFilter>, nnpc: Record<string, any>) {
    const bodydata = nnpc.bodydata;
    const clothes = nnpc.clothes;
    const npc = nnpc.named ? dol.characters.npc[nnpc.name] : undefined;
    const combat_lust =
      dol.variables.combat === 1 && nnpc.named && nnpc.slot != null && dol.variables.enemyarousalmax > 0 ? ((dol.variables.enemyarousal ?? 0) / dol.variables.enemyarousalmax) * 100 : 0;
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

    filters.nnpc_tan = dol.setup.colours.getSkinFilter(nnpc.skin_type, nnpc.skin_tone);
    for (const kind of ['lipstick', 'eyeshadow', 'mascara'] as const) {
      const colour = nnpc[`${kind}_colour`];
      if (colour) filters['nnpc_' + kind] = Layer.colour(dol.setup.colours[kind + '_map'], colour, kind);
    }
    nnpc.eye_colour = bodydata.eyeColour;
    filters.nnpc_eyes = Layer.colour(dol.setup.colours.eyes_map, nnpc.eye_colour, 'eyes');

    nnpc.hair_colour = Hair.aliases.get(bodydata.hairColour) ?? bodydata.hairColour;
    filters.nnpc_brows = Layer.colour(dol.setup.colours.hair_map, nnpc.hair_colour, 'brows');
    filters.nnpc_hair = Layer.colour(dol.setup.colours.hair_map, nnpc.hair_colour, 'hair');
    filters.nnpc_hair_fringe = Layer.colour(dol.setup.colours.hair_map, nnpc.hair_colour, 'hair_fringe');

    const hairstyle = dol.setup.hairstyles.sides.find((style: any) => style.variable === bodydata.hair_side_type);
    const head_type = clothes.head.head_type;

    nnpc.hair_sides_type = hairstyle?.alt_head_type?.includes(head_type) ? hairstyle.alt : bodydata.hair_side_type;
    nnpc.hair_fringe_type = bodydata.hair_fringe_type;
    nnpc.hair_position = bodydata.hair_position;
    nnpc.hair_sides_length = convertHairLengthToStage('sides', bodydata.hair_sides_length ?? 0);
    nnpc.hair_sides_position = nnpc.hair_position;
    nnpc.hair_fringe_length = convertHairLengthToStage('fringe', bodydata.hair_fringe_length ?? 0);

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

  public static masks(nnpc: Record<string, any>) {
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

  private static prepare(actor: Actor, filters: Record<string, CanvasLayerFilter>, second: boolean) {
    const settings = dol.variables.options.maplebirch.npcsidebar;
    const position = (settings.position === 'front' ? 500 : -500) - (second ? 300 : 0);
    const dxfn = settings.dxfn + (second ? settings.previous_dx : 0);
    const dyfn = settings.dyfn + (second ? settings.previous_dy : 0);
    if (!actor.model) return { ...actor, position, dxfn: dxfn - Appearance.offsets.dxfn, dyfn: dyfn - Appearance.offsets.dyfn };
    const nnpc = {
      ...transformationDefaults,
      ...actor,
      position,
      bodydata: { ...actor.bodydata },
      dxfn,
      dyfn,
      body_type: 'classic' as const,
      show_face: true,
      mouth: 'smile',
      tf_ears_layer: actor.ears_position,
      close_up_mask: maplebirch.char.mask(settings.mask, settings.rotation),
      hide_all: false,
      hide_head_acc: false,
      hide_leash: false,
      show_hair: true
    };
    const data = actor.named && dol.variables.maplebirch.npc[actor.name.toLowerCase()];
    if (actor.named) maplebirch.npc.Transformation.applySidebar(nnpc);
    const face = maplebirch.char.canvas.face;
    face.apply(nnpc);
    Object.assign(nnpc, face.parts(nnpc.facestyle, nnpc.facevariant));
    Outfit.dress(filters, nnpc, data);
    Model.body(filters, nnpc);
    if (data) maplebirch.npc.fluids.setSprites(nnpc, data);
    Model.masks(nnpc);
    return nnpc;
  }

  public static preprocess(options: NPCSidebarOptions) {
    const state = (options.maplebirch ??= {});
    const filters = (options.filters ??= {});
    const actors = state.pending ?? Model.plan();
    state.actors = actors;
    delete state.pending;
    state.nnpc = actors[0] ? Model.prepare(actors[0], filters, false) : { show: false, model: false };
    state.previous = undefined;
    if (!actors[1]) return;
    const previous = {};
    state.previous = Model.prepare(actors[1], previous, true);
    for (const [key, value] of Object.entries(previous)) filters[Layer.previousFilter(key) as string] = value;
  }
}
