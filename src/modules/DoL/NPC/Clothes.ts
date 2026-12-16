import { compileCondition } from '../../../utils/config';
import type NPCManager from '../NPC';
import OutfitSets from './Clothes/OutfitSets';
import Art from './Clothes/Art';
import Wardrobe from './Clothes/Wardrobe';

export type Condition = boolean | string | (() => boolean) | Condition[];

class NPCClothes {
  public readonly outfitSets: OutfitSets;
  public readonly art: Art;
  public readonly wardrobe: Wardrobe;

  public constructor(private readonly manager: NPCManager) {
    this.outfitSets = new OutfitSets(manager);
    this.art = new Art(manager);
    this.wardrobe = new Wardrobe(manager);
  }

  public matches(condition?: Condition): boolean {
    if (condition == null) return true;
    if (Array.isArray(condition)) return condition.every(item => this.matches(item));
    if (typeof condition === 'boolean') return condition;
    try {
      return compileCondition(condition)();
    } catch (error) {
      this.manager.log('NPC 服装条件求值失败', 'WARN', error);
      return false;
    }
  }
}

export default NPCClothes;
