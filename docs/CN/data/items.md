# 物品与消费

[指南目录](../README.md) · [English](../../EN/data/items.md)

食材、食谱、商品和渔获共用原版库存。固定数据可以写在 `boot.json` 的 `params.framework` 中，也可以通过 `maplebirch.tool.patch` 登记。

同一条目只需配置一次。

[食材与食谱](#食材与食谱) · [购买与消耗](#购买与消耗) · [渔获与鱼饵](#渔获与鱼饵) · [药柜](#药柜)

## 快速示例

**`framework.js`**

```javascript
maplebirch.tool.patch.foodstuff.add('my_mod_berry', { name: 'strange berry', category: 'fruit' });
```

## 物品配置

静态配置写入 `addonPlugin[].params.framework`。参见[完整 JSON 与 YAML 示例](overview.md)。

### 数据入口

| 用途                            | 配置字段       | 脚本入口                         |
| ------------------------------- | -------------- | -------------------------------- |
| [食材、食谱、商品](#食材与食谱) | `foodstuff`    | `foodstuff.add`                  |
| [鱼种与鱼饵](#渔获与鱼饵)       | `fish`、`bait` | `fishing.add`、`fishing.addBait` |
| [钓点权重](#钓点权重)           | `locations`    | `fishing.configure`              |
| [古董](places.md#古董)          | `antiques`     | `antiques.add`                   |
| [药柜](#药柜)                   | 仅脚本         | `pills.add`                      |
| [剧情消耗](#购买与消耗)         | 仅脚本         | `foodstuff.consume`              |

> [!NOTE]
> [地点与住房](places.md#地点与住房)用 `places` 和 `location.add`。`locations` 仅调整现有钓点的出鱼权重。

### 食材与食谱

用于向原版 `setup.foodstuff` 添加新的食材、菜品、饮品或可种植物。

#### 食物登记

```javascript
maplebirch.tool.patch.foodstuff.add(key, config);
```

`key` 是食物的唯一标识，建议带模组名前缀，避免和原版或其他模组冲突。

启动时登记的配置会合并到 `setup.foodstuff`。同键的 `foodstuff` 配置按字段合并，后写的数组整组替换。

鱼种只补缺少的食材字段，单独填写的价格或食谱优先，与登记顺序无关。

数量保存在 `V.foodstuff[key].amount`。新游戏和读档只补缺项，售罄的商品等原版补货。

游戏中临时添加定义后，调用 `maplebirch.tool.patch.foodstuff.apply()` 更新目录和库存。

提供 `recipe` 时，框架合并原有食谱字段，并将缺失的 `ingredients`、`tags` 补为 `[]`。不提供 `recipe` 的物品保持无食谱，难度、耗时和份数由模组配置。

可用 `cn: { name, singular, plural, recipe_name }` 提供中文。只填 `name` 时，份量和食谱也使用该名称。

只翻译份量时可省略 `name`，保留物品原名。

#### 超市商品示例

```javascript
maplebirch.tool.patch.foodstuff.add('my_mod_berry', {
  name: 'strange berry',
  plural: 'strange berries',
  cn: { name: '奇异浆果' },
  category: 'fruit',
  icon: 'my-mod-berry.png',
  shop: {
    sell_price: 80,
    available_in: ['supermarket']
  }
});
```

#### 食物字段

| 字段                     | 说明                                   | 默认值                  |
| :----------------------- | :------------------------------------- | :---------------------- |
| `name`                   | 显示名称                               | 由 key 转换             |
| `singular`               | 单数名称                               | `name`                  |
| `plural`                 | 复数名称                               | `name + "s"`            |
| `icon`                   | 图标文件名                             | `${key}.png`            |
| `category`               | 分类，如 `fruit`、`ingredient`、`dish` | `ingredient`            |
| `kitchen_item_type_icon` | 厨房分类图标                           | `recipe-ingredient.png` |
| `prop_folder`            | prop 图片目录                          | `ingredient`            |
| `shop.sell_price`        | 售价                                   | `0`                     |
| `shop.available_in`      | 可购买商店，如 `["supermarket"]`       | -                       |
| `recipe`                 | 食谱配置                               | -                       |
| `food.tags`              | 食物标签，如 `vegan`、`drink`、`sweet` | -                       |
| `tending`                | 种植配置                               | -                       |

> [!NOTE]
> `icon` 默认为 `${key}.png`，`prop_folder` 默认为 `ingredient`。自定义物品所需的图标与 prop 图片资源需由模组自行提供。

#### 种植、销售和替代食材

将 `framework.foodstuff` 指向 `data/orchard.yaml`。下面两条共用同一份文件。草莓可以代替所有食谱里的果园浆果，蜂蜜只能代替这道甜点里的糖。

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

| 字段                                                                     | 值与省略行为                                                                                                                                        |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cn`                                                                     | `name`、`singular`、`plural`、`recipe_name` 为中文显示名。单数回退到 `name`，复数依次回退到单数和名称。配方译名需要原配方有 `recipe_name`           |
| `tending.planting_bed` / `seasons`                                       | `earth` 或 `water`。季节数组使用 `spring`、`summer`、`autumn`、`winter`                                                                             |
| `tending.growth_days` / `yield_multiplier` / `affected_by_tending_skill` | 成熟天数、产量倍率、是否受种植技能影响                                                                                                              |
| `tending.has_seeds` / `seed_name` / `featCost` / `tags`                  | 是否产种、种子名、成就点数消耗、原版标签数组                                                                                                        |
| `shop.bought_in_bulk` / `stall_size`                                     | 每组数量、摊位规格 `small` 或 `large`                                                                                                               |
| `recipe`                                                                 | `recipe_name`、`difficulty`、`cook_minutes`、`servings` 依次是配方名、难度、分钟数、份数。`ingredients` 用食材 ID，`tags` 用标签，两者缺省均为 `[]` |
| `food.handheld_gift` / `is_fishing_bait`                                 | 前者标记可手持赠送的食物，后者是物品顶层的鱼饵标记。登记鱼饵见[渔获与鱼饵](#渔获与鱼饵)                                                             |

> [!IMPORTANT]
> `ingredient_alternatives` 在食材顶层时，`normal` 和 `lewd` 都填数组，未用的一组写 `[]`。原版会直接遍历它们。`recipe.ingredient_alternatives` 则按「原料 ID → 替代 ID 数组」填写，可以只提供 `normal`。替代品也要已登记。

#### 菜品示例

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

#### 食物数据配置

对象映射写法，_推荐用于一次注册多个条目_：

```json
{
  "framework": {
    "foodstuff": {
      "my_mod_berry": {
        "name": "奇异浆果",
        "category": "fruit",
        "shop": {
          "sell_price": 80,
          "available_in": ["supermarket"]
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

也可以引用 `.json`、`.yaml` 或 `.yml` 文件。文件内部可以使用同样的对象映射格式：

```json
{
  "framework": {
    "foodstuff": "data/foodstuff.yaml"
  }
}
```

数组写法也支持，但每一项必须带 `key`：

```yaml
- key: my_mod_berry
  name: 奇异浆果
  category: fruit
  shop:
    sell_price: 80
    available_in: [supermarket]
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

### 购买与消耗

示例中的浆果会在原版超市补货时上架。`shop.sell_price` 用便士填写，超市商品必须填正数。

原版按两倍标价，`80` 对应每份 £1.60。用 `shop.bought_in_bulk` 指定每组数量。

结账、扣款和补货都交给原版。

剧情里送给玩家三颗浆果，再让玩家决定是否交出两颗。发放和交付分别放在奖励段落和交付段落。

```twee
<<tending_give "my_mod_berry" 3>>
```

```twee
<<linkreplace "交出两颗浆果">>
  <<if maplebirch.tool.patch.foodstuff.consume("my_mod_berry", 2)>>
    <<set $myModDelivered to true>>你交出了两颗浆果。
  <<else>>
    你的浆果不足两颗。
  <</if>>
<</linkreplace>>
```

> [!IMPORTANT]
> `consume(key, amount)` 只扣指定食材，省略数量默认扣一份。数量必须为正整数。物品缺失或数量不足时返回 `false`，库存不变。把调用放在点击后执行的部分。原版厨房、钓鱼和商店已结算的物品无需再扣一次。

### 渔获与鱼饵

用于向原版 `setup.fishing.lootTables.fish` 注册鱼类、食物鱼饵，以及**现有钓点**的鱼类权重。抽取、小游戏、鱼饵扣除和捕获记录仍由原版处理。

> [!IMPORTANT]
> 此功能依赖目标 DoL 版本提供 `setup.fishing.lootTables.fish`。框架不会创建新钓点，也不会替模组提供鱼类图标。

#### 钓鱼接口

```javascript
maplebirch.tool.patch.fishing.add(key, config);
maplebirch.tool.patch.fishing.addBait(key, config);
maplebirch.tool.patch.fishing.configure(location, weights);
```

`key` 是鱼类或鱼饵的标识，建议带模组名前缀，避免覆盖原版或其它模组的条目。`add()` 和 `configure()` 返回是否接受配置，无效配置返回 `false`。

`addBait()` 无返回值。

通常在启动脚本中注册，框架会在初始化时合并到 `setup`。读档只补齐缺失的食物库存。

捕获记录仍由原版更新。

#### 鱼种示例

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

#### 鱼种字段

`add(key, config)` 的配置字段：

| 字段                | 类型     | 必填 | 默认值      | 说明/示例                                        |
| ------------------- | -------- | ---- | ----------- | ------------------------------------------------ |
| `minSize`           | number   | 是   | —           | 最小尺寸，有限正数                               |
| `maxSize`           | number   | 是   | —           | 最大尺寸，不小于 `minSize`                       |
| `locations`         | Record   | 是   | —           | 钓点到非负权重的映射，至少有一项大于零           |
| `icon`              | string   | 是   | —           | 鱼类图标路径，如 `fish/salmon.png`               |
| `preferredSeason`   | string[] | 否   | `[]`        | `spring`、`summer`、`autumn`、`winter` 数组      |
| `preferredLocation` | string[] | 否   | `[]`        | 偏好钓点数组                                     |
| `preferredBait`     | string   | 否   | `bait_worm` | `foodstuff` 键                                   |
| `cookable`          | boolean  | 否   | `false`     | 是否可烹饪                                       |
| `isBaitFish`        | boolean  | 否   | -           | 标记饵鱼，同时为对应食物设置鱼饵标记             |
| `requiresBaitFish`  | boolean  | 否   | -           | 需要饵鱼。为 `true` 时必须提供小游戏配置         |
| `minigame`          | object   | 否   | -           | `behavior`、`maxStamina`、`armFatigueDifficulty` |
| `foodstuff`         | object   | 否   | -           | 同键食物配置，见 [食物注册](#食材与食谱)         |

`behavior` 支持原版的 `runner`、`darter`、`panicked`、`anchor`、`thrasher`、`slipper`。尺寸与小游戏数值必须为有限正数，钓点权重必须为有限非负数。

当 `requiresBaitFish` 为 `true` 且未提供 `minigame` 时，`add()` 会返回 `false`。

每条注册鱼自动关联同键食物目录（默认 `category: 'seafood'`、`kitchen_item_type_icon: 'recipe-seafood.png'`），供原版捕获入库使用。图片由 Mod 提供，食物图标默认从 `icon` 去掉 `fish/` 前缀，也可通过 `foodstuff.icon` 指定。

`addBait(key, config)` 接受 [食物配置](#食物字段)，自动设置原版 `is_fishing_bait` 标记并共用食物库存。自定义鱼饵使用原版普通食物鱼饵逻辑。

原版 `baitfish` 和 `bait_worm` 保留各自的特殊处理。

> [!TIP]
> 如果必须等原版 `setup` 可用后才能决定配置，可在 `maplebirch.tool.onInit()` 中注册，再依次调用 `maplebirch.tool.patch.fishing.apply()` 和 `maplebirch.tool.patch.foodstuff.apply()`。一般的静态配置不需要手动调用 `apply()`。

#### 钓点权重

`locations`、`preferredLocation` 和 `configure()` 使用以下原版钓点：

```text
fishingBeach / fishingPier / fishingCoastPath / fishingForestLake / fishingMoor
```

`configure(location, weights)` 调整现有钓点中各鱼类的权重，`0` 表示该处不出现此鱼。此接口只调整鱼类分布，钓点入口、发现条件和剧情由 Mod 提供。

> [!WARNING]
> `configure()` 引用的鱼类键在应用配置时必须已存在于 `setup.fishing.lootTables.fish` 中，否则会在初始化时抛出错误。

#### 钓鱼数据配置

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

`fish`、`bait` 支持键值对象或带 `key` 的数组。`locations` 使用钓点到鱼类权重的对象。

文件写法和完整 addon 结构见 [boot.json 配置](../core/boot.md)。

### 药柜

`maplebirch.tool.patch.pills.add(name, config)` 在药柜中添加需要手动服用的药片。请在启动脚本中调用，`boot.json` 暂不支持此项配置。

> [!IMPORTANT]
> `owned()` 决定是否显示药片，`canTake()` 决定是否允许服用。库存扣除和药效由 `take()` 处理。药品来源和初始库存由模组设置。

在卧室找「检查你放药的抽屉」（Check your medicine drawer），对应段落为 `PillCollection`。

#### 药片登记

```javascript
maplebirch.tool.patch.pills.add(name, config);
```

第一个参数 `name` 为原版药片条目名称，建议保持稳定并带有模组前缀。需要提供中文显示名称时，请使用可选的 `cn_name` 字段。

#### 药片字段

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

`indicators` 使用原版药柜显示 HTML 提示，例如 `<span class="green">- 压力</span>`。开启隐藏属性时，原版会隐藏这些提示。

这里只提供显示文本，不执行药效结算。

#### 药片示例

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

## 配置与 API 速查

| 字段        | 类型            | 必填 | 默认值 | 说明/示例                       |
| ----------- | --------------- | ---- | ------ | ------------------------------- |
| `foodstuff` | 键值对象 / 数组 | 否   | —      | `foodstuff.add`                 |
| `fish`      | 键值对象 / 数组 | 否   | —      | `fishing.add`                   |
| `bait`      | 键值对象 / 数组 | 否   | —      | `fishing.addBait`               |
| `locations` | 钓点 → 鱼权重   | 否   | —      | `fishing.configure`             |
| —           | JS 参数         | —    | —      | `pills.add / foodstuff.consume` |

## 常见问题与排错

- 商品未显示？确认现有商店 ID 与商品配置。
- 钓点未变化？鱼权重用 `locations`，地点本身用 `places`。
- 存档已有物品？不要重新写入数量来补配置。
