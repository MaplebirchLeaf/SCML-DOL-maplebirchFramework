# 学校图书馆，从一句对话到下一次见面

[指南目录](README.md) · [English](../EN/library.md) · [上一节 · 卧室提醒](bedroom.md)

第一次请悉尼推荐一本书，悉尼从还书篮里抽出一本递给你。回到卧室，页面末尾多了一句“睡前还有时间读两页书”。再回卧室，这句提醒消失了。等你下次见到值班的悉尼，对方却记得问你读完没有。

这里有两件事要分别记。**悉尼记得这次对话，卧室只需要提醒一次。** 如果让两边共用一个开关，提醒一消失，悉尼也会把对话忘掉。

> [!NOTE]
> 这是一段模组对话。用到的是 DoL 的图书馆段落和悉尼日程。原版的借书记录、物品栏和人物日程都保持原样。

## 准备文件

接着[卧室提醒](bedroom.md)的 `SchoolNote` 往下写。保留原来的三个文件，把本页两段代码分别追加到脚本和 Twee 文件末尾，重新打包。已经复制过记忆或剧情事件专题中的同名示例时，用本页的版本替换它们。

```text
SchoolNote.mod.zip
├── boot.json       继续使用上一节的依赖和路径
├── framework.js    追加图书馆入口和卧室事件
└── widgets.twee    追加对话与提醒
```

## 第一步　确认谁在图书馆

在游戏里进入学校图书馆，打开控制台输入下面的代码。

```javascript
// 等原版段落渲染完再看。三个值分别回答“哪一页、玩家在哪、悉尼在哪”。
console.table({
  passage: SugarCube.State.passage,
  player: V.location,
  sydney: maplebirch.npc.Schedule.get('Sydney').location
});
```

| 查什么         | 值班时的结果     | 用在哪里                           |
| -------------- | ---------------- | ---------------------------------- |
| 当前段落       | `School Library` | 把 widget 放到这一页               |
| 玩家所在区域   | `school`         | 如果整座学校都能触发，才用这个条件 |
| 悉尼的日程地点 | `library`        | 决定值班对话是否可见               |

> [!TIP]
> 开局周日，悉尼的地点可能是 `temple`。等到学期内的周一下午三点再看。特殊剧情也会改变安排，最终以[原版日程的实际结果](npc/schedule.md)为准。

## 第二步　把入口和提醒放在不同的页面

把这段代码追加到 `framework.js`。图书馆每次渲染都要检查悉尼在不在，所以直接用 `Footer`。卧室的阅读提醒需要触发后就清除，所以选 `append`。

```javascript
// 追加到学校图书馆。只有原版日程确认人在场时才显示选项。
maplebirch.tool.zone.addTo('Footer', {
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

`V.schoolNote` 已经由上一节的 `:variable` 回调创建。第一次点击前没有 `readLater` 字段，`cond` 就不会通过。检查条件时只读取状态。

## 第三步　等玩家点击再写入

把下面两个 `[widget]` 段落追加到 `widgets.twee`。进入图书馆只会绘制链接。玩家点下链接后，`<<linkreplace>>` 才会执行里面的代码，把选项换成递书的回应。

```twine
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

`<<npcRecall>>` 在本次段落渲染时已经检查过一次。点击时只替换了链接，下次渲染这段对话，才会看见“上次那本看完了吗？”。

> [!IMPORTANT]
> `bookReminder` 直接输出正文。`action` 在输出前已将 `readLater` 改回 `false`，如果在 widget 中再次判断这个字段，提醒就永远不会显示。

## 第四步　检查新档、重访和读档

| 操作                   | 悉尼的记忆 | 卧室提醒 | 页面结果                   |
| ---------------------- | ---------- | -------- | -------------------------- |
| 悉尼不在时进入图书馆   | 无         | 无       | 没有选项                   |
| 值班时进门，看一眼就走 | 无         | 无       | 下次还能请悉尼推荐         |
| 值班时点击推荐         | 有         | 待显示   | 当场看到递书的回应         |
| 先去别的地点           | 有         | 待显示   | 不会提前消耗提醒           |
| 第一次回卧室           | 有         | 已显示   | 出现阅读提醒               |
| 第二次回卧室           | 有         | 已显示   | 阅读提醒消失               |
| 再次见到值班的悉尼     | 有         | 已显示   | 出现追问，不再显示推荐链接 |

### 同一次点击，为什么换页前后存档结果不同？

用 DoL 0.5.14.1 的 `SugarCube.Save.serialize()` 导出，再用 `SugarCube.Save.deserialize()` 载入。把下面四个时点的存档分开比较。

| 导出时机                              | 载入时看见什么                       | 下一次进入卧室 |
| ------------------------------------- | ------------------------------------ | -------------- |
| 刚点完推荐链接，仍在图书馆            | 回到点击前，可以再次询问             | 没有阅读提醒   |
| 点击原版“离开图书馆”，到达 `Hallways` | 保留对话记忆，提醒仍在等待           | 提醒一次       |
| 第一次回卧室，提醒刚出现              | 重绘这一次进卧室的页面，仍能看见提醒 | 不再提醒       |
| 离开后第二次回卧室                    | 保留对话记忆，页面没有提醒           | 不再提醒       |

> [!WARNING]
> `<<linkreplace>>` 只更新眼前的链接。这里的导出方式会还原段落开始时的状态，再渲染一次。验证对话能否保存时，点完推荐后先走到走廊再导出。验证提醒是否只触发一次时，观察下一次进门的结果。

回到日程显示 `library` 的学校图书馆。控制台查询 `maplebirch.npc.memory('Sydney').history('library:asked').length`，结果应为 `1`。再次渲染追问不会新增记录。

## 没看到预期结果时

- **连入口都没有**　检查 `SugarCube.State.passage`、`T.sydney_location` 和 `V.combat`。再查[区域与段落过滤](tool/zones.md#配置对象)。
- **进入页面就记住了**　检查 `<<npcRemember>>` 是否在链接正文里面。只预览选项不该写入[人物记忆](npc/memory.md)。
- **每次回卧室都提醒**　检查 `action` 和 `cond` 是否使用同一个字段。对照[事件执行顺序](dynamic/state.md#执行顺序)。
- **读档后进度消失**　检查初始化是否用整份对象覆盖了 `V.schoolNote`。对照[存档与读档](core/events.md#存档与读档)。
