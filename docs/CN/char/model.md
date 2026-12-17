# 玩家画布与外观资源

[指南目录](../README.md) · [English](../../EN/char/model.md)

给玩家主画布添加图层、脸型、色板与装备部位。要修改 NPC 显示，见 [NPC 立绘与外观](../npc/appearance.md)。

## 快速示例

**framework.js（把 `img/myMod/glow.png` 放进 ZIP）**

```javascript
maplebirch.char.use({
  my_mod_glow: {
    srcfn: () => 'img/myMod/glow.png',
    showfn: () => true,
    zfn: () => maplebirch.char.ZIndices.hair
  }
});
```

## 常用配置与场景

### 主画布图层

```mermaid
flowchart LR
  A["before 钩子"] --> B["原版 preprocess"]
  B --> C["pre 钩子"]
  C --> D["图层渲染 (showfn / srcfn)"]
  D --> E["原版 postprocess"]
  E --> F["post 钩子"]
```

#### 注册接口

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

#### 添加图层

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

##### 图层字段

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

### 渲染回调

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

#### 遮罩

`maplebirch.char.mask()` 用于生成头发渐变遮罩（返回缓存的 PNG Data URL），支持位置和旋转：

```javascript
const mask = maplebirch.char.mask(0, 15);
```

完整签名：`maplebirch.char.mask(x = 0, rotation = 0, swap = false, width = 256, height = 256)`。通常只有在自定义头发、渐变或遮罩图层时才需要直接使用。

#### 图层示例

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

#### 图层配置说明

