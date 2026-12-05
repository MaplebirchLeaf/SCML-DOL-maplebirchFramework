# 食物注册

用于向原版 **`setup.foodstuff`** 添加新的食材、菜品、饮品或可种植物。

## 使用入口

```javascript
maplebirch.tool.patch.foodstuff.add(key, config);
```

**`key`** 是食物的唯一标识，建议带模组名前缀，避免和原版或其他模组冲突。

在启动脚本注册后，框架自动合并 `setup.foodstuff`。新游戏及读档先恢复缺失的已注册食品定义，再补齐库存条目，保留现有数量。需要手动应用时，调用 `maplebirch.tool.patch.foodstuff.apply()`，同时合并目录并补齐当前库存。

提供 `recipe` 时，框架合并原有食谱字段，并将缺失的 `ingredients`、`tags` 补为 `[]`。不提供 `recipe` 的物品保持无食谱，难度、耗时和份数由模组配置。

可用 `cn: { name, singular, plural, recipe_name }` 提供中文。只填 `name` 时，份量和菜谱也使用该名称。只翻译份量时可省略 `name`，保留物品原名。

## 最小示例

```javascript
maplebirch.tool.patch.foodstuff.add('my_mod_berry', {
  name: '奇异浆果',
  singular: '奇异浆果',
  plural: '奇异浆果',
  category: 'fruit',
  icon: 'my-mod-berry.png',
  shop: {
    sell_price: 80
  }
});
```

## 常用字段

| 字段                     | 说明                                   | 默认值                  |
| :----------------------- | :------------------------------------- | :---------------------- |
| `index`                  | 原版食物索引，不填时自动生成           | 自动                    |
| `name`                   | 显示名称                               | 由 key 转换             |
| `singular`               | 单数名称                               | `name`                  |
| `plural`                 | 复数名称                               | `name + "s"`            |
| `icon`                   | 图标文件名                             | `${key}.png`            |
| `category`               | 分类，如 `fruit`、`ingredient`、`dish` | `ingredient`            |
| `kitchen_item_type_icon` | 厨房分类图标                           | `recipe-ingredient.png` |
| `prop_folder`            | prop 图片目录                          | `ingredient`            |
| `shop.sell_price`        | 售价                                   | `0`                     |
| `shop.available_in`      | 可购买商店，如 `["supermarket"]`       | -                       |
| `recipe`                 | 菜谱配置                               | -                       |
| `food.tags`              | 食物标签，如 `vegan`、`drink`、`sweet` | -                       |
| `tending`                | 种植配置                               | -                       |

> [!NOTE]
> `icon` 默认为 `${key}.png`，`prop_folder` 默认为 `ingredient`。自定义物品所需的图标与 prop 图片资源需由模组自行提供。

## 菜品示例

```javascript
maplebirch.tool.patch.foodstuff.add('my_mod_soup', {
  name: '草药汤',
  singular: '一份草药汤',
  plural: '份草药汤',
  category: 'dish',
  kitchen_item_type_icon: 'recipe-food.png',
  prop_folder: 'food',
  shop: {
    sell_price: 500
  },
  recipe: {
    recipe_name: '草药汤',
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
> 注册带有 `recipe` 的菜品（`dish`）时，建议将 `kitchen_item_type_icon` 设为 `'recipe-food.png'`、`prop_folder` 设为 `'food'`，以匹配原版菜品渲染。

## boot.json

对象映射写法，_推荐用于一次注册多个条目_：

```json
{
  "framework": {
    "foodstuff": {
      "my_mod_berry": {
        "name": "奇异浆果",
        "category": "fruit",
        "shop": {
          "sell_price": 80
        }
      },
      "my_mod_soup": {
        "name": "草药汤",
        "category": "dish",
        "kitchen_item_type_icon": "recipe-food.png",
        "prop_folder": "food",
        "shop": {
          "sell_price": 500
        },
        "recipe": {
          "recipe_name": "草药汤",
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

也可以引用 **`.json`**、**`.yaml`** 或 **`.yml`** 文件。文件内部可以使用同样的对象映射格式：

```json
{
  "framework": {
    "foodstuff": "data/foodstuff.yaml"
  }
}
```

数组写法也支持，但每一项必须带 **`key`**：

```yaml
- key: my_mod_berry
  name: 奇异浆果
  category: fruit
  shop:
    sell_price: 80
- key: my_mod_soup
  name: 草药汤
  category: dish
  kitchen_item_type_icon: recipe-food.png
  prop_folder: food
  shop:
    sell_price: 500
  recipe:
    recipe_name: 草药汤
    difficulty: 1
    cook_minutes: 20
    servings: 1
    ingredients:
      - wild_carrot
      - salt
    tags: []
```
