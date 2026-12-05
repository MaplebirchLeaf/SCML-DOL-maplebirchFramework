import type ToolCollection from '../../ToolCollection';
import dol from '../../../host/DoL';
import Patch, { type PatchDefinition } from '../../Frameworks/Patch';
import Traits, { traitsData } from './Traits';
import Location, { locationData } from './Location';
import Bodywriting, { bodywritingData } from './Bodywriting';
import Foodstuff, { foodstuffData } from './Foodstuff';
import Antiques, { antiquesData } from './Antiques';
import Tips, { tipsData } from './Tips';
import Pills, { pillsData } from './Pills';
import Fishing, { fishData, fishingLocationData } from './Fishing';
import ClothesAddon from './Clothes';
import type Slots from './Clothes/Slots';
import Feats from './Feats';
import FeatBoosts from './FeatBoosts';
import { isRecord } from './config';

type PatchSurface<Definition extends PatchDefinition> = Definition extends { legacy: infer Flat } ? Flat : Definition['api'];
type PatchAliases<Definition extends PatchDefinition> = (Definition extends PatchDefinition ? (surface: PatchSurface<Definition>) => void : never) extends (surface: infer Aliases) => void
  ? Aliases
  : never;

function install(tool: ToolCollection, slots: Slots) {
  const { core, patch } = tool;
  ClothesAddon.install(tool);
  FeatBoosts.install(tool);
  const pills = new Pills();
  const translate = (text: string) => core.auto(text);
  const injectTraits = (data: Parameters<typeof Traits.inject>[0]) => Traits.inject(data, translate);
  const definitions = {
    traits: {
      api: {
        data: traitsData,
        add: Traits.add,
        inject: injectTraits
      },
      legacy: {
        traitsData,
        addTraits: Traits.add,
        injectTraits
      }
    },
    feats: {
      api: { add: Feats.add },
      available: () => dol.has('setup') && isRecord(dol.setup.feats),
      init: Feats.apply
    },
    clothes: {
      api: {
        set: ClothesAddon.set,
        slot: slots.add.bind(slots),
        get slots() {
          return [...slots.extra];
        }
      },
      available: ClothesAddon.available,
      init: ClothesAddon.apply,
      state: () => {
        slots.restore(dol.variables);
        ClothesAddon.restore();
      }
    },
    featBoosts: {
      api: {
        data: FeatBoosts.data,
        add: FeatBoosts.add,
        has: FeatBoosts.has,
        text: FeatBoosts.text,
        setup: FeatBoosts.setup,
        refresh: FeatBoosts.refresh,
        apply: FeatBoosts.apply
      }
    },
    location: {
      api: {
        data: locationData,
        configure: Location.configure,
        apply: Location.apply
      },
      legacy: {
        locationData,
        configureLocation: Location.configure,
        applyLocation: Location.apply
      },
      init: Location.apply
    },
    bodywriting: {
      api: {
        data: bodywritingData,
        add: Bodywriting.add,
        delete: Bodywriting.delete,
        apply: Bodywriting.apply
      },
      legacy: {
        bodywritingData,
        addBodywriting: Bodywriting.add,
        deleteBodywriting: Bodywriting.delete,
        applyBodywriting: Bodywriting.apply
      },
      init: Bodywriting.apply
    },
    fishing: {
      api: {
        data: fishData,
        locations: fishingLocationData,
        add: Fishing.addFish,
        addBait: Fishing.addBait,
        configure: Fishing.configureLocation,
        apply: Fishing.apply
      },
      legacy: {
        fishData,
        fishingLocationData,
        addFish: Fishing.addFish,
        addBait: Fishing.addBait,
        configureFishingLocation: Fishing.configureLocation,
        applyFishing: Fishing.apply
      },
      init: Fishing.apply
    },
    foodstuff: {
      api: {
        data: foodstuffData,
        add: Foodstuff.add,
        apply: Foodstuff.apply
      },
      legacy: {
        foodstuffData,
        addFoodstuff: Foodstuff.add,
        applyFoodstuff: Foodstuff.apply
      },
      available: () => dol.has('setup') && isRecord(dol.setup.foodstuff),
      init: Foodstuff.applySetup,
      state: Foodstuff.syncState
    },
    antiques: {
      api: {
        data: antiquesData,
        add: Antiques.add,
        inject: Antiques.inject
      },
      legacy: {
        antiquesData,
        addAntiques: Antiques.add,
        injectAntiques: Antiques.inject
      },
      available: () => dol.has('variables') && isRecord(dol.variables.museumAntiques?.antiques),
      state: () => new core.SugarCube.Wikifier(document.createDocumentFragment(), '<<museumAntiqueText>>')
    },
    tips: {
      api: {
        data: tipsData,
        add: Tips.add,
        apply: Tips.apply,
        inject: Tips.inject
      },
      legacy: {
        tipsData,
        addTips: Tips.add,
        applyTips: Tips.apply,
        injectTips: Tips.inject
      },
      init: Tips.apply
    },
    pills: {
      api: {
        data: pillsData,
        add: Pills.add
      },
      available: () => dol.has('setup') && Array.isArray(dol.setup.pills),
      init: () => pills.apply()
    }
  } satisfies Record<string, PatchDefinition>;
  for (const [name, definition] of Object.entries<PatchDefinition>(definitions)) patch.add(name, definition);

  type PatchCatalog = { [Name in keyof typeof definitions]: (typeof definitions)[Name]['api'] };
  return patch as Patch & PatchCatalog & PatchAliases<(typeof definitions)[keyof typeof definitions]>;
}

export type Patches = ReturnType<typeof install>;

export default install;
