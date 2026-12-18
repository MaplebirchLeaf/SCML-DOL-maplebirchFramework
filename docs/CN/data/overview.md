# 数据扩展

[指南目录](../README.md) · [English](../../EN/data/overview.md)

把静态数据放在 [boot.json](../core/boot.md) 的 `addonPlugin[].params.framework`。需要动态条件时，在 `framework.js` 中调用 `maplebirch.tool.patch`。

## 按游戏内容查字段

| 界面或内容                        | `framework` 字段       | `tool.patch` 方法                 |
| --------------------------------- | ---------------------- | --------------------------------- |
| [侧栏提示](tips.md)               | `tips`                 | `tips.add`                        |
| [特质](rewards.md#特质)           | `traits`               | `traits.add`                      |
| [成就与成就加成](rewards.md#成就) | `feats` / `featBoosts` | `feats.add` / `featBoosts.add`    |
| [身体涂鸦](markings.md)           | `bodywriting`          | `bodywriting.add`                 |
| [地点与住房](places.md)           | `places`               | `location.add`                    |
| [古董](places.md#古董)            | `antiques`             | `antiques.add`                    |
| [食材与食谱](items.md)            | `foodstuff`            | `foodstuff.add`                   |
| [渔获与鱼饵](items.md#渔获与鱼饵) | `fish` / `bait`        | `fishing.add` / `fishing.addBait` |
| [钓点权重](items.md#钓点权重)     | `locations`            | `fishing.configure`               |
| [药柜](items.md#药柜)             | 仅脚本                 | `pills.add`                       |

以下字段也写在 `framework` 下，按各自的格式填写。

| 用途                                   | `framework` 字段   | 脚本入口                                 |
| -------------------------------------- | ------------------ | ---------------------------------------- |
| [插入区域](../ui/zone-config.md)       | `addto` + `widget` | `tool.zone.addTo`                        |
| [服装、套装和部位](../char/clothes.md) | `clothes`          | `char.clothes.set` / `char.clothes.slot` |

## 一个配置引入两份数据

把下面的对象合并进 `addonPlugin[].params`，并把两个文件放进 ZIP 的 `data/` 目录。

```json
{
  "framework": {
    "foodstuff": "data/food.yaml",
    "traits": "data/traits.json"
  }
}
```

**`data/food.yaml`**

```yaml
my_mod_berry:
  name: strange berry
  plural: strange berries
  cn: { name: 奇异浆果 }
  category: fruit
  shop:
    sell_price: 80
    available_in: [supermarket]
```

**`data/traits.json`**

```json
[
  {
    "title": "General Traits",
    "name": "浆果收藏家",
    "colour": "green",
    "has": "V.foodstuff?.my_mod_berry?.amount > 0",
    "text": "你有奇异浆果。"
  }
]
```

> [!TIP]
> 在超市购买一份浆果，打开「特质」查看「浆果收藏家」。用完最后一份再打开，特质就会消失。`my_mod_berry` 是两份文件共用的库存键。

在测试存档里买一份后，在控制台逐行执行，观察库存变化。第二行会消耗一份浆果。

```javascript
console.log(V.foodstuff.my_mod_berry.amount); // 1
maplebirch.tool.patch.foodstuff.consume('my_mod_berry');
console.log(V.foodstuff.my_mod_berry.amount); // 0
```

| 文件内容                         | 写法                                                   |
| -------------------------------- | ------------------------------------------------------ |
| `foodstuff`、`places` 等带键数据 | 用 ID 作对象键，或给数组中的每一项写 `key`             |
| `traits`                         | 数组，每项写 `title` 和 `name`                         |
| `tips`                           | 字符串数组或「分类 → 字符串数组」                      |
| 同一字段拆分到多个文件           | `"foodstuff": ["data/fruit.yaml", "data/dishes.json"]` |

### 路径和内联数据

- 上表中的数据字段可以直接给值，也可以填单个文件路径或路径数组。外部文件按配置顺序读取，支持 `.json`、`.yaml`、`.yml`。文件根节点就是该字段的值。每个文件加入 `additionFile`。
- 带键数组要给每项写 `key`。同一数组里不要混写文件路径和对象。`traits` 读取对象数组，`tips` 的字符串数组仅在每项都是受支持的文件名时才按路径读取。
- `places` 声明地点和住房。`locations` 设置钓点权重。`location.configure` 添加地点图片，需要脚本。

## 自定义数据接口

在 `framework.js` 中用 `patch.add` 声明新接口。名字要唯一，不能使用 `get`、`add` 等已有成员名。

| 目的                                 | 调用                                           |
| ------------------------------------ | ---------------------------------------------- |
| 查询可选依赖，缺失时返回 `undefined` | `patch.get('myMod:catalog')`                   |
| 要求依赖存在，缺失时抛错             | `patch.require('myMod:catalog')`               |
| 检查名称或列出全部接口               | `patch.has('myMod:catalog')` / `patch.names()` |

### 自定义目录

```javascript
// framework.js 中登记一次。其他模组可以读取条目。
const patch = maplebirch.tool.patch;
const entries = new Map();
patch.add('myMod:catalog', { api: { entries } });
entries.set('myMod:berry', { price: 80 });
```

```javascript
// 另一个模组在提供方加载之后读取。
const catalog = maplebirch.tool.patch.require('myMod:catalog');
console.log(catalog.entries.get('myMod:berry').price); // 80
```

### 执行阶段

| 处理器        | 执行位置                                                                   | 用途                                  |
| ------------- | -------------------------------------------------------------------------- | ------------------------------------- |
| `available()` | 每次执行生命周期处理器前                                                   | 返回 `false` 时跳过当前扩展           |
| `init()`      | StoryInit 中原版静态初始化完成后                                           | 合并 `setup` 目录，不创建存档变量     |
| `state()`     | `Start`、`Start2`、读档和刷新时，在 [`:variable`](../core/lifecycle.md) 前 | 只补齐 `V` 缺失项，保留现有数量和进度 |

```mermaid
flowchart TD
    A["注册扩展"] --> B["StoryInit → init"]
    B --> C["合并 setup 中的定义"]
    C --> D["开局或读档 → state"]
    D --> E["补齐 V 中缺失的库存"]
    E --> F[":variable → 读取本次进度"]
```

> [!NOTE]
> `available()` 在每个阶段单独判断。读档只补缺失数据，库存为 `0` 时也要保留。已结束的阶段不会重跑。

## 配置与 API 速查

| 字段        | 类型            | 必填 | 默认值 | 说明/示例                          |
| ----------- | --------------- | ---- | ------ | ---------------------------------- |
| `api`       | 对象            | 是   | —      | 供 get / require 返回的接口对象    |
| `available` | `() => boolean` | 否   | —      | 返回 false 时跳过本次阶段          |
| `init`      | `() => void`    | 否   | —      | 初始化静态数据                     |
| `state`     | `() => void`    | 否   | —      | 在不覆盖已有值的前提下补齐存档数据 |

## 常见问题与排错

- 名称冲突？为目录名加上模组前缀。
- 动态查询不存在？`get` 返回 `undefined`，`require` 抛错。
- 晚注册没执行？框架不会重放已完成阶段。
