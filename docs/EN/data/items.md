# Items and consumption

[Guide index](../README.md) · [中文](../../CN/data/items.md)

Ingredients, recipes, shop goods and catches share the game's food inventory. Define static data in `params.framework` in `boot.json` or register it through `maplebirch.tool.patch`.

[Ingredients and recipes](#ingredients-and-recipes) · [Buying and consuming items](#buying-and-consuming-items) · [Fish and bait](#fish-and-bait) · [Medicine Drawer](#medicine-drawer)

## Quick example

**`framework.js`**

```javascript
maplebirch.tool.patch.foodstuff.add('my_mod_berry', { name: 'strange berry', category: 'fruit' });
```

## Item configuration

Put static data in `addonPlugin[].params.framework`. See the [JSON and YAML example](overview.md).

### Data entry points

| Task                                                            | Config field   | Script method                    |
| --------------------------------------------------------------- | -------------- | -------------------------------- |
| [Ingredients, recipes and shop items](#ingredients-and-recipes) | `foodstuff`    | `foodstuff.add`                  |
| [Fish and bait](#fish-and-bait)                                 | `fish`, `bait` | `fishing.add`, `fishing.addBait` |
| [Fishing spot weights](#fishing-spot-weights)                   | `locations`    | `fishing.configure`              |
| [Antiques](places.md#antiques)                                  | `antiques`     | `antiques.add`                   |
| [Medicine Drawer](#medicine-drawer)                             | Script only    | `pills.add`                      |
| [Story costs](#buying-and-consuming-items)                      | Script only    | `foodstuff.consume`              |

> [!NOTE]
> Use `places` and `location.add` for [locations and housing](places.md#locations-and-housing). `locations` controls fish weights at existing fishing spots only.

### Ingredients and recipes

Foodstuff registration adds new ingredients, dishes, drinks, or growable items to vanilla `setup.foodstuff`.

#### Food registration

```javascript
maplebirch.tool.patch.foodstuff.add(key, config);
```

`key` is the unique foodstuff id. Use a mod prefix to avoid collisions.

Startup entries merge into `setup.foodstuff`. Repeated `foodstuff` entries merge by field and later arrays replace earlier arrays.

Fish supply missing ingredient defaults. Explicit food prices and recipes take priority in either order.

`V.foodstuff[key].amount` holds the quantity owned. Starting or loading a game fills missing entries only.

Sold-out stock waits for the next game restock. After adding a definition during play, call `maplebirch.tool.patch.foodstuff.apply()` to update the catalog and inventory.

When `recipe` is provided, the framework merges existing recipe fields and defaults missing `ingredients` and `tags` to `[]`. Items without `recipe` remain recipe-free.

Configure difficulty, cooking time, and servings in the mod.

Use `cn: { name, singular, plural, recipe_name }` for Chinese labels. A Chinese name also supplies the default serving and recipe labels.

Omit it to translate only specific fields.

#### Shop item example

```javascript
maplebirch.tool.patch.foodstuff.add('my_mod_berry', {
  name: 'strange berry',
  singular: 'strange berry',
  plural: 'strange berries',
  category: 'fruit',
  icon: 'my-mod-berry.png',
  shop: {
    sell_price: 80,
    available_in: ['supermarket']
  }
});
```

#### Food fields

| Field                    | Description                                          | Default                 |
| :----------------------- | :--------------------------------------------------- | :---------------------- |
| `name`                   | Display name                                         | Derived from key        |
| `singular`               | Singular name                                        | `name`                  |
| `plural`                 | Plural name                                          | `name + "s"`            |
| `icon`                   | Icon filename                                        | `${key}.png`            |
| `category`               | Category such as `fruit`, `ingredient`, or `dish`    | `ingredient`            |
| `kitchen_item_type_icon` | Kitchen category icon                                | `recipe-ingredient.png` |
| `prop_folder`            | Prop image folder                                    | `ingredient`            |
| `shop.sell_price`        | Sell price                                           | `0`                     |
| `shop.available_in`      | Shops where it can appear, such as `["supermarket"]` | -                       |
| `recipe`                 | Recipe config                                        | -                       |
| `food.tags`              | Food tags such as `vegan`, `drink`, or `sweet`       | -                       |
| `tending`                | Growable item config                                 | -                       |

> [!NOTE]
> `icon` defaults to `${key}.png` and `prop_folder` defaults to `ingredient`. Your mod must supply the corresponding icon and prop image assets for custom items.

#### Growing, selling and substituting ingredients

Point `framework.foodstuff` at `data/orchard.yaml`. Keep both entries in this file. Strawberries can replace orchard berries in any recipe. Honey can replace sugar only in this dessert.

```yaml
orchard_berry:
  name: orchard berry
  plural: orchard berries
  cn: { name: 果园浆果 }
  category: fruit
  ingredient_alternatives: { normal: [strawberry], lewd: [] }
  tending:
    planting_bed: earth
    growth_days: 7
    yield_multiplier: 1
    seasons: [summer, autumn]
    affected_by_tending_skill: true
    has_seeds: true
    tags: []
    featCost: 5
  shop: { sell_price: 60, available_in: [supermarket], bought_in_bulk: 3, stall_size: small }
orchard_dessert:
  name: orchard dessert
  category: dish
  cn: { name: 果园甜点, recipe_name: 制作果园甜点 }
  recipe:
    recipe_name: make orchard dessert
    ingredients: [orchard_berry, sugar]
    ingredient_alternatives:
      normal: { sugar: [honey] }
    difficulty: 1
    cook_minutes: 15
    servings: 2
    tags: []
  food: { handheld_gift: true, tags: [sweet] }
```

| Field                                                                    | Values and defaults                                                                                                                                                                                           |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cn`                                                                     | Chinese `name`, `singular`, `plural` and `recipe_name`. The singular falls back to the name. The plural falls back to the singular, then the name. Recipe translations require an existing `recipe_name`      |
| `tending.planting_bed` / `seasons`                                       | `earth` or `water`. Use `spring`, `summer`, `autumn` and `winter` in the season array                                                                                                                         |
| `tending.growth_days` / `yield_multiplier` / `affected_by_tending_skill` | Days to maturity, yield multiplier and whether tending skill affects the crop                                                                                                                                 |
| `tending.has_seeds` / `seed_name` / `featCost` / `tags`                  | Seed availability, seed name, feat point cost and an array of game tags                                                                                                                                       |
| `shop.bought_in_bulk` / `stall_size`                                     | Units per purchase and stall size, `small` or `large`                                                                                                                                                         |
| `recipe`                                                                 | Set `recipe_name`, `difficulty`, `cook_minutes` and `servings` for the name, difficulty, cooking time in minutes and portions. `ingredients` contains item IDs. Both `ingredients` and `tags` default to `[]` |
| `food.handheld_gift` / `is_fishing_bait`                                 | The first marks a handheld gift. The second is a bait flag at the item root. See the fishing section for bait registration                                                                                    |

> [!IMPORTANT]
> For item-level `ingredient_alternatives`, supply both `normal` and `lewd` arrays. Use `[]` for an unused group because the game iterates them directly. Under `recipe.ingredient_alternatives`, map each ingredient ID to an array of substitutes. A recipe can supply only `normal`. Register the substitute items too.

#### Recipe example

```javascript
maplebirch.tool.patch.foodstuff.add('my_mod_soup', {
  name: 'herbal soup',
  singular: 'serving of herbal soup',
  plural: 'servings of herbal soup',
  category: 'dish',
  kitchen_item_type_icon: 'recipe-food.png',
  prop_folder: 'food',
  shop: {
    sell_price: 500
  },
  recipe: {
    recipe_name: 'herbal soup',
    difficulty: 1,
    cook_minutes: 20,
    servings: 1,
    ingredients: ['wild_carrot', 'salt'],
    tags: []
  },
  food: {
    tags: ['vegan']
  }
});
```

> [!TIP]
> When defining a `dish` with a `recipe`, set `kitchen_item_type_icon` (e.g. `'recipe-food.png'`) and `prop_folder` (e.g. `'food'`) to match vanilla dish rendering.

#### Food data

Object-map form. _This is the recommended format when registering multiple entries._

```json
{
  "framework": {
    "foodstuff": {
      "my_mod_berry": {
        "name": "strange berry",
        "category": "fruit",
        "shop": {
          "sell_price": 80,
          "available_in": ["supermarket"]
        }
      },
      "my_mod_soup": {
        "name": "herbal soup",
        "category": "dish",
        "kitchen_item_type_icon": "recipe-food.png",
        "prop_folder": "food",
        "shop": {
          "sell_price": 500
        },
        "recipe": {
          "recipe_name": "herbal soup",
          "difficulty": 1,
          "cook_minutes": 20,
          "servings": 1,
          "ingredients": ["wild_carrot", "salt"],
          "tags": []
        }
      }
    }
  }
}
```

External `.json`, `.yaml`, or `.yml` file. The file can use the same object-map format:

```json
{
  "framework": {
    "foodstuff": "data/foodstuff.yaml"
  }
}
```

Array form is also supported. Each item must include `key`:

```yaml
- key: my_mod_berry
  name: strange berry
  category: fruit
  shop:
    sell_price: 80
    available_in: [supermarket]
- key: my_mod_soup
  name: herbal soup
  category: dish
  kitchen_item_type_icon: recipe-food.png
  prop_folder: food
  shop:
    sell_price: 500
  recipe:
    recipe_name: herbal soup
    difficulty: 1
    cook_minutes: 20
    servings: 1
    ingredients:
      - wild_carrot
      - salt
    tags: []
```

### Buying and consuming items

The berries above appear when the supermarket restocks. Set `shop.sell_price` to a positive price in pence.

The game doubles that value at the supermarket, so `80` gives a shelf price of £1.60 per unit. Set `shop.bought_in_bulk` for packs.

The game handles checkout, payment and restocking.

Give the player three berries in the reward passage. In a separate passage, let the player decide whether to hand over two.

```twee
<<tending_give "my_mod_berry" 3>>
```

```twee
<<linkreplace "Hand over two berries">>
  <<if maplebirch.tool.patch.foodstuff.consume("my_mod_berry", 2)>>
    <<set $myModDelivered to true>>You hand over two berries.
  <<else>>
    You need two berries.
  <</if>>
<</linkreplace>>
```

> [!IMPORTANT]
> `consume(key, amount)` removes only the specified ingredient and defaults to one unit. It requires a positive integer. Missing items and insufficient stock return `false` and leave inventory unchanged. Run it on click. Skip this call when the kitchen, fishing or shop already handles the cost.

### Fish and bait

Register fish, foodstuff bait, and fish weights at **existing fishing spots** in vanilla `setup.fishing.lootTables.fish`. Vanilla still handles selection, minigames, bait consumption, and catch records.

> [!IMPORTANT]
> The target DoL version must provide `setup.fishing.lootTables.fish`. The framework does not create new fishing spots or supply fish icons for your mod.

#### Fishing API

```javascript
maplebirch.tool.patch.fishing.add(key, config);
maplebirch.tool.patch.fishing.addBait(key, config);
maplebirch.tool.patch.fishing.configure(location, weights);
```

`key` identifies a fish or bait. Use a mod prefix to avoid replacing a vanilla or another mod's entry.

`add()` and `configure()` return whether the configuration was accepted; invalid configurations return `false`. `addBait()` has no return value.

Register during startup so the framework can merge the configuration into `setup` during initialization. Loading a save only fills missing food inventory; vanilla updates catch records.

#### Fish example

This example registers a new fish and its preferred bait, then adjusts the pier weight. It assumes your mod supplies `fish/my-mod-silverfish.png`:

```javascript
maplebirch.tool.patch.fishing.addBait('my_mod_grub', {
  name: 'river grub'
});

maplebirch.tool.patch.fishing.add('my_mod_silverfish', {
  minSize: 10,
  maxSize: 35,
  locations: {
    fishingPier: 0.7
  },
  preferredBait: 'my_mod_grub',
  icon: 'fish/my-mod-silverfish.png'
});

maplebirch.tool.patch.fishing.configure('fishingPier', {
  my_mod_silverfish: 1.2
});
```

#### Fish fields

Configuration fields for `add(key, config)`:

| Field               | Type     | Required | Default     | Notes / example                                                          |
| ------------------- | -------- | -------- | ----------- | ------------------------------------------------------------------------ |
| `minSize`           | number   | Yes      | —           | Minimum size, finite and positive                                        |
| `maxSize`           | number   | Yes      | —           | Maximum size, at least `minSize`                                         |
| `locations`         | Record   | Yes      | —           | Map of spots to nonnegative weights, with at least one positive entry    |
| `icon`              | string   | Yes      | —           | Fish icon path, such as `fish/salmon.png`                                |
| `preferredSeason`   | string[] | No       | `[]`        | Array of `spring`, `summer`, `autumn`, `winter`                          |
| `preferredLocation` | string[] | No       | `[]`        | Preferred spots                                                          |
| `preferredBait`     | string   | No       | `bait_worm` | Foodstuff key                                                            |
| `cookable`          | boolean  | No       | `false`     | Whether the fish can be cooked                                           |
| `isBaitFish`        | boolean  | No       | -           | Marks the fish and its foodstuff entry as bait                           |
| `requiresBaitFish`  | boolean  | No       | -           | Requires bait fish; when `true`, a minigame configuration is required    |
| `minigame`          | object   | No       | -           | `behavior`, `maxStamina`, `armFatigueDifficulty`                         |
| `foodstuff`         | object   | No       | -           | Associated food configuration; see [Foodstuff](#ingredients-and-recipes) |

Supported behaviors are vanilla `runner`, `darter`, `panicked`, `anchor`, `thrasher`, and `slipper`. Sizes and minigame numbers must be finite and positive; location weights must be finite and nonnegative.

If `requiresBaitFish` is `true` without a `minigame` object, `add()` returns `false`.

Every registered fish gets a same-key food catalog entry (defaulting to `category: 'seafood'` and `kitchen_item_type_icon: 'recipe-seafood.png'`) for vanilla catch inventory. Mods supply the assets.

The food icon defaults to `icon` without the `fish/` prefix, or can be set through `foodstuff.icon`.

`addBait(key, config)` accepts [food configuration](#food-fields), sets vanilla `is_fishing_bait`, and shares food inventory. Custom bait uses vanilla ordinary-food behavior; the original `baitfish` and `bait_worm` retain their special handling.

> [!TIP]
> If configuration depends on reading vanilla `setup`, register it inside `maplebirch.tool.onInit()`, then call `maplebirch.tool.patch.fishing.apply()` followed by `maplebirch.tool.patch.foodstuff.apply()`. Ordinary static configurations do not need manual `apply()` calls.

#### Fishing spot weights

`locations`, `preferredLocation`, and `configure()` use these vanilla spots:

```text
fishingBeach / fishingPier / fishingCoastPath / fishingForestLake / fishingMoor
```

`configure(location, weights)` adjusts fish weights at an existing spot. `0` excludes a fish from that spot.

This API adjusts fish distribution; the Mod provides entrances, discovery conditions, and stories.

> [!WARNING]
> Fish keys passed to `configure()` must exist in `setup.fishing.lootTables.fish` when the configuration is applied; unknown keys throw an error during initialization.

#### Fishing data

```json
{
  "framework": {
    "fish": "data/fish.json",
    "bait": "data/bait.yaml",
    "locations": {
      "fishingPier": {
        "salmon": 1.25
      }
    }
  }
}
```

`fish` and `bait` accept keyed objects or arrays with a `key` on each entry. `locations` uses a spot-to-fish-weights object.

See [boot.json Configuration](../core/boot.md) for file formats and the complete addon structure.

### Medicine Drawer

`maplebirch.tool.patch.pills.add(name, config)` integrates manual tablets with the native medicine drawer. Register during startup; there is no corresponding `boot.json` data field.

> [!IMPORTANT]
> Drawer registration only handles UI display and button hooks. The framework does **not** deduct inventory, apply effects, track dependence, or create pharmacy stock; handle these in `take()`, save initialization, and your own shop passages.

The bedroom link **Check your medicine drawer** opens `PillCollection`. The Chinese link reads 检查你放药的抽屉.

#### Pill registration

```javascript
maplebirch.tool.patch.pills.add(name, config);
```

The first argument `name` is the native item name; keep it stable and use a mod prefix. When a separate Chinese display name is needed, supply the optional `cn_name` field.

#### Pill fields

| Field                          | Type                                                 | Purpose                                 |
| :----------------------------- | :--------------------------------------------------- | :-------------------------------------- |
| `cn_name`                      | Optional string or callback                          | Chinese name                            |
| `description`, `warning_label` | String or callback                                   | Description and label                   |
| `icon`                         | Optional string                                      | Full image path                         |
| `indicators`                   | Optional string array or callback returning an array | Effect hints below the icon             |
| `owned`, `doseTaken`           | Callbacks returning numbers                          | Current stock and consumed doses (req.) |
| `canTake`                      | Callback returning boolean                           | Additional eligibility (req.)           |
| `take`                         | Callback                                             | Apply the dose (req.)                   |

> [!WARNING]
> All four callbacks (`owned`, `doseTaken`, `canTake`, `take`) are required—`add()` throws a `TypeError` if any is missing or not a function. Native pill names must not be reused (throws an error during `apply()`), and custom tablets cannot use daily automatic dosing.

Only stocked tablets (`owned() > 0`) appear in the drawer, and taking one also requires `canTake()` to return `true`. If `icon` is omitted, it defaults to `img/misc/icon/pill-collection.png`.

`indicators` supplies HTML hints to the native drawer, such as `<span class="green">- Stress</span>`. Native rendering hides them when blind stats are enabled.

These strings only describe effects and do not apply them.

#### Pill example

**framework.js**

```javascript
function initMyModMedicine(variables) {
  variables.myMod ??= {};
  // Give 3 tablets on first initialization; retain existing stock, including 0.
  variables.myMod.tablets ??= 3;
  variables.myMod.taken ??= 0;
}
maplebirch.tool.onInit(() => initMyModMedicine(V));
maplebirch.on(':onLoad', save => initMyModMedicine(save.V));
```

```javascript
maplebirch.tool.patch.pills.add('myMod tablets', {
  cn_name: '示例药片',
  description: 'Example tablets',
  warning_label: '',
  owned: () => V.myMod?.tablets ?? 0,
  doseTaken: () => V.myMod?.taken ?? 0,
  canTake: () => Boolean(V.myMod),
  take: () => {
    if (!V.myMod || V.myMod.tablets <= 0) return;
    V.myMod.tablets--;
    V.myMod.taken = (V.myMod.taken ?? 0) + 1;
    // Apply mod-specific effects here.
  }
});
```

> [!TIP]
> Keep native pharmacy shop entries on single lines and put prices, descriptions, and warnings on the confirmation page. Using `CustomLinkZone` with `[-1, widget]` places a section before the return link without cutting into the first native category.

## Configuration and API reference

| Field       | Type                 | Required | Default | Notes / example                 |
| ----------- | -------------------- | -------- | ------- | ------------------------------- |
| `foodstuff` | keyed object / array | No       | —       | `foodstuff.add`                 |
| `fish`      | keyed object / array | No       | —       | `fishing.add`                   |
| `bait`      | keyed object / array | No       | —       | `fishing.addBait`               |
| `locations` | spot → fish weights  | No       | —       | `fishing.configure`             |
| —           | JS argument          | —        | —       | `pills.add / foodstuff.consume` |

## Troubleshooting

- Shop entry missing? Check the existing shop ID and the entry configuration.
- Fishing spot unchanged? Use `locations` for fish weights, not for map locations.
- Already have an item in the save? Do not reset its quantity to add a definition.
