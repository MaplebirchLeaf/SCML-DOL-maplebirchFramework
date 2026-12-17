import { isKey, isRecord } from '../../../../utils/config';
import dol, { type DoLVariables } from '../../Host';
import { cover } from '../../../../utils/object';

type FoodstuffSeason = 'spring' | 'summer' | 'autumn' | 'winter';
type FoodstuffPlantingBed = 'earth' | 'water';
type FoodstuffStallSize = 'small' | 'large';

export interface FoodstuffConfig {
  key?: string;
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

export type FoodstuffItem = FoodstuffConfig & Required<Pick<FoodstuffConfig, 'name' | 'singular' | 'plural' | 'icon' | 'category' | 'kitchen_item_type_icon' | 'prop_folder'>>;

export default class Foodstuff {
  private static readonly added = new Set<string>();
  public static readonly data: Record<string, FoodstuffConfig> = Object.create(null);

  public static add(key: string, config: FoodstuffConfig): boolean {
    if (!isKey(key) || !isRecord(config)) return false;
    cover((Foodstuff.data[key] ??= {}), config);
    return true;
  }

  public static consume(key: string, amount = 1): boolean {
    if (!Number.isSafeInteger(amount) || amount <= 0) return false;
    const item = dol.variables.foodstuff[key];
    if (!Number.isFinite(item?.amount) || item.amount < amount) return false;
    item.amount -= amount;
    return true;
  }

  public static apply(): void {
    Foodstuff.applySetup();
    Foodstuff.syncState();
  }

  public static clear(vars: DoLVariables): void {
    for (const key of Foodstuff.added) delete vars.foodstuff?.[key];
  }

  public static syncState(): void {
    const { foodstuff } = dol.variables;
    const catalog = dol.setup.foodstuff;
    for (const key of Object.keys(Foodstuff.data)) {
      if (!Object.hasOwn(catalog, key)) continue;
      const stock = (foodstuff[key] ??= { amount: 0 });
      if (catalog[key].shop?.available_in?.includes('supermarket')) stock.supermarket ??= 0;
    }
  }

  public static applySetup(): void {
    const entries = Object.entries(Foodstuff.data);
    if (!entries.length) return;
    const { foodstuff } = dol.setup;
    for (const [key, config] of entries) {
      const { cn, ...fields } = config;
      const item: FoodstuffConfig = cover({}, foodstuff[key] ?? {}, fields);
      const name = item.name ?? key.replaceAll('_', ' ');
      const shop = (item.shop ??= {});
      shop.sell_price ??= 0;
      if (shop.available_in?.includes('supermarket') && !(shop.sell_price > 0 && Number.isFinite(shop.sell_price))) {
        maplebirch.log(`${key} 缺少有效的 shop.sell_price，已跳过超市上架`, 'WARN');
        shop.available_in = shop.available_in.filter(store => store !== 'supermarket');
      }
      if (item.recipe) {
        item.recipe.ingredients ??= [];
        item.recipe.tags ??= [];
      }
      const food: FoodstuffItem = {
        singular: name,
        plural: `${name}s`,
        icon: `${key}.png`,
        category: 'ingredient',
        kitchen_item_type_icon: 'recipe-ingredient.png',
        prop_folder: 'ingredient',
        ...item,
        name
      };
      if (!Object.hasOwn(foodstuff, key)) Foodstuff.added.add(key);
      foodstuff[key] = food;
      if (!cn) continue;
      Foodstuff.label(food, config, 'name', cn.name);
      Foodstuff.label(food, config, 'singular', cn.singular ?? cn.name);
      Foodstuff.label(food, config, 'plural', cn.plural ?? cn.singular ?? cn.name);
      if (food.recipe?.recipe_name) Foodstuff.label(food.recipe, (config.recipe ??= {}), 'recipe_name', cn.recipe_name ?? cn.name);
    }
    dol.setup.foodstuff = Object.fromEntries(
      Object.keys(foodstuff)
        .sort()
        .map(key => [key, foodstuff[key]])
    );
  }

  private static label(target: Record<string, unknown>, source: Record<string, unknown>, key: string, chinese?: string): void {
    if (chinese === undefined) return;
    const english = (source[key] ??= target[key]) as string;
    Object.defineProperty(target, key, { configurable: true, enumerable: true, get: () => window.lanSwitch(english, chinese) });
  }
}
