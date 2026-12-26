# 剧情事件

[指南目录](../README.md) · [English](../../EN/gameplay/events-passage.md)

`maplebirch.dynamic.State` 在段落正文之前检查 `gate`，在正文之后检查 `append`。在启动脚本或模块的 `preInit()` 中登记一次。

固定显示的内容可直接使用[页面区域](../ui/zones.md)。

在 `boot.json` 里只声明脚本加载路径；此处的事件或动作由 JS 注册，没有对应的静态配置。

[触发条件与状态更新](#触发条件与状态更新) · [事件注册](#事件注册) · [配置字段](#配置字段) · [页首事件](#页首事件) · [页尾事件](#页尾事件)

## 快速示例

**`framework.js`：** 通过 [`params.script`](../core/boot.md) 加载，并将此文件加入 `additionFile`。

```javascript
maplebirch.dynamic.State.add('append', 'myMod:bedroomLog', {
  extra: { passage: ['Bedroom'] },
  action: () => maplebirch.log('Bedroom visited')
});
```

## 登记事件与判断条件

### 触发条件与状态更新

> [!IMPORTANT]
> 条件可能被重复查询。将数值变化和物品消耗放在 `action` 或点击回调中。

| 环节            | 负责什么                 | 本页提醒示例                 |
| :-------------- | :----------------------- | :--------------------------- |
| 存档初始化      | 补缺失的状态，不重置进度 | `noticePending` 默认 `false` |
| 实际行动        | 让事件进入待处理状态     | 行动成功后设为 `true`        |
| `cond`          | 查询资格与页面范围       | 读取待处理标记               |
| `action`        | 同步结算或清除待处理标记 | 派发后设为 `false`           |
| `output` widget | 显示结果或提供后续行动   | 提醒文本与必要出口           |

### 事件注册

```javascript
maplebirch.dynamic.State.add('gate', 'myMod:notice', options);
maplebirch.dynamic.State.remove('gate', 'myMod:notice');
```

注册、注销均返回是否成功。`gate` 和 `append` 分别保存自己的事件，同类事件 ID 不能重复。

#### 执行顺序

```mermaid
flowchart TD
    A["段落开始：触发 gate"] --> B["按 priority 从高到低排序 gate 事件"]
    B --> C["执行命中的非截断事件：运行 action 并收集输出"]
    C --> D["复查命中的截断候选 (forceExit)"]
    D --> E{"产生输出且仍要求截断?"}
    E -- 是 --> F["追加输出与 exitAll（终止原段落正文）"]
    E -- 否 --> G["渲染段落正文"]
    G --> H["段落结束：触发 append"]
    H --> I["按 priority 从高到低执行命中的 append 事件"]
```

`gate` 默认不截断。所有命中的非截断事件按优先级从高到低执行 `action` 并收集输出。

`forceExit` 为真的候选留到最后，重新检查条件，第一个实际输出并要求截断的事件结束当前正文。没有输出的 `action` 不会单独截断页面。

> [!IMPORTANT]
> `cond` 与函数形式的 `forceExit` 应为无副作用的判断，可能被重复检查。影响后续事件资格的状态修改放在 `action`，不要依赖尚未渲染的 `output` 宏。

`append` 在正文末尾收集输出，不用于页首提醒。两类事件都可以只配置 `action`。

> [!NOTE]
> `once: true` 表示事件触发后从本次运行的注册表移除，不是持久化存档标记。如果提醒只能在该存档显示一次，还应自行记录已读状态。

## 配置与 API 速查

### 配置字段

| 字段            | 类型               | 必填 | 默认值  | 说明/示例                                  |
| --------------- | ------------------ | ---- | ------- | ------------------------------------------ |
| `output`        | `string`           | 否   | —       | 要渲染的 widget 名称，不是任意 Twine 文本  |
| `action()`      | `callback`         | 否   | —       | 同步执行状态修改                           |
| `cond`          | `predicate(s)`     | 否   | —       | 可传一个判断函数或一组函数，全部通过才触发 |
| `cooldown`      | `number`           | 否   | `0`     | 同一事件两次成功触发之间的游戏秒数         |
| `priority`      | `number`           | 否   | `0`     | 数值较大者先执行                           |
| `once`          | `boolean`          | 否   | `false` | 触发后移除本次运行的注册                   |
| `forceExit`     | `boolean/callback` | 否   | `false` | 布尔值或函数，只对 `gate` 截断有效         |
| `extra.passage` | `string[]`         | 否   | —       | 只在指定标题数组中触发                     |
| `extra.exclude` | `string[]`         | 否   | —       | 排除指定标题数组                           |
| `extra.match`   | `RegExp`           | 否   | —       | 用正则匹配 passage 标题                    |

所有范围条件共同生效。条件或动作报错会记录到框架诊断。

下例在周末且 `V.myMod.open` 为真时显示咖啡馆提示。两次触发至少间隔一小时。

```javascript
maplebirch.dynamic.State.add('append', 'cafe:tip', {
  extra: { passage: ['Cafe'] },
  cond: [() => maplebirch.dynamic.Time.matches({ weekDay: [1, 7] }), () => V.myMod?.open],
  cooldown: 3600,
  output: 'cafeTip'
});
```

剧情、时间和天气事件都支持 `cooldown`，计时随存档恢复。天气事件只限制再次进入。

用 `once` 在本次运行中移除事件，永久完成的任务在模组存档里单独记录。

#### 检查剩余冷却时间

在游戏中运行下面的脚本，查看上例还要等多少秒。`State.events.gate` 和 `State.events.append` 可以按 ID 查登记状态。直接调用 `State.trigger` 会执行这一组符合条件的事件，消耗冷却和一次性机会。

```javascript
const { dynamic } = maplebirch;
const id = 'cafe:tip';
if (dynamic.State.events.append.has(id)) {
  const { last } = dynamic.timer('append:' + id);
  const now = dynamic.now;
  const remaining = last == null || now < last ? 0 : Math.max(0, last + 3600 - now);
  console.log(remaining);
}
```

DoL 的 `dynamic.now` 是游戏时间戳，单位为秒。`timer('组名:事件ID')` 首次查询会在当前进度中建一条记录。`last` 是启用冷却后上次成功触发的时间。尚未触发或时间退回到 `last` 之前时，无须等待。剩余时间为零时仍须满足段落和剧情条件。

### 页首事件

先在模组的状态初始化中创建 `V.myMod`。脚本注册判断，Twee 定义输出 widget：

```javascript
maplebirch.dynamic.State.add('gate', 'myMod:notice', {
  // 写 widget 名即可，框架会生成 <<myModNotice>>。
  output: 'myModNotice',
  cond: () => V.myMod?.noticePending === true,
  action: () => {
    // 先消费这次提醒。下次进入页面时 cond 就会返回 false。
    V.myMod.noticePending = false;
  },
  forceExit: false,
  extra: {
    exclude: ['Start', 'Start2']
  }
});
```

```twee
:: My Mod Notices [widget]
<<widget 'myModNotice'>>
  <span class='teal'>你有一件事情需要处理。</span><br><br>
<</widget>>
```

这里的 `action` 会先清除标记，再渲染输出 widget，所以它记录的是这条提醒已交给页面显示。widget 直接输出文本即可；如果再次检查 `noticePending`，反而会因为标记已经清除而把提醒藏起来。

玩家是否亲自确认，还需要下面这样的点击处理。

如果提醒需要玩家确认，将上面注册中的 `action` 删除，保留 `cond`，并把 widget 改为：

```twee
:: My Mod Notices [widget]
<<widget 'myModNotice'>>
  <span class='teal'>你有一件事情需要处理。</span>
  <<linkreplace '知道了'>>
    <<set $myMod.noticePending to false>>
    已确认。
  <</linkreplace>>
  <br><br>
<</widget>>
```

> [!TIP]
> 这两种消费方式二选一，不要同时登记同名事件。后一种在点击前会保留待处理状态，重新进入符合条件的页面或读回未确认的存档时仍会提醒。状态事件只负责检查和输出，不提供持久化的“已读”机制。页内 `linkreplace` 不会创建新历史段落；若确认必须随本次操作进入存档快照，应在真正离开提示场景的链接中清除标记。

#### 替换正文与保留出口

```javascript
maplebirch.dynamic.State.add('gate', 'myMod:encounter', {
  output: 'myModEncounter',
  cond: () => V.myMod?.encounterPending === true,
  // 这个 widget 会接管正文，必须在里面给玩家提供出口。
  forceExit: true,
  priority: 10,
  extra: {
    passage: ['My Mod Road']
  }
});
```

> [!WARNING]
> `forceExit` 截断段落时，输出 widget 必须提供完整场景和可用出口，否则玩家会被卡在当前页面。示例的目标 passage 由模组提供，不是原版地点：

```twee
:: My Mod Encounters [widget]
<<widget 'myModEncounter'>>
  有人挡住了去路。<br><br>
  <<link '离开' 'My Mod Safe Place'>>
    <<set $myMod.encounterPending to false>>
  <</link>>
<</widget>>
```

### 页尾事件

`append` 在段落末尾输出结果。一次性提醒用存档字段记录是否待显示。

以下脚本和 widget 摘自[综合示例](../guide/walkthrough.md)，在确认选择时将 `$schoolNote.readLater` 设为 `true`。

```javascript
maplebirch.dynamic.State.add('append', 'schoolNote:reading', {
  extra: { passage: ['Bedroom'] },
  cond: () => V.schoolNote.readLater === true,
  action: () => {
    V.schoolNote.readLater = false;
  },
  output: 'bookReminder'
});
```

```twee
:: Book Reminder [widget]
<<widget "bookReminder">>
  睡前还有时间读两页书。
<</widget>>
```

## 常见问题与排错

- 为什么没有阻断？门控必须生成 widget 输出，且重查后仍要求退出。
- 读档后为何又触发？`once` 只影响运行时，不记录存档进度。
- 能在条件中改变量吗？用 `action`；资格可能重复检查。
