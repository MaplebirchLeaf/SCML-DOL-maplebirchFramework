# 快速开始

[指南目录](../README.md) · [English](../../EN/guide/quickstart.md)

用三个文件创建一个可安装的模组。示例在 `Bedroom` 段落末尾显示上课提醒，在选项页添加开关，并将选择保存在存档中。

## 快速示例

**`framework.js`**

```javascript
// 只在这份存档还没有选项时提供默认值。读档时保留玩家选过的 false。
maplebirch.on(':variable', () => {
  V.schoolNote ??= { show: true };
});

// 这里传 widget 的名字，实际文字在 widgets.twee。
maplebirch.tool.addTo('Footer', { passage: 'Bedroom', widget: 'schoolNote' });
maplebirch.tool.addTo('Options', 'schoolNoteOptions');
```

**`widgets.twee`**

```twee
:: School Note Widgets [widget]
<<widget "schoolNote">>
  <<if $schoolNote.show>>
    <div id="school-note">
      <<if Time.isSchoolDay(Time.tomorrow)>>
        <span class="gold">明天上课。</span>
      <<else>>
        明天不用上课。
      <</if>>
    </div>
  <</if>>
<</widget>>

<<widget "schoolNoteOptions">>
  <label><<checkbox "$schoolNote.show" false true autocheck>>在卧室显示上课提醒</label>
<</widget>>
```

**`boot.json`**

```json
{
  "name": "SchoolNote",
  "version": "0.1.0",
  "styleFileList": [],
  "scriptFileList": [],
  "tweeFileList": ["widgets.twee"],
  "imgFileList": [],
  "additionFile": ["framework.js"],
  "dependenceInfo": [{ "modName": "maplebirch", "version": ">=5.7.0" }],
  "addonPlugin": [
    {
      "modName": "maplebirch",
      "addonName": "maplebirchAddon",
      "modVersion": ">=5.7.0",
      "params": { "script": ["framework.js"] }
    }
  ]
}
```

## 常用配置与场景

### 文件结构

`SchoolNote.mod.zip` 的根目录包含以下文件。

```text
SchoolNote.mod.zip
├── boot.json
├── framework.js
└── widgets.twee
```

```mermaid
flowchart TD
    A["boot.json"] --> B["params.script → framework.js"]
    A --> C["tweeFileList → widgets.twee"]
    B --> D["Options → schoolNoteOptions"]
    C --> D
    D -->|"勾选时保存 true"| E["$schoolNote.show"]
    E -->|"进入 Bedroom 时读取"| F["Footer → schoolNote"]
```

### 修改提醒

可选。用下列内容替换整个 `framework.js`，其余两个文件不变。

```javascript
// 初次安装时默认关闭。已经保存的选项保持原值。
maplebirch.on(':variable', () => {
  V.schoolNote ??= { show: false };
});

// 仍用同一个 widget，改在卧室和学校图书馆的段落开头显示。
maplebirch.tool.addTo('Header', {
  passage: ['Bedroom', 'School Library'],
  widget: 'schoolNote'
});
maplebirch.tool.addTo('Options', 'schoolNoteOptions');
```

### 打包与加载

将三个文件压缩为 ZIP，通过 ModLoader 安装并启用。`tweeFileList` 列出 Twee 文件，`additionFile` 包含脚本，`params.script` 指定由框架执行的脚本。

> [!IMPORTANT]
> 加载列表中先放框架，再放 `SchoolNote`。本例需要框架 `5.7.0` 或更高版本。`dependenceInfo` 和 `modVersion` 应填写相同的版本范围。避免把同一脚本再写进 `scriptFileList`。

## 配置与 API 速查

### 验证显示与存档

使用第一版 `framework.js` 验证。开关在「选项」→「模组设置」底部。

| 操作                   | 预期结果           | 检查项                                     |
| ---------------------- | ------------------ | ------------------------------------------ |
| 进入卧室               | 页面末尾出现一句话 | `SugarCube.State.passage` 是否为 `Bedroom` |
| 走出卧室               | 提醒消失           | 是否误把 `passage` 填成地点名              |
| 关闭选项并再次进入卧室 | 提醒消失           | `V.schoolNote.show` 是否为 `false`         |
| 存档后刷新并读档       | 选项仍然关闭       | 初始化是否覆盖了玩家的选择                 |
| 打开选项，睡一晚       | 按新的明天重新判断 | 用 `Time.isSchoolDay(Time.tomorrow)` 核对  |

如提醒与预期不符，在卧室的控制台检查段落名与原版日历。

```javascript
// 人在卧室时，标题应该是 Bedroom。汉化界面也用内部标题。
console.log(SugarCube.State.passage);
// 读游戏日历。周末、假期和跨月都由 DoL 判断。
console.log(Time.tomorrow, Time.isSchoolDay(Time.tomorrow));
// 对照今天是否上课。
console.log(Time.schoolDay);
```

## 常见问题与排错

### 相关接口

下一篇 [综合示例](walkthrough.md) 使用同一模组演示日程条件、人物记忆和一次性提醒。

[页面区域](../ui/zones.md) · [时间事件](../gameplay/events-time.md) · [双语文本](../ui/macros.md) · [模组加载](../core/boot.md)

- 无显示时先检查段落内部名。
- 开关读档后被重置时，检查初始化是否覆盖旧值。
- 依赖不满足时，先加载框架再加载示例。
