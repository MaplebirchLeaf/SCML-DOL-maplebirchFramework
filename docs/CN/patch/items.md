# 物品

[指南目录](../README.md) · [English](../../EN/patch/items.md)

一条鱼要从钓点进到厨房，先要出现在钓点的候选池里。按鱼饵、鱼种、地点权重、食材和菜谱逐步检查。只想加药柜按钮，可以直接跳到最后一节。

> [!TIP]
> 分别验证“能取得”和“能使用”。看到按钮后，再点一次检查数量和效果是否都正确。

[加入渔获和鱼饵](#加入渔获和鱼饵) · [设置食材与菜谱](#设置食材与菜谱) · [接入药柜按钮](#接入药柜按钮)

## 加入渔获和鱼饵

用于向原版 `setup.fishing.lootTables.fish` 注册鱼类、食物鱼饵，以及**现有钓点**的鱼类权重。抽取、小游戏、鱼饵扣除和捕获记录仍由原版处理。

> [!IMPORTANT]
> 此功能依赖目标 DoL 版本提供 `setup.fishing.lootTables.fish`。框架不会创建新钓点，也不会替模组提供鱼类图标。

### 使用入口

```javascript
maplebirch.tool.patch.fishing.add(key, config);
maplebirch.tool.patch.fishing.addBait(key, config);
maplebirch.tool.patch.fishing.configure(location, weights);
```

**`key`** 是鱼类或鱼饵的标识，建议带模组名前缀，避免覆盖原版或其它模组的条目。`add()` 和 `configure()` 返回是否接受配置，无效配置返回 `false`。`addBait()` 无返回值。

通常在启动脚本中注册，框架会在初始化时合并到 `setup`。读档只补齐缺失的食物库存。捕获记录仍由原版更新。

### 最小示例

下面注册一条新鱼及其偏好的鱼饵，并调整码头权重。示例假设模组已提供 `fish/my-mod-silverfish.png`：

```javascript
maplebirch.tool.patch.fishing.addBait('my_mod_grub', {
  name: '河边幼虫'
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

### 配置字段

`add(key, config)` 的配置字段：

| 字段                | 说明                                             | 默认值      |
| :------------------ | :----------------------------------------------- | :---------- |
| `minSize`           | 最小尺寸，有限正数                               | 必填        |
| `maxSize`           | 最大尺寸，不小于 `minSize`                       | 必填        |
| `locations`         | 钓点到非负权重的映射，至少有一项大于零           | 必填        |
| `icon`              | 鱼类图标路径，如 `fish/salmon.png`               | 必填        |
| `preferredSeason`   | `spring`、`summer`、`autumn`、`winter` 数组      | `[]`        |
| `preferredLocation` | 偏好钓点数组                                     | `[]`        |
| `preferredBait`     | `foodstuff` 键                                   | `bait_worm` |
| `cookable`          | 是否可烹饪                                       | `false`     |
| `isBaitFish`        | 标记饵鱼，同时为对应食物设置鱼饵标记             | -           |
| `requiresBaitFish`  | 需要饵鱼。为 `true` 时必须提供小游戏配置         | -           |
| `minigame`          | `behavior`、`maxStamina`、`armFatigueDifficulty` | -           |
| `foodstuff`         | 同键食物配置，见 [食物注册](#设置食材与菜谱)     | -           |

`behavior` 支持原版的 `runner`、`darter`、`panicked`、`anchor`、`thrasher`、`slipper`。尺寸与小游戏数值必须为有限正数，钓点权重必须为有限非负数。当 `requiresBaitFish` 为 `true` 且未提供 `minigame` 时，`add()` 会返回 `false`。

每条注册鱼自动关联同键食物目录（默认 `category: 'seafood'`、`kitchen_item_type_icon: 'recipe-seafood.png'`），供原版捕获入库使用。图片由 Mod 提供，食物图标默认从 `icon` 去掉 `fish/` 前缀，也可通过 `foodstuff.icon` 指定。

`addBait(key, config)` 接受 [食物配置](#常用字段)，自动设置原版 `is_fishing_bait` 标记并共用食物库存。自定义鱼饵使用原版普通食物鱼饵逻辑。原版 `baitfish` 和 `bait_worm` 保留各自的特殊处理。

> [!TIP]
> 如果必须等原版 `setup` 可用后才能决定配置，可在 `maplebirch.tool.onInit()` 中注册，再依次调用 `maplebirch.tool.patch.fishing.apply()` 和 `maplebirch.tool.patch.foodstuff.apply()`。一般的静态配置不需要手动调用 `apply()`。

### 钓点配置

`locations`、`preferredLocation` 和 `configure()` 使用以下原版钓点：

```text
fishingBeach / fishingPier / fishingCoastPath / fishingForestLake / fishingMoor
```

`configure(location, weights)` 调整现有钓点中各鱼类的权重，`0` 表示该处不出现此鱼。此接口只调整鱼类分布，钓点入口、发现条件和剧情由 Mod 提供。

> [!WARNING]
> `configure()` 引用的鱼类键在应用配置时必须已存在于 `setup.fishing.lootTables.fish` 中，否则会在初始化时抛出错误。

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

`fish`、`bait` 支持键值对象或带 `key` 的数组。`locations` 使用钓点到鱼类权重的对象。文件写法和完整 addon 结构见 [boot.json 配置](../core/boot.md)。

### 相关文档

- [食物注册](#设置食材与菜谱)：鱼类对应的食物条目与鱼饵配置。
- [Patch 扩展](catalog.md#发布一套数据接口)：注册与应用 DoL 数据补丁的规则。
- [boot.json 配置](../core/boot.md)：从文件导入鱼类、鱼饵与钓点权重。
- [文档导航](../README.md)：查找其它 DoL 内容扩展。

## 设置食材与菜谱

用于向原版 **`setup.foodstuff`** 添加新的食材、菜品、饮品或可种植物。

### 使用入口

```javascript
maplebirch.tool.patch.foodstuff.add(key, config);
```

**`key`** 是食物的唯一标识，建议带模组名前缀，避免和原版或其他模组冲突。

在启动脚本注册后，框架自动合并 `setup.foodstuff`。新游戏及读档先恢复缺失的已注册食品定义，再补齐库存条目，保留现有数量。需要手动应用时，调用 `maplebirch.tool.patch.foodstuff.apply()`，同时合并目录并补齐当前库存。

提供 `recipe` 时，框架合并原有食谱字段，并将缺失的 `ingredients`、`tags` 补为 `[]`。不提供 `recipe` 的物品保持无食谱，难度、耗时和份数由模组配置。

可用 `cn: { name, singular, plural, recipe_name }` 提供中文。只填 `name` 时，份量和菜谱也使用该名称。只翻译份量时可省略 `name`，保留物品原名。

### 最小示例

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

### 常用字段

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

### 菜品示例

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

### boot.json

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

## 接入药柜按钮

`maplebirch.tool.patch.pills.add(name, config)` 用于将自定义手动药片接入原版药柜。请在启动脚本中注册，当前没有对应的 `boot.json` 数据字段。

> [!IMPORTANT]
> 药柜注册只负责界面展示与按钮挂钩。框架**不会**自动扣除库存、结算药效、计算依赖或创建药房商品；这些逻辑应由 `take()`、模组存档初始化以及模组自己的商店段落处理。

### 使用入口

```javascript
maplebirch.tool.patch.pills.add(name, config);
```

第一个参数 `name` 为原版药片条目名称，建议保持稳定并带有模组前缀。需要提供中文显示名称时，请使用可选的 `cn_name` 字段。

### 配置字段

| 字段                           | 类型                             | 用途                       |
| :----------------------------- | :------------------------------- | :------------------------- |
| `cn_name`                      | 字符串或无参数函数，可选         | 中文名称                   |
| `description`、`warning_label` | 字符串或无参数函数               | 描述与包装提醒             |
| `icon`                         | 字符串，可选                     | 完整图片路径               |
| `indicators`                   | 字符串数组或返回数组的函数，可选 | 图标下方的效果提示         |
| `owned`、`doseTaken`           | 无参数函数，返回数字             | 当前库存与已服用量（必填） |
| `canTake`                      | 无参数函数，返回布尔值           | 是否允许服用（必填）       |
| `take`                         | 无参数函数                       | 实际服药结算（必填）       |

> [!WARNING]
> `owned`、`doseTaken`、`canTake`、`take` 四个回调均为必填，缺少或非函数时 `add()` 会直接抛出 `TypeError`。不得复用原版药片名称（否则初始化时抛出错误），且自定义药片只能手动服用，不支持每日自动服药。

库存大于零时药片才会出现在药柜中；服用还需要 `canTake()` 返回 `true`。`icon` 未指定时默认使用 `img/misc/icon/pill-collection.png`。

`indicators` 使用原版药柜显示 HTML 提示，例如 `<span class="green">- 压力</span>`。开启隐藏属性时，原版会隐藏这些提示。这里只提供显示文本，不执行药效结算。

### 完整示例

**framework.js**

```javascript
function initMyModMedicine(variables) {
  variables.myMod ??= {};
  // 本例首次接入给 3 片；已有库存（包括 0）不会重置。
  variables.myMod.tablets ??= 3;
  variables.myMod.taken ??= 0;
}
maplebirch.tool.onInit(() => initMyModMedicine(V));
maplebirch.on(':onLoad', save => initMyModMedicine(save.V));
```

```javascript
maplebirch.tool.patch.pills.add('myMod tablets', {
  cn_name: '示例药片',
  description: '示例药片',
  warning_label: '',
  owned: () => V.myMod?.tablets ?? 0,
  doseTaken: () => V.myMod?.taken ?? 0,
  canTake: () => Boolean(V.myMod),
  take: () => {
    if (!V.myMod || V.myMod.tablets <= 0) return;
    V.myMod.tablets--;
    V.myMod.taken = (V.myMod.taken ?? 0) + 1;
    // 在这里结算模组药效。
  }
});
```

> [!TIP]
> 药房分类内的商品列表应保持原版的单行商品链接，把描述、售价和风险提示放在确认购买页。需要插在返回链接之前时，可使用 `CustomLinkZone` 的 `[-1, widget]`，避免 `BeforeLinkZone` 把内容插进原版分类。

---

[指南目录](../README.md) · [English](../../EN/patch/items.md)
