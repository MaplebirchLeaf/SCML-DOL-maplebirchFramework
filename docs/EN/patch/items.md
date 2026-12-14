# Items

[Guide index](../README.md) · [中文](../../CN/patch/items.md)

To get a fish from the water to the kitchen, first include it in a fishing spot’s pool. Check bait, species, location weights, ingredients and recipes. Medicine cabinet buttons have their own section at the end.

> [!TIP]
> Test acquisition and use separately. Once the button appears, click it and check the quantity and effect.

[Add a fish and bait](#add-a-fish-and-bait) · [Define ingredients and recipes](#define-ingredients-and-recipes) · [Connect cabinet buttons](#connect-cabinet-buttons)

## Add a fish and bait

Register fish, foodstuff bait, and fish weights at **existing fishing spots** in vanilla `setup.fishing.lootTables.fish`. Vanilla still handles selection, minigames, bait consumption, and catch records.

> [!IMPORTANT]
> The target DoL version must provide `setup.fishing.lootTables.fish`. The framework does not create new fishing spots or supply fish icons for your mod.

### Entry Point

```javascript
maplebirch.tool.patch.fishing.add(key, config);
maplebirch.tool.patch.fishing.addBait(key, config);
maplebirch.tool.patch.fishing.configure(location, weights);
```

**`key`** identifies a fish or bait. Use a mod prefix to avoid replacing a vanilla or another mod's entry. `add()` and `configure()` return whether the configuration was accepted; invalid configurations return `false`. `addBait()` has no return value.

Register during startup so the framework can merge the configuration into `setup` during initialization. Loading a save only fills missing food inventory; vanilla updates catch records.

### Minimal Example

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

### Config Fields

Configuration fields for `add(key, config)`:

| Field               | Description                                                                     | Default     |
| :------------------ | :------------------------------------------------------------------------------ | :---------- |
| `minSize`           | Minimum size, finite and positive                                               | Required    |
| `maxSize`           | Maximum size, at least `minSize`                                                | Required    |
| `locations`         | Map of spots to nonnegative weights, with at least one positive entry           | Required    |
| `icon`              | Fish icon path, such as `fish/salmon.png`                                       | Required    |
| `preferredSeason`   | Array of `spring`, `summer`, `autumn`, `winter`                                 | `[]`        |
| `preferredLocation` | Preferred spots                                                                 | `[]`        |
| `preferredBait`     | Foodstuff key                                                                   | `bait_worm` |
| `cookable`          | Whether the fish can be cooked                                                  | `false`     |
| `isBaitFish`        | Marks the fish and its foodstuff entry as bait                                  | -           |
| `requiresBaitFish`  | Requires bait fish; when `true`, a minigame configuration is required           | -           |
| `minigame`          | `behavior`, `maxStamina`, `armFatigueDifficulty`                                | -           |
| `foodstuff`         | Associated food configuration; see [Foodstuff](#define-ingredients-and-recipes) | -           |

Supported behaviors are vanilla `runner`, `darter`, `panicked`, `anchor`, `thrasher`, and `slipper`. Sizes and minigame numbers must be finite and positive; location weights must be finite and nonnegative. If `requiresBaitFish` is `true` without a `minigame` object, `add()` returns `false`.

Every registered fish gets a same-key food catalog entry (defaulting to `category: 'seafood'` and `kitchen_item_type_icon: 'recipe-seafood.png'`) for vanilla catch inventory. Mods supply the assets. The food icon defaults to `icon` without the `fish/` prefix, or can be set through `foodstuff.icon`.

`addBait(key, config)` accepts [food configuration](#common-fields), sets vanilla `is_fishing_bait`, and shares food inventory. Custom bait uses vanilla ordinary-food behavior; the original `baitfish` and `bait_worm` retain their special handling.

> [!TIP]
> If configuration depends on reading vanilla `setup`, register it inside `maplebirch.tool.onInit()`, then call `maplebirch.tool.patch.fishing.apply()` followed by `maplebirch.tool.patch.foodstuff.apply()`. Ordinary static configurations do not need manual `apply()` calls.

### Fishing Locations

`locations`, `preferredLocation`, and `configure()` use these vanilla spots:

```text
fishingBeach / fishingPier / fishingCoastPath / fishingForestLake / fishingMoor
```

`configure(location, weights)` adjusts fish weights at an existing spot. `0` excludes a fish from that spot. This API adjusts fish distribution; the Mod provides entrances, discovery conditions, and stories.

> [!WARNING]
> Fish keys passed to `configure()` must exist in `setup.fishing.lootTables.fish` when the configuration is applied; unknown keys throw an error during initialization.

### boot.json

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

`fish` and `bait` accept keyed objects or arrays with a `key` on each entry. `locations` uses a spot-to-fish-weights object. See [boot.json Configuration](../core/boot.md) for file formats and the complete addon structure.

### Related guides

- [Foodstuff](#define-ingredients-and-recipes): fish food entries and bait configuration.
- [Patch extensions](catalog.md#publish-a-catalog): registering and applying DoL data patches.
- [boot.json configuration](../core/boot.md): importing fish, bait, and location weights from files.
- [Documentation index](../README.md): other DoL content extensions.

## Define ingredients and recipes

Foodstuff registration adds new ingredients, dishes, drinks, or growable items to vanilla **`setup.foodstuff`**.

### Entry Point

```javascript
maplebirch.tool.patch.foodstuff.add(key, config);
```

**`key`** is the unique foodstuff id. Use a mod prefix to avoid collisions.

Register during startup so the framework can merge the configuration into `setup.foodstuff`. Starting or loading a game restores missing registered definitions before filling inventory entries and preserves existing quantities. Call `maplebirch.tool.patch.foodstuff.apply()` to manually apply both the catalog and missing inventory entries.

When `recipe` is provided, the framework merges existing recipe fields and defaults missing `ingredients` and `tags` to `[]`. Items without `recipe` remain recipe-free. Configure difficulty, cooking time, and servings in the mod.

Use `cn: { name, singular, plural, recipe_name }` for Chinese labels. A Chinese name also supplies the default serving and recipe labels. Omit it to translate only specific fields.

### Minimal Example

```javascript
maplebirch.tool.patch.foodstuff.add('my_mod_berry', {
  name: 'strange berry',
  singular: 'strange berry',
  plural: 'strange berries',
  category: 'fruit',
  icon: 'my-mod-berry.png',
  shop: {
    sell_price: 80
  }
});
```

### Common Fields

| Field                    | Description                                          | Default                 |
| :----------------------- | :--------------------------------------------------- | :---------------------- |
| `index`                  | Vanilla foodstuff index                              | Auto                    |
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

### Dish Example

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

### boot.json

Object-map form. _This is the recommended format when registering multiple entries._

```json
{
  "framework": {
    "foodstuff": {
      "my_mod_berry": {
        "name": "strange berry",
        "category": "fruit",
        "shop": {
          "sell_price": 80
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

External **`.json`**, **`.yaml`**, or **`.yml`** file. The file can use the same object-map format:

```json
{
  "framework": {
    "foodstuff": "data/foodstuff.yaml"
  }
}
```

Array form is also supported. Each item must include **`key`**:

```yaml
- key: my_mod_berry
  name: strange berry
  category: fruit
  shop:
    sell_price: 80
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

## Connect cabinet buttons

`maplebirch.tool.patch.pills.add(name, config)` integrates manual tablets with the native medicine drawer. Register during startup; there is no corresponding `boot.json` data field.

> [!IMPORTANT]
> Drawer registration only handles UI display and button hooks. The framework does **not** deduct inventory, apply effects, track dependence, or create pharmacy stock; handle these in `take()`, save initialization, and your own shop passages.

### Entry Point

```javascript
maplebirch.tool.patch.pills.add(name, config);
```

The first argument `name` is the native item name; keep it stable and use a mod prefix. When a separate Chinese display name is needed, supply the optional `cn_name` field.

### Config Fields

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

`indicators` supplies HTML hints to the native drawer, such as `<span class="green">- Stress</span>`. Native rendering hides them when blind stats are enabled. These strings only describe effects and do not apply them.

### Complete Example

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

---

[Guide index](../README.md) · [中文](../../CN/patch/items.md)
