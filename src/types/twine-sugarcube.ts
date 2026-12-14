/// <reference types="twine-sugarcube" preserve="true" />
/// <reference types="@scml/sc2-verlnir" preserve="true" />

import type { OutputDestination, WikifierOptions } from 'twine-sugarcube/wiki';

type Verlnir = Window['SugarCube'];
type NativeSave = Verlnir['Save'];
type NativeStory = Verlnir['Story'];
type NativeWikifier = Verlnir['Wikifier'];
type StoryPassage = ReturnType<NativeStory['get']>;

declare module 'twine-sugarcube' {
  export interface WikifierAPI {
    wikifyEval(text: string, passageObj?: { title: string }, passageTitle?: string): DocumentFragment;
  }

  export interface MacroDefinition {
    isAsync?: boolean;
    isWidget?: boolean;
  }
}

export interface StateMoment {
  readonly title: string;
  readonly variables: Record<string, unknown>;
}

export interface StateMetadataAPI {
  clear(): void;
  delete(key: string): boolean;
  entries(): Iterable<[string, unknown]>;
  get(key: string): unknown;
  has(key: string): boolean;
  keys(): Iterable<string>;
  set(key: string, value: unknown): void;
  readonly size: number;
}

export interface StatePRNGAPI {
  init(seed: string | number): void;
  isEnabled(): boolean;
  pull: number;
  readonly seed: string | number;
  str2int(str: string): number;
  test(seed: string | number): boolean;
  peek(): number;
}

export interface StateAPI {
  reset(): void;
  restore(soft?: boolean): boolean;
  marshalForSave(): unknown;
  unmarshalForSave(stateObj: unknown): void;
  readonly expired: string[];
  readonly passages: string[];
  getSessionState(): unknown;
  setSessionState(state: unknown): void;

  readonly active: StateMoment;
  readonly activeIndex: number;
  readonly current: StateMoment | undefined;
  readonly top: StateMoment | undefined;
  readonly bottom: StateMoment | undefined;
  readonly history: StateMoment[];
  readonly passage: string;
  readonly variables: Record<string, unknown>;
  readonly temporary: Record<string, unknown>;
  readonly length: number;
  readonly size: number;
  readonly turns: number;
  create(): StateMoment;
  goTo(index: number): void;
  go(delta: number): void;
  deltaEncode(moments: StateMoment[]): unknown;
  deltaDecode(data: unknown): StateMoment[];

  readonly prng: StatePRNGAPI;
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
  peek(offset?: number): StateMoment | undefined;
  random(): number;
  readonly metadata: StateMetadataAPI;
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

export interface SaveAPI extends NativeSave {
  serialize(metadata?: unknown): string;
  deserialize(saveStr: string): unknown;
}

export interface StoryAPI extends Omit<NativeStory, 'getAllRegular' | 'getAllScript' | 'getAllStylesheet' | 'getAllWidget' | 'lookup' | 'lookupWith'> {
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
  Save: SaveAPI;
  State: StateAPI;
  Story: StoryAPI;
  Wikifier: WikifierAPI;
}
