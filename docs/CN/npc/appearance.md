# NPC 立绘与外观

[指南目录](../README.md) · [English](../../EN/npc/appearance.md)

按资源选静态立绘、画师分层或玩家模型。要改变穿着而非绘制模式，见 [NPC 服装](clothes.md)。

[静态立绘](#静态立绘) · [画师分层模型](#画师分层模型) · [人物外观配置](#人物外观配置) · [玩家模型与衣柜](#玩家模型与衣柜) · [双人立绘预览](#双人立绘预览) · [显示问题排查](#显示问题排查) · [NPC 转化](#npc-转化)

## 概览

```mermaid
flowchart TD
  A["现成整图"] --> D["静态立绘"]
  B["需要独立图层"] --> E["画师分层"]
  C["复用原版部件"] --> F["玩家模型"]
```

## 快速示例

**twee/alex-preview.twee**（先为 Alex [配置衣柜](clothes.md)或提供画师图，开启「显示 NPC 立绘」和「使用玩家模型」后进入此段落。）

```twee
:: Alex Portrait Preview
<<npc "Alex">>
<<set C.npc.Alex.blush to 2>>
<<updatesidebarimg>>
<<link [[回到卧室|Bedroom]]>><</link>>
```

## 立绘模式与人物设置

### 显示方式

先让 NPC 在当前场景出场。只登记素材或安排日程，侧栏还看不到人。

玩家模型优先显示在场的具名 NPC，有空位时也能显示普通 NPC。[让具名 NPC 出场](named-npc.md#具名-npc-的登记与出场)。

| 方式         | 资源入口                            | 设置                                      |
| :----------- | :---------------------------------- | :---------------------------------------- |
| 整张静态立绘 | `img/ui/nnpc/<npc>/` 或从游戏内导入 | 取消勾选“使用玩家模型”，为该 NPC 选择图片 |
| 画师分层模型 | `Sidebar.config` 指向的图片配置文件 | 取消勾选“使用玩家模型”，选择该分层配置    |
| PC 模型      | 原版人物素材、NPC 外貌与侧边栏衣柜  | 勾选“使用玩家模型”                        |

「显示 NPC 立绘」控制侧栏，「显示 NPC 桌宠」可以单独开启。两者共用同一份人物外观。

选用玩家模型时，具名 NPC 需要支持人形绘制并匹配到衣柜模板。任一条件不满足时，框架尝试已选的画师图或静态图。没有可用图片时，位置留给下一位 NPC。

「立绘选择」只列出有素材的 NPC，默认使用第一张可用立绘。原版还没确定人物代词时，可以先选编号。

进入游戏后，如果所选编号没有匹配的图片，侧栏会改用第一张匹配的立绘。选「无」可关闭该人物的静态图和画师模型，导出外观时也会保留这个选择。

在原版「具名NPC设置」里调整每个人的外观。先看[外观字段和导入导出](#人物外观配置)，要绘制整套自定义立绘再看[画师分层模型](#画师分层模型)。

具名 NPC 的外观随 `V.NPCName` 保存，脚本通过 `C.npc[name]` 读取。普通 NPC 使用当前场景槽位中的数据。

两人同屏也各用自己的肤色和仪态。原版 `skincolour`（0–100）仍由游戏管理，幽灵沿用原版特殊肤色。

```mermaid
flowchart TD
  A["当前场景中的 NPC"] --> B{"开启侧栏或桌宠？"}
  B -- "否" --> X["不显示"]
  B -- "是" --> C{"已启用且适合玩家模型？"}
  C -- "是" --> M{"普通 NPC 或已匹配衣柜模板？"}
  M -- "是" --> D["使用 NPC 外貌 + 转化 + 侧边栏衣柜绘制"]
  M -- "否" --> E
  C -- "否" --> N{"具名 NPC？"}
  N -- "否" --> X
  N -- "是" --> E{"选择了哪种立绘？"}
  E -- "Sidebar.config" --> F["按画师分层配置绘制"]
  E -- "Sidebar.image" --> G["绘制整张静态立绘"]
  E -- "none" --> X
```

### 静态立绘

#### 图片目录

**给已有 NPC 换图**

1. 在「选项」→「模组设置」→「秋枫白桦框架」点「导出」。即使没有立绘，ZIP 里也会有当前游戏的具名 NPC 目录。
2. 解压后把图片放进对应目录，例如 `img/ui/nnpc/robin/default.png`。给同一个人加第二张图时，换一个文件名。
3. 只选中 `img/` 重新压缩，在同一页点「导入」。这样会添加图片，保留当前外观设置。相同路径的图片会被替换。
4. 勾选「显示 NPC 立绘」，取消勾选「使用玩家模型」。在「立绘选择」旁选取图片。罗宾出场时就能看到效果。

> [!TIP]
> 纯图片 ZIP 直接用框架的「导入」，无需 `boot.json`。图片保存在当前浏览器。换设备前可再次导出。

**随模组发布**

随模组分发的图片由 BeautySelectorAddon（BSA）加载。模组 ZIP 根目录包含 `boot.json` 和 `img/`。

```text
MyMod.mod.zip
├── boot.json
├── framework.js
├── scenes.twee
└── img/ui/nnpc/libraryclerk/
    ├── default.png
    └── happy.png
```

| 打开压缩包后看到           | 处理                                                                                                                    |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `MyMod/boot.json`          | 多包了一层目录，进入 `MyMod/` 后重新压缩                                                                                |
| `boot.json` 与 `img/` 并列 | 检查 `nam`、素材目录和文件名                                                                                            |
| 有图片但没有人物           | 在 [framework.js 登记人物](named-npc.md#具名-npc-的登记与出场)，在 `scenes.twee` 中用 `<<npc "LibraryClerk">>` 安排出场 |

#### 资源声明

把上例的两张图片写进 `boot.json` 顶层的 `additionBinaryFile`。已有清单时，追加路径即可。

```json
{
  "additionBinaryFile": [
    "img/ui/nnpc/libraryclerk/default.png",
    "img/ui/nnpc/libraryclerk/happy.png"
  ]
}
```

下面是 `addonPlugin` 数组内的框架配置项，`image` 中只填人物名。

```json
{
  "modName": "maplebirch",
  "addonName": "maplebirchAddon",
  "modVersion": ">=5.7.0",
  "params": {
    "script": ["framework.js"],
    "npc": {
      "Sidebar": {
        "image": ["LibraryClerk"]
      }
    }
  }
}
```

`tweeFileList` 仍写在 `boot.json` 顶层，由 ModLoader 加载。

框架扫描 `img/ui/nnpc/` 后，把文件名（不含扩展名）加入图形候选列表；`default.png` 与 `happy.png` 是两个可选项，不会根据文件名自动判断心情。

#### 游戏内设置

1. 加载模组并进入值班员在场的场景。
2. 打开「选项」→「模组设置」→「秋枫白桦框架」，勾选「显示 NPC 立绘」。
3. 取消勾选「使用玩家模型」。选中 `LibraryClerk`，在「立绘选择」中选 `default` 或 `happy`。
4. 选择「无」（`none`）可隐藏该人物的立绘。

> [!IMPORTANT]
> 手动选择只列出本场的具名 NPC。普通 NPC 自动补位，两个称呼相同的保安也可以同时出现。临时槽号不会写进设置。

自动选择时，从最后入场的具名 NPC 开始，跳过未选择图片且不能使用玩家模型的人物。「显示第二名 NPC」开启后最多显示两人。

「立绘层级」控制两名 NPC 与玩家的前后顺序。选「前置」时两人都在玩家前面，选「后置」时都在玩家后面。

两名 NPC 重叠时，第一名在前。每个位置都有独立的「水平翻转」。勾选后，该位置上的人物左右镜像，偏移量保持不变。换人后仍按位置应用。

#### 图片路径与查找顺序

支持的图片扩展名为 `png`、`jpg`、`jpeg`、`gif`、`webp`。

```text
img/ui/nnpc/libraryclerk/default.png
img/ui/nnpc/libraryclerk/female/pale/default.png
img/ui/nnpc/libraryclerk/male/dark/default.png
```

`pronoun` 为 `m` 或 `f` 时分别选择 `male` 或 `female`。人物的 `skinShade` 为 `dark` 时使用 `dark`，其余使用 `pale`。

依次查找对应目录中肤色匹配的图片、人物目录下的通用图片和同一性别目录下的其他肤色。代词不明确时只用通用图。

缺图时跳过，避免错用其他性别的立绘。

### 画师分层模型

**一套立绘最多同时显示 9 张图**。`body` 放一张底图，另外 8 个部位各显示 0 或 1 张图。

`head` 和 `face` 是两个独立部位。即使各写了 20 张候选图，同一时刻也只会出现一张头部和一张面部。

框架没有给候选数组设置固定条数上限。

| 字段                    | 可填内容       | 画师常用来画什么           |
| ----------------------- | -------------- | -------------------------- |
| `body`                  | 一条路径       | 不随条件变化的身体底图     |
| `head`                  | 候选数组       | 发型、帽子或整套头饰       |
| `face`                  | 候选数组       | 眼睛、嘴和神情组成的面部图 |
| `neck`                  | 候选数组       | 围巾、项链                 |
| `upper`、`lower`        | 各一个候选数组 | 上衣和下装                 |
| `legs`、`feet`、`hands` | 各一个候选数组 | 袜子、鞋和手套             |

> [!TIP]
> 想要“不同发型 × 不同神情”，把发型放进 `head`、神情放进 `face`。三种发型加四种神情只需七张候选图，就能组合出十二种效果。帽子和头发若都放在 `head` 中只能二选一。要同时显示，可以预先合成一张，也可以用 [主画布图层](../char/model.md) 单独绘制帽子。

#### 分层文件字段

| 字段              | 写法                                                                                                                    |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `name`            | 必填，具名 NPC 的 `nam`。每个对象只对应一个人物                                                                         |
| `key`             | 同一人物的方案名。省略时用 `模组名_文件名`（去扩展名）。同文件有多项时再加从 0 开始的下标。重名时后读到的方案覆盖前一个 |
| `body`            | ZIP 内的底图路径，省略时没有独立底图                                                                                    |
| `head` 等八个部位 | 直接写在对象顶层，每个部位是候选数组。各部位独立选择第一张命中的图片                                                    |
| `img`             | 每个候选必填，使用 ZIP 根目录相对路径                                                                                   |
| `cond`            | 省略时始终命中。可用布尔值、JS 条件字符串或全部必须满足的条件数组                                                       |
| `zIndex`          | 数字或 `'auto'`，默认 `'auto'`。控制选中图片的叠放顺序，不改变候选判断顺序                                              |

#### 切换面部图层

在模组的 `boot.json` 中找到框架的 `addonPlugin` 条目，把配置文件路径写进它的 `params`。这里沿用已添加的 `LibraryClerk`。

```json
{
  "npc": {
    "Sidebar": {
      "config": ["data/npc/libraryclerk.yaml"]
    }
  }
}
```

`data/npc/libraryclerk.yaml` 可以写单个对象，也可以写多套配置的数组。JSON 同样可用。

图片路径以模组 ZIP 根目录为起点，所有透明图层按同一尺寸和坐标绘制。

```yaml
name: LibraryClerk
key: library
body: img/npc/libraryclerk/body.png
head:
  # 两个条件满足任意一个，就画戴帽子的头部。
  - img: img/npc/libraryclerk/hat.png
    cond: 'V.myMod?.onDuty === true || V.myMod?.outside === true'
  - img: img/npc/libraryclerk/hair.png
face:
  # 先判断是否流泪，避免笑脸抢先命中。
  - img: img/npc/libraryclerk/tears.png
    cond: 'C.npc.LibraryClerk.tears > 0'
  - img: img/npc/libraryclerk/smile.png
    cond:
      - "C.npc.LibraryClerk.facevariant === 'sweet'"
      - 'C.npc.LibraryClerk.love >= 30'
  - img: img/npc/libraryclerk/calm.png
```

在框架设置开启「显示 NPC 立绘」，关闭「使用玩家模型」，给值班员选择 `library`。让值班员出现在场景中后再测试。

`onDuty` 和 `outside` 是示例模组自己的开关。

```javascript
// 在安慰成功的剧情分支里清除泪水。下一次绘制会继续判断笑脸的两个条件。
C.npc.LibraryClerk.tears = 0;
$.wiki('<<updatesidebarimg>>');

// 查看实际命中的图片，排查为什么一直显示同一张脸。
const art = maplebirch.npc.Clothes.art;
console.log(art.parts); // 八个可选部位
console.log(art.keys('LibraryClerk'));
console.log(art.get('LibraryClerk', 'library')?.parts.face?.img);
```

> [!IMPORTANT]
> 每个部位从上往下选择第一条成立的 `cond`。省略条件等于始终成立，所以默认图放最后。全部不成立时该部位留空。条件数组要求每一项成立，任选其一用同一表达式里的 `||`。重绘时条件可能重复求值，剧情变量请在剧情中修改。

- `img` 必填。只有一张图的部位也要写数组，`body` 除外。
- `key` 建议固定。同一人物的同名配置以后加载的为准。省略时用模组名和文件名组合，多条时再加从 0 开始的下标。保留 `none` 给「无」选项。
- `zIndex` 省略或填 `auto` 时跟随部位和人物前后顺序。数字是整个画布的绝对层级，写成字符串的数字不会生效。改层级不会让同一部位多显示一张图片。
- 画师模型可以在 `cond` 里读取仪态、脸红或泪水。只有玩家模型才会自动叠加原版妆容和泪水图层。

### 人物外观配置

在「具名NPC设置」（Named NPC Settings）中先选人物。每个人的设置单独保存。

| 简中界面    | English UI     | 示例值                         |
| ----------- | -------------- | ------------------------------ |
| 肤色        | Skin Tone      | `skincolour: 40`               |
| 基础肤色    | Skin Undertone | `skinTone: "r"` 暖色调         |
| 肤色明暗    | Skin Shade     | `skinShade: "medium"` 适中     |
| 脸型        | Face style     | `facestyle: "default"`         |
| 仪态        | Demeanour      | `facevariant: "sweet"`         |
| 瞳色        | Eye Colour     | `eyeColour: "light blue"`      |
| 发色        | Hair Colour    | `hairColour: "copperbrown"`    |
| 面部雀斑    | Face Freckles  | `faceFreckles: true`           |
| 身体雀斑    | Body Freckles  | `bodyFreckles: "upper"` 上半身 |
| 脸红 / 泪水 | Blush / Tears  | `blush: 2` / `tears: 0`        |

- 先选脸型，再选该脸型支持的仪态。金色下划线表示当前脸型。
- 瞳色在仪态下方，发色在发型下方。「随机」会立即选定一种颜色。
- 点色块试妆，点「卸下」清除当前一项。NPC 不消耗玩家的化妆品。

> [!TIP]
> 发布模组时可以[将图片放入 `img/face/` 目录](../char/model.md#脸型目录)。在本机试用时，可通过「导入」加载 ZIP。

#### 剧情中修改外观

| 用途       | 存档字段                                                                  | 可用值                                                                                                                             |
| ---------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| 肤色       | `skincolour`、`skinTone`、`skinShade`                                     | 原版滑块 0–100。中性、暖、金、橄榄、冷依次为 `''`、`r`、`g`、`y`、`b`。肤色明暗用 `light`、`medium`、`dark`、`gyaru`               |
| 脸型与仪态 | `facestyle`、`facevariant`                                                | 从 `setup.faceStyleOptions` 和 `setup.faceVariantOptions[facestyle]` 取值，切换脸型会重选仪态                                      |
| 发色与瞳色 | `hairColour`、`eyeColour`                                                 | 用原版 `setup.colours.hair_map`、`setup.colours.eyes_map` 的色号，例如 `copperbrown`、`light blue`。发色也可填 `mousy`、`chestnut` |
| 雀斑       | `faceFreckles`、`bodyFreckles`                                            | 面部用布尔值。身体用 `none`、`upper`、`full`                                                                                       |
| 妆容       | `lipstick_colour`、`eyeshadow_colour`、`mascara_colour`、`blusher_colour` | 前三项取对应原版色表的键，腮红用 `rosy pink`。空字符串表示卸下                                                                     |
| 脸红与泪水 | `blush`、`tears`                                                          | 分别是 0–5、0–4 的整数，0 隐藏。由人物配置或剧情设置，互相独立                                                                     |
| 头发位置   | `ears_position`、`hair_position`                                          | 按原版用 `front` 或 `back` 表示耳朵、侧发的位置                                                                                    |

```javascript
// 只改变艾利克斯的外观，保留原来的服装和发型。
Object.assign(C.npc.Alex, {
  facestyle: 'default',
  facevariant: 'sweet',
  eyeColour: 'light blue',
  hairColour: 'copperbrown',
  faceFreckles: true,
  bodyFreckles: 'upper',
  lipstick_colour: 'pink',
  blush: 2,
  tears: 0
});
$.wiki('<<updatesidebarimg>>');
```

#### 导入与导出

预设是玩家脸型、共享显示设置与具名 NPC 外观的组合，不是单个人物卡。导入会先确认接收方具备预设引用的人物和外观资源。

在框架设置的「立绘层级」上方点「导出」。导出会记录 PC 的脸型和仪态、共用立绘设置、具名 NPC 的外观及所选立绘。

导出的 ZIP 包含 `appearance.json`、立绘目录、手动导入的静态立绘和当前使用的已导入脸部图片。「导入」也接受单独的 JSON。

> [!NOTE]
> ZIP 里的 `appearance.json` 可以省略。只带图片时会添加可选立绘、脸型或仪态，人物当前的选择保持不变。[查看图片目录和仅修改 PC 的例子](../char/model.md#脸型与仪态资源)。普通场景 NPC、服装、剧情、体液减少间隔和模组自带的图片不会打包。使用画师模型前仍须安装原来的素材包。

```javascript
const appearance = maplebirch.npc.Sidebar.appearance;
const text = appearance.export(); // 只取配置文本，适合脚本暂存。
appearance.import(text); // 校验通过后应用。需要载入 ZIP 时用 await appearance.load(file)。
$.wiki('<<updatesidebarimg>>');
```

### 玩家模型与衣柜

PC 模型读取 NPC 当前外貌、框架转化与侧边栏衣柜。具名 NPC 通过 [衣柜规则](clothes.md) 选择套装。普通 NPC 仍按当前穿着匹配素材。

| `Sidebar` 字段 | 加载什么            |
| :------------- | :------------------ |
| `image`        | 静态图片人物目录    |
| `config`       | 画师图片候选文件    |
| `clothes`      | PC 模型衣柜模板文件 |

普通 NPC 直接使用当前槽位的外观。可以只指定几项，例如在剧情中给 0 号槽的人物换发型，保留原来的发色和瞳色。

```javascript
const npc = V.NPCList[0];
npc.hair_side_type = 'wolfcut';
npc.hair_sides_length = 700;
$.wiki('<<updatesidebarimg>>');
```

- 未指定的侧发和刘海从游戏发型表中选择。缺少发色或瞳色时，只从对应的自然色中选择。手动指定的染发色仍然有效。
- 重绘和打开镜子不会重新抽取外观。要让人物再次出场，使用 [`saveNPC` 和 `loadNPC`](overview.md#按存档键再次出场)。在相同的模组和素材配置下，换槽后仍然沿用原来的外观。
- 服装优先匹配人物当前的穿着。需要制服或按地点换装时，见 [NPC 服装与衣柜](clothes.md)。

普通 NPC 保存时会记录 `portraitSeed`，让同一人换场景槽位后仍能复用外观随机种子。没有稳定存档身份的场景人物不应被当作跨场景的同一角色。

#### 魔物人形

勾选「使用玩家模型」后，侧栏和桌宠按当前场景的 `V.NPCList[slot].type` 显示人物。黑狼以狼的形态出场时是 `wolf`，以人形出场时才显示狼耳和狼尾。

普通狼人的显示规则相同。

| 原版类型                     | 人形特征         |
| :--------------------------- | :--------------- |
| `wolfboy`、`wolfgirl`        | 狼耳、狼尾、颊毛 |
| `harpy`                      | 巨鹰的双翼和尾羽 |
| `horned man`、`horned woman` | 夜魔的角         |
| `catboy`、`catgirl`          | 猫耳、猫尾       |
| `foxboy`、`foxgirl`          | 狐耳、狐尾、颊毛 |
| `cowgirl`、`bullboy`         | 牛耳、牛角、牛尾 |

兽形和缺少对应图层的类型（如 `plant`）默认跳过玩家模型。具名 NPC 仍可使用选中的静态立绘或画师模型。

没有可用立绘时，显示位置留给下一位 NPC。

模组可以在[类型配置](overview.md#自定义类型)里用 `model: true` 明确启用人形，或用 `model: false` 关闭。具名 NPC 的[转化配置](#npc-转化)可以覆盖同一部位的默认样式。

#### 发型长度

具名 NPC 的侧发长度 `hair_sides_length` 和刘海长度 `hair_fringe_length` 默认都是 `200`。普通 NPC 未设置长度时，侧发从原版开局的三档中选择，刘海默认为 `200`。

两项均可填 `0` 到 `1000`。

| 长度起点 | 绘制阶段   |
| :------- | :--------- |
| `0`      | `short`    |
| `200`    | `shoulder` |
| `400`    | `chest`    |
| `600`    | `navel`    |
| `700`    | `thighs`   |
| `900`    | `feet`     |

发长分档与玩家模型一致。填 `700` 到 `899` 都会显示及大腿的长发，从 `900` 开始及脚。

背发跟随侧发长度。

```javascript
maplebirch.npc.add({
  nam: 'LibraryClerk',
  hair_side_type: 'default',
  hair_fringe_type: 'default',
  hair_sides_length: 700,
  hair_fringe_length: 200
});
```

上例给新人物设置及大腿的长发和齐肩刘海。要在剧情里只剪短刘海，改当前人物的 `hair_fringe_length`，再刷新侧栏。

```javascript
C.npc.LibraryClerk.hair_fringe_length = 0;
$.wiki('<<updatesidebarimg>>');
```

#### 体液与滴落

PC 模型可显示原版体液与滴落素材。状态保存在 `V.maplebirch.npc.libraryclerk.fluids`，不改动玩家的 `V.player.bodyliquid`。

每个部位为 `[goo, semen]` 二元组，各项限制在 `0` 至 `5`，没有 `nectar` 槽位。

在实际剧情结算中调用：

```javascript
const fluids = maplebirch.npc.fluids;

fluids.add('LibraryClerk', 'mouth', 2, 'semen'); // 在嘴部原有精液量上增加 2。
fluids.set('LibraryClerk', 'face', 1, 'goo'); // 把脸部黏液量设为 1，保留该部位的精液量。
fluids.add('LibraryClerk', 'mouth', -1, 'semen'); // 只减少嘴部的精液量。

const mouth = fluids.get('LibraryClerk').mouth;
const total = fluids.combined('LibraryClerk', 'mouth');
console.log({
  goo: mouth[0], // 二元组第一项。
  semen: mouth[1], // 二元组第二项，不能把整个 mouth 当成数字。
  total // 两项之和；渲染时才将显示量限制到 0～5。
});
```

`mouth[0]` 为爱液／黏液，`mouth[1]` 为精液，`combined()` 返回两项之和，不限制合计。渲染把合计限制到 `0` 至 `5`，不会改写保存值。

`get()` 会补齐缺少的数据，不是纯粹的只读查询。

清理液体时，按需要选择清除范围：

```javascript
maplebirch.npc.fluids.clear('LibraryClerk', 'face', 'goo'); // 只清脸部黏液，保留精液。
maplebirch.npc.fluids.clear('LibraryClerk', 'face'); // 清脸部两种液体，保留其它部位。
maplebirch.npc.fluids.clear('LibraryClerk'); // 清除此 NPC 所有部位的两种液体。
```

`set/add` 省略类型时处理 `semen`；`clear` 省略类型清两项，省略部位清所有部位。合法部位是 `vagina`、`vaginaoutside`、`anus`、`mouth`、`penis`、`chest`、`face`、`hair`、`bottom`、`feet`、`leftarm`、`rightarm`、`neck`、`thigh`、`tummy`。

`penis`、`hair`、`bottom`、`vaginaoutside` 仅保存数据，没有对应的原版侧栏液体图层。不要把整个二元组当作数字。

侧栏设置中的「体液减少间隔（分钟）」对应 `$options.maplebirch.npcsidebar.fluid_minutes`，范围 1–1440，默认 60。按游戏时钟计算，每跨过一个间隔，两项各减 1，最低为 0。

例如设置为 30 分钟，从 08:20 到 09:10 会跨过 08:30 和 09:00，共减 2。原版滴落动画的速度不变。

来源与增加时机由内容模组决定，框架不会自动检测剧情中的液体来源，两种液体也不使用不同的外观素材。

### 双人立绘预览

在空白测试模组里给罗宾和悉尼各配一套校服。这条示例规则在所有地点生效，正式模组可按[地点与日程](clothes.md)限制穿着。

`framework.js`

```javascript
maplebirch.once(':storyready', () => {
  const { wardrobe } = maplebirch.npc.Clothes;
  wardrobe.set('preview:school', {
    upper: { name: 'school shirt', variable: 'schoolshirt', colour: 'white' },
    lower: { name: 'shorts', variable: 'shorts', colour: 'black' }
  });
  for (const name of ['Robin', 'Sydney']) {
    wardrobe.wear(name, '*', 'preview:school');
  }
});
```

`widgets.twee`

```twee
:: Portrait Pair Preview
<<npc "Robin" 0>>
<<npc "Sydney" -1>>
<<updatesidebarimg>>
<<link [[回到卧室|Bedroom]]>><</link>>
```

打包并加载后，在测试存档的卧室打开控制台，执行以下命令进入预览。

```javascript
SugarCube.Engine.play('Portrait Pair Preview');
```

1. 开启「显示 NPC 立绘」「使用玩家模型」和「显示第二名 NPC」，进入 `Portrait Pair Preview`。罗宾使用 0 号槽，`-1` 让悉尼使用下一个空槽。
2. 打开「模组设置」，将「第一名 NPC」选为罗宾，「第二名 NPC」选为悉尼。两边选择同一人时，另一栏自动切回「自动」。
3. 只勾选第二人的「水平翻转」，确认罗宾朝向不变。在具名 NPC 设置中给两人选择不同仪态，分别检查眉毛和嘴型。

> [!TIP]
> DoLX 0.22.7 的 `Modded 20` 到 `Modded 30` 是预留选项，官方图片包没有对应目录。排查缺图时先选 `Gentle` 与 `Modded 1`，再核对[仪态图片的存放位置](../char/model.md#关联脸型与仪态)。

### 显示问题排查

| 现象                 | 检查顺序                                                        |
| :------------------- | :-------------------------------------------------------------- |
| 完全没有人物         | 人物已注册 → 当前场景执行 `npc` → 图像显示开启 → 模式正确       |
| 静态立绘不显示       | 文件在 ZIP 中 → 目录名与人物对应 → 图形不为 `none`              |
| 画师图层不切换       | 条件是否成立，默认候选是否提前拦截，部位是否写成数组            |
| 画师层被遮住         | 图片坐标一致，优先用自动层级；数值层级按整个画布比较            |
| PC 模型没有衣服      | 模板导入成功、衣物 `name/variable` 有效、日程地点与穿着规则一致 |
| 日程正确但人物未出现 | 日程不生成遭遇，需要内容模组提供在场场景                        |
| 只显示了一位人物     | 是否开启第二模型，两位人物是否都在当前名单中                    |

### NPC 转化

通过 `maplebirch.npc.Transformation` 注册具名 NPC 的转化、成长阶段和侧栏部位。转化状态独立保存在 `V.maplebirch.npc[name.toLowerCase()].transformation`，不会改写 PC 的转化。

#### 配置顺序

1. 先通过 [NPC 注册](named-npc.md#具名-npc-的登记与出场)登记人物，例如 `nam: 'LibraryClerk'`。
2. 在模组加载脚本中登记转化定义。它描述门槛与外观，不会自动增加成长值。
3. 在真正完成转化行动的分支调用 `build()` 或 `set()`。成长来源、时间推进和剧情条件由内容模组实现。
4. 在侧边栏勾选“使用玩家模型”，并让该 NPC 在当前场景中出现，才能看到原版部位图层。静态立绘与画师图片不会自动随转化生成新素材。

> [!IMPORTANT]
> 本页的 `parts` 是 NPC 渲染部位对象，不等同于 PC 转化系统（`maplebirch.char.transformation`）的 `parts` 数组。不要把 PC 转化的配置直接传给此接口。登记定义也不会自动增加成长值，仍需在剧情中调用 `build()` 或 `set()`。

```mermaid
flowchart LR
  A["1. 加载时: Transformation.add()"] --> B["2. 剧情中: build() / set()"]
  B --> C["写入 V.maplebirch.npc[name].transformation"]
  C --> D["3. 侧边栏渲染: applyBody() → parts → sidebar()"]
```

#### 登记转化

```javascript
maplebirch.npc.Transformation.add('LibraryClerk', 'wolf', {
  levels: [5, 10, 15, 20, 25, 30],
  type: 'wolfgirl',
  parts: {
    wolf_ears: {
      level: 1
    },
    wolf_tail: {
      level: 2
    },
    wolf_cheeks: {
      level: 3,
      style: 'feral'
    },
    wolf_pits: {
      level: 4
    },
    wolf_pubes: {
      level: 4
    }
  },
  sidebar(nnpc) {
    nnpc.wolf_tail_layer = 'back';
  }
});
```

第一个参数是 NPC 的 `nam`，第二个参数是只属于该 NPC 的转化 ID。不同 NPC 可以分别注册同名的 `wolf`，彼此不会覆盖。

注册本身不会给 NPC 增加转化。

同一 NPC、同一转化 ID 再次 `add()` 会替换该定义，不是逐字段追加。定义属于运行时，存档保存的是成长状态。

| 配置                             | 说明                                                                     |
| :------------------------------- | :----------------------------------------------------------------------- |
| `levels`                         | 各等级的累计成长值，必须为递增的正数。默认 `[5, 10, 15, 20, 25, 30]`     |
| `max`                            | 成长值上限，不低于最后一级阈值；省略时使用最后一级阈值                   |
| `type`                           | `Transformation.type(name)` 返回的玩法身份，不改写 NPC 基础数据的 `type` |
| `parts`                          | 按等级启用原版转化部位，主、副 NPC 模型均支持                            |
| `body(bodydata, state, npcName)` | 修改本次渲染的身体数据副本，例如 `hairColour`、`eyeColour`               |
| `sidebar(nnpc, state, npcName)`  | 部位配置应用后执行，用于调整位置、姿态或样式                             |
| `layers`                         | 通过角色图层接口向 `main` 模型注册自定义图层                             |

`body` 和 `sidebar` 的 `state` 提供只读的 `build`、`level`。`sidebar` 接收正在组装的渲染对象，此时服装、身体滤镜和遮罩尚未全部生成。

`bodydata` 是顶层副本，适合直接替换发色、瞳色等字段；其中的嵌套对象不保证独立。需要调整嵌套内容时先复制该字段再替换，避免原位修改 NPC 的存档数据。

渲染回调可能反复执行，只修改本次传入的副本，不在里面增加成长、扣除资源或更新剧情进度。`layers` 是挂到 `main` 的自定义图层，需要作者自己限制目标 NPC 与显示条件；原版 `parts` 的主、副人物处理由框架完成。

#### 原版部位

`parts` 的键由转化名称和部位组成：

| 转化   | 支持的键                                                                           |
| :----- | :--------------------------------------------------------------------------------- |
| 天使   | `angel_halo`、`angel_wings`                                                        |
| 堕天使 | `fallen_halo`、`fallen_wings`                                                      |
| 恶魔   | `demon_horns`、`demon_wings`、`demon_tail`                                         |
| 狼     | `wolf_ears`、`wolf_tail`、`wolf_cheeks`、`wolf_pits`、`wolf_pubes`                 |
| 猫     | `cat_ears`、`cat_tail`                                                             |
| 牛     | `cow_horns`、`cow_ears`、`cow_tail`                                                |
| 鸟     | `bird_wings`、`bird_tail`、`bird_eyes`、`bird_malar`、`bird_plumage`、`bird_pubes` |
| 狐狸   | `fox_ears`、`fox_tail`、`fox_cheeks`                                               |

每个部位接受 `level`（默认 `1`）、`style`（默认 `'default'`）和可选 `filter`。样式对应原版图片文件名，`'hidden'`、`'disabled'` 均不显示。

出现等级由模组决定。

```javascript
maplebirch.npc.Transformation.add('LibraryClerk', 'cat', {
  parts: {
    cat_ears: {
      level: 1,
      filter: {
        blend: '#665544',
        blendMode: 'hard-light'
      }
    },
    cat_tail: {
      level: 2
    }
  }
});
```

狼耳、狐尾和鸟翼等部位默认跟随 NPC 发色。牛耳、牛尾、牛角和恶魔角默认保留素材原色，可以用 `filter` 单独染色。

牛耳标签始终保留原色。`filter` 还支持 `brightness`、`contrast`、`desaturate`。

自定义滤镜只作用于当前 NPC 的对应部位。

已有的 `sidebar()` 字段写法继续有效，例如 `nnpc.wolf_ears_type = 'default'`。回调可覆盖 `parts` 的结果，自定义资源仍可通过 `layers` 注册。

#### 成长与查询

下面的修改示例在 NPC 已载入且剧情行动实际完成时执行，不能作为每次渲染的初始化代码：

```javascript
const transformation = maplebirch.npc.Transformation;
transformation.build('LibraryClerk', 'wolf', 10); // 增加成长值，负数用于减少
```

查询状态不会增加成长。按本页默认门槛，从零增加 `10` 点后为 `2` 级：

```javascript
maplebirch.npc.Transformation.level('LibraryClerk', 'wolf'); // 2
maplebirch.npc.Transformation.type('LibraryClerk'); // 'wolfgirl'
```

需要由剧情直接指定等级时，使用 `set()`；清除转化则单独调用 `clear()`：

```javascript
const transformation = maplebirch.npc.Transformation;
transformation.set('LibraryClerk', 'wolf', 3); // 设置等级，同时对齐成长值
```

```javascript
const transformation = maplebirch.npc.Transformation;
transformation.clear('LibraryClerk', 'wolf'); // 仅在剧情要求清除时调用
```

`build()`、`set()`、`get()` 返回 `{ build, level }`。`get()` 会初始化缺失状态。

`level()`、`type()` 和渲染查询不会创建存档记录。`clear(name)` 清除该 NPC 的全部转化。

如果想在行动后提示“升了一级”，先复制修改前的数值，再加成长：

```javascript
const transformation = maplebirch.npc.Transformation;

// 这一段替代前面的单次 build() 演示，在行动完成时调用一次。
const before = { ...transformation.get('LibraryClerk', 'wolf') };
const after = transformation.build('LibraryClerk', 'wolf', 5);

if (after.level > before.level) {
  console.log(`值班员的狼转化从 ${before.level} 级升到了 ${after.level} 级。`);
}
```

> [!TIP]
> `get()` 返回的是存档中的状态对象。因此 `{ ...transformation.get('LibraryClerk', 'wolf') }` 的浅拷贝才能留下修改前的数值用于比较；直接把原对象存进 `before`，它也会随 `build()` 同步更新。读档后应重新查询当前状态。

增加成长用 `build()`，指定等级用 `set()`，它们会一起维护成长值与等级。

| 操作                     | 边界                                                         |
| :----------------------- | :----------------------------------------------------------- |
| `build(name, id, delta)` | 增减成长值，`delta` 必须有限；方法内会限制范围并重新计算等级 |
| `set(name, id, level)`   | 等级取整并限制到 `0` 至最高等级，成长值对齐该等级门槛        |
| `level(name, id)`        | 查询当前等级，缺少状态时为 `0`                               |
| `type(name)`             | 查询当前最高优先转化的玩法身份，无有效转化时为空字符串       |
| `clear(name, id?)`       | 删除指定转化状态，省略 ID 则清除该 NPC 所有转化；不删除定义  |

成长值限制在 `0` 至 `max` 之间，等级由 `levels` 计算。设置较高的 `max` 可在达到最高等级后继续积累成长值。

未注册的类型在明确查询或修改时使用默认阈值，但不会产生渲染效果。批量读档会保留未注册类型的原有数据；已注册类型保留状态对象，并补全缺少的成长值。

多种转化可同时显示。玩法身份取等级最高的转化，等级相同时比较成长值。

[服装](clothes.md) · [主画布](../char/model.md)

## 配置与 API 速查

`params.npc.Sidebar.image` 填角色名，`config` 和 `clothes` 填 ZIP 相对路径。静态图片扫描可直接读取 ZIP 资源；JS 启动脚本按 [加载配置](../core/boot.md) 加入 `additionFile`。

| 字段             | 类型                                                      | 必填 | 默认值 | 说明/示例                                               |
| ---------------- | --------------------------------------------------------- | ---- | ------ | ------------------------------------------------------- |
| `image`          | `string[]`                                                | 否   | `—`    | 扫描该角色的 img/ui/nnpc/；不是 PNG 路径列表。          |
| `config`         | `string[]`                                                | 否   | `—`    | 画师分层配置文件的 ZIP 相对路径。                       |
| `clothes`        | `string[]`                                                | 否   | `—`    | 衣柜文件的 ZIP 相对路径。                               |
| `Transformation` | `Record<string, Record<string, NPCTransformationConfig>>` | 否   | `—`    | 以 NPC ID、转化 ID 索引；JS 用 npc.Transformation.add。 |

## 常见问题与排错

- **图片没出现？** 检查 NPC 是否在场、是否开启立绘和当前绘制模式。
- **静态图会随表情切换吗？** 文件名本身不会触发切换。
- **NPC 转化能共用玩家配置吗？** 不能；parts 形态不同。
