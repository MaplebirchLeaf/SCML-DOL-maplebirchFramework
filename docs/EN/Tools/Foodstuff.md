# Foodstuff

Foodstuff registration adds new ingredients, dishes, drinks, or growable items to vanilla **`setup.foodstuff`**.

## Entry Point

```javascript
maplebirch.tool.patch.foodstuff.add(key, config);
```

**`key`** is the unique foodstuff id. Use a mod prefix to avoid collisions.

Register during startup so the framework can merge the configuration into `setup.foodstuff`. Starting or loading a game restores missing registered definitions before filling inventory entries and preserves existing quantities. Call `maplebirch.tool.patch.foodstuff.apply()` to manually apply both the catalog and missing inventory entries.

When `recipe` is provided, the framework merges existing recipe fields and defaults missing `ingredients` and `tags` to `[]`. Items without `recipe` remain recipe-free. Configure difficulty, cooking time, and servings in the mod.

Use `cn: { name, singular, plural, recipe_name }` for Chinese labels. A Chinese name also supplies the default serving and recipe labels. Omit it to translate only specific fields.

## Minimal Example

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

## Common Fields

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

## Dish Example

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

## boot.json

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
