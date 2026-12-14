/// <reference types="twine-sugarcube" preserve="true" />
/// <reference types="@scml/sc2-verlnir" preserve="true" />

import type { CombatState } from '../modules/Combat/Companions/Team';
import type { NPCBase, NamedNPC, NPCData } from '../modules/NPC';
import type { BodywritingItem } from '../modules/DoL/Patches/Bodywriting';
import type { FoodstuffItem } from '../modules/DoL/Patches/Foodstuff';
import type { LocationConfig } from '../modules/DoL/Patches/Location';
import type { FishData } from '../modules/DoL/Patches/Fishing';
import type { AntiqueConfig } from '../modules/DoL/Patches/Antiques';
import type { TraitCategory } from '../modules/DoL/Patches/Traits';
import type { SugarCubeStoryVariables, SugarCubeTemporaryVariables } from 'twine-sugarcube/userdata';
import type { OutputDestination, WikifierOptions } from 'twine-sugarcube/wiki';

type Verlnir = Window['SugarCube'];
type NativeSave = Verlnir['Save'];
type NativeStory = Verlnir['Story'];
type NativeWikifier = Verlnir['Wikifier'];
type StoryPassage = ReturnType<NativeStory['get']>;

// gameStartOnly 先创建基础字段，variablesStart2 才填入角色创建的结果。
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
  development: Record<string, unknown>;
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
    LocationImages: Record<string, LocationConfig>;
    Locations: Record<string, () => string>;
    tips: Record<string, string[]>;
    tipsList: string[];
    fishing: { lootTables: { fish: Record<string, FishData> } };
    [x: string]: any;
  }

  export interface SugarCubeStoryVariables {
    player: Player;
    maplebirch: { combat?: CombatState; [key: string]: any };
    NPCName: NPCData[];
    npcMemories: Record<string, string[]>;
    NPCList: NPCBase[];
    per_npc: Record<string, NPCBase>;
    storedNPCs?: Record<string, { npc: NPCBase }>;
    pregnancies?: PregnancyRecord[];
    childRecords?: ChildRecord[];
    foodstuff: Record<string, { amount: number; [key: string]: unknown }>;
    museumAntiques?: { antiques: Record<string, string>; maxCount: number; [key: string]: unknown };
    [x: string]: any;
  }

  export interface SugarCubeTemporaryVariables {
    traitLists: TraitCategory[];
    museumAntiqueText: Record<string, AntiqueConfig>;
    [x: string]: any;
  }
}

declare module 'twine-sugarcube' {
  export interface WikifierAPI {
    wikifyEval(text: string, passageObj?: { title: string }, passageTitle?: string): DocumentFragment;
  }

  export interface MacroDefinition {
    isAsync?: boolean;
    isWidget?: boolean;
  }
}

export interface DolStateMoment {
  readonly title: string;
  readonly variables: Record<string, unknown>;
}

export interface DolStateMetadataAPI {
  clear(): void;
  delete(key: string): boolean;
  entries(): Iterable<[string, unknown]>;
  get(key: string): unknown;
  has(key: string): boolean;
  keys(): Iterable<string>;
  set(key: string, value: unknown): void;
  readonly size: number;
}

export interface DolStatePRNGAPI {
  init(seed: string | number): void;
  isEnabled(): boolean;
  pull: number;
  readonly seed: string | number;
  str2int(str: string): number;
  test(seed: string | number): boolean;
  peek(): number;
}

export interface DolStateAPI {
  reset(): void;
  restore(soft?: boolean): boolean;
  marshalForSave(): unknown;
  unmarshalForSave(stateObj: unknown): void;
  readonly expired: string[];
  readonly passages: string[];
  getSessionState(): unknown;
  setSessionState(state: unknown): void;

  readonly active: DolStateMoment;
  readonly activeIndex: number;
  readonly current: DolStateMoment | undefined;
  readonly top: DolStateMoment | undefined;
  readonly bottom: DolStateMoment | undefined;
  readonly history: DolStateMoment[];
  readonly passage: string;
  readonly variables: Record<string, unknown>;
  readonly temporary: Record<string, unknown>;
  readonly length: number;
  readonly size: number;
  readonly turns: number;
  create(): DolStateMoment;
  goTo(index: number): void;
  go(delta: number): void;
  deltaEncode(moments: DolStateMoment[]): unknown;
  deltaDecode(data: unknown): DolStateMoment[];

  readonly prng: DolStatePRNGAPI;
  clearTemporary(): void;
  pushLocal(): void;
  popLocal(): Record<string, unknown> | undefined;
  peekLocal(): Record<string, unknown> | undefined;
  readonly local: Record<string, unknown>;
  clearLocal(): void;

