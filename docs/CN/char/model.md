# 主画布

[指南目录](../README.md) · [English](../../EN/char/model.md)

在卧室打开衣柜，换一件上衣。要跟着换装刷新的图层，用 `maplebirch.char.use` 接到主画布。检查穿上和脱下两次绘制，特别注意头发、衣领和外套的遮挡顺序。

> [!TIP]
> 先用一张始终显示的图验证路径。确认位置和层级之后，再接上角色条件。

[画一个新图层](#画一个新图层) · [加入脸型资源](#加入脸型资源) · [添加衣物与装备部位](#添加衣物与装备部位)

## 画一个新图层

### 用来做什么

角色图层用于扩展玩家侧边栏模型。你可以添加新的图层、调整图层显示条件、注册渲染前后的处理函数，也可以为面部样式提供新的图片资源。

常见用途：

- 添加自定义耳朵、眼睛、尾巴、装饰物等图层。
- 根据变量控制图层显示。
- 为角色面部样式增加新的风格或变体。
- 在渲染前准备数据，或在渲染后追加效果。

```mermaid
flowchart LR
  A["before 钩子"] --> B["原版 preprocess"]
  B --> C["pre 钩子"]
  C --> D["图层渲染 (showfn / srcfn)"]
  D --> E["原版 postprocess"]
  E --> F["post 钩子"]
```

---

### 使用入口

```javascript
maplebirch.char.use(layerMap);
maplebirch.char.use(layerMap, target);
maplebirch.char.use(layerMap, target, { pet: true });
maplebirch.char.use('before', handler);
maplebirch.char.use('pre', handler);
maplebirch.char.use('post', handler);
maplebirch.char.use('pre', handler, target);
maplebirch.char.use('post', handler, target);
```

`use()` 支持链式调用：

```javascript
maplebirch.char.use(layers).use('pre', preHandler);
```

默认情况下，`use()` 只作用于原版 `main` 模型。需要修改其它画布模型时，传入 `target`。

`target` 支持三种写法：

| 写法                                | 说明                        |
| :---------------------------------- | :-------------------------- |
| `'main'`                            | 指定单个模型                |
| `['main', 'clothes']`               | 指定多个模型                |
| `(name, modelOrOptions) => boolean` | 按模型名和模型/选项动态判断 |

常见模型名来自原版 `Renderer.CanvasModels`，例如 `main`、`lighting`、`combatMainPc` 等。

> [!TIP]
> 不传 `target` 时默认只修改 `main`，避免意外影响其它画布模型。如果要修改多个模型，优先使用数组；只有需要规则匹配时再使用函数。

---

### 添加图层

最小写法：

```javascript
maplebirch.char.use({
  my_mod_glow: {
    srcfn: () => 'img/myMod/glow.png',
    showfn: options => V.myMod?.glow === true,
    zfn: () => maplebirch.char.ZIndices.hair
  }
});
```

指定模型：

```javascript
maplebirch.char.use(
  {
    my_mod_overlay: {
      srcfn: () => 'img/myMod/overlay.png',
      showfn: () => true
    }
  },
  'main'
);
```

匹配多个模型：

```javascript
maplebirch.char.use(layers, ['main', 'lighting']);
```

动态匹配：

```javascript
maplebirch.char.use(layers, name => name.startsWith('main'));
```

#### 图层字段

| 字段                 | 说明             |
| :------------------- | :--------------- |
| `srcfn(options)`     | 返回图层图片路径 |
| `masksrcfn(options)` | 返回遮罩图片路径 |
| `showfn(options)`    | 返回是否显示     |
| `zfn(options)`       | 返回图层层级     |
| `filtersfn(options)` | 返回滤镜列表     |
| `animation`          | 动画标识         |

`options` 是原版模型渲染传入的参数，里面会包含角色状态、外观选项和框架扩展字段。

> [!IMPORTANT]
> `showfn` 和 `srcfn` 会在每次渲染时求值，只应读取状态，不要在里面修改 `V` 中的游戏变量。当 `showfn` 返回假值时，框架会自动将对应图层的 `srcfn` 拦截为空字符串。

---

### 渲染处理函数

#### before

`before` 在原版 `preprocess` 之前执行，适合在原版处理前修正或补充基础参数。

#### pre

`pre` 在原版 `preprocess` 之后、图层渲染之前执行，适合准备衍生数据或调整 `options`。

```javascript
maplebirch.char.use('pre', options => {
  options.myMod ??= {};
  options.myMod.showAura = V.myMod?.aura === true;
});
```

指定模型：

```javascript
maplebirch.char.use(
  'pre',
  (options, model) => {
    options.myMod ??= {};
    options.myMod.modelName = model?.name;
  },
  ['main', 'lighting']
);
```

#### post

`post` 在原版 `postprocess` 之后执行，适合处理渲染结果。

```javascript
maplebirch.char.use('post', options => {
  if (!options.myMod?.showAura) return;
  // 在这里处理额外效果
});
```

`handler` 的第二个参数是当前 `CanvasModel` 实例。只需要读写渲染选项时可以忽略它。

---

### 面部样式图片

框架会扫描所有已装模组 zip 中的 `img/face/` 目录，把发现的风格和变体加入 `setup.faceStyleOptions` / `setup.faceVariantOptions`，供原版镜子与 NPC 侧边栏的 Face Style / Face Demeanour 选项使用。

推荐目录：

```text
img/face/
  cat/
    default/
      eyes.png
      mouth-happy.png
    sweet/
      eyes.png
```

NPC 侧边栏的脸部图层按 `img/face/<facestyle>/<facevariant>/<图层名>.png`（或 `img/face/<facestyle>/<图层名>.png`）渲染。

面部风格资源和 `base-head.png` 头部底图规则见 [FaceStyle](#加入脸型资源)。

---

### 遮罩辅助

`maplebirch.char.mask()` 用于生成头发渐变遮罩（返回缓存的 PNG Data URL），支持位置和旋转：

```javascript
const mask = maplebirch.char.mask(0, 15);
```

完整签名：`maplebirch.char.mask(x = 0, rotation = 0, swap = false, width = 256, height = 256)`。通常只有在自定义头发、渐变或遮罩图层时才需要直接使用。

---

### 完整示例

```javascript
maplebirch.char.use('pre', options => {
  options.myMod ??= {};
  options.myMod.hasHalo = V.myMod?.halo === true;
});

maplebirch.char.use({
  my_mod_halo: {
    srcfn: () => 'img/myMod/halo.png',
    showfn: options => options.myMod?.hasHalo,
    zfn: () => maplebirch.char.ZIndices.hair,
    animation: 'idle'
  }
});
```

---

### 补充说明

- 图层名称建议带模组名前缀，避免与原版或其它模组冲突。
- 面部样式图片路径大小写应保持一致。
- 如果只是添加转化内容，优先参考 [转化管理](transformation.md#设置部位与成长)。

## 加入脸型资源

`faceStyle` 用于扩展面部图片系统。框架会扫描所有已装模组 zip 中的 `img/face/...` 路径，把发现的风格（facestyle）与变体（facevariant）加入 `setup.faceStyleOptions` / `setup.faceVariantOptions`，供原版镜子和 NPC 侧边栏的 Face Style / Face Demeanour 选项使用。

---

### 目录结构

普通面部图层推荐按风格和变体放置：

```text
img/face/
  my-style/
    default/
      eyes.png
      mouth-smile.png
    sweet/
      eyes.png
```

- `<style>`: 风格（如 `my-style`、`default`）
- `<variant>`: 变体 / 仪态（如 `default`、`sweet`）

模组加载后，框架会遍历所有已装模组，扫描 `img/face/<style>/<variant>/<图>.png` 与 `img/face/<style>/<图>.png` 路径，并在 `:storyready` 和语言切换时建立风格与变体选项。扫描跳过 `img/face/masks/` 和各风格下的 `blush/`、`blush-freckles/` 图层目录。`default` 风格下的内置变体（`aloof` / `catty` / `default` / `foxy` / `gloomy` / `sweet`）不会重复加入变体选项。

NPC 侧边栏的脸部图层按 `img/face/<facestyle>/<facevariant>/<图>.png`（或 `img/face/<facestyle>/<图>.png`）渲染。

> [!NOTE]
> 构建选项标签时，框架会通过 `maplebirch.auto(key)` 查找翻译（`default` 风格与变体分别映射到 `traditional` 与 `gentle`）。如果自定义风格或变体缺少翻译条目，则会直接回退显示目录名。

---

### 头部底图

如果某个面部风格需要替换头部底图，提供：

```text
img/face/<facestyle>/base-head.png
```

当当前 `facestyle` 下存在 `base-head.png` 时优先使用，否则回退到原版：

```text
img/body/base-head.png
```

`options.mannequin` 保持原版逻辑，不会走 faceStyle 头部底图：

```text
img/body/mannequin/base-head.png
```

> [!TIP]
> 渲染前如果当前 `facestyle` 或 `facevariant` 不在已注册选项中，框架会自动回退到 `'default'`，避免因卸载模组导致空脸或报错。

---

### 原版界面兼容

框架给 `setup.faceStyleOptions` 增加了不可枚举的 `length` 属性。原版镜子、作弊菜单、服装测试和开局设置可以直接读取风格数量，选项列表只列出实际风格。仅有一个风格或变体时，原版界面会隐藏相应选择器。

## 添加衣物与装备部位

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

启动脚本也可调用 `maplebirch.char.clothes.set(id, config)`。部件使用衣物定义里的英文名。要把原版衣物加入套装指定的商店，可写成 `{ slot: neck, name: ivory necklace }`。新增衣物在自己的服装文件中填写 `shop`。可选的 `module` 将套装限定到已启用的模块。

原版商店按 `requirements` 判断解锁。读档只补缺件，默认等级为 0。`unlockOnRestore: true` 表示满足条件时以等级 3 补入。`restoreWhen` 可限定补项时机。启动脚本中的条件可以是函数，配置文件使用布尔表达式。

### 装备部位

`slots` 可以是 YAML、JSON 路径或按部位 ID 编写的对象。启动脚本也可调用 `maplebirch.char.clothes.slot(id, config)`。同一 ID 按首次登记生效。请在启动脚本或模块的 `preInit()` 中登记。框架在 `StoryInit` 末尾把部位加入原版列表，让 `Start` 的 `clothinginit` 直接创建穿戴和衣柜数据。

```yaml
handheld_left:
  module: Equipment
  from: handheld
  omit: [holdPosition]
head:
  layers: { torso: true }
```

副手复制加载完成的手持物目录，沿用每件物品的索引和分组。`omit` 只对副本生效，例中副手不决定抬臂姿势。第二项把已有的头部加入 `torso` 分组。指定 `false` 可以移出分组，其余分组保留原状。

独立部位可通过 `files` 提供同名目录项，例如 `clothes/satchel.json`，首件须为该部位的 `naked` 空衣物，并在 `slots` 中填写 `satchel: {}`。它默认加入 `clothingLayer.all`。框架为新部位补齐穿戴、衣柜、暂存和试穿数据。脚本可从 `char.clothes.slots` 读取已启用的新增部位。双手互斥等规则由模组提供，立绘图层沿用 `char`。

在 DoL 0.5.14.1 中，新部位会出现在衣柜标签栏和“全部”列表中。标签用部位 ID 查找译文，再将下划线转为空格。商店和衣柜筛选会跳过 `setup.shopDetails` 中没有定义的类型，衣物的 `type` 数组保持原样。

DoL 0.5.14.1 的衣柜直接接收衣物对象。自定义按钮在点击时把当前衣柜里的物品交给 `wardrobeWearItem`，脱下时把部位名交给 `wardrobeTakeOff`。不要再写入 `$wear_部位名`。以下示例假定副手已启用，且玩家正在使用衣柜。

```twine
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

---

[指南目录](../README.md) · [English](../../EN/char/model.md)
