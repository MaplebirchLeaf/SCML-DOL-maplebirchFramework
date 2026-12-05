import { isKey, isRecord } from './config';
import dol from '../../../host/DoL';
import { clone } from '../../../utils/object';

type FoodstuffSeason = 'spring' | 'summer' | 'autumn' | 'winter';
type FoodstuffPlantingBed = 'earth' | 'water';
type FoodstuffStallSize = 'small' | 'large';

export interface FoodstuffConfig {
  key?: string;
  index?: number;
  is_fishing_bait?: boolean;
  cn?: { name?: string; singular?: string; plural?: string; recipe_name?: string };
  name?: string;
  singular?: string;
  plural?: string;
  icon?: string;
  category?: string;
  kitchen_item_type_icon?: string;
  prop_folder?: string;
  ingredient_alternatives?: Partial<Record<'normal' | 'lewd', string[]>>;
  tending?: {
    planting_bed?: FoodstuffPlantingBed;
    growth_days?: number;
    featCost?: number;
    yield_multiplier?: number;
    has_seeds?: boolean;
    seed_name?: string;
    seasons?: FoodstuffSeason[];
    affected_by_tending_skill?: boolean;
    tags?: string[];
    [key: string]: unknown;
  };
  shop?: {
    sell_price?: number;
    available_in?: string[];
    bought_in_bulk?: number;
    stall_size?: FoodstuffStallSize;
    [key: string]: unknown;
  };
  recipe?: {
    recipe_name?: string;
    difficulty?: number;
    cook_minutes?: number;
    servings?: number;
    ingredients?: string[];
    ingredient_alternatives?: Partial<Record<'normal' | 'lewd', Record<string, string[]>>>;
    tags?: string[];
    [key: string]: unknown;
  };
  food?: {
    handheld_gift?: boolean;
    tags?: string[];
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export type FoodstuffItem = FoodstuffConfig & Required<Pick<FoodstuffConfig, 'index' | 'name' | 'singular' | 'plural' | 'icon' | 'category' | 'kitchen_item_type_icon' | 'prop_folder'>>;

export const foodstuffData: Record<string, FoodstuffConfig> = Object.create(null);

class Foodstuff {
  public static add(key: string, config: FoodstuffConfig): void {
    if (!isKey(key) || !isRecord(config)) return;
    foodstuffData[key] = clone(config);
  }

  public static apply(): void {
    if (!dol.has('setup') || !isRecord(dol.setup.foodstuff)) return;
    Foodstuff.applySetup();
    if (dol.has('variables')) Foodstuff.syncState();
  }

  public static syncState(): void {
    for (const [key, config] of Object.entries(foodstuffData)) {
      if (!isRecord(dol.setup.foodstuff[key])) Foodstuff.set(key, config);
      (dol.variables.foodstuff ??= {})[key] ??= { amount: 0 };
    }
  }

  public static applySetup(): void {
    if (Object.keys(foodstuffData).length === 0) return;
    for (const [key, config] of Object.entries(foodstuffData)) {
      Foodstuff.set(key, config);
    }
    Foodstuff.sort();
  }

  private static set(key: string, config: FoodstuffConfig): void {
    const current = dol.setup.foodstuff[key];
    const { cn, ...definition } = clone(config);
    const item: FoodstuffConfig = { ...clone(current), ...definition };
    if (isRecord(item.recipe)) {
      item.recipe = { ...clone(current?.recipe), ...item.recipe };
      item.recipe.ingredients ??= [];
      item.recipe.tags ??= [];
    }
    const name = item.name ?? key.replace(/_/g, ' ');
    if (item.index === undefined) item.index = Foodstuff.nextIndex();
    dol.setup.foodstuff[key] = {
      index: item.index,
      name,
      singular: item.singular ?? name,
      plural: item.plural ?? `${name}s`,
      icon: item.icon ?? `${key}.png`,
      category: item.category ?? 'ingredient',
      kitchen_item_type_icon: item.kitchen_item_type_icon ?? 'recipe-ingredient.png',
      prop_folder: item.prop_folder ?? 'ingredient',
      ...item,
      shop: { sell_price: 0, ...current?.shop, ...item.shop }
    };
    if (cn) {
      const food = dol.setup.foodstuff[key];
      Foodstuff.label(food, 'name', (config.name ??= food.name), cn.name);
      Foodstuff.label(food, 'singular', (config.singular ??= food.singular), cn.singular ?? cn.name);
      Foodstuff.label(food, 'plural', (config.plural ??= food.plural), cn.plural ?? cn.singular ?? cn.name);
      if (food.recipe && config.recipe?.recipe_name) Foodstuff.label(food.recipe, 'recipe_name', config.recipe.recipe_name, cn.recipe_name ?? cn.name);
    }
  }

  private static label(target: object, key: string, english: string, chinese?: string): void {
    if (typeof chinese !== 'string') return;
    Object.defineProperty(target, key, { configurable: true, enumerable: true, get: () => window.lanSwitch(english, chinese) });
  }

  private static nextIndex(): number {
    let maxIndex = -1;
    for (const item of Object.values(dol.setup.foodstuff) as FoodstuffConfig[]) {
      const index = Number(item.index);
      if (Number.isFinite(index) && index > maxIndex) maxIndex = index;
    }
    return maxIndex + 1;
  }

  private static sort(): void {
    const sorted: Record<string, FoodstuffItem> = {};
    Object.keys(dol.setup.foodstuff)
      .sort()
      .forEach(key => {
        sorted[key] = dol.setup.foodstuff[key];
      });
    dol.setup.foodstuff = sorted;
  }
}

export default Foodstuff;
