// ./src/modules/NPC/Clothes.ts

import type NPCManager from '../NPC';
import NPCOutfitSets from './Clothes/NPCOutfitSets';
import NPCSidebarArt from './Clothes/NPCSidebarArt';
import NPCSidebarWardrobe from './Clothes/NPCSidebarWardrobe';

import { compileBooleanExpression } from '../../utils/condition';

export type Condition = boolean | string | (() => boolean) | Condition[];

class NPCClothes {
  public readonly outfitSets: NPCOutfitSets;
  public readonly art: NPCSidebarArt;
  public readonly wardrobe: NPCSidebarWardrobe;

  public constructor(private readonly manager: NPCManager) {
    this.outfitSets = new NPCOutfitSets(manager);
    this.art = new NPCSidebarArt(manager);
    this.wardrobe = new NPCSidebarWardrobe(manager);
  }

  public matches(condition?: Condition): boolean {
    if (condition == null) return true;
    if (Array.isArray(condition)) return condition.every(item => this.matches(item));
    if (typeof condition === 'boolean') return condition;
    try {
      return typeof condition === 'function' ? condition() : compileBooleanExpression(condition)();
    } catch (error) {
      this.manager.log('NPC 服装条件求值失败', 'WARN', error);
      return false;
    }
  }
}

export default NPCClothes;
