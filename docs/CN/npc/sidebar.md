# 侧栏

[指南目录](../README.md) · [English](../../EN/npc/sidebar.md)

社交页有这个人，侧栏却没画出来？先看 `V.npc` 的当前出场名单，再检查侧栏设置和资源路径。日程地点相同，并不能证明原版已经把这个人放进了场景。

> [!TIP]
> 先固定同一名 NPC 和同一地点。逐次改变一项设置，方便区分图片路径、衣柜条件和转化等级的问题。

[选择立绘和模型](#选择立绘和模型) · [让外观跟随转化进度](#让外观跟随转化进度)

## 选择立绘和模型

侧边栏从当前场景的命名 NPC 名单中选择人物。注册人物、登记图片和让人物在场是三个步骤，详见 [NPC 注册](profile.md#创建并安排一个具名人物)。

### 先选择显示方式

| 方式         | 资源入口                                | 设置                                      |
| :----------- | :-------------------------------------- | :---------------------------------------- |
| 整张静态立绘 | `img/ui/nnpc/<npc>/` 与 `Sidebar.image` | 取消勾选“使用玩家模型”，为该 NPC 选择图片 |
| 画师分层模型 | `Sidebar.config` 指向的图片配置文件     | 取消勾选“使用玩家模型”，选择该分层配置    |
| PC 模型      | 原版人物素材、NPC 外貌与侧边栏衣柜      | 勾选“使用玩家模型”                        |

三种方式都需要勾选“显示 NPC 立绘”。勾选“使用玩家模型”后，侧边栏只显示玩家模型，不再叠加画师立绘。第二 NPC 模型和 NPC 桌宠沿用对应人物的显示资源。

侧栏沿用原版镜子里的「脸型」和「仪态」选项，只有一种可选值时隐藏对应的下拉框。「置头发于耳朵前」会让头发遮住耳朵，「置头发于耳朵后」会露出耳朵。只有提供了立绘的 NPC 才会出现在立绘选择列表里。

PC 模型沿用侧栏选择的肤色基调和深浅，按每名人物自己的 `C.npc[name].skincolour`（0–100）着色。两人同屏时分别取值。要调整某个人的肤色，请在原版 NPC 设置中修改。

```mermaid
flowchart TD
  A["人物在当前场景 V.npc 中"] --> B{"已开启 NPC 侧边栏<br/>图像显示？"}
  B -- "否" --> X["不显示"]
  B -- "是" --> C{"已勾选「使用玩家模型」？"}
  C -- "是" --> D["使用 NPC 外貌 + 转化 + 侧边栏衣柜绘制"]
  C -- "否" --> E{"所选图形是？"}
  E -- "Sidebar.config" --> F["按画师分层配置绘制"]
  E -- "Sidebar.image" --> G["绘制整张静态立绘"]
  E -- "none" --> X
```

### 最小静态立绘接入

#### 1. 准备文件

```text
myMod/
  boot.json
  framework.js
  scenes.twee
  img/ui/nnpc/libraryclerk/default.png
  img/ui/nnpc/libraryclerk/happy.png
```

`framework.js` 注册 `nam: 'LibraryClerk'`，`scenes.twee` 在场景中使用 `<<npc "LibraryClerk">>`。这两部分的完整示例见[NPC 注册](profile.md#创建并安排一个具名人物)。图片文件需要实际放入模组 ZIP。

#### 2. 声明资源

下面是 `addonPlugin` 数组内的框架配置项：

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

`tweeFileList` 仍写在 `boot.json` 顶层，由 ModLoader 加载。`image` 中写人物名，不写 PNG 路径。框架扫描 `img/ui/nnpc/` 后，把文件名（不含扩展名）加入图形候选列表；`default.png` 与 `happy.png` 是两个可选项，不会根据文件名自动判断心情。

#### 3. 在游戏中选择

1. 加载模组并进入值班员在场的场景。
2. 打开框架的 NPC 侧边栏设置，开启图像显示。
3. 取消勾选“使用玩家模型”，选择人物 `LibraryClerk` 的图形 `default` 或 `happy`。
4. 若关闭了图像显示，或图形仍是 `none`，登记图片也不会显示。

> [!IMPORTANT]
> 人物选择与图形选择是两件事。第一／第二人物候选来自当前 `V.npc` 与原版命名人物表的交集；仅执行 `<<initnpc>>` 或给日程填写地点，**不会**把人物加入当前场景。此外，即使已登记立绘，若图形选择为 `none` 或未开启图像显示，侧边栏仍为空白。

人物选择为“自动”时，第一模型使用当前名单最后一位人物，第二模型使用另一位最近加入的人物。手动选中的人物离开名单后会回到自动选择；第二模型还需单独开启。

### 图片路径与查找顺序

支持的图片扩展名为 `png`、`jpg`、`jpeg`、`gif`、`webp`。

```text
img/ui/nnpc/libraryclerk/default.png
img/ui/nnpc/libraryclerk/female/pale/default.png
img/ui/nnpc/libraryclerk/male/dark/default.png
```

后两种路径按性别和肤色分层。男性使用 `male`，其余使用 `female`。侧栏设置 `skin_type` 包含 `dark` 时使用 `dark`，其余使用 `pale`。

优先查找匹配性别与肤色的深层同名图片，再查平面目录，最后回退到其它可用的同名路径。`black_wolf`、`black-wolf`、`black wolf` 等目录会归一化到人物名。额外目录中的同名素材也可能作为回退候选，文件名应避免无意重复。

### 画师分层模型

`Sidebar.config` 接收 JSON/YAML 文件路径数组，每个文件可为单个配置对象或配置数组。以下为 `data/npc/libraryclerk.yaml`：

```yaml
- name: 'LibraryClerk'
  body: 'img/npc/libraryclerk/body.png'
  head:
    - img: 'img/npc/libraryclerk/hair_rain.png'
      zIndex: auto
      cond: "Weather.precipitation === 'rain'"
    - img: 'img/npc/libraryclerk/hair.png'
      zIndex: auto
  face:
    - img: 'img/npc/libraryclerk/face_happy.png'
      zIndex: auto
      cond: 'V.myMod?.libraryclerkHappy === true'
    - img: 'img/npc/libraryclerk/face_default.png'
      zIndex: auto
  upper:
    - img: 'img/npc/libraryclerk/library_top.png'
      zIndex: auto
      cond: "maplebirch.npc.Schedule.get('LibraryClerk').location === 'library'"
    - img: 'img/npc/libraryclerk/casual_top.png'
      zIndex: auto
```

各图片均需由模组提供，`libraryclerkHappy` 是模组自己的剧情状态。`library` 对应该人物日程中的标签。所有图层应按同一画布尺寸与坐标对齐；框架不会替作者生成或补齐素材。

在同一个框架配置项的 `params.npc.Sidebar` 中增加：

```json
{
  "npc": {
    "Sidebar": {
      "config": ["data/npc/libraryclerk.yaml"]
    }
  }
}
```

这里展示的是 `params` 内容，完整外层同前面的静态图片配置。

| 字段                                                              | 含义                                                       |
| :---------------------------------------------------------------- | :--------------------------------------------------------- |
| `name`                                                            | 对应命名 NPC 的名称，示例为 `LibraryClerk`                 |
| `body`                                                            | 基础图片路径字符串，不是候选数组                           |
| `head`、`face`、`neck`、`upper`、`lower`、`legs`、`feet`、`hands` | 部位候选数组；即使只有一张也写数组                         |
| 候选的 `img`                                                      | 必填图片路径，相对 ZIP 根目录                              |
| 候选的 `cond`                                                     | 省略表示成立；可写布尔值、表达式字符串或条件数组           |
| 候选的 `zIndex`                                                   | 默认 `'auto'`；数值表示画布绝对层级，不是相对该 NPC 的偏移 |

> [!WARNING]
> **同一部位只选第一条满足条件的候选，不会叠加全部候选。** 默认图必须放在有条件图片之后。需要头发和耳朵同时显示时，应在同一图片中合成，或通过专门的角色图层扩展；不能把它们依次放进 `head` 数组就当作两层。

#### 把“同时满足”和“任选其一”写清楚

例如，希望下雨**或**下雪时使用湿发图片，值班员高兴**且**感情达到 `30` 时使用笑脸。可以把前面的 `libraryclerk.yaml` 改成：

```yaml
- name: 'LibraryClerk'
  body: 'img/npc/libraryclerk/body.png'
  head:
    - img: 'img/npc/libraryclerk/hair_rain.png'
      zIndex: auto
      # “下雨或下雪”写在同一个表达式中。
      cond: "Weather.precipitation === 'rain' || Weather.precipitation === 'snow'"
    - img: 'img/npc/libraryclerk/hair.png'
      zIndex: auto # 无条件候选放最后，作为默认头发。
  face:
    - img: 'img/npc/libraryclerk/face_happy.png'
      zIndex: auto
      cond:
        # 数组中的两项都成立，才会选中笑脸。
        - 'V.myMod?.libraryclerkHappy === true'
        - '(C.npc.LibraryClerk?.love ?? 0) >= 30'
    - img: 'img/npc/libraryclerk/face_default.png'
      zIndex: auto # 不满足上面的条件时，使用普通表情。
```

`libraryclerkHappy` 仍由实际剧情设置。配置只读取它，打开侧边栏不会增加感情或改变心情。

这里用数组表示“同时满足”，用表达式里的 `||` 表示“任选其一”，不需要 `$or` 对象。JSON/YAML 的字符串应当直接写判断表达式；需要 `() => ...` 函数时，改用脚本对象。

配置会生成供“图形选择”使用的内部键，例如单条 `myMod` 模组的 `libraryclerk.yaml` 为 `myMod_libraryclerk`。可用 `maplebirch.npc.Clothes.art.keys('LibraryClerk')` 查询，以实际返回值为准；无需硬编码存档中的图形选择。

### PC 模型与衣柜

PC 模型读取 NPC 当前外貌、框架转化与侧边栏衣柜，不使用画师模型的 PNG 候选。开启对应设置后无需提供静态立绘；衣服的实际素材仍须在游戏中存在。

| `Sidebar` 字段 | 加载什么            |
| :------------- | :------------------ |
| `image`        | 静态图片人物目录    |
| `config`       | 画师图片候选文件    |
| `clothes`      | PC 模型衣柜模板文件 |

衣柜文件是“模板键 → 衣物槽位对象”，不是上面的 `name/body/head` 格式。模板、日程与穿着规则需要一起接入，详见[NPC 服装与衣柜](clothes.md)。框架内置裸体占位模板，不需要在每个模组重复定义它。

#### 发型长度

`hair_sides_length`（主体头发）与 `hair_fringe_length`（刘海）分别保存有限数字，默认各为 `200`。建议使用 `0` 至 `1000`，对应阶段如下：

| 长度起点 | 绘制阶段   |
| :------- | :--------- |
| `0`      | `short`    |
| `200`    | `shoulder` |
| `400`    | `chest`    |
| `600`    | `navel`    |
| `800`    | `thighs`   |
| `1000`   | `feet`     |

渲染按 `Math.trunc(长度 / 200)` 选阶段，落不到阶段表时回退 `short`。这不是自动把任意长度钳制到最大阶段。额外背发只使用主体长度。

```javascript
maplebirch.npc.add({
  nam: 'LibraryClerk',
  hair_side_type: 'default',
  hair_fringe_type: 'default',
  hair_sides_length: 800,
  hair_fringe_length: 200
});
```

以上为注册时补充初始外貌；剧情中改发型则修改当前 `C.npc.LibraryClerk`。发型字段使用原版资源标识。两个长度独立保存，缺失、非数字、非有限值各自恢复默认值，有效的 `0` 保留，不转换旧字段。

#### 体液与滴落

PC 模型可显示原版体液与滴落素材。状态保存在 `V.maplebirch.npc.libraryclerk.fluids`，不改动玩家的 `V.player.bodyliquid`。每个部位为 `[goo, semen]` 二元组，各项限制在 `0` 至 `5`，没有 `nectar` 槽位。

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

`mouth[0]` 为爱液／黏液，`mouth[1]` 为精液，`combined()` 返回两项之和，不限制合计。渲染把合计限制到 `0` 至 `5`，不会改写保存值。`get()` 会补齐缺少的数据，不是纯粹的只读查询。

清理液体时，按需要选择清除范围：

```javascript
maplebirch.npc.fluids.clear('LibraryClerk', 'face', 'goo'); // 只清脸部黏液，保留精液。
maplebirch.npc.fluids.clear('LibraryClerk', 'face'); // 清脸部两种液体，保留其它部位。
maplebirch.npc.fluids.clear('LibraryClerk'); // 清除此 NPC 所有部位的两种液体。
```

`set/add` 省略类型时处理 `semen`；`clear` 省略类型清两项，省略部位清所有部位。合法部位是 `vagina`、`vaginaoutside`、`anus`、`mouth`、`penis`、`chest`、`face`、`hair`、`bottom`、`feet`、`leftarm`、`rightarm`、`neck`、`thigh`、`tummy`。

`penis`、`hair`、`bottom`、`vaginaoutside` 仅保存数据，没有对应的原版侧栏液体图层。不要把整个二元组当作数字。

侧栏设置中的「体液减少间隔（分钟）」对应 `$options.maplebirch.npcsidebar.fluid_minutes`，范围 1–1440，默认 60。按游戏时钟计算，每跨过一个间隔，两项各减 1，最低为 0。例如设置为 30 分钟，从 08:20 到 09:10 会跨过 08:30 和 09:00，共减 2。原版滴落动画的速度不变。

来源与增加时机由内容模组决定，框架不会自动检测剧情中的液体来源，两种液体也不使用不同的外观素材。

### 排查显示问题

| 现象                 | 检查顺序                                                        |
| :------------------- | :-------------------------------------------------------------- |
| 完全没有人物         | 人物已注册 → 当前场景执行 `npc` → 图像显示开启 → 模式正确       |
| 静态立绘不显示       | 文件在 ZIP 中 → 目录名与人物对应 → 图形不为 `none`              |
| 画师表情不切换       | 条件是否成立，默认候选是否提前拦截，部位是否写成数组            |
| 画师层被遮住         | 图片坐标一致，优先用自动层级；数值层级按整个画布比较            |
| PC 模型没有衣服      | 模板导入成功、衣物 `name/variable` 有效、日程地点与穿着规则一致 |
| 日程正确但人物未出现 | 日程不生成遭遇，需要内容模组提供在场场景                        |
| 只显示了一位人物     | 是否开启第二模型，两位人物是否都在当前名单中                    |

## 让外观跟随转化进度

通过 `maplebirch.npc.Transformation` 注册命名 NPC 的转化、成长阶段和侧栏部位。转化状态独立保存在 `V.maplebirch.npc[name.toLowerCase()].transformation`，不会改写 PC 的转化。

### 接入顺序与职责

1. 先通过 [NPC 注册](profile.md#创建并安排一个具名人物)登记人物，例如 `nam: 'LibraryClerk'`。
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

### 注册转化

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

第一个参数是 NPC 的 `nam`，第二个参数是只属于该 NPC 的转化 ID。不同 NPC 可以分别注册同名的 `wolf`，彼此不会覆盖。注册本身不会给 NPC 增加转化。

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

`bodydata` 是顶层副本，适合直接替换发色、眼色等字段；其中的嵌套对象不保证独立。需要调整嵌套内容时先复制该字段再替换，避免原位修改 NPC 的存档数据。

渲染回调可能反复执行，只修改本次传入的副本，不在里面增加成长、扣除资源或更新剧情进度。`layers` 是挂到 `main` 的自定义图层，需要作者自己限制目标 NPC 与显示条件；原版 `parts` 的主、副人物处理由框架完成。

### 原版部位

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

每个部位接受 `level`（默认 `1`）、`style`（默认 `'default'`）和可选 `filter`。样式对应原版图片文件名，`'hidden'`、`'disabled'` 均不显示。出现等级由模组决定。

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

未指定 `filter` 的部位使用 NPC 发色。牛耳标签等固定色素材保持原色。`filter` 还支持 `brightness`、`contrast`、`desaturate`。自定义滤镜只作用于当前 NPC 的对应部位。

已有的 `sidebar()` 字段写法继续有效，例如 `nnpc.wolf_ears_type = 'default'`。回调可覆盖 `parts` 的结果，自定义资源仍可通过 `layers` 注册。

### 成长与查询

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

`build()`、`set()`、`get()` 返回 `{ build, level }`。`get()` 会初始化缺失状态。`level()`、`type()` 和渲染查询不会创建存档记录。`clear(name)` 清除该 NPC 的全部转化。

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

成长值限制在 `0` 至 `max` 之间，等级由 `levels` 计算。设置较高的 `max` 可在达到最高等级后继续积累成长值。未注册的类型在明确查询或修改时使用默认阈值，但不会产生渲染效果。批量读档会保留未注册类型的原有数据；已注册类型保留状态对象，并补全缺少的成长值。多种转化可同时显示。玩法身份取等级最高的转化，等级相同时比较成长值。

---

[指南目录](../README.md) · [English](../../EN/npc/sidebar.md) · [服装](clothes.md) · [主画布](../char/model.md)
