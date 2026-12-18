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

启动脚本也可调用 `maplebirch.char.clothes.set(id, config)`。部件使用衣物定义里的英文名。

要把原版衣物加入套装指定的商店，可写成 `{ slot: neck, name: ivory necklace }`。新增衣物在自己的服装文件中填写 `shop`。

可选的 `module` 将套装限定到已启用的模块。

原版商店按 `requirements` 判断解锁。读档只补缺件，默认等级为 0。

`unlockOnRestore: true` 表示满足条件时以等级 3 补入。`restoreWhen` 可限定补项时机。

启动脚本中的条件可以是函数，配置文件使用布尔表达式。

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
