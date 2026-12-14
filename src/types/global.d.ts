import type { SC2DataManager } from '@scml/types/sugarcube-2-ModLoader/SC2DataManager';
import type { Gui } from '@scml/types/Mod_LoaderGui/Gui';
import type { ModUtils } from '@scml/types/sugarcube-2-ModLoader/Utils';
import type { MaplebirchCore } from '../core';
import type { TwineSugarCube } from './twine-sugarcube';
import type * as utils from '../utils';
import type { MergeFilterFn } from '../utils/object';
import type { ContainsMode, ContainsOptions } from '../utils/array';
import type { ConvertMode } from '../utils/string';

type Utils = typeof utils.publicUtils;

declare global {
  // 游戏入口在自己的 global.d.ts 中扩展模块、事件和故事脚本。
  interface MaplebirchExtensions {}
  interface MaplebirchEvents {}
  interface MaplebirchStory {}

  const maplebirch: MaplebirchCore;
  function clone<T>(...args: Parameters<typeof utils.clone<T>>): ReturnType<typeof utils.clone<T>>;
  const equal: Utils['equal'];
  const merge: Utils['merge'];
  const append: Utils['append'];
  const cover: Utils['cover'];
  const mergefn: Utils['mergefn'];
  const appendfn: Utils['appendfn'];
  const coverfn: Utils['coverfn'];
  const contains: Utils['contains'];
  function random(...args: Parameters<Utils['random']>): ReturnType<Utils['random']>;
  function either<T>(...args: Parameters<typeof utils.either<T>>): ReturnType<typeof utils.either<T>>;
  const SelectCase: Utils['SelectCase'];
  const convert: Utils['convert'];
  const clamp: Utils['clamp'];

  interface Window extends Readonly<Utils> {
    modSC2DataManager: SC2DataManager;
    modLoaderGui: Gui;
    modUtils: ModUtils;
    LZString?: { compressToBase64(value: string): string };
    Config?: TwineSugarCube['Config'];
    readonly maplebirch: MaplebirchCore;
  }

  interface ObjectConstructor {
    merge<T extends object = Record<string, unknown>>(...sources: unknown[]): T;
    append<T extends object = Record<string, unknown>>(...sources: unknown[]): T;
    cover<T extends object = Record<string, unknown>>(...sources: unknown[]): T;
    mergefn<T extends object = Record<string, unknown>>(filterFn: MergeFilterFn | null, ...sources: unknown[]): T;
    appendfn<T extends object = Record<string, unknown>>(filterFn: MergeFilterFn | null, ...sources: unknown[]): T;
    coverfn<T extends object = Record<string, unknown>>(filterFn: MergeFilterFn | null, ...sources: unknown[]): T;
  }

  interface Array<T> {
    contains(value: unknown, mode?: ContainsMode, options?: ContainsOptions): boolean;
    either(weights?: number[], allowNull?: boolean): T | null | undefined;
  }

  interface ArrayConstructor {
    merge<T>(...sources: readonly T[][]): T[];
    append<T>(...sources: readonly T[][]): T[];
    cover<T>(...sources: readonly T[][]): T[];
  }

  interface ReadonlyArray<T> {
    contains(value: unknown, mode?: ContainsMode, options?: ContainsOptions): boolean;
    either(weights?: number[], allowNull?: boolean): T | null | undefined;
  }

  interface String {
    contains(value: string, options?: { case?: boolean }): boolean;
    convert(mode?: ConvertMode, options?: { delimiter?: string; acronym?: boolean }): string;
  }

  interface Math {
    random(): number;
    random(max: number): number;
    random(min: number, max: number, float?: boolean): number;
    clamp(value: unknown, min: number, max: number, fallback?: number): number;
  }
}