  getVar(path: string): unknown;
  setVar(path: string, value: unknown): void;
  has(offset: number): boolean;
  hasPlayed(passage: string): boolean;
  index(offset?: number): number;
  isEmpty(): boolean;
  peek(offset?: number): DolStateMoment | undefined;
  random(): number;
  readonly metadata: DolStateMetadataAPI;
  readonly qc: unknown;
  qcadd(fn: (...args: unknown[]) => void): void;

  initPRNG(seed: string | number): void;
  restart(): void;
  backward(): void;
  forward(): void;
  display(...args: unknown[]): void;
  show(...args: unknown[]): void;
  play(...args: unknown[]): void;
}

export interface DolSaveAPI extends NativeSave {
  serialize(metadata?: unknown): string;
  deserialize(saveStr: string): unknown;
}

export interface DolStoryAPI extends Omit<NativeStory, 'getAllRegular' | 'getAllScript' | 'getAllStylesheet' | 'getAllWidget' | 'lookup' | 'lookupWith'> {
  getAllRegular(): Readonly<Record<string, StoryPassage>>;
  getAllScript(): readonly StoryPassage[];
  getAllStylesheet(): readonly StoryPassage[];
  getAllWidget(): readonly StoryPassage[];
  lookup(key: string, value: unknown, sortKey?: string): StoryPassage[];
  lookupWith(predicate: (passage: StoryPassage) => boolean, sortKey?: string): StoryPassage[];
}

export interface WikifierAPI extends Pick<NativeWikifier, keyof NativeWikifier> {
  new (destination: OutputDestination | Element | null, source: string, options?: Partial<WikifierOptions>): unknown;
  wikifyEval(text: string, passageObj?: { title: string }, passageTitle?: string): DocumentFragment;
}

export type SugarCubeUtilAPI = Verlnir['Util'];

export interface TwineSugarCube extends Omit<Verlnir, 'Save' | 'State' | 'Story' | 'Wikifier'> {
  Save: DolSaveAPI;
  State: DolStateAPI;
  Story: DolStoryAPI;
  Wikifier: WikifierAPI;
}

// 故事脚本中可替换的函数沿用全局签名。只在脚本内可见的常量保留在这里。
declare module '../host/SugarCube' {
  interface StoryScope {
    combatListColor: typeof combatListColor;
    isPossibleLoveInterest: typeof isPossibleLoveInterest;
    storeNPC: typeof storeNPC;
    childBaseSpecies: typeof childBaseSpecies;
    playerSpeciesPregnancyEnabled: typeof playerSpeciesPregnancyEnabled;
    offspringSpecies: typeof offspringSpecies;
    createPregnancy: typeof createPregnancy;
    getRobinLocation: typeof getRobinLocation;
    getKylarLocation: typeof getKylarLocation;
    getBaileyLocation: typeof getBaileyLocation;
    gwylanSchedule: typeof gwylanSchedule;
    sydneySchedule: typeof sydneySchedule;
    getClothingTraitOptions: typeof getClothingTraitOptions;
    readonly wardrobeTabGroupList: { id: string; label: string }[][];
    readonly randomCarrierTypes: string[];
  }
}

