# 玩家画布与外观资源

[指南目录](../README.md) · [English](../../EN/char/model.md)

给玩家主画布添加图层、脸型和色板。另见[玩家服装与装备部位](clothes.md)和 [NPC 立绘与外观](../npc/appearance.md)。

[主画布图层](#主画布图层) · [渲染回调](#渲染回调) · [共用色板](#共用色板) · [玩家桌宠](#玩家桌宠) · [脸型与仪态资源](#脸型与仪态资源) · [衣物与装备部位](#衣物与装备部位)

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

## 主画布与外观资源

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
      showfn: () => true,
      zfn: () => maplebirch.char.ZIndices.hair,
      alphafn: () => (V.myMod?.dim ? 0.4 : 1),
      dx: 4,
      dy: -2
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

最少指定 `show`、`src` 和数值层级 `z`。固定值直接写字段，动态值在字段名后加 `fn`，例如 `alpha: 0.5` 或 `alphafn: options => options.myMod?.dim ? 0.4 : 1`。`options` 是本次渲染参数。

| 字段                                         | 默认值或用法                                                                                          |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `show` / `src` / `z`                         | 默认隐藏。图片路径为空也会隐藏。层级越高越靠前，可从 `maplebirch.char.ZIndices` 取值                  |
| `alpha` / `maskAlpha`                        | 图层和遮罩的不透明度。`alpha` 默认 `1`，半透明用 `0.5`                                                |
| `masksrc` / `maskBlendMode`                  | 遮罩图路径和遮罩混合方式。默认 `destination-in`，保留遮罩覆盖的部分                                   |
| `dx` / `dy` / `width` / `height`             | 像素偏移与尺寸。正向右、向下。固定偏移用 `dx` 和 `dy`，动画的 `frameDx` 和 `frameDy` 在每次编译时归零 |
| `brightness` / `contrast` / `desaturate`     | 亮度、对比度、去色，默认依次为 `0`、`1`、`false`                                                      |
| `blend` / `blendMode` / `compositeOperation` | 着色值、混合模式和画布合成方式。前两项默认空字符串                                                    |
| `filters`                                    | 滤镜数组。填滤镜对象或 `options.filters` 中已存在的键                                                 |
| `animation` / `scale` / `worn`               | 已登记的动画、缩放、穿戴数据。未指定缩放时沿用模型设置。普通静态贴图可以省略这三项                    |

> [!IMPORTANT]
> `showfn` 等回调可能被重复求值，只读取状态。图层隐藏时，原版通常跳过后续求值。不要在 `srcfn` 里修改存档。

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
    zfn: () => maplebirch.char.ZIndices.hair + 1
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

进入新游戏后，可在控制台分别检查自然瞳色、实际可选发色和脸部资源路径。`naturalColours` 只接受 `hair` 或 `eyes`，返回原版标记为自然色的键。

```javascript
const { char } = maplebirch;
console.log(char.naturalColours('eyes'));
console.table(char.colours('hair', C.npc.Robin.hairColour));
console.log(char.canvas.face.parts('default', 'default'));
```

### 玩家桌宠

在已显示正文和玩家立绘的页面试用。`render` 接受元素或 CSS 选择器。以下示例临时把玩家模型放进正文，与设置页共用同一个桌宠，切换段落后移除。

```javascript
const box = document.createElement('div');
document.getElementById('passage-content').append(box);
const pet = maplebirch.char.pet;
pet.render(box, { floating: false, scale: 0.75, mask: 25, rotation: 0 });
maplebirch.once(':passageinit', () => pet.unmount());
```

| 选项                  | 初始值           | 用途                                               |
| --------------------- | ---------------- | -------------------------------------------------- |
| `floating` / `locked` | `true` / `false` | 浮动显示、锁定拖动。嵌入页面时用 `floating: false` |
| `scale`               | `1`              | 对 256 像素的画布缩放，范围 0.5～1                 |
| `mask` / `rotation`   | `25` / `0`       | 遮罩位置 −128～128，角度 −90°～90°                 |
| `animated`            | `false`          | 是否播放动画。跟随游戏设置时读取侧栏动画开关       |

后续 `render` 或 `configure` 只更新传入的选项，容器或模型未就绪时 `render` 返回 `false`。`pet.sync()` 按玩家设置恢复显示，关闭状态下移除桌宠。

### 脸型与仪态资源

PC 和使用玩家模型的 NPC 共用 `img/face/`。脸型 `facestyle` 决定头部底图和耳朵，仪态 `facevariant` 决定眼睛、眉毛和眼妆。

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

启用图片加载器、框架和你的模组后，在开局外观或「具名NPC设置」中选 `Birch` → `Soft`。玩家无需再次导入 ZIP。

眼白、睫毛等没单独画的部位，会先沿用这套脸型的默认图，再借用原版图片。

> [!TIP]
> 能选到名字却看不到图时，先检查模组包里有没有 PNG，再核对图片加载器的路径清单和大小写。

#### 添加仪态

把自己绘制的眼睛命名为 `eyes.png`。压缩时直接选中 `img` 文件夹，保持 ZIP 根目录如下。

```text
img/face/default/quiet/eyes.png
```

导入后，在原版开局外观或镜子里选择传统脸型的 `Quiet`，也可在「具名NPC设置」里给单个人选择。这个例子保留原版头部，其他眼部图层沿用默认仪态。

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
> 外观 ZIP 支持根目录的 `appearance.json`、`img/face/` 下的 PNG 和 [`img/ui/nnpc/` 下的静态立绘](../npc/appearance.md#静态立绘)。原版 `default` 脸型的六种内置仪态保留给原版。新增仪态用自己的目录名，替换已导入的自定义图片可沿用原路径。不要打包服装、脚本或其他模组的资源。单个文件上限 32 MiB，单张图片最多 16,777,216 像素。框架导出的 ZIP 可以超过 32 MiB。如自行打包大量图片，请将压缩方式设为「存储」。使用压缩的条目解压后合计不得超过 32 MiB。

| 图片位置                    | 例子                                                                              | 作用                               |
| --------------------------- | --------------------------------------------------------------------------------- | ---------------------------------- |
| 脸型根目录                  | `base-head.png`、`ears.png`、`freckles.png`                                       | 头部底图、耳朵、雀斑               |
| 同一目录                    | `mouth-smile.png`、`lipstick-smile.png`、`tears-1.png`                            | 嘴型、相应的口红和泪水             |
| `blush/`、`blush-freckles/` | `blush-2.png`、`freckles-blush-2.png`                                             | 脸红以及有雀斑时的组合图           |
| 仪态目录                    | `eyes.png`、`sclera.png`、`iris.png`、`eyelids.png`、`lashes.png`、`brow-top.png` | 眼睛、眼白、虹膜、眼皮、睫毛和眉毛 |
| 仪态的 `makeup/`            | `mascara.png`、`eyeshadow.png`                                                    | 睫毛膏和眼影                       |

上表是常用文件名。模板请对照同版本原版的 `img/face/default/`，保留尺寸、透明背景和动画帧排列。

> [!NOTE]
> DoLX 0.22.7 把嘴型、口红、泪水和脸红放在仪态目录。以 `Willow` 的 `Quiet` 为例，原版读取 `img/face/willow/mouth-smile.png`，DoLX 读取 `img/face/willow/quiet/mouth-smile.png`。同一个包兼顾两者时，请保留两种路径。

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

[添加衣物、配置商店套装和新增装备部位](clothes.md)。

## 配置与 API 速查

| 字段     | 类型                           | 必填         | 默认值 | 说明/示例                  |
| -------- | ------------------------------ | ------------ | ------ | -------------------------- |
| `layers` | `CanvasLayerMap`               | 是（见说明） | `—`    | 图层重载必填。             |
| `target` | `string / string[] / function` | 否           | `main` | 仅影响指定画布。           |
| `pet`    | `boolean`                      | 否           | `—`    | 图层调用的第三参可选字段。 |

## 常见问题与排错

- **图层未显示？** 检查目标画布和资源路径。
- **多个画布？** target 传数组或匹配函数。
