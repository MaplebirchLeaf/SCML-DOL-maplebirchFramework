import type ToolCollection from '../../ToolCollection';
import dol from '../Host';
import Patch, { type PatchDefinition } from '../../ToolCollection/Patch';
import Traits, { traitsData } from './Patches/Traits';
import Location, { locationData } from './Patches/Location';
import Bodywriting, { bodywritingData } from './Patches/Bodywriting';
import Foodstuff, { foodstuffData } from './Patches/Foodstuff';
import Antiques, { antiquesData } from './Patches/Antiques';
import Tips, { tipsData } from './Patches/Tips';
import Pills, { pillsData } from './Patches/Pills';
import Fishing, { fishData, fishingLocationData } from './Patches/Fishing';
import Feats from './Patches/Feats';
import FeatBoosts from './Patches/FeatBoosts';

export default class DoLPatches {
  public static install(tool: ToolCollection) {
    const { core, patch } = tool;
    Location.configure('lake_ruin', {
      base: {
        bloodmoon: { condition: () => Weather.bloodMoon && !Weather.isSnow },
        blood_moon_snow: { condition: () => Weather.bloodMoon && Weather.isSnow }
      }
    });
    FeatBoosts.install(tool);
    tool.macro.after('generateTipsList', () => Tips.inject(dol.setup.tipsList), 'storyinit');
    tool.macro.after('museumAntiqueText', () => Antiques.inject(dol.temporary.museumAntiqueText), 'storyinit');
    tool.macro.after(
      'museumdonate',
      function () {
        $(this.output).wiki('<<for _maplebirch_antique range Object.keys(maplebirch.tool.patch.antiques.data)>><<museumAntiqueStatus _maplebirch_antique "talk">><</for>>');
      },
      'storyinit'
    );
    const pills = new Pills();
    const translate = (text: string) => core.auto(text);
    const injectTraits = (data: Parameters<typeof Traits.inject>[0]) => Traits.inject(data, translate);
    const definitions = {
      traits: {
        api: {
          data: traitsData,
          add: Traits.add,
          inject: injectTraits
        }
      },
      feats: {
        api: { add: Feats.add },
        init: Feats.apply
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
        init: Location.apply
      },
      bodywriting: {
        api: {
          data: bodywritingData,
          add: Bodywriting.add,
          delete: Bodywriting.delete,
          apply: Bodywriting.apply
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
        init: Fishing.apply
      },
      foodstuff: {
        api: {
          data: foodstuffData,
          add: Foodstuff.add,
          apply: Foodstuff.apply
        },
        init: Foodstuff.applySetup,
        state: Foodstuff.syncState
      },
      antiques: {
        api: {
          data: antiquesData,
          add: Antiques.add,
          inject: Antiques.inject
        },
        available: () => !!dol.variables.museumAntiques?.antiques,
        state: () => new core.SugarCube.Wikifier(null, '<<museumAntiqueText>>')
      },
      tips: {
        api: {
          data: tipsData,
          add: Tips.add,
          apply: Tips.apply,
          inject: Tips.inject
        },
        init: Tips.apply
      },
      pills: {
        api: {
          data: pillsData,
          add: Pills.add
        },
        init: () => pills.apply()
      }
    } satisfies Record<string, PatchDefinition>;
    for (const [name, definition] of Object.entries<PatchDefinition>(definitions)) patch.add(name, definition);

    type PatchCatalog = { [Name in keyof typeof definitions]: (typeof definitions)[Name]['api'] };
    return patch as Patch<PatchCatalog> & PatchCatalog;
  }
}

export type Patches = ReturnType<typeof DoLPatches.install>;