- 图层名称建议带模组名前缀，避免与原版或其它模组冲突。
- 面部样式图片路径大小写应保持一致。
- 如果只是添加转化内容，优先参考 [转化管理](transformation.md#转化规则)。

### 共用色板

给玩家和 NPC 做外观选项时，用 `maplebirch.char.colours('hair')` 取发色。瞳色用 `eyes`，妆容用 `lipstick`、`eyeshadow`、`mascara` 或 `blusher`。

每项用 `name` 显示名称、`css` 设置颜色，保存时只写 `key`。编辑已有发色或瞳色时，把当前值作为第二个参数传入，保留模组自定义色。

### 脸型与仪态资源

PC 和使用玩家模型的 NPC 共用 `img/face/`。脸型 `facestyle` 决定头部底图、嘴型、耳朵等共用图片，仪态 `facevariant` 决定眼睛、眉毛和眼妆。

画师立绘的 `head`、`face` 另有[分层配置](../npc/appearance.md#画师分层模型)。

| 想做的事               | 准备什么                                         | 从哪里加载                                |
| ---------------------- | ------------------------------------------------ | ----------------------------------------- |
| 随模组发布             | 把 PNG 加入模组的图片清单，保留 `img/face/` 目录 | 启用模组后在游戏里选择                    |
| 给自己的游戏加选项     | ZIP，根目录放 `img/`                             | 框架设置 → 导入。在同一浏览器重启后仍可选 |
| 只切换 PC 的脸型和仪态 | 仅含 `player` 的 JSON                            | 框架设置 → 导入。先安装对应图片           |

#### 脸型目录

模组作者可以直接沿用 `img/face/` 目录。假设你画了一套名叫 `Birch` 的脸型，有默认眼睛和 `Soft` 两种仪态。

把这三张图放进模组，路径与游戏一致。

```text
img/face/birch/base-head.png
img/face/birch/default/eyes.png
img/face/birch/soft/eyes.png
```

已有图片加载配置时，把这三条路径加入同一份清单。下面是用 BeautySelectorAddon 发布时可以合入 `boot.json` 的字段。

保留模组已有的文件和插件条目。

```json
{
  "additionBinaryFile": [
    "img/face/birch/base-head.png",
    "img/face/birch/default/eyes.png",
    "img/face/birch/soft/eyes.png"
  ],
  "addonPlugin": [
    {
      "modName": "BeautySelectorAddon",
      "addonName": "BeautySelectorAddon",
      "modVersion": "^2.0.0",
      "params": {
        "type": "MyModFaces",
        "imgFileList": [
          "img/face/birch/base-head.png",
          "img/face/birch/default/eyes.png",
          "img/face/birch/soft/eyes.png"
        ]
      }
    }
  ]
}
```

启用图片加载器、框架和你的模组后，在开局外观或「已命名NPC设置」中选 `Birch` → `Soft`。玩家无需再次导入 ZIP。

眼白、睫毛等没单独画的部位，会先沿用这套脸型的默认图，再借用原版图片。

> [!TIP]
> 能选到名字却看不到图时，先检查模组包里有没有 PNG，再核对图片加载器的路径清单和大小写。

#### 添加仪态

把自己绘制的眼睛命名为 `eyes.png`。压缩时直接选中 `img` 文件夹，保持 ZIP 根目录如下。

```text
img/face/default/quiet/eyes.png
```

导入后，在原版开局外观或镜子里选择传统脸型的 `Quiet`，也可在「已命名NPC设置」里给单个人选择。这个例子保留原版头部，其他眼部图层沿用默认仪态。

只导入 PNG 包不会自动改动当前人物。

#### 关联脸型与仪态

```text
img/face/willow/base-head.png
img/face/willow/ears.png
img/face/willow/mouth-smile.png
img/face/willow/default/eyes.png
img/face/willow/quiet/eyes.png
img/face/willow/quiet/iris.png
img/face/willow/quiet/brow-top.png
img/face/willow/quiet/makeup/eyeshadow.png
appearance.json
```

文件夹名 `willow` 和 `quiet` 就是写入配置的值。请使用自己的标识，避免与已安装素材包重名。

若要导入后让 PC 立即选中这套组合，在 ZIP 根目录放这个 `appearance.json`。图片已经安装时也能单独导入这个 JSON。

```json
{
  "player": {
    "facestyle": "willow",
    "facevariant": "quiet"
  }
}
```

> [!IMPORTANT]
> 外观 ZIP 只读取根目录的 `appearance.json` 和 `img/face/` 下的 PNG。原版 `default` 脸型的六种内置仪态保留给原版。新增仪态用自己的目录名，替换已导入的自定义图片可沿用原路径。不要打包服装、脚本或其他模组的资源。单次导入读取的文件解压后合计上限 32 MiB，单张图片最多 16,777,216 像素。

| 图片位置                    | 例子                                                                              | 作用                               |
| --------------------------- | --------------------------------------------------------------------------------- | ---------------------------------- |
| 脸型根目录                  | `base-head.png`、`ears.png`、`freckles.png`                                       | 头部底图、耳朵、雀斑               |
| 同一目录                    | `mouth-smile.png`、`lipstick-smile.png`、`tears-1.png`                            | 嘴型、相应的口红和泪水             |
| `blush/`、`blush-freckles/` | `blush-2.png`、`freckles-blush-2.png`                                             | 脸红以及有雀斑时的组合图           |
| 仪态目录                    | `eyes.png`、`sclera.png`、`iris.png`、`eyelids.png`、`lashes.png`、`brow-top.png` | 眼睛、眼白、虹膜、眼皮、睫毛和眉毛 |
| 仪态的 `makeup/`            | `mascara.png`、`eyeshadow.png`                                                    | 睫毛膏和眼影                       |

上表是常用文件名。模板请对照同版本原版的 `img/face/default/`，保留尺寸、透明背景和动画帧排列。

`blush`、`blush-freckles` 是共用图层目录，`img/face/masks/` 是遮罩目录，均不会作为新仪态列出。

#### 选项与图片排查

| 遇到的问题                             | 怎么检查                                                                                                                |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| 导入后找不到 `Quiet`                   | 先选「传统」脸型，再打开仪态列表。检查 ZIP 第一层是否直接就是 `img/`，不要多套一层压缩包同名目录。                      |
| 想给传统脸型加仪态，导入后却没多出选项 | 避开原版占用的名字 `default`、`catty`、`aloof`、`sweet`、`foxy`、`gloomy`。例如把新眼睛放进 `img/face/default/quiet/`。 |
| 眼睛变了，头部没变                     | 只加仪态会保留原来的头部。要改变头部轮廓，给新脸型加上 `base-head.png`。                                                |
| 换了浏览器，存档里的脸型不见了         | 去原浏览器选好要带走的外观并点「导出」。在新浏览器导入下载的 ZIP。模组自带的图片需要重新安装对应模组。                  |

写 JSON 时需要填目录名。可在控制台查已安装的脸型和当前脸型可用的仪态。

```javascript
console.table(setup.faceStyleOptions);
console.table(setup.faceVariantOptions[V.facestyle]);
```

### 衣物与装备部位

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

启动脚本也可调用 `maplebirch.char.clothes.set(id, config)`。部件使用衣物定义里的英文名。

要把原版衣物加入套装指定的商店，可写成 `{ slot: neck, name: ivory necklace }`。新增衣物在自己的服装文件中填写 `shop`。

可选的 `module` 将套装限定到已启用的模块。

原版商店按 `requirements` 判断解锁。读档只补缺件，默认等级为 0。

`unlockOnRestore: true` 表示满足条件时以等级 3 补入。`restoreWhen` 可限定补项时机。

启动脚本中的条件可以是函数，配置文件使用布尔表达式。

#### 装备部位

`slots` 可以是 YAML、JSON 路径或按部位 ID 编写的对象。启动脚本也可调用 `maplebirch.char.clothes.slot(id, config)`。

同一 ID 按首次登记生效。请在启动脚本或模块的 `preInit()` 中登记。

框架在首次触发 `:passagestart` 时读取服装目录。此时 `ModdedClothesAddon` 已加载模组衣物。请在进入游戏后使用新增部位，标题页 `Start` 会跳过该事件。

```yaml
handheld_left:
  module: Equipment
  from: handheld
  omit: [holdPosition]
head:
  layers: { torso: true }
```

副手复制加载完成的手持物目录，沿用每件物品的索引和分组。`omit` 只对副本生效，例中副手不决定抬臂姿势。

第二项把已有的头部加入 `torso` 分组。

指定 `false` 可以移出分组，其余分组保留原状。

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

## 配置与 API 速查

`files` 从 `additionFile` 中扫描匹配目录；路径相对 ZIP。画布图层使用 JS，服装 `sets` 与 `slots` 可静态提供或脚本逐条登记。

| 字段           | 类型                           | 必填         | 默认值 | 说明/示例                                         |
| -------------- | ------------------------------ | ------------ | ------ | ------------------------------------------------- |
| `layers`       | `CanvasLayerMap`               | 是（见说明） | `—`    | 图层重载必填。                                    |
| `target`       | `string / string[] / function` | 否           | `main` | 仅影响指定画布。                                  |
| `pet`          | `boolean`                      | 否           | `—`    | 图层调用的第三参可选字段。                        |
| `sets / slots` | `path / object`                | 否           | `—`    | 静态配置等价于 char.clothes.set / slot 逐项注册。 |

## 常见问题与排错

- **图层未显示？** 检查目标画布和资源路径。
- **多个画布？** target 传数组或匹配函数。
- **新增装备没目录？** 补对应部位目录数据及索引 0 的裸装项。
