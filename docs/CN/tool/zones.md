# 页面区域与资源接入

[指南目录](../README.md) · [English](../../EN/tool/zones.md)

`maplebirch.tool.addTo` 将 widget 加到指定区域。`Options` 对应选项页，`Footer` 对应段落末尾。用 `passage` 限制显示范围。

[区域挂载](#区域挂载) · [widget 参数](#widget-参数) · [常用区域](#常用区域) · [链接区域](#链接区域) · [初始化](#初始化) · [源码适配](#源码适配) · [资源与诊断](#资源与诊断)

## 区域挂载

框架在 SugarCube 渲染当前段落时加入页眉、正文和页脚区域。`Story.get(title).text` 保留段落源码，引用其他段落时不会重复触发 `gate`。如果模组需要设置 `Config.passages.onProcess`，请保留并调用已有回调。

### 脚本接口

```javascript
maplebirch.tool.addTo(zone, widget);
```

### 选项页示例

先定义 SugarCube widget：

```twee
<<widget "MyModOptions">>
  <h3>我的模组选项</h3>
  <<checkbox "$myMod.enabled" false true autocheck>> 启用功能
<</widget>>
```

再添加到选项区域：

```javascript
maplebirch.tool.addTo('Options', 'MyModOptions');
```

### boot.json 配置

固定区域内容可以直接写入 `boot.json`：

```json
"framework": {
  "addto": "Options",
  "widget": "MyModOptions"
}
```

多个区域可写成数组：

```json
"framework": [
  {
    "addto": "Options",
    "widget": "MyModOptions"
  },
  {
    "addto": "StatusBar",
    "widget": "MyModStatus"
  }
]
```

完整配置方式见 [boot.json 配置](../core/boot.md)。

## widget 参数

### widget 名称

最常用的写法是传入 widget 名称：

```javascript
maplebirch.tool.addTo('StatusBar', 'MyModStatus');
```

框架会在对应区域输出：

```twee
<<MyModStatus>>
```

### 回调函数

可以直接传入函数：

```javascript
maplebirch.tool.addTo('Information', () => {
  return `当前位置：${V.location}`;
});
```

函数适合简单动态文本。复杂 UI 更推荐写成 SugarCube widget。

函数也可以只更新状态而不返回内容。返回 `undefined` 或 `null` 时，该区域不输出文字。

### 配置对象

配置对象用于控制显示范围：

```javascript
maplebirch.tool.addTo('StatusBar', {
  widget: 'CombatStatus',
  passage: ['Combat', 'Struggle'],
  exclude: ['Victory']
});
```

字段说明：

| 字段      | 说明                    |
| :-------- | :---------------------- |
| `widget`  | widget 名称             |
| `passage` | 只在指定 passage 显示   |
| `exclude` | 在指定 passage 不显示   |
| `match`   | 用正则匹配 passage 标题 |

## 常用区域

`zone` 必须使用下表中的名称。`passage`、`exclude`、`match` 都匹配 passage 标题。`CustomLinkZone` 的位置是链接索引。

| 区域               | 位置             |
| :----------------- | :--------------- |
| `Options`          | 选项页           |
| `Cheats`           | 作弊页           |
| `Information`      | 选项覆盖层信息区 |
| `Header`           | passage 页眉     |
| `Footer`           | passage 页脚     |
| `StatusBar`        | 侧边栏状态区域   |
| `MenuBig`          | 大菜单按钮区域   |
| `MenuSmall`        | 小菜单按钮区域   |
| `BeforeLinkZone`   | 链接区之前       |
| `AfterLinkZone`    | 链接区之后       |
| `CustomLinkZone`   | 指定链接位置     |
| `Journal`          | 日志页           |
| `CharaDescription` | 角色描述区域     |
| `StatusSocial`     | 社交页自定义状态 |
| `NPCinit`          | NPC 初遇初始化   |
| `NPCinject`        | NPC 生成初始化   |

角色与属性页区域：

| 区域                      | 位置           |
| :------------------------ | :------------- |
| `CaptionDescription`      | 侧边栏描述区域 |
| `CaptionAfterDescription` | 侧边栏描述之后 |
| `HintMobile`              | 移动端提示区域 |
| `MobileStats`             | 移动端状态区域 |
| `DegreesBonusDisplay`     | 属性加成显示前 |
| `DegreesBox`              | 属性框         |
| `SkillsBonusDisplay`      | 技能加成显示前 |
| `SkillsBox`               | 技能框         |
| `SubjectBoxBonusDisplay`  | 学科加成显示前 |
| `SchoolSubjectsBox`       | 学科框         |
| `SchoolMarksText`         | 成绩文本       |
| `WeaponBox`               | 武器框         |

社交页区域：

| 区域               | 位置             |
| :----------------- | :--------------- |
| `ReputationModify` | 声誉显示修改区   |
| `Reputation`       | 声誉显示之后     |
| `FameModify`       | 知名度显示修改区 |
| `Fame`             | 知名度显示之后   |

### 完整示例

```twee
<<widget "MyModStatus">>
  <<if $myMod.enabled>>
    <span class="gold">模组状态：启用</span>
  <</if>>
<</widget>>

<<widget "MyModOptions">>
  <h3>我的模组</h3>
  <label><<checkbox "$myMod.enabled" false true autocheck>> 启用</label>
<</widget>>
```

```javascript
// Start 页就可以打开设置，Start2 和读档时也会执行此回调。
maplebirch.on(':variable', () => {
  V.myMod ??= {};
  // 只补缺失值，保留开局页或存档里已取消的勾选。
  V.myMod.enabled ??= true;
});

maplebirch.tool.addTo('Options', 'MyModOptions');

maplebirch.tool.addTo('StatusBar', {
  widget: 'MyModStatus',
  exclude: ['Start']
});
```

## 链接区域

`BeforeLinkZone` 和 `AfterLinkZone` 用于在一组链接前后添加内容：

```javascript
maplebirch.tool.addTo('BeforeLinkZone', 'BeforeLinksHint');
maplebirch.tool.addTo('AfterLinkZone', 'AfterLinksHint');
```

`CustomLinkZone` 用于在指定链接位置插入内容：

```javascript
maplebirch.tool.addTo('CustomLinkZone', [0, 'BeforeFirstLink']);
maplebirch.tool.addTo('CustomLinkZone', [2, 'BeforeThirdLink']);
// 负数从最后一个原有链接倒数。-1 会插在它的前面。
maplebirch.tool.addTo('CustomLinkZone', [-1, 'BeforeLastLink']);
maplebirch.tool.addTo('CustomLinkZone', [-2, 'BeforeSecondLastLink']);
```

数组第一项是链接位置索引，从 `0` 开始。负数从末尾计数，`-1` 表示最后一个链接，`-2` 表示倒数第二个链接。第二项是 widget 名称或配置对象。

> [!NOTE]
> 索引只计算页面中可见的原有 `.macro-link`，不包括区域中新插入的链接。内容插在目标链接之前；链接行首的图标（`<<icon>>`、`<<getouticon>>` 等）与链接属于同一行，插入位置会落在图标之前，不会把图标与它的文字拆开。只有图标与链接之间仅隔源码空白（换行、缩进）时才这样处理，中间若有其它文本、`<br>` 或元素，图标不计入该行。非整数或超出范围的位置不插入内容。返回链接并不一定是页面最后一个链接，使用前需要核对页面顺序。

## 初始化

如果需要在 StoryInit 相关时机执行初始化函数：

```javascript
maplebirch.tool.onInit(() => {
  // setup 每次启动都会重建，适合放静态配置。玩家进度放在 V 里。
  setup.myMod ??= {};
  setup.myMod.name = 'myMod';
});
```

也可以传入多个函数：

```javascript
maplebirch.tool.onInit(initData, initOptions, initWidgets);
```

传入字符串时，会作为 `Init` 区域 widget 调用：

```javascript
maplebirch.tool.onInit('MyModInitWidget');
```

需要在原版建好变量后运行的 widget 放到 `State` 区域。它在 [`:variable`](../core/events.md#存档与读档) 之后执行，输出不会显示在页面上。开局时 `Start` 和 `Start2` 各运行一次，读档时也会运行，所以只补缺失的数据。

## 源码适配

> [!NOTE]
> 优先使用现有区域。原版数据表的登记方式见[数据扩展](../patch/catalog.md)。

需要修改原版内容或内部执行分支时，使用 `maplebirch.tool.inject()`。普通 passage 放在 `locationPassage`，带 widget 标签的 passage 放在 `widgetPassage`。

```javascript
maplebirch.tool.inject({
  locationPassage: {
    'MyMod Reward': [
      {
        src: '<<set $myMod.rewardClaimed to true>>',
        applyafter: '<<myModRewardSettled>>',
        // 目标应当唯一。匹配零次或多次时跳过这条规则，避免重复结算。
        expected: 1
      }
    ]
  }
});
```

> [!WARNING]
> 上例中的目标与变量属于示例 Mod；适配原版时必须替换成已经核对的真实结算位置，并确保 `locationPassage`（无 `widget` 标签）与 `widgetPassage`（含 `widget` 标签）分类正确，否则补丁会被跳过并记为 `invalid`。建议为原版补丁始终设置 `expected`。

| 字段                         | 行为                                                |
| ---------------------------- | --------------------------------------------------- |
| `src`                        | 匹配字面文本，替换第一处                            |
| `srcmatch`                   | 按正则替换。带 `g` 时处理全部匹配                   |
| `srcmatchgroup`              | 按正则处理全部匹配，不重复扫描刚插入的内容          |
| `to`                         | 替换文本，支持 JavaScript replace 的捕获组引用      |
| `applybefore` / `applyafter` | 在匹配位置前/后插入字面文本                         |
| `expected`                   | 可选的预期匹配数。不符时跳过该条补丁并记录 mismatch |

```mermaid
flowchart TD
  Start["applySourcePatch(content, patch)"] --> Valid{"恰好 1 个匹配字段且 1 个操作字段?"}
  Valid -- "否" --> Invalid["status: invalid"]
  Valid -- "是" --> Count["统计全文候选匹配数 matches"]
  Count --> Exp{"设置了 expected 且 matches !== expected?"}
  Exp -- "是" --> Mismatch["status: mismatch (跳过修改)"]
  Exp -- "否" --> Zero{"matches === 0?"}
  Zero -- "是" --> Unmatched["status: unmatched (跳过修改)"]
  Zero -- "否" --> Mode{"srcmatchgroup 或带 g 标志?"}
  Mode -- "是" --> All["替换全部匹配 (applied = matches)"]
  Mode -- "否" --> First["仅替换第一处 (applied = 1)"]
  All --> Applied["status: applied"]
  First --> Applied
```

每条使用一个匹配字段和一个替换操作。`matches` 是候选匹配数，`applied` 是实际替换数。例如 `src` 命中两处但只替换第一处时分别为 2 和 1。目标缺失、未匹配、数量不符等结果见 [补丁报告](#补丁报告)。

## 资源与诊断

图片资源由 `maplebirch.host.modLoader.resources` 管理，诊断由 `maplebirch.infra.diagnostics` 统一汇集。boot 配置见 [boot.json](../core/boot.md)，内容构建见 [HTML 工具](macros.md#文本构建与输出)。

```mermaid
flowchart LR
  E["afterInjectEarlyLoad<br/>module 脚本 / IDB / preInit"] --> F["afterEarlyLoad<br/>:addon:early"]
  F --> R["afterRegisterMod2Addon<br/>执行 script 脚本"]
  R --> B["beforePatchModToGame<br/>:addon:prepare → flushBoot → :import → :addon:zones"]
  B --> P["PatchModToGame_start<br/>:addon:patch"]
  P --> A["afterPatchModToGame<br/>:addon:patched"]
  A --> L["afterPreload<br/>:addon:preload"]
  L --> S[":modLoaderEnd → :sugarcube → :storyinit → :storyready"]
```

所有 `:addon:*` 回调都接收当前 `AddonPlugin`。在 `:addon:prepare` 中可准备配置，`:import` 在配置处理完毕后、区域合并前触发。存读档钩子在 `:sugarcube` 安装，早于首屏和自动恢复存档。旧事件名见 [5.7.x 接口迁移](../changes-5.7.md)。

### 修改原版内容

> [!NOTE]
> 框架不再提供 `maplebirch.wikify()` 渲染拦截：当前宿主虽接受回调注册，却不在 SugarCube 解析时触发。

修改 widget 内容应使用 [源码适配](#源码适配) 并设置 `expected`。修改已经显示的页面节点可监听 [`:passagedisplay`](../core/events.md#事件监听)。文本工具 Builder 的 `wikify(content)` 只负责解析提供的文本，与渲染拦截无关。

### 图片资源

```typescript
const resources = maplebirch.host.modLoader.resources;
const image = await resources.load('img/myMod/icon.png');
if (image !== false) document.querySelector<HTMLImageElement>('#myModIcon')!.src = image;
```

| 方法              | 返回值及行为                                                              |
| ----------------- | ------------------------------------------------------------------------- |
| `normalize(path)` | 归一化 Mod 相对路径，保留协议 URL                                         |
| `has(path)`       | `true` 存在、`false` 不存在、`undefined` 上游无法判断。不发起图片请求     |
| `load(path)`      | 用 `await` 取得图片地址。模组里找不到时会尝试原路径，都失败时返回 `false` |
| `clear(path?)`    | 指定路径只清除该图片的缓存。省略路径会清空所有缓存                        |

图片刚换过，仍显示旧图或加载失败？先清掉这一张的记录再试。即使 `has()` 查不到，浏览器也可能打开原路径。

```javascript
const resources = maplebirch.host.modLoader.resources;
const path = 'img/myMod/icon.png';
resources.clear(path);
const url = await resources.load(path);
if (url !== false) document.querySelector('#myModIcon').src = url;
```

只需读取一张图时，也可以用 [loadImage](values.md#loadimage)。

### 冲突信息

```typescript
const diagnostics = maplebirch.infra.diagnostics;
console.table(diagnostics.conflicts);
```

`conflicts` 是上游合并冲突的快照，包含 `source`、`dataSource` 和重名的 `passages`、`scripts`、`styles` 数组。`undefined` 表示上游还没有结果。它表示同名资源冲突，不等同于补丁执行失败，也不表示已经定位冲突双方的具体源码。

### 补丁报告

```typescript
const failures = maplebirch.infra.diagnostics.patches.filter(item => item.status !== 'applied');
console.table(failures);
```

框架的 zone 源码适配、`maplebirch.host.modLoader.replace()` 和已有 Twine 脚本/样式替换会记录报告。每条包含 `kind`、`target`、`index`、`pattern`、`matches`、`applied`、`status`，必要时带 `expected`、`error`。`index` 是从 1 开始的补丁序号。整体资产或目标检查使用 0。

| 状态        | 含义                                 |
| ----------- | ------------------------------------ |
| `applied`   | 已执行替换                           |
| `unmatched` | 目标存在，源码未匹配                 |
| `missing`   | passage、资产或容器不存在            |
| `invalid`   | 配置无效，或 passage 放错 patch 分组 |
| `mismatch`  | 匹配数量与 `expected` 不符，未替换   |
| `error`     | 执行失败，原因见 error               |

同一 kind、target、index 保留最近结果。读取返回副本。`clearPatches()` 清空报告。此记录不涵盖第三方直接执行的补丁，也不是完整游戏行为验收。
