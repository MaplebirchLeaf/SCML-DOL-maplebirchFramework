# 综合示例 · 日程、记忆与一次性事件

[指南目录](../README.md) · [English](../../EN/guide/walkthrough.md)

本例扩展[快速开始](quickstart.md)中的 `SchoolNote`。日程决定对话是否可用，人物记忆记录玩家的选择，独立的存档字段控制一次性提醒。

## 快速示例

先完成快速开始，再把下列代码追加到对应文件。

**`framework.js`**

```javascript
// 追加到学校图书馆。只有原版日程确认人在场时才显示选项。
maplebirch.tool.addTo('Footer', {
  passage: 'School Library',
  widget: 'libraryReading'
});

maplebirch.dynamic.State.add('append', 'schoolNote:reading', {
  // 走廊和衣柜都不会消耗这次提醒。
  extra: { passage: ['Bedroom'] },
  cond: () => V.schoolNote.readLater === true,
  action: () => {
    // 先消费标记，再输出 widget。悉尼的记忆不受影响。
    V.schoolNote.readLater = false;
  },
  output: 'bookReminder'
});
```

**`widgets.twee`**

```twee
:: Library Reading [widget]
<<widget "libraryReading">>
  <<if maplebirch.npc.Schedule.get("Sydney").location is "library" and !$combat>>
    <<if !maplebirch.npc.memory("Sydney").has("library:asked")>>
      <<linkreplace "请悉尼推荐一本书">>
        <<set $schoolNote.readLater to true>>
        <<npcRemember "Sydney" "library:asked">>
        悉尼把一本书从还书篮里挑出来，递给你。
      <</linkreplace>>
    <</if>>
    <<npcRecall "Sydney" "library:asked">>
      悉尼朝还书篮看了一眼。“上次那本看完了吗？”
    <</npcRecall>>
  <</if>>
<</widget>>

:: Book Reminder [widget]
<<widget "bookReminder">>
  睡前还有时间读两页书。
<</widget>>
```

## 常用配置与场景

### 文件结构

保留 `boot.json`。将本页脚本和 Twee 代码分别追加到对应文件，重新打包。

已经登记过同名事件或 widget 时，用本页代码替换原定义。

```text
SchoolNote.mod.zip
├── boot.json       沿用快速开始中的依赖和路径
├── framework.js    追加图书馆入口和卧室事件
└── widgets.twee    追加对话与提醒
```

### 段落、区域与日程地点

进入学校图书馆并等待段落渲染完成，在控制台查询三个独立的值。

```javascript
// 段落渲染完成后，分别读取段落名、玩家所在地和悉尼的日程地点。
console.table({
  passage: SugarCube.State.passage,
  player: V.location,
  sydney: maplebirch.npc.Schedule.get('Sydney').location
});
```

| 数据来源       | 值班时的结果     | 用途                               |
| -------------- | ---------------- | ---------------------------------- |
| 当前段落       | `School Library` | 把 widget 放到这一页               |
| 玩家所在区域   | `school`         | 如果整座学校都能触发，才用这个条件 |
| 悉尼的日程地点 | `library`        | 决定值班对话是否可见               |

> [!TIP]
> 开局周日，悉尼的地点可能是 `temple`。等到学期内的周一下午三点再看。特殊剧情也会改变安排，最终以[原版日程的实际结果](../npc/schedule.md)为准。

### 注册入口与事件

在 `framework.js` 中把对话入口限定到 `School Library`。`append` 事件仅在进入 `Bedroom` 且 `readLater` 为 `true` 时触发。

`V.schoolNote` 已经由快速开始中的 `:variable` 回调创建。第一次点击前没有 `readLater` 字段，`cond` 就不会通过。

检查条件时只读取状态。

### 记录选择与显示提醒

在 `widgets.twee` 中添加以下段落。`<<linkreplace>>` 将记忆写入和提醒设置推迟到点击时。

示例不修改原版借书记录或物品栏。

`<<npcRecall>>` 在本次段落渲染时已经检查过一次。点击时只替换了链接，下次渲染这段对话，才会看见“上次那本看完了吗？”

。

> [!IMPORTANT]
> `bookReminder` 直接输出正文。`action` 在输出前已将 `readLater` 改回 `false`，如果在 widget 中再次判断这个字段，提醒就永远不会显示。

## 配置与 API 速查

### 验证触发条件

| 操作                 | 悉尼的记忆 | 卧室提醒 | 页面结果                   |
| -------------------- | ---------- | -------- | -------------------------- |
| 悉尼不在时进入图书馆 | 无         | 无       | 没有选项                   |
| 值班时进入并直接离开 | 无         | 无       | 下次还能请悉尼推荐         |
| 值班时点击推荐       | 有         | 待显示   | 当场看到递书的回应         |
| 先去别的地点         | 有         | 待显示   | 不会提前消耗提醒           |
| 第一次回卧室         | 有         | 已显示   | 出现阅读提醒               |
| 第二次回卧室         | 有         | 已显示   | 阅读提醒消失               |
| 再次见到值班的悉尼   | 有         | 已显示   | 出现追问，不再显示推荐链接 |

#### 点击与换页后的存档差异

用 DoL 0.5.14.1 的 `SugarCube.Save.serialize()` 导出，再用 `SugarCube.Save.deserialize()` 载入。把下面四个时点的存档分开比较。

| 导出时机                              | 载入时看见什么                       | 下一次进入卧室 |
| ------------------------------------- | ------------------------------------ | -------------- |
| 刚点完推荐链接，仍在图书馆            | 回到点击前，可以再次询问             | 没有阅读提醒   |
| 点击原版“离开图书馆”，到达 `Hallways` | 保留对话记忆，提醒仍在等待           | 提醒一次       |
| 第一次回卧室，提醒刚出现              | 重绘这一次进卧室的页面，仍能看见提醒 | 不再提醒       |
| 离开后第二次回卧室                    | 保留对话记忆，页面没有提醒           | 不再提醒       |

> [!WARNING]
> `<<linkreplace>>` 只更新眼前的链接。这里的导出方式会还原段落开始时的状态，再渲染一次。验证对话能否保存时，点完推荐后先走到走廊再导出。验证提醒是否只触发一次时，观察下一次进门的结果。

回到日程显示 `library` 的学校图书馆。控制台查询 `maplebirch.npc.memory('Sydney').history('library:asked').length`，结果应为 `1`。

再次渲染追问不会新增记录。

## 常见问题与排错

### 常见问题

- **对话入口未显示**　检查 `SugarCube.State.passage`、`T.sydney_location` 和 `V.combat`。再查[区域与段落过滤](../ui/zones.md)。
- **未点击就写入记忆**　检查 `<<npcRemember>>` 是否在链接正文里面。只预览选项不该写入[人物记忆](../npc/memory-and-social.md)。
- **提醒重复出现**　检查 `action` 和 `cond` 是否使用同一个字段。对照[事件执行顺序](../gameplay/events-passage.md#执行顺序)。
- **读档后进度消失**　检查初始化是否用整份对象覆盖了 `V.schoolNote`。对照[存档与读档](../core/storage.md)。
