import type { CombatState } from './Combat/Companions/Team';
import type { NPCBase, NPCData } from './NPC';
import type { BodywritingItem } from './ToolCollection/Patches/Bodywriting';
import type { FoodstuffItem } from './ToolCollection/Patches/Foodstuff';
import type { LocationConfig, PlaceConfig } from './ToolCollection/Patches/Location';
import type { FishData } from './ToolCollection/Patches/Fishing';
import type { AntiqueConfig } from './ToolCollection/Patches/Antiques';
import type { TraitCategory } from './ToolCollection/Patches/Traits';

export interface Player {
  gender: 0 | 'm' | 'f' | 'n';
  sex: 0 | 'm' | 'f' | 'h';
  appearance: number | string;
  pronoun: 0 | string;
  pronouns: { he: 0 | string; his: 0 | string; [key: string]: 0 | string };
  gender_body: 0 | 'a' | 'm' | 'f' | 'n';
  gender_appearance?: string | 0;
  gender_posture?: string;
  femininity?: number;
  penisExist?: boolean;
  vaginaExist?: boolean;
  ballsExist?: boolean;
  penissize: number;
  breastsize: number;
  bottomsize: number;
  ballssize: number;
  bodyTemperature: number;
  skin: { color: string; layers: unknown[]; sunscreen: { usesLeft: number } };
  virginity: Record<'anal' | 'oral' | 'penile' | 'vaginal' | 'temple' | 'kiss', boolean | string> & { handholding?: boolean | string };
  heldHandsWith?: [name: string, info: { timestamp?: number; passage?: string; consensual?: boolean }][];
  [key: string]: unknown;
}

export type PregnancySpecies = 'human' | 'wolf' | 'wolfboy' | 'wolfgirl' | 'hawk' | 'harpy';
export type PregnancyOrifice = 'vagina' | 'anus';

export interface PregnancyRecord {
  pregnancyId: number;
  carrier: string;
  carrierSpecies: string;
  donor: string;
  donorSpecies: PregnancySpecies;
  possibleDonors: { name: string; species: PregnancySpecies }[];
  conceivedDate: number;
  conceivedLocation: string;
  gestationVariance: number;
  orifice: PregnancyOrifice;
  deliveredDate: number | null;
  deliveredLocation: string | null;
  awareOfPregnancy: string[];
  awareOfCarrier: string[];
  awareOfDonor: string[];
  talkedAbout: Record<string, boolean>;
  playerLearnedFrom: string | null;
  hatchDelay?: number;
  layCare?: number;
  waterBreaking?: boolean;
}

export interface ChildRecord {
  childId: number;
  pregnancyId: number;
  species: 'human' | 'wolf' | 'hawk';
  features: {
    beastTransform: string | null;
    divineTransform: string | null;
    hairColour: string;
    eyeColour: string;
    skinColour: string | number;
    size: 'tiny' | 'small' | 'normal' | 'large';
    monster?: 'monster';
  };
  gender: 'm' | 'f' | 'h';
  identical: number | null;
  development: { location?: string; [key: string]: unknown };
  bornDate: number | null;
  name: string | null;
  coParents: string[];
  awareOfChild: string[];
  awareOfGender: string[];
}

declare module 'twine-sugarcube/userdata' {
  export interface SugarCubeSetupObject {
    baseNPC: NPCBase;
    baseNNPC: NPCBase;
    NPCNameList: string[];
    NPCNameList_cn_name?: string;
    namedNpcDefaults: { nam: string; type?: string; [key: string]: unknown }[];
    bodywriting: Record<string, BodywritingItem>;
    bodywriting_namebyindex: (string | undefined)[];
    foodstuff: Record<string, FoodstuffItem>;
    locations: Record<string, { name: string; descr: string; housing?: PlaceConfig['housing']; [key: string]: unknown }>;
    LocationImages: Record<string, LocationConfig>;
    Locations: Record<string, () => string>;
    tips: Record<string, string[]>;
    tipsList: string[];
    fishing: { lootTables: { fish: Record<string, FishData> } };
    [x: string]: any;
  }

  export interface SugarCubeStoryVariables {
    player: Player;
    facestyle: string;
    facevariant: string;
    maplebirch: { combat?: CombatState; relations?: { from: string; to: string; tags: string[] }[]; [key: string]: any };
    NPCName: NPCData[];
    npcMemories: Record<string, string[]>;
    NPCList: NPCBase[];
    npc: string[];
    npcrow: number[];
    per_npc: Record<string, NPCBase>;
    storedNPCs?: Record<string, { npc: NPCBase }>;
    pregnancies?: PregnancyRecord[];
    childRecords?: ChildRecord[];
    foodstuff: Record<string, { amount: number; supermarket?: number; [key: string]: unknown }>;
    museumAntiques?: { antiques: Record<string, string>; maxCount: number; museumCount: number; stolenCount: number; recoveredCount: number; [key: string]: unknown };
    [x: string]: any;
  }

  export interface SugarCubeTemporaryVariables {
    traitLists: TraitCategory[];
    museumAntiqueText: Record<string, AntiqueConfig>;
    [x: string]: any;
  }
}
