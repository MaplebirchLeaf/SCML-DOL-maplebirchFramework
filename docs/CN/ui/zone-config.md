# Zone 区域配置

[指南目录](../README.md) · [English](../../EN/ui/zone-config.md) · [全部区域与位置](zones.md)

[侧栏按钮](#侧栏按钮) · [字段](#字段) · [段落筛选](#段落筛选) · [链接定位](#链接定位) · [初始化与回调](#初始化与回调) · [手动刷新](#手动刷新)

## 侧栏按钮

把下面两个文件放在 ZIP 根目录。进入卧室，点「社交」下方的「上课提醒」，可以查看明天是否上课。「统计 / 成就」下方还会多出一行「成绩 / 日志」。

**`boot.json`**

```json
{
  "name": "SchoolMenuDemo",
  "version": "1.0.0",
  "styleFileList": [],
  "scriptFileList": [],
  "tweeFileList": ["widgets.twee"],
  "imgFileList": [],
  "dependenceInfo": [{ "modName": "maplebirch", "version": ">=5.7.0" }],
  "addonPlugin": [
    {
      "modName": "maplebirch",
      "addonName": "maplebirchAddon",
      "modVersion": ">=5.7.0",
      "params": {
        "framework": [
          { "addto": "MenuBig", "widget": "SchoolMenu" },
          { "addto": "MenuSmall", "widget": "SchoolTools" }
        ]
      }
    }
  ]
}
```

**`widgets.twee`**

```twee
:: School Menu Widgets [widget]
<<widget "SchoolMenu">>
  <<lanButton ['School reminder', '上课提醒']>>
    <<maplebirchReplace 'SchoolNotes'>>
  <</lanButton>>
<</widget>>

<<widget "SchoolNotes">>
  <<if Time.isSchoolDay(Time.tomorrow)>>
    <<lanSwitch 'School tomorrow.' '明天上课。'>>
  <<else>>
    <<lanSwitch 'No school tomorrow.' '明天不用上课。'>>
  <</if>>
<</widget>>

<<widget "SchoolTools">>
  <<lanButton ['Grades', '成绩']>><<overlayReplace 'characteristics'>><</lanButton>>
  <<lanButton ['Journal', '日志']>><<overlayReplace 'journal'>><</lanButton>>
<</widget>>
```

`MenuBig` 输出一个按钮。`MenuSmall` 里两个按钮紧挨着写，沿用原版的并排样式。「成绩」打开包含学业表现的属性页。「上课提醒」打开自定义内容，详见 [maplebirchReplace](macros.md#maplebirchreplace)。

### 改用脚本挂载

保留 `widgets.twee`。将上例整个 `params` 换成 `{ "script": ["framework.js"] }`，在清单顶层加入 `"additionFile": ["framework.js"]`，再将以下文件放入 ZIP。两种方式选一种，重复登记会显示两次。

**`framework.js`**

```javascript
maplebirch.tool.addTo('MenuBig', 'SchoolMenu');
maplebirch.tool.addTo('MenuSmall', 'SchoolTools');
```

## 字段

`addonPlugin[].params.framework` 接受一个对象或对象数组。每次挂载写一对 `addto` 和 `widget`。脚本里的方法名是 `addTo`，注意大写的 T。下例是整个 `params` 的值，使用前面的 `SchoolNotes`。

```json
{
  "framework": {
    "addto": "Journal",
    "widget": { "widget": "SchoolNotes", "passage": ["Bedroom", "School Library"] }
  }
}
```

| 所在层级         | 字段      | 类型                   | 省略时的行为                                                                   |
| ---------------- | --------- | ---------------------- | ------------------------------------------------------------------------------ |
| `framework` 条目 | `addto`   | string                 | 挂载必填。使用[区域 ID](zones.md)，区分大小写                                  |
| `framework` 条目 | `widget`  | string、对象或定位数组 | 挂载必填。字符串写 `SchoolMenu`，不加 `<< >>`。定位数组只用于 `CustomLinkZone` |
| `widget` 对象    | `widget`  | string                 | 必填。写 widget 名。函数形式写唯一标识                                         |
| `widget` 对象    | `passage` | string 或 string[]     | 不限段落。多个标题匹配任一项，空数组也表示不限                                 |
| `widget` 对象    | `exclude` | string[]               | 不排除。命中后直接跳过                                                         |
| `widget` 对象    | `match`   | RegExp，仅 JS          | 不检查正则。JSON 字符串不会变成正则                                            |
| `widget` 对象    | `type`    | `'function'`，仅 JS    | 按普通 widget 名调用                                                           |
| `widget` 对象    | `func`    | `() => unknown`，仅 JS | 使用 `type: 'function'` 时提供同步回调，见[回调示例](#初始化与回调)            |

> [!IMPORTANT]
> 上例外层 `widget` 指定挂载内容，内层 `widget` 指定名称。`passage` 等条件放在内层。挂多个控件时用 `framework` 数组，每项写一对字段。`widget: ["A", "B"]` 不能表示两个控件。

## 段落筛选

在 `framework.js` 中使用 `maplebirch.tool.addTo(zone, ...widgets)`。同一区域的多项按登记顺序执行。每次渲染重新判断段落。

```javascript
// 卧室和学校都显示。图书馆有自己的提示，排除它。
maplebirch.tool.addTo('Footer', {
  widget: 'SchoolNotes',
  match: /^(Bedroom$|School( |$))/,
  exclude: ['School Library']
});
```

先排除 `exclude`，再检查 `match` 和 `passage`。同时填写时两项都得通过。标题使用 DoL 段落名，大小写要一致。只需要几个固定地点时，写 `passage: ['Bedroom', 'School Library']` 即可。

## 链接定位

假设正文有三行可见链接。图中的数字是同一行的两种写法，任选其一。

```text
BeforeLinkZone
  0 或 -3  → 第一行链接之前
  1 或 -2  → 第二行链接之前
  2 或 -1  → 最后一行链接之前
原文末尾的说明
AfterLinkZone
```

以下片段分别演示不同写法。只选需要的位置。

```javascript
const { tool } = maplebirch;
tool.addTo('BeforeLinkZone', { widget: 'SchoolNotes', passage: 'Bedroom' });
tool.addTo('CustomLinkZone', [1, { widget: 'SchoolMenu', passage: 'Bedroom' }]);
tool.addTo('AfterLinkZone', { widget: 'SchoolTools', passage: 'Bedroom' });
```

在 `boot.json` 里把按钮放到卧室最后一个可见链接之前，整个 `params` 写成下面这样。

```json
{
  "framework": {
    "addto": "CustomLinkZone",
    "widget": [-1, { "widget": "SchoolMenu", "passage": "Bedroom" }]
  }
}
```

| `CustomLinkZone` 的单个参数                                      | 位置                     |
| ---------------------------------------------------------------- | ------------------------ |
| `'SchoolMenu'` 或 `{ widget: 'SchoolMenu', passage: 'Bedroom' }` | 默认 `0`                 |
| `[2, 'SchoolMenu']`                                              | 第三个链接之前           |
| `[-1, { widget: 'SchoolMenu', passage: 'Bedroom' }]`             | 仅卧室，最后一个链接之前 |
| `{ widget: [-1, 'SchoolMenu'], passage: 'Bedroom' }`             | 上一行的 JS 对象写法     |

- 只数 `#passage-content` 中原有、可见且占据空间的 `.macro-link`。同一位置的多个控件按登记顺序显示。插入项不参与这次计数。
- 使用整数。越界和小数位置跳过。`-1` 表示最后一个链接之前，想放在整段正文之后用 `AfterLinkZone`。没有可见链接时，三个区域都不显示。
- 框架寻找目标所在行的开头，紧邻的图标与链接会一起保留。多个链接挤在同一行时，要按实际排版检查位置。
- `CustomLinkZone` 不接受裸函数。动态内容放进 widget，或把 `type` 与 `func` 放进定位数组的配置对象里。

## 初始化与回调

`tool.onInit('SchoolSetup')` 将已定义的 widget 挂到 `Init`。`tool.onInit(fn)` 在 `:storyinit` 运行一次函数。存档默认值使用 `State` 或 `:variable`，两者选一种。

```javascript
// 只填缺失值，保留玩家已取消的勾选。
maplebirch.tool.addTo('State', () => {
  V.schoolNote ??= { show: true };
});

// 没有筛选条件时直接传函数。打开模组统计时读取最新值。
maplebirch.tool.addTo('Statistics', () => `学业表现 ${V.school}`);
```

需要同时指定段落和回调时，给函数一个带模组前缀的唯一名称。重名会共用回调，函数没有位置参数。返回的字符串会作为 Wiki 文本渲染，`null` 和 `undefined` 不显示内容。

```javascript
maplebirch.tool.addTo('StatusBar', {
  widget: 'SchoolMenuDemo:tomorrow',
  passage: 'Bedroom',
  type: 'function',
  func: () => {
    if (V.schoolNote?.show && Time.isSchoolDay(Time.tomorrow)) return '<<SchoolNotes>>';
  }
});
```

需要具名 NPC 的姓名和场景下标时，直接使用带参数的事件。

```javascript
maplebirch.on(':npcInit', name => console.log('首次初始化', name));
maplebirch.on(':npcInject', (name, index) => console.log(name, index, V.NPCList[index]));
```

## 手动刷新

框架在 `:storyready` 和 `:passagedisplay` 处理链接。仅在脚本替换了正文里的链接、没有切换段落时，才需要手动重新定位。

```javascript
// 在替换操作完成后运行一次。会移除旧的链接区域再重新检测。
const found = maplebirch.tool.link.apply({ debug: true });
console.log(found);
```

`tool.link.apply(options)` 返回是否找到可见链接。以下选项只覆盖本次调用。自定义容器也会清除页面上原有的链接区域。

| 选项                        | 默认值与用途                                                                   |
| --------------------------- | ------------------------------------------------------------------------------ |
| `containerId`               | `'passage-content'`，元素 ID 不带 `#`                                          |
| `linkSelector`              | `'.macro-link'`，在容器内选择目标的 CSS 选择器                                 |
| `beforeMacro`、`afterMacro` | 各自返回 Wiki 源码的函数，默认读取对应区域                                     |
| `customMacro`               | 返回 `{ position, macro }[]` 的函数，默认从 `CustomLinkZone` 按位置分组        |
| `zoneStyle`                 | 外层容器样式，初始 `display: 'none'`、`verticalAlign: 'top'`，填充后按内容显隐 |
| `onBeforeApply`             | 默认空，移除旧区域前调用 `() => void`                                          |
| `onAfterApply`              | 默认空，完成后调用 `(found, config) => void`                                   |
| `debug`                     | 默认 `false`，启用链接定位日志                                                 |

[查看已登记的区域和待执行内容](zones.md#排查位置) · [完整加载配置](../core/boot.md) · [双语按钮和链接](macros.md#lanbutton) · [区域默认内容与源码补丁](source-patch.md#注入配置)
