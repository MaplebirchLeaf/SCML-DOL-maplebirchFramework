# 页面区域挂载

[指南目录](../README.md) · [English](../../EN/ui/zones.md)

通过区域挂载 UI，无需修改段落源码。修改原有源码请看[源码补丁](source-patch.md)。

## 按游戏界面选区域

| 简中界面        | English UI                             | `tool.addTo` 的第一个参数 |
| --------------- | -------------------------------------- | ------------------------- |
| 选项 → 模组设置 | Options → Mod Settings                 | `Options`                 |
| 选项 → 信息     | Options → Information                  | `Information`             |
| 作弊 → 模组作弊 | Cheats → Mod Cheats                    | `Cheats`                  |
| 统计 → 模组统计 | Stats → Mod Statistics                 | `Statistics`              |
| 日志            | Journal                                | `Journal`                 |
| 属性 → 核心属性 | Characteristics → Core Characteristics | `DegreesBox`              |
| 属性 → 技能     | Characteristics → Skills               | `SkillsBox`               |
| 社交 → 声誉     | Social → Reputation                    | `Reputation`              |
| 社交 → 知名度   | Social → Fame                          | `Fame`                    |

> [!NOTE]
> 侧栏按钮写「统计」（Stats），代码填 `Statistics`。在「属性」页签里找「核心属性」时，部分汉化版本把页签译为「特征」。

```mermaid
flowchart TD
    A["Header"] --> B["段落正文"]
    B --> C["BeforeLinkZone"]
    C --> D["链接区 · CustomLinkZone"]
    D --> E["AfterLinkZone"] --> F["Footer"]
```

## 快速示例

`twee/options.twee`

```twee
:: MyMod Options Widgets [widget]
<<widget "MyModOptions">>我的设置<</widget>>
```

`framework.js`

```javascript
maplebirch.tool.addTo('Options', 'MyModOptions');
```

将控件文件加入 `tweeFileList`，脚本加入 `additionFile` 与 `params.script`。

### 给统计页加一行

把这段放在 `framework.js`。打开侧栏的「统计」，切到模组页签。每次打开时读取当前存档。

```javascript
maplebirch.tool.addTo('Statistics', () => `已读书籍: ${V.myMod?.booksRead ?? 0}`);
```

## 常用配置与场景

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

固定挂载用静态 JSON；计算内容或注册回调用 JavaScript。JSON 条目本身不需要额外文件。

### widget 参数

#### widget 名称

最常用的写法是传入 widget 名称：

```javascript
maplebirch.tool.addTo('StatusBar', 'MyModStatus');
```

框架会在对应区域输出：

```twee
<<MyModStatus>>
```

#### 回调函数

可以直接传入函数：

```javascript
maplebirch.tool.addTo('Information', () => {
  return `当前位置：${V.location}`;
});
```

函数适合简单动态文本。复杂 UI 更推荐写成 SugarCube widget。

函数也可以只更新状态而不返回内容。返回 `undefined` 或 `null` 时，该区域不输出文字。

#### 配置对象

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

### 链接区域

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

数组第一项是链接位置索引，从 `0` 开始。负数从末尾计数，`-1` 表示最后一个链接，`-2` 表示倒数第二个链接。

第二项是 widget 名称或配置对象。

> [!NOTE]
> 索引只计算页面中可见的原有 `.macro-link`，不包括区域中新插入的链接。内容插在目标链接之前；链接行首的图标（`<<icon>>`、`<<getouticon>>` 等）与链接属于同一行，插入位置会落在图标之前，不会把图标与它的文字拆开。只有图标与链接之间仅隔源码空白（换行、缩进）时才这样处理，中间若有其它文本、`<br>` 或元素，图标不计入该行。非整数或超出范围的位置不插入内容。返回链接并不一定是页面最后一个链接，使用前需要核对页面顺序。

## 配置与 API 速查

| 字段      | 类型              | 必填 | 默认值 | 说明/示例             |
| --------- | ----------------- | ---- | ------ | --------------------- |
| `widget`  | string            | 是   | —      | 已有 SugarCube 控件名 |
| `passage` | string / string[] | 否   | 全部   | 仅允许指定段落名      |
| `exclude` | string[]          | 否   | 无     | 排除指定段落名        |
| `match`   | RegExp            | 否   | —      | JS 段落名匹配         |

### 常用区域

`zone` 必须使用下表中的名称。`passage`、`exclude`、`match` 都匹配 passage 标题。

`CustomLinkZone` 的位置是链接索引。

| 区域          | 位置             |
| :------------ | :--------------- |
| `Options`     | 选项页           |
| `Cheats`      | 作弊页           |
| `Information` | 选项 → 信息      |
| `Statistics`  | 统计页的模组页签 |

| `Header` | passage 页眉 |
| `Footer` | passage 页脚 |
| `StatusBar` | 侧边栏状态区域 |
| `MenuBig` | 大菜单按钮区域 |
| `MenuSmall` | 小菜单按钮区域 |
| `BeforeLinkZone` | 链接区之前 |
| `AfterLinkZone` | 链接区之后 |
| `CustomLinkZone` | 指定链接位置 |
| `Journal` | 日志页 |
| `CharaDescription` | 属性页的人物描述之后 |
| `StatusSocial` | 社交页自定义状态 |
| `NPCinit` | NPC 初遇初始化 |
| `NPCinject` | NPC 生成初始化 |

侧栏与属性页

| 区域                      | 位置           |
| :------------------------ | :------------- |
| `CaptionDescription`      | 侧边栏描述区域 |
| `CaptionAfterDescription` | 侧边栏描述之后 |
| `HintMobile`              | 移动端提示区域 |
| `MobileStats`             | 移动端状态区域 |
| `DegreesBonusDisplay`     | 属性加成显示前 |
| `DegreesBox`              | 核心属性之后   |
| `SkillsBonusDisplay`      | 技能加成显示前 |
| `SkillsBox`               | 技能框         |
| `SubjectBoxBonusDisplay`  | 学科加成显示前 |
| `SchoolSubjectsBox`       | 学科框         |
| `SchoolMarksText`         | 成绩文本       |
| `WeaponBox`               | 武器技能之后   |

社交页

| 区域               | 位置             |
| :----------------- | :--------------- |
| `ReputationModify` | 声誉显示修改区   |
| `Reputation`       | 声誉显示之后     |
| `FameModify`       | 知名度显示修改区 |
| `Fame`             | 知名度显示之后   |

#### 完整示例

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

## 常见问题与排错

- 不需要输出界面？用[生命周期](../core/lifecycle.md)里的 Init 或 State。
- 链接计数不符？只计可见的原始链接。
- Start 就能打开设置；在渲染前初始化默认值。
