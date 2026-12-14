import maplebirch from '../../../../core';
import dol from '../../Host';
import { clone } from '../../../../utils/object';
import { isKey, isKeyList, isRecord, isText, type LocalizedText } from '../../../../utils/config';

export interface FeatConfig {
  title: LocalizedText;
  description: LocalizedText;
  hint?: LocalizedText;
  difficulty: number;
  series?: string;
  filter?: readonly string[];
  hidden?: boolean;
  softLockable?: boolean;
  pregnancyLockable?: boolean;
}

const flags = ['hidden', 'softLockable', 'pregnancyLockable'] as const;

class Feats {
  private static readonly definitions = new Map<string, FeatConfig>();

  public static add(key: string, config: FeatConfig): boolean {
    if (
      !isKey(key) ||
      Feats.definitions.has(key) ||
      !isRecord(config) ||
      !isText(config.title) ||
      !isText(config.description) ||
      (config.hint !== undefined && !isText(config.hint)) ||
      !Number.isInteger(config.difficulty) ||
      config.difficulty < 1 ||
      config.difficulty > 5 ||
      (config.series !== undefined && typeof config.series !== 'string') ||
      (config.filter !== undefined && !isKeyList(config.filter)) ||
      flags.some(flag => config[flag] !== undefined && typeof config[flag] !== 'boolean')
    ) {
      return false;
    }
    Feats.definitions.set(key, clone(config));
    return true;
  }

  public static apply(): void {
    const target = dol.setup.feats;
    // 原版成就页按定义顺序选取系列内首个未获得的成就。
    for (const [key, { title, description, hint, difficulty, series = '', filter = ['All', 'General'], ...options }] of Feats.definitions) {
      if (Object.hasOwn(target, key)) continue;
      const feat = {
        get title() {
          return Feats.label(title);
        },
        get desc() {
          return Feats.label(description);
        },
        difficulty,
        series,
        filter: [...filter]
      };
      if (hint !== undefined) Object.defineProperty(feat, 'hint', { enumerable: true, get: () => Feats.label(hint) });
      for (const flag of flags) {
        if (options[flag] !== undefined) Object.assign(feat, { [flag]: options[flag] });
      }
      target[key] = feat;
    }
  }

  private static label(text: LocalizedText): string {
    return typeof text === 'string' ? maplebirch.auto(text) : window.lanSwitch(text[0], text[1]);
  }
}

export default Feats;
