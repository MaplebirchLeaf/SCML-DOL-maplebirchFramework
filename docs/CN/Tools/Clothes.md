# 服装

在 `maplebirchAddon` 的 `params.framework.clothes` 填写所需字段。普通衣物和衣物修改由 ModdedClothesAddon 加载，特殊套装由框架登记到原版商店目录。

```json
{
  "files": "clothes",
  "patch": ["data/shop-changes.json5"],
  "sets": "data/outfits.yaml",
  "slots": "data/slots.yaml"
}
```

- `files` 指向服装目录。将相同部位的衣物放进同一个 JSON 或 JSON5 数组，例如 `clothes/head.json`。加载器按模组顺序分配索引。
- `patch` 沿用 ModdedClothesAddon 的文件格式与顺序。按部位和原名找到衣物后，提供的字段覆盖原值，`null` 删除字段。
- 使用上述任一项时，在 `dependenceInfo` 声明 ModdedClothesAddon，并将文件打入模组包。图片沿用 ImageLoader 的配置。
- `sets` 可引用 JSON 或 YAML，也可直接填写以套装 ID 为键的对象。只登记已有衣物的套装时可以单独使用此项。

```yaml
forest_outfit:
  pieces: [forest tunic, forest skirt]
  text: [forest outfit, 森林套装]
  hint: [become Gwylan's lover, 与格威岚成为恋人]
  icon: clothes/forest-tunic.png
  shop: [forest]
  requirements: "isLoveInterest('Gwylan')"
```

启动脚本也可调用 `maplebirch.tool.patch.clothes.set(id, config)`。部件使用衣物定义里的英文名。要把原版衣物加入套装指定的商店，可写成 `{ slot: neck, name: ivory necklace }`。新增衣物在自己的服装文件中填写 `shop`。可选的 `module` 将套装限定到已启用的模块。

原版商店按 `requirements` 判断解锁。读档只补缺件，默认等级为 0。`unlockOnRestore: true` 表示满足条件时以等级 3 补入。`restoreWhen` 可限定补项时机。启动脚本中的条件可以是函数，配置文件使用布尔表达式。

## 装备部位

`slots` 可以是 YAML、JSON 路径或按部位 ID 编写的对象。启动脚本也可调用 `maplebirch.tool.patch.clothes.slot(id, config)`。同一 ID 按首次登记生效。

```yaml
handheld_left:
  module: Equipment
  from: handheld
  omit: [holdPosition]
head:
  layers: { torso: true }
```

副手复制加载完成的手持物目录，沿用每件物品的索引和分组。`omit` 只对副本生效，例中副手不决定抬臂姿势。第二项把已有的头部加入 `torso` 分组。指定 `false` 可以移出分组，其余分组保留原状。

独立部位可通过 `files` 提供同名目录项，例如 `clothes/satchel.json`，首件须为该部位的 `naked` 空衣物，并在 `slots` 中填写 `satchel: {}`。它默认加入 `clothingLayer.all`。框架为新部位补齐穿戴、衣柜、暂存和试穿数据。衣柜按原版流程读取选中的物品，操作后清空选择。脚本可从 `patch.clothes.slots` 读取已启用的新增部位。衣柜界面、双手互斥等玩法由使用方定义，立绘图层沿用 `char`。
