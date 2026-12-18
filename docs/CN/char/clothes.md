# 玩家服装与装备部位

[指南目录](../README.md) · [English](../../EN/char/clothes.md) · [画布图层](model.md) · [NPC 服装](../npc/clothes.md)

## 快速选择

| 要做的事                     | 配置入口                                  |
| ---------------------------- | ----------------------------------------- |
| 添加衣物或修改现有衣物       | [服装目录](#服装目录) · `files` / `patch` |
| 让原版商店按条件解锁一套衣物 | [商店套装](#商店套装) · `sets`            |
| 增加副手或调整部位分组       | [装备部位](#装备部位) · `slots`           |
| 给场景中的 NPC 换装          | [NPC 服装与衣柜](../npc/clothes.md)       |

## 服装目录

在 `maplebirchAddon` 的 `params.framework.clothes` 填写所需字段。普通衣物和衣物修改由 ModdedClothesAddon 加载，特殊套装由框架登记到原版商店目录。

```json
{
  "files": "clothes",
  "patch": ["data/shop-changes.json5"],
  "sets": "data/outfits.yaml",
  "slots": "data/slots.yaml"
}
```

`files` 只扫描 `additionFile` 中列出的路径。目录相对 ZIP 根目录，每个文件都要单独列入。

- `files` 指向服装目录。将相同部位的衣物放进同一个 JSON 或 JSON5 数组，例如 `clothes/head.json`。加载器按模组顺序分配索引。
- `patch` 沿用 ModdedClothesAddon 的文件格式与顺序。按部位和原名找到衣物后，提供的字段覆盖原值，`null` 删除字段。
- 使用上述任一项时，在 `dependenceInfo` 声明 ModdedClothesAddon，并将文件打入模组包。图片沿用 ImageLoader 的配置。

文件名就是部位 ID，以小写英文字母开头，只能含小写字母和下划线。`"files": "clothes"` 会按路径排序读取 `clothes/head.json`、`clothes/over_upper.json5`，跳过 `clothes/Head.json`、`clothes/head2.json` 和 `clothes/sets/head.json`。目录里至少要有一个匹配文件。套装与部位配置单独放在 `data/`。

## 商店套装

`sets` 可引用 JSON 或 YAML，也可直接填写以套装 ID 为键的对象。只登记已有衣物的套装时可以单独使用此项。

下例假设模组已提供 `forest tunic`、`forest skirt` 两件衣物和对应的套装图标。

**`data/outfits.yaml`**

```yaml
forest_outfit:
  pieces: [forest tunic, forest skirt]
  text: [forest outfit, 森林套装]
  hint: [become Gwylan's lover, 与格威岚成为恋人]
  icon: clothes/forest-tunic.png
  shop: [forest]
  requirements: "isLoveInterest('Gwylan')"
```

| 字段              | 必填     | 填写方式                                                                                                  |
| ----------------- | -------- | --------------------------------------------------------------------------------------------------------- |
| `pieces`          | 是       | 非空数组。字符串用衣物英文名，衣物文件中自行声明 `shop`。写成 `{ slot, name }` 时还会把该衣物加入指定商店 |
| `text` / `hint`   | 名称必填 | 套装名称和解锁提示。单个字符串或 `[英文, 中文]`，省略 `hint` 时无提示                                     |
| `icon`            | 是       | 图标路径，相对于 `img/misc/icon/`                                                                         |
| `shop`            | 是       | 非空的商店 ID 数组                                                                                        |
| `requirements`    | 是       | 原版商店解锁条件。始终开放写 `"true"`，保留引号                                                           |
| `restoreWhen`     | 否       | 缺件补录条件。省略时总是检查缺件，条件不满足时跳过本套装                                                  |
| `unlockOnRestore` | 否       | 默认 `false`，缺件以等级 0 补入。设为 `true` 且满足 `requirements` 时按等级 3 补入                        |
| `module`          | 否       | 指定框架模块名后，只有启用该模块才会应用此套装                                                            |

在启动脚本中可用 `maplebirch.char.clothes.set(id, config)`，两个条件都能传无参数函数。配置文件中用 **JS 表达式字符串**。重复登记同一 ID、配置无效或服装初始化后再登记，返回 `false`。

> [!NOTE]
> 原版还用套装的 `shop` 判断哪些套装计入格威岚的好感度和相关对话。加入 `forest` 会改变计算好感度百分比时的套装总数。只想让单件衣物上架时，直接配置衣物本身的 `shop`。

### 将原版衣物加入商店

下例直接使用原版项链和图标。模组自行维护 `V.myMod.relicShop`。为真时，森林商店允许解锁，读档发现缺件也会补入。

```yaml
my_mod_ivory:
  pieces:
    - { slot: neck, name: ivory necklace }
  text: [ivory necklace, 象牙项链]
  icon: clothes/ivory-necklace.png
  shop: [forest]
  requirements: 'V.myMod?.relicShop === true'
  restoreWhen: 'V.myMod?.relicShop === true'
  unlockOnRestore: true
```

补录只处理 `V.specialClothes` 中缺失的记录，保留玩家已有的解锁等级。多个套装同时补同一件时取最高等级。补录不向玩家衣柜发放衣物。

## 装备部位

`slots` 可以是 YAML、JSON 路径或按部位 ID 编写的对象。启动脚本也可调用 `maplebirch.char.clothes.slot(id, config)`。

同一 ID 按首次登记生效。请在启动脚本或模块的 `preInit()` 中登记。

框架在首次触发 `:passagestart` 时读取服装目录。此时 `ModdedClothesAddon` 已加载模组衣物。请在进入游戏后使用新增部位，标题页 `Start` 会跳过该事件。

部位 ID 以小写英文字母开头，只使用小写英文字母和下划线。以下字段均可选。

| 字段     | 用途                                                                              |
| -------- | --------------------------------------------------------------------------------- |
| `from`   | 从已有部位复制衣物和分组。省略时使用该部位自己的目录                              |
| `omit`   | 复制时略去的属性名数组，需与 `from` 一起使用。不能移除 `name`、`index` 等标识字段 |
| `layers` | 按已有分组名设置 `true` 加入或 `false` 移出，其余分组不变                         |
| `module` | 仅在指定模块已启用时应用该条配置，省略时始终应用                                  |

**`data/slots.yaml`**

```yaml
handheld_left:
  from: handheld
  omit: [holdPosition]
head:
  layers: { torso: true }
```

副手复制加载完成的手持物目录，沿用每件物品的索引和分组。`omit` 只对副本生效，例中副手不决定抬臂姿势。

第二项把已有的头部加入 `torso` 分组。

独立部位可通过 `files` 提供同名目录项，例如 `clothes/satchel.json`，首件须为该部位的 `naked` 空衣物，并在 `slots` 中填写 `satchel: {}`。它默认加入 `clothingLayer.all`。

框架为新部位补齐穿戴、衣柜、暂存和试穿数据。脚本可从 `char.clothes.slots` 读取已启用的新增部位。

双手互斥等规则由模组提供，立绘图层沿用 `char`。

新部位会出现在衣柜的独立标签和“全部”列表中。标签用部位 ID 查找译文，再将下划线转为空格。

新建或覆盖套装时，衣柜会记录加入 `clothingLayer.all` 的部位。旧套装缺少副手记录时，装备好副手物品，再覆盖一次套装即可。

要让自定义特性出现在商店和衣柜筛选中，需为它填写 `setup.shopDetails` 中的 `name`。没有名称的特性会保留在衣物的 `type` 数组中。

衣柜直接接收衣物对象。自定义按钮在点击时把当前衣柜里的物品交给 `wardrobeWearItem`，脱下时把部位名交给 `wardrobeTakeOff`。

不要再写入 `$wear_部位名`。以下示例假定副手已启用，且玩家正在使用衣柜。

```twee
<<if selectWardrobe().handheld_left.length>>
  <<link "装备副手第一件物品">>
    <<wardrobeWearItem `selectWardrobe().handheld_left[0]`>>
  <</link>>
<</if>>
<<if $worn.handheld_left.name isnot "naked">>
  <<link "卸下副手物品">>
    <<wardrobeTakeOff "handheld_left">>
  <</link>>
<</if>>
```

## 仅新增副手

将下面的对象作为 [`params`](../core/boot.md) 的值即可。这个例子直接复制手持物目录，无需自备服装文件。进入游戏后打开衣柜，查看新增的副手标签。

```json
{
  "framework": {
    "clothes": {
      "slots": { "handheld_left": { "from": "handheld", "omit": ["holdPosition"] } }
    }
  }
}
```

- **新增装备没目录？** 补对应部位目录数据及索引 0 的裸装项。
