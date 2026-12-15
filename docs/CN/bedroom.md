# 在孤儿院卧室显示明天的上课提醒

[指南目录](README.md) · [English](../EN/bedroom.md)

新游戏开始后，回到孤儿院的卧室。我们要在正文下方显示一行字，告诉玩家明天是否上课。玩家可以在选项页关掉它。

原版已经知道明天是不是上课日。打开游戏控制台，分别试试这三行。

```javascript
// 人在卧室时，标题应该是 Bedroom。汉化界面也用内部标题。
console.log(SugarCube.State.passage);
// 读游戏日历。周末、假期和跨月都由 DoL 判断。
console.log(Time.tomorrow, Time.isSchoolDay(Time.tomorrow));
// 对照今天是否上课。
console.log(Time.schoolDay);
```

> [!NOTE]
> `Time` 是 DoL 的游戏时钟。这里在进入卧室时读取一次即可。要在玩家睡过午夜后结算一次奖励，才需要[时间事件](dynamic/time.md)。

## 先让提醒在正确的页面出现

把脚本保存为 `framework.js`。`Footer` 在段落末尾运行，`passage` 把显示范围限定在卧室。打开衣柜或走到走廊时，这一行就会消失。

```javascript
// 只在这份存档还没有选项时提供默认值。读档时保留玩家选过的 false。
maplebirch.on(':variable', () => {
  V.schoolNote ??= { show: true };
});

// 这里传 widget 的名字，实际文字在 widgets.twee。
maplebirch.tool.zone.addTo('Footer', { passage: 'Bedroom', widget: 'schoolNote' });
maplebirch.tool.zone.addTo('Options', 'schoolNoteOptions');
```

保存下面的内容为 `widgets.twee`。两个 widget 共用 `$schoolNote.show`。选项改变后，下一次进入卧室就能看到结果。

```twine
:: School Note Widgets [widget]
<<widget "schoolNote">>
  <<if $schoolNote.show>>
    <div id="school-note">
      <<if Time.isSchoolDay(Time.tomorrow)>>
        <span class="gold">明天上课。睡前记得看看校服放在哪里。</span>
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

## 装进 ModLoader

把下面的 `boot.json` 和刚才两个文件放在压缩包根目录。`tweeFileList` 交给 ModLoader 编译，`additionFile` 把脚本收进包，`params.script` 让框架执行脚本。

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

> [!IMPORTANT]
> 加载列表中先放框架，再放 `SchoolNote`。本例需要框架 `5.7.0` 或更高版本。`dependenceInfo` 和 `modVersion` 应填写相同的版本范围。避免把同一脚本再写进 `scriptFileList`。

## 从新档走一遍

| 操作                   | 应该看到什么       | 没出现时先查哪里                           |
| ---------------------- | ------------------ | ------------------------------------------ |
| 进入卧室               | 页面末尾出现一句话 | `SugarCube.State.passage` 是否为 `Bedroom` |
| 走出卧室               | 提醒消失           | 是否误把 `passage` 填成地点名              |
| 关闭选项并再次进入卧室 | 提醒消失           | `V.schoolNote.show` 是否为 `false`         |
| 存档后刷新并读档       | 选项仍然关闭       | 初始化是否覆盖了玩家的选择                 |
| 打开选项，睡一晚       | 按新的明天重新判断 | 用 `Time.isSchoolDay(Time.tomorrow)` 核对  |

## 接下来改哪里

- 想把提醒放到原版任务提示下面，查 [`CaptionDescription`](tool/zones.md)。
- 想在首次回家时只提示一次，查 [`append` 事件](dynamic/state.md)。
- 想沿用中英文切换，查 [`lanSwitch`](tool/macros.md#lanswitch)。
- 想给模组加图片、音乐或第二个脚本，查 [`boot.json`](core/boot.md)。
