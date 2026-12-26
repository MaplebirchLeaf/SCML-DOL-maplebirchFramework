# 特质、成就与成就加成

[指南目录](../README.md) · [English](../../EN/data/rewards.md)

特质描述人物当前状态，成就记录已达成的条件，「成就加成」在新游戏开始时生效。三个入口都在 `maplebirch.tool.patch` 下。

[特质](#特质) · [成就](#成就) · [成就加成](#成就加成)

## 快速示例

**`framework.js`**

```javascript
maplebirch.tool.patch.traits.add({
  title: 'General Traits',
  name: '学得快',
  colour: 'blue',
  has: true,
  text: '学习新技能更快。'
});
```

```mermaid
flowchart TD
    A{"何时生效？"} -->|"按当前条件显示"| B["特质 · traits"]
    A -->|"记录达成"| C["成就 · feats"]
    A -->|"新游戏购买加成"| D["成就加成 · featBoosts"]
```

## 奖励配置

静态配置写入 `addonPlugin[].params.framework`。参见[完整 JSON 与 YAML 示例](overview.md)。

### 特质

特质注册允许模组向原版角色特质面板添加自定义特质，通过 `maplebirch.tool.patch.traits.add(...traits)` 访问。

> [!IMPORTANT]
> 此接口只注册特质的显示条件与说明文本，**不会**自动赋予能力加成。描述中提到的任何数值效果都需要模组另行实现。示例中的勇气、毒抗和职业等字段均由模组维护在 `V.myMod` 中，并非原版变量。

#### 特质登记

```javascript
maplebirch.tool.patch.traits.add(...traits);
```

支持一次传入一个或多个特质配置对象。`title` 与 `name` 为必填；若重复注册相同的 `title` 和 `name`，后一次注册会覆盖先前的条目。

#### 特质示例

```javascript
maplebirch.tool.patch.traits.add({
  title: 'General Traits',
  name: '快速学习者',
  colour: 'blue',
  has: true,
  text: '快速学习者，技能获取速度+20%'
});
```

#### 特质字段

| 字段      | 类型             | 说明                                       |
| :-------- | :--------------- | :----------------------------------------- |
| `title`   | string           | 特质分类标题，必填                         |
| `name`    | string/function  | 特质名称，必填，可为字符串或无参数函数     |
| `replace` | string/RegExp    | 可选，同分类中要覆盖的原特质名称或匹配正则 |
| `colour`  | string/function  | 特质颜色，默认 `""`                        |
| `has`     | boolean/function | 是否拥有该特质，默认 `false`               |
| `text`    | string/function  | 特质描述文本，默认 `""`                    |

> [!IMPORTANT]
> 用 [`framework.traits`](overview.md) 加载 JSON 或 YAML 时，`title`、`name` 必填，`colour` 和 `text` 只能填字符串。`has` 接受布尔值或条件表达式字符串，省略时为 `false`。要替换已有特质或动态生成文字，请在脚本中调用 `traits.add`。配置文件里的 `replace` 不会生效。

#### 分类与覆盖

`replace` 在渲染前匹配名称并保留原特质位置：字符串为精确匹配，正则可同时兼容中英文原版名称。未指定或未匹配到时，仍按 `name` 覆盖同名条目或追加到分类末尾。

若已有特质的名称为函数，仅在该特质拥有（`has` 为真）时读取返回值进行匹配，隐藏特质的名称函数不会提前执行。此字段仅用于脚本注册：

```javascript
maplebirch.tool.patch.traits.add({
  title: 'General Traits',
  replace: /^(?:Rite of Promise:|承诺仪式：)/,
  name: () => '承诺仪式：' + maplebirch.auto('Robin'),
  colour: 'blue',
  has: () => V.myMod?.promised,
  text: '一份得到神殿认可的承诺。'
});
```

内置分类沿用下表中的英文键名，框架会自动翻译为中文：

| 英文分类名          | 中文翻译 |
| :------------------ | :------- |
| `General Traits`    | 一般特质 |
| `Medicinal Traits`  | 医疗特质 |
| `Special Traits`    | 特殊特质 |
| `School Traits`     | 学校特质 |
| `Trauma Traits`     | 创伤特质 |
| `NPC Traits`        | NPC特质  |
| `Hypnosis Traits`   | 催眠特质 |
| `Acceptance Traits` | 接纳特质 |

> [!NOTE]
> 如果使用未在表中定义的分类名，框架会按原分类名创建或匹配分类。

#### 动态特质

```javascript
maplebirch.tool.patch.traits.add({
  title: 'Medicinal Traits',
  name: '毒素抗性',
  colour: () => {
    const level = V.myMod?.poisonResistance ?? 0;
    if (level >= 80) return 'green';
    if (level >= 50) return 'yellow';
    return 'red';
  },
  has: () => (V.myMod?.poisonResistance ?? 0) > 0,
  text: () => `毒抗 ${V.myMod?.poisonResistance ?? 0}%`
});
```

#### 特质数据配置

除了脚本 API，也可在 `boot.json` 的 `params.framework` 中通过数组批量注册 `traits`：

```json
{
  "params": {
    "framework": [
      {
        "traits": [
          {
            "title": "General Traits",
            "name": "强壮",
            "colour": "brown",
            "has": "V.myMod?.strength > 70",
            "text": "力量过人，物理攻击+15%"
          },
          {
            "title": "School Traits",
            "name": "优等生",
            "colour": "yellow",
            "has": "V.myMod?.grades >= 90",
            "text": "优等生，学校声誉+20"
          }
        ]
      }
    ]
  }
}
```

在 `boot.json` 中，`has` 支持布尔值或 JavaScript 条件表达式，`name`、`colour`、`text` 为普通字符串（需要动态名称、颜色或描述时请使用脚本注册）。

> [!CAUTION]
> `boot.json` 中的字符串 `has` 表达式会在游戏上下文中求值（可访问 `V`、`Time`、`Weather` 等全局对象），请仅填写可信代码。

也可以引用 `.json`、`.yaml` 或 `.yml` 文件：

```json
{
  "params": {
    "framework": {
      "traits": "data/traits.yaml"
    }
  }
}
```

### 成就

模组可以通过启动脚本或 `boot.json` 添加成就。框架在 StoryInit 将定义加入原版 `setup.feats`。

> [!IMPORTANT]
> 注册成就仅将元数据写入 `setup.feats`，**不会**自动触发解锁。模组仍需在剧情达到对应条件时调用原版 `<<earnFeat "id">>` 宏来授予成就。

#### 脚本登记

在 StoryInit 前调用 `maplebirch.tool.patch.feats.add(id, config)`。配置有效且未重复时返回 `true`，否则返回 `false`。

```javascript
const { feats } = maplebirch.tool.patch;

feats.add('MyMod First Delivery', {
  title: ['First Delivery', '首次交付'],
  description: ['Complete your first delivery.', '完成首次交付。'],
  difficulty: 1,
  series: 'myMod:deliveries'
});
```

使用稳定的成就 ID。相同 ID 以首次登记的有效定义为准，原版已有定义优先。

#### 成就数据配置

也可以在 `boot.json` 的 `maplebirchAddon` 配置中，将 `framework` 放入 `params`。

```json
{
  "framework": [
    {
      "feats": "data/feats.json"
    }
  ]
}
```

`data/feats.json` 可以使用以成就 ID 为键的对象，也可以使用每项带 `key` 的数组。以下两项成就属于同一系列。

```json
{
  "MyMod First Delivery": {
    "title": ["First Delivery", "首次交付"],
    "description": ["Complete your first delivery.", "完成首次交付。"],
    "difficulty": 1,
    "series": "myMod:deliveries"
  },
  "MyMod Ten Deliveries": {
    "title": ["Ten Deliveries", "十次交付"],
    "description": ["Complete ten deliveries.", "完成十次交付。"],
    "difficulty": 2,
    "series": "myMod:deliveries"
  }
}
```

配置也支持 YAML、内联数据和文件路径数组。参见 [boot.json 配置](../core/boot.md)。

#### 成就字段

| 字段                | 说明                                      |
| :------------------ | :---------------------------------------- |
| `title`             | 成就标题，必填                            |
| `description`       | 成就说明，必填                            |
| `hint`              | 未获得时显示的线索，可选                  |
| `difficulty`        | 原版难度，必填，整数 1 至 5               |
| `series`            | 系列 ID，省略时独立显示                   |
| `filter`            | 筛选分类数组，默认为 `['All', 'General']` |
| `hidden`            | 为 `true` 时在获得前隐藏，可选            |
| `softLockable`      | 为 `true` 时受原版软模式锁定限制，可选    |
| `pregnancyLockable` | 为 `true` 时受原版怀孕设置锁定限制，可选  |

`title`、`description` 和 `hint` 支持字符串或 `[英文, 中文]`。双语文本随游戏语言切换。

设置 `hint` 后，原版成就页在解锁前显示线索并隐藏标题。

> [!TIP]
> 自定义 `filter` 时，请将 `'All'` 加入数组，否则该成就不会在「显示全部」筛选中列出。

#### 成就系列

同系列成就使用相同的 `series` 和 `filter`，按进度从早到晚添加。在当前筛选下，原版成就页只显示该系列中首个符合显示条件的未获得成就。

#### 授予成就

在剧情达到对应条件时，通过原版宏授予成就。宏的参数使用定义中的 ID。

```twee
<<earnFeat "MyMod First Delivery">>
```

相关文档

- [Patch 注册](overview.md#自定义数据接口)
- [成就加成](#成就加成)

### 成就加成

`maplebirch.tool.patch.featBoosts.add(key, config)` 向开局的「成就加成」菜单添加一项加成。解锁条件、购买等级和退款沿用原版规则。

> [!IMPORTANT]
> 购买、退款和菜单展示本身**不会**授予任何玩法效果。`effect` 只在拥有成就点的新周目开局时通过原版 `applyFeatBoosts` 流程执行，当前角色不会在购买时提前获得效果。

#### 登记成就加成

请在启动时注册，早于原版的 `setupFeatBoosts` 初始化。使用模组前缀区分加成标识。

配置有效时返回 `true`，无效配置返回 `false`。

```javascript
maplebirch.tool.patch.featBoosts.add('myMod:boost', {
  name: '示例加成',
  required: ['Thief'],
  cost: 60,
  max: 1,
  missing: '获得所需成就后解锁此加成。',
  text: '新周目开始时获得示例特质。',
  upgrade: '在新周目开始时解锁此特质。',
  effect: '<<myModFeatBoost>>'
});
```

`effect` 是 Twee 源码，可调用模组已有的 widget。示例中的 `myModFeatBoost` 需由模组定义并载入。

| 字段            | 说明                                                                |
| :-------------- | :------------------------------------------------------------------ |
| `name`          | 菜单中的加成名称，必填                                              |
| `required`      | 成就标识数组，拥有其中任意一项即可解锁，默认无前置                  |
| `cost`          | 每级所需 V 币，必填，非负安全整数                                   |
| `max`           | 解锁后的购买上限，非负安全整数                                      |
| `maxMultiplier` | 每项已获得的前置成就提供的购买次数，正安全整数，指定 `max` 时不使用 |
| `exclusive`     | 与此加成互斥的另一项加成标识                                        |
| `missing`       | 尚未解锁时的提示                                                    |
| `text`          | 加成说明                                                            |
| `upgrade`       | 购买区域的效果说明                                                  |
| `effect`        | 新周目执行的 Twee 源码                                              |

> [!NOTE]
> 未指定 `max` 时，上限为已获得的前置成就数量乘以 `maxMultiplier`（默认 `1`）；无前置时按一项计算。`name`、`missing`、`text`、`upgrade` 在脚本中可为字符串或无参数函数，展示时经 `maplebirch.auto()` 翻译；在 `boot.json` 中请使用普通字符串。

#### 加成效果 widget

**widgets.twee** — 加入 `tweeFileList`；宏名与上方 `effect` 保持一致。

```twee
:: My Mod Feat Boost [widget]
<<widget "myModFeatBoost">>
  /* 新周目可能尚无自己的变量对象，只创建缺失项。 */
  <<if !$myMod>><<set $myMod to {}>><</if>>
  <<set $myMod.featBoostApplied to true>>
<</widget>>
```

**framework.js**

```javascript
maplebirch.tool.patch.traits.add({
  title: 'General Traits',
  name: '先行者',
  colour: 'gold',
  // 购买菜单不改此标记；只有新周目 effect 执行后显示。
  has: () => V.myMod?.featBoostApplied === true,
  text: '你带着成就加成开始了这一段旅程。'
});
```

#### 加成数据配置

也可在 `boot.json` 的 `framework` 中单独配置：

```json
{
  "framework": [
    {
      "featBoosts": "data/feat-boosts.json"
    }
  ]
}
```

`data/feat-boosts.json` 使用以加成标识为键的对象，或每项带 `key` 的数组：

```json
{
  "myMod:boost": {
    "name": "示例加成",
    "required": ["Thief"],
    "cost": 60,
    "max": 1,
    "effect": "<<myModFeatBoost>>"
  }
}
```

配置也支持 YAML、内联数据和文件路径数组，详见 [boot.json 配置](../core/boot.md)。

#### 应用加成

框架包装原版的两个宏：

- `setupFeatBoosts`：原版初始化后补充模组加成。普通重开保留购买，原版导入与重置流程重新计算上限并清空购买。
- `applyFeatBoosts`：在原版清理加成数据前执行已购买的 `effect`。

## 配置与 API 速查

| 字段         | 类型            | 必填 | 默认值 | 说明/示例        |
| ------------ | --------------- | ---- | ------ | ---------------- |
| `traits`     | 数组            | 否   | —      | `traits.add`     |
| `feats`      | 键值对象 / 数组 | 否   | —      | `feats.add`      |
| `featBoosts` | 键值对象 / 数组 | 否   | —      | `featBoosts.add` |

## 常见问题与排错

- 特质没有效果？特质表只负责显示。
- 加成没应用到旧档？成就加成面向开新档。
- JSON 里要用回调？改用脚本。
