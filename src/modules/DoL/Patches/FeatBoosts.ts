import maplebirch from '../../../core';
import type ToolCollection from '../../ToolCollection';
import dol from '../../../host/DoL';
import { clone } from '../../../utils/object';
import { isKey, isRecord } from './config';

type FeatBoostText = string | (() => string);
type FeatBoostField = 'name' | 'missing' | 'text' | 'upgrade';

export interface FeatBoostConfig {
  name: FeatBoostText;
  required?: string[];
  cost: number;
  max?: number;
  maxMultiplier?: number;
  exclusive?: string;
  missing?: FeatBoostText;
  text?: FeatBoostText;
  upgrade?: FeatBoostText;
  effect?: string;
}

class FeatBoosts {
  public static readonly data: Record<string, FeatBoostConfig> = Object.create(null);

  public static add(key: string, config: FeatBoostConfig): boolean {
    const text = (value: unknown) => value === undefined || typeof value === 'string' || typeof value === 'function';
    if (
      !isKey(key) ||
      !isRecord(config) ||
      !config.name ||
      !text(config.name) ||
      !Number.isSafeInteger(config.cost) ||
      config.cost < 0 ||
      (config.max !== undefined && (!Number.isSafeInteger(config.max) || config.max < 0)) ||
      (config.maxMultiplier !== undefined && (!Number.isSafeInteger(config.maxMultiplier) || config.maxMultiplier <= 0)) ||
      (config.required !== undefined && (!Array.isArray(config.required) || !config.required.every(isKey))) ||
      (config.exclusive !== undefined && !isKey(config.exclusive)) ||
      !text(config.missing) ||
      !text(config.text) ||
      !text(config.upgrade) ||
      (config.effect !== undefined && typeof config.effect !== 'string')
    )
      return false;
    FeatBoosts.data[key] = clone(config);
    return true;
  }

  public static has(key: string): boolean {
    return Object.hasOwn(FeatBoosts.data, key);
  }

  public static text(key: string, field: FeatBoostField): string {
    const value = FeatBoosts.data[key]?.[field];
    return maplebirch.auto(typeof value === 'function' ? value() : (value ?? ''));
  }

  public static setup(): void {
    const boosts = dol.variables.featsBoosts;
    if (!boosts?.upgradeDetails) return;
    const earnedFeats = dol.variables.feats.allSaves;
    for (const [key, config] of Object.entries(FeatBoosts.data)) {
      if (Object.hasOwn(boosts.upgradeDetails, key)) continue;
      const required = config.required ?? [];
      const maxEarned = !required.length ? 1 : required.filter(feat => Object.hasOwn(earnedFeats, feat)).length;
      const max = !maxEarned ? 0 : (config.max ?? (config.maxMultiplier ?? 1) * maxEarned);
      boosts.upgrades[key] = 0;
      boosts.upgradeDetails[key] = { cost: config.cost, max, purchased: 0, ...(config.exclusive ? { exclusive: config.exclusive } : {}) };
      FeatBoosts.refresh(key);
    }
  }

  public static refresh(key: string): void {
    const boosts = dol.variables.featsBoosts;
    const details = boosts?.upgradeDetails?.[key];
    if (!FeatBoosts.has(key) || !details) return;
    boosts.name[key] = details.max > 0 ? FeatBoosts.text(key, 'name') : '?????';
    boosts.missing[key] = FeatBoosts.text(key, 'missing');
  }

  public static apply(): void {
    const boosts = dol.variables.featsBoosts;
    if (!boosts?.upgradeDetails) return;
    for (const [key, config] of Object.entries(FeatBoosts.data)) {
      const details = boosts.upgradeDetails[key];
      if (
        !config.effect ||
        !details ||
        details.purchased <= 0 ||
        details.purchased > details.max ||
        boosts.upgrades[key] !== details.purchased * details.cost ||
        (config.required?.length && !config.required.some(feat => Object.hasOwn(dol.variables.feats.allSaves, feat)))
      )
        continue;
      maplebirch.SugarCube.Wikifier.wikifyEval(config.effect);
    }
  }

  public static install(tool: ToolCollection): void {
    // 原版先创建加成目录，开局结算后会清除购买明细。
    tool.wrap(
      'setupFeatBoosts',
      next => {
        const result = next();
        FeatBoosts.setup();
        return result;
      },
      'storyinit'
    );
    tool.wrap(
      'applyFeatBoosts',
      next => {
        FeatBoosts.apply();
        return next();
      },
      'storyinit'
    );
  }
}

export default FeatBoosts;
