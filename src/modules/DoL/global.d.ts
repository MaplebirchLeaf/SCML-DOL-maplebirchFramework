import type { GameOriginalImagePack } from '@scml/types/GameOriginalImagePackMod/GameOriginalImagePack';
import type { BeautySelectorAddon } from '@scml/types/AddonMod_BeautySelector/BeautySelectorAddon';
import type { ImgLoaderHooker } from '@scml/types/Hook_ImgLoader/ImgLoaderHooker';
import type { lanSwitch as switchLanguage } from './ToolCollection/Macros/lanSwitch';
import type ImageLoader from './ImageLoader';
import type { ActionType, ActionValue } from './Combat/Actions';
import type { TimeConstants as FrameworkTimeConstants } from './Dynamic/DateTime';
import type { SaveDatabase, SaveCompression, SaveDetails, SaveState } from '../../host/SugarCube';
import type { ChildRecord, PregnancyOrifice, PregnancyRecord } from './Story';
import type { TimeData } from './Dynamic/Time';
import type { NPCBase, NamedNPC, MemoryKey, MemoryEntry } from './NPC';
import type { VariableSource } from './Variables';
import type { SugarCubeStoryVariables, SugarCubeTemporaryVariables } from 'twine-sugarcube/userdata';
import type { CoreModules } from './index';

export type * from './Story';