declare global {
  const V: SugarCubeStoryVariables;
  const C: { npc: Record<string, NamedNPC & NPCBase>; [key: string]: any };
  const T: SugarCubeTemporaryVariables;

  interface DateTimeData {
    year: number;
    month: number;
    day: number;
    hour?: number;
    minute?: number;
    second?: number;
    timeStamp: number;
  }

  interface DateTimeDiff {
    years: number;
    months: number;
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
  }

  interface DateTimeConstructor {
    readonly MIN_DATE: DateTime;
    readonly MAX_DATE: DateTime;
    new (timestamp?: number): DateTime;
    new (date: DateTimeData): DateTime;
    new (year?: number, month?: number, day?: number, hour?: number, minute?: number, second?: number): DateTime;
    toSerialYear(year: number): number;
    fromSerialYear(serialYear: number): number;
    getTotalDaysSinceStart(year: number): number;
    isLeapYear(year: number): boolean;
    getDaysOfMonthFromYear(year: number): readonly number[];
    getDaysOfYear(year: number): number;
  }

  class DateTime implements DateTimeData {
    static readonly MIN_DATE: DateTime;
    static readonly MAX_DATE: DateTime;

    constructor(timestamp?: number);
    constructor(date: DateTimeData);
    constructor(year?: number, month?: number, day?: number, hour?: number, minute?: number, second?: number);

    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    second: number;
    timeStamp: number;

    static toSerialYear(year: number): number;
    static fromSerialYear(serialYear: number): number;
    static getTotalDaysSinceStart(year: number): number;
    static isLeapYear(year: number): boolean;
    static getDaysOfMonthFromYear(year: number): readonly number[];
    static getDaysOfYear(year: number): number;

    toTimestamp(year: number, month: number, day: number, hour: number, minute: number, second: number): this;
    fromTimestamp(timestamp: number): this;
    compareWith(otherDateTime: DateTime, getSeconds?: boolean): number | DateTimeDiff;
    dayDifference(otherDateTime: DateTime): number;
    getFirstWeekdayOfMonth(weekDay: number): DateTime;
    getNextWeekdayDate(weekDay: number): DateTime;
    getPreviousWeekdayDate(weekDay: number): DateTime;

    addYears(years: number): this;
    addMonths(months: number): this;
    addDays(days: number): this;
    addHours(hours: number): this;
    addMinutes(minutes: number): this;
    addSeconds(seconds: number): this;

    isLastDayOfMonth(): boolean;
    isFirstDayOfMonth(): boolean;
    between(startDate: DateTime, endDate: DateTime): boolean;

    readonly midnight: DateTime;
    readonly dayState: string;
    readonly weekDay: number;
    readonly weekDayName: string;
    readonly monthName: string;
    readonly weekEnd: boolean;
    readonly lastDayOfMonth: number;
    readonly yearDay: number;
    readonly moonPhaseFraction: number;
    readonly fractionOfDay: number;
    readonly fractionOfDayFromNoon: number;
    readonly simplifiedDayFactor: number;
    readonly fractionOfYear: number;
    readonly seasonFactor: number;
  }

  interface MoonPhase {
    start: number;
    end: number;
    endAlt?: number;
    description: string;
  }

  interface TimeAPI {
    readonly date: DateTime;
    readonly holidayMonths: number[];
    readonly second: number;
    readonly minute: number;
    readonly hour: number;
    readonly weekDay: number;
    readonly weekDayName: string;
    readonly monthDay: number;
    readonly month: number;
    readonly monthName: string;
    readonly year: number;
    readonly days: number;
    readonly season: string;
    readonly tomorrow: DateTime;
    readonly yesterday: DateTime;
    readonly schoolTerm: boolean;
    readonly schoolDay: boolean;
    readonly schoolTime: boolean;
    readonly dayState: string;
    readonly nextSchoolTermStartDate: DateTime;
    readonly nextSchoolTermEndDate: DateTime;
    readonly lastDayOfMonth: number;
    readonly dayOfYear: number;
    readonly secondsSinceMidnight: number;
    readonly currentMoonPhase: string;
    startDate: DateTime;
    monthNames: string[];
    daysOfWeek: string[];
    moonPhases: Record<string, MoonPhase>;

    set(time?: number | DateTime): void;
    setDate(date: DateTime): void;
    setTime(hour: number, minute?: number): void;
    setTimeRelative(hour?: number, minute?: number): void;
    pass(seconds: number): any;
    timeTravel(date: DateTime): any;
    isSchoolTerm(date: DateTime): boolean;
    isSchoolDay(date: DateTime): boolean;
    isSchoolTime(date: DateTime): boolean;
    getDayOfYear(date: DateTime): number;
    getSecondsSinceMidnight(date: DateTime): number;
    nextMoonPhase(targetPhase: string): DateTime;
    previousMoonPhase(targetPhase: string): DateTime;
    isBloodMoon(date?: DateTime): boolean;
    getSeason(date: DateTime): string;
    getNextSchoolTermStartDate(date: DateTime): DateTime;
    getNextSchoolTermEndDate(date: DateTime): DateTime;
    getNextWeekdayDate(weekDay: number): DateTime;
    getPreviousWeekdayDate(weekDay: number): DateTime;
    isWeekEnd(): boolean;
    hasDatePassed(month: number, day: number): boolean;
    betweenHours(from: number, to: number, pass?: number): boolean;
    openingHours(minutes?: number): boolean;
    readonly oxygenResaturationDuration: number;
  }

  const Time: TimeAPI;

  type CanvasLayerMap = Record<string, LayerConfig>;
  type CanvasLayerFilter = string | Record<string, any>;

  type CanvasLayerSrc = string | string[] | undefined;

  type CanvasLayerMask = string | { path: string; offsetX?: number; offsetY?: number; convert?: boolean };
  type CanvasLayerMaskSrc = CanvasLayerMask | CanvasLayerMask[] | undefined;

  interface CanvasLayerWorn {
    slot: string;
    integrity: string | number;
    alt?: string;
    index: number;
  }

  type CanvasLayerValueFn<T = any> = (options: any) => T;

  interface CanvasModelOptionsData {
    filters?: Record<string, any>;
    generatedLayers?: CanvasLayerMap;
    [key: string]: any;
  }

  interface LayerConfig {
    name?: string;
    model?: CanvasModel;
    defaultOptions?: LayerConfig;

    show?: boolean;
    src?: CanvasLayerSrc;
    z?: number;
    alpha?: number;
    maskAlpha?: number;
    brightness?: number;
    contrast?: number;
    blend?: string;
    blendMode?: string;
    maskBlendMode?: string;
    compositeOperation?: string;
    desaturate?: boolean;
    masksrc?: CanvasLayerMaskSrc;
    animation?: any;
    filters?: CanvasLayerFilter[];
    dx?: number;
    dy?: number;
    width?: number;
    height?: number;
    worn?: CanvasLayerWorn;
    scale?: boolean | number;
    frameDx?: number;
    frameDy?: number;

    showfn?: CanvasLayerValueFn<boolean>;
    srcfn?: CanvasLayerValueFn<CanvasLayerSrc>;
    zfn?: CanvasLayerValueFn<number>;
    alphafn?: CanvasLayerValueFn<number>;
    maskAlphafn?: CanvasLayerValueFn<number>;
    brightnessfn?: CanvasLayerValueFn<number>;
    contrastfn?: CanvasLayerValueFn<number>;
    blendfn?: CanvasLayerValueFn<string | undefined>;
    blendModefn?: CanvasLayerValueFn<string | undefined>;
    maskBlendModefn?: CanvasLayerValueFn<string | undefined>;
    compositeOperationfn?: CanvasLayerValueFn<string | undefined>;
    desaturatefn?: CanvasLayerValueFn<boolean>;
    masksrcfn?: CanvasLayerValueFn<CanvasLayerMaskSrc>;
    animationfn?: CanvasLayerValueFn<any>;
    filtersfn?: CanvasLayerValueFn<CanvasLayerFilter[] | undefined>;
    dxfn?: CanvasLayerValueFn<number>;
    dyfn?: CanvasLayerValueFn<number>;
    widthfn?: CanvasLayerValueFn<number>;
    heightfn?: CanvasLayerValueFn<number>;
    wornfn?: CanvasLayerValueFn<CanvasLayerWorn | undefined>;
    scalefn?: CanvasLayerValueFn<boolean | number | undefined>;

    [key: string]: any;
  }

  interface CanvasModelOptions {
    name: string;
    width: number;
    height: number;
    layers: CanvasLayerMap;
    frames?: number;
    metadata?: Record<string, any>;
    scale?: boolean | number;

    generatedOptions?: (this: CanvasModel) => any[];
    defaultOptions?: (this: CanvasModel) => CanvasModelOptionsData;
    preprocess?: (this: CanvasModel, options: any) => void;
    postprocess?: (this: CanvasModel, options: any) => void;

    [key: string]: any;
  }

  interface CanvasModelConstructor {
    new (...args: any[]): CanvasModel;
    create(id: string, slot?: string): CanvasModel;
  }

  class CanvasModel {
    static create(id: string, slot?: string): CanvasModel;

    constructor(...args: any[]);

    name: string;
    width: number;
    height: number;
    frames: number;
    metadata: Record<string, any>;
    scale: boolean | number;

    layers: CanvasLayerMap;
    layerList: LayerConfig[];
    options: CanvasModelOptionsData;

    animated: boolean;
    canvas: CanvasRenderingContext2D | null;
    listener?: any;
    rendererListener?: any;

    generatedOptions(): any[];
    defaultOptions(): CanvasModelOptionsData;
    createCanvas(cssAnimated?: boolean): CanvasRenderingContext2D;
    reset(): void;
    showLayer(name: string, filters: CanvasLayerFilter[]): void;
    hideLayer(name: string): void;
    render(canvas: CanvasRenderingContext2D, options?: any, listener?: any): void;
    animate(canvas: CanvasRenderingContext2D, options?: any, listener?: any): any;
    redraw(): any;
    preprocess(options: any): void;
    postprocess(options: any): void;
    compile(options?: any): LayerConfig[];
  }

  export interface JQueryAriaClickOptions {
    role?: string;
  }
}