declare global {
  interface MaplebirchExtensions extends CoreModules {}

  interface MaplebirchEvents {
    ':variable': [source: VariableSource];
    ':options': [action: 'reset' | 'restore'];
    ':npcInit': [name: string];
    ':npcInject': [name: string, index: number];
    ':npcMemory': [name: string, key: MemoryKey, entry: MemoryEntry];
    ':timeChange': [data: TimeData];
    ':modifyWeather': [];
    ':onWeather': [change?: { previousWeatherIndex?: number; incomingWeatherIndex?: number }];
  }

  type DoLSaveDetails = SaveDetails;
  type DoLSaveState = SaveState;
  type DoLSaveDatabase = SaveDatabase;

  interface Window {
    readonly onLoadUpdateCheck: boolean;
    readonly CombatRenderer: { readonly npcTypes: readonly string[] };
    idb?: DoLSaveDatabase;
    DoLSave?: SaveCompression;
    ironmanFlag?: boolean;
    scrollUIBar?: number | null;
    scrollMain?: number;
    modGameOriginalImagePack: GameOriginalImagePack;
    modImgLoaderHooker: ImgLoaderHooker;
    addonBeautySelectorAddon: BeautySelectorAddon;
    readonly Time: typeof Time;
    readonly TimeConstants?: typeof FrameworkTimeConstants;
    DateTime: typeof DateTime;
    onTakeClick(name: string, type?: string): void;
    onAutoTakeClick(name: string, type?: string): void;
    initPillContextButtons(item: { name: string; type: string }): void;
    closeOverlay(): void;
    updateOptions(): void;
    lanSwitch: typeof switchLanguage;
    readonly loadImage: typeof ImageLoader.load;
    readonly V: typeof V;
    readonly C: typeof C;
    readonly T: typeof T;
    DefaultActions: { get(type: unknown, person: unknown, part: ActionType): ActionValue[] };
    pregnancyDaysEta: typeof pregnancyDaysEta;
    getPregnancyOf: typeof getPregnancyOf;
    getChildrenOf: typeof getChildrenOf;
    getBornChildren: typeof getBornChildren;
    getChildrenAt: typeof getChildrenAt;
    childIsBorn: typeof childIsBorn;
    childIsUnhatchedEgg: typeof childIsUnhatchedEgg;
    childAgeOf: typeof childAgeOf;
    knowsChild: typeof knowsChild;
    childrenBetweenParents: typeof childrenBetweenParents;
    childrenCountBetweenParents: typeof childrenCountBetweenParents;
    getChildDays: typeof getChildDays;
    Transformations?: {
      defaults?: Record<string, { colour?: { h: number; s: number; l: number } }>;
      [key: string]: unknown;
    };
  }

  function saveAs(data: Blob, name: string): void;
  const loadImage: typeof ImageLoader.load;
  const lanSwitch: typeof switchLanguage;

  const StartConfig: { version: string };
  const statChange: { minPain(): number };

  interface ErrorsConfig {
    debug: boolean;
    maxLogs: number;
    showReporterSelector: string;
  }

  interface ErrorLogEntry {
    message: string;
    copyData?: unknown;
  }

  interface ErrorsReporter {
    visible(): boolean;
    reporterContainer(): HTMLElement;
    messagesContainer(): HTMLElement;
    paneContainer(): HTMLElement;
    copyArea(): HTMLTextAreaElement;
    toggle(): void;
    show(): void;
    update(): void;
    hide(andClear?: boolean): void;
    createEntry(error: ErrorLogEntry): HTMLElement;
    copyAll(): void;
  }

  interface Errors {
    config: ErrorsConfig;
    log: ErrorLogEntry[];
    registerMessage(message: string, copyData?: unknown, noClone?: boolean): ErrorLogEntry;
    report(message: string, copyData?: unknown, noClone?: boolean): void;
    Reporter: ErrorsReporter;
  }

  const Errors: Errors;

  const Weather: { rain: boolean; thunder: boolean; snow: boolean; cloud: boolean; windy: boolean; fog: boolean; [key: string]: any };
  function getFormattedDate(date: any, includeWeekday?: boolean): string;
  function getShortFormattedDate(date: any): string;
  function ordinalSuffixOf(i: number): string;
  const Dynamic: { [key: string]: any };
  function convertHairLengthToStage(hair: 'sides' | 'fringe', length: number): string;
  function hairLengthStringToNumber(lengthStr: string): number;
  const Renderer: { CanvasModels: { main: any }; [key: string]: any };
  const ZIndices: { [key: string]: number };
  function wikifier(widget: string, ...args: any): DocumentFragment;
  function storeNPC(slot: number, name: string): string | null;
  function childBaseSpecies(donorSpecies: string): ChildRecord['species'];
  function playerSpeciesPregnancyEnabled(species: string): boolean;
  function offspringSpecies(donorSpecies: string, carrierSpecies: string): string | null;
  function createPregnancy(
    carrier: string,
    carrierSpecies: string,
    donor: string,
    donorSpecies: string,
    possibleDonors: { name: string; species: string }[],
    conceivedDate: number,
    orifice: PregnancyOrifice,
    conceivedLocation: string,
    litterSize?: number
  ): number;
  function playerNormalPregnancyType(): string;
  function playerPregnancyPossibleWith(npc: string | { fullDescription: string }): boolean;
  function NPCPregnancyPossibleWithPlayer(npc: string | { fullDescription: string }): boolean;
  function getPlayerPregnancy(): PregnancyRecord | undefined;
  function getActivePregnancies(carrier: string): PregnancyRecord[];
  function getPregnancyOf(child: ChildRecord): PregnancyRecord;
  function getChildrenOf(pregnancyId: number): ChildRecord[];
  function getBornChildren(): ChildRecord[];
  function getChildrenAt(location: string): ChildRecord[];
  function childIsBorn(child: ChildRecord): boolean;
  function childIsUnhatchedEgg(child: ChildRecord): boolean;
  function childAgeOf(child: ChildRecord): number;
  function knowsChild(childId: number, who: string): boolean;
  function childrenBetweenParents(parent1: string, parent2: string): ChildRecord[];
  function childrenCountBetweenParents(parent1: string, parent2: string): number;
  function pregnancyProgress(record: PregnancyRecord): number;
  function getDueDate(record: PregnancyRecord): number;
  function npcMenstrualFertility(npcName: string): number;
  function playerBellySize(pregnancyOnly?: boolean): number;
  function npcBellySize(npcName: string): number;
  function pregnancyDaysEta(record: PregnancyRecord): number;
  function pregnancyDaysEta(record: null | undefined): null;
  function getChildDays(childId: number): number;
  function setKnowsPregnancy(pregnancyId: number, who: string): void;
  function setKnowsDonor(pregnancyId: number, who: string): void;
  function npcPregnancyRoll(
    carrier: string,
    carrierSpecies: string,
    donor: string,
    donorSpecies: string,
    orifice: PregnancyOrifice,
    depth?: 'outside' | 'imminent' | 'deep',
    location?: string,
    donorFertility?: number,
    slot?: number | null,
    forced?: boolean
  ): number | null;
  function hasSexStat(input: string, required: number, modifiers?: boolean): boolean;
  function getClothingTraitOptions(traits: string[]): { value: string; label: string }[];
  function clothesIndex(slot: string, itemToIndex: object): number;
  function integrityKeyword(worn: object, slot: string): string;
  function between(value: number, min: number, max: number): boolean;
  function initCNPC(): void;
  interface NPCMemory {
    add(key: string): void;
    has(key: string): boolean;
    hasAny?(...keys: string[]): boolean;
    hasAll?(...keys: string[]): boolean;
    delete(key: string): void;
  }
  const Memories: Record<string, NPCMemory>;
  function isLoveInterest(name: string): boolean;
  function isPossibleLoveInterestVirginity(taker: unknown): boolean;
  let isPossibleLoveInterest: (name: string) => boolean;
  let combatListColor: (name: any, value: any, type?: any) => any;
  const combatActionColours: CombatActionColours;
  function getRobinLocation(): string | undefined;
  function getKylarLocation(): { area: string; state: string };
  function getBaileyLocation(): string;
  function gwylanSchedule(): string;
  function sydneySchedule(): void;
  interface CombatActionColours {
    [category: string]: { [attitude: string]: string[] };
  }

  interface MaplebirchStory {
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
    getWornClothingSetItems: () => Record<string, string>;
    readonly wardrobeTabGroupList: { id: string; label: string }[][];
    readonly randomCarrierTypes: string[];
  }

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
    get weekDay(): number;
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
    get seasonFactor(): number;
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

  interface JQuery<TElement = HTMLElement> {
    tooltip(action: 'show' | 'hide'): this;
  }

  export interface JQueryAriaClickOptions {
    role?: string;
  }
}
