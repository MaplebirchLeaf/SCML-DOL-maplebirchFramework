# 时间事件

[指南目录](../README.md) · [English](../../EN/gameplay/events-time.md)

用游戏时钟做跨日重置、周期结算和改耗时；天气变化请看[天气事件](events-weather.md)。

在 `boot.json` 里只声明脚本加载路径；此处的事件或动作由 JS 注册，没有对应的静态配置。

[时间事件](#时间事件) · [日期与周期条件](#日期与周期条件) · [调整行动耗时](#调整行动耗时) · [时间回退](#时间回退) · [时间事件参数](#时间事件参数)

## 快速示例

**`framework.js`：** 通过 [`params.script`](../core/boot.md) 加载，并将此文件加入 `additionFile`。

```javascript
maplebirch.dynamic.Time.add('onDay', 'myMod:newDay', {
  exact: true, // 跨过午夜即可，不要求恰好停在午夜。
  action: () => maplebirch.log('日期已变更')
});
```

## 时间事件与耗时

### 时间事件

时间事件只计算游戏内经过的时间。以下示例将累计进度保存在 `V.myMod.time`，初始化方法见[事件与存档](../core/lifecycle.md)。

#### 注册与执行顺序

```javascript
maplebirch.dynamic.Time.add('onDay', 'myMod:newDay', {
  action: data => {
    maplebirch.log(
      `游戏日期已变为 ${data.currentDate.year}-${data.currentDate.month}-${data.currentDate.day}`
    );
  },
  // 只在跨过日期边界时触发。即使最后停在 00:10 也算跨日。
  exact: true,
  priority: 5
});
```

同一类型的 ID 必须唯一；重复登记返回 `false`，不会替换原事件。注销时需要类型和 ID：

```javascript
maplebirch.dynamic.Time.remove('onDay', 'myMod:newDay');
```

正常推进的顺序是：

```mermaid
flowchart LR
    A["onBefore (读取/调整 passed)"] --> B["原版 Time.pass(seconds)"]
    B --> C["onThread"]
    C --> D["单位事件: onYear -> onMonth -> onWeek -> onDay -> onHour -> onMin -> onSec"]
    D --> E["onAfter"]
```

单位事件只有符合本次经过时间／跨界条件时才运行；累积事件另见后文。`priority` 数值越大，同一类型中越先执行，不能靠优先级让 `onAfter` 跑到 `onBefore` 前。

| 类型                                   | 用途                                 |
| :------------------------------------- | :----------------------------------- |
| `onBefore`                             | 推进前读取旧日期，必要时调整本次耗时 |
| `onThread`                             | 已推进时间，在单位事件前处理         |
| `onSec`、`onMin`、`onHour`             | 处理秒、分钟、小时变化               |
| `onDay`、`onWeek`、`onMonth`、`onYear` | 处理日期或更大单位变化               |
| `onAfter`                              | 所有单位事件之后处理                 |
| `onTimeTravel`                         | 时间旅行后处理，不代替正常时间事件   |

#### 经过时间与跨越边界

默认单位事件会在经过至少一个完整单位，或跨过该单位边界时检查。`exact: true` 只保留跨界情况，不保证最后停在整点。

| 一次推进        | `changes.hour` | `exactPoints.hour` | `onHour` 的行为                      |
| :-------------- | :------------- | :----------------- | :----------------------------------- |
| `10:10 → 10:30` | `0`            | `false`            | 普通事件不执行，累积事件仍可累加时间 |
| `10:50 → 11:10` | `0`            | `true`             | 检查一次，也满足 `exact: true`       |
| `10:10 → 13:10` | `3`            | `true`             | 检查一次，不自动执行三次             |

> [!IMPORTANT]
> `23:50 → 次日 00:10` 可以触发跨日事件，但最终分钟为 `10`。再判断 `hour === 0 && minute === 0` 会漏掉它。日刷新应依据跨日，而不是要求最终恰好停在午夜。
>
> 回调中的 `currentDate` 是最终日期。需要对一次跨过三天的生产逐天结算时，必须由模组设计补算过程，不能把一次回调当作三个历史日期的独立回调。

#### 跨日重置

先在 `framework.js` 里准备好存档字段。后面的几个例子会沿用这些字段：

```javascript
// 新档从零开始。读档后继续累计已经用掉的时间。
maplebirch.on(':variable', () => {
  V.myMod ??= {};
  V.myMod.time ??= {};
  V.myMod.time.helpUsed ??= false;
  V.myMod.time.rewardCount ??= 0;
  V.myMod.time.halfDuration ??= false;
});
```

然后在同一脚本中登记：

```javascript
maplebirch.dynamic.Time.add('onDay', 'myMod:resetHelp', {
  action: () => {
    V.myMod.time.helpUsed = false;
  },
  exact: true
});
```

玩家真正完成帮助行动时，把 `$myMod.time.helpUsed` 设为 `true`，并在显示入口和点击时都检查这个标记。下一次正常推进跨过日期边界，它就会恢复为 `false`。

即使一次跳过三天，这里也只需重置一次，因为这个功能没有补发奖励。

`helpUsed` 随存档保存，事件注册在每次启动时重建。时间旅行只触发 `onTimeTravel`，不会执行这个跨日刷新。

如果玩法允许通过时间旅行刷新，需要在时间旅行事件中明确实现该策略。

#### 累计时间与余量

```mermaid
flowchart LR
  A["推进游戏时间"] --> B["叠加本次跨过的单位"]
  B --> C{"达到周期且满足可选跨界条件？"}
  C -- "否" --> D["保存累计值"]
  C -- "是" --> E["取完整周期数，保留余量"]
  E --> F["检查日期、条件与冷却"]
  F --> G{"允许触发？"}
  G -- "是" --> H["回调一次，传入 count"]
  G -- "否" --> I["跳过；完整周期不补发"]
```

以下使用框架自带的累积器，接在初始化后运行：

```javascript
maplebirch.dynamic.Time.add('onHour', 'myMod:elapsedReward', {
  action: data => {
    // 一次推进 25 小时会收到一次回调，count 为 2，剩下 5 小时留给下一次。
    V.myMod.time.rewardCount += data.triggeredByAccumulator.count;
  },
  accumulate: {
    unit: 'hour',
    target: 10
  }
});
```

一次推进 `25` 小时，`count` 为 `2`，剩下 `5` 小时留在累积器。这里仅记录应结算次数；接入钱或物品前，应在本分支实现自己的实际结算。

> [!NOTE]
> 剩余的 5 小时随存档保存。达到门槛时先扣除完整周期，再检查日期、条件和冷却。错过的次数不会补发。秒到周按经过的秒数累计，月和年按日历变化累计。

### 日期与周期条件

用 `date` 判断行动结束时的日期。例如，店铺周末营业，每小时最多提示一次。

```javascript
const clock = maplebirch.dynamic.Time;
const weekend = { weekDay: [1, 7] };
clock.add('onAfter', 'cafe:open', {
  date: weekend,
  cooldown: 3600,
  action: () => {
    V.myMod.time.notice = true;
  }
});
```

`date` 里的条件都要满足。省略的日期字段不限制。

| 字段                     | 写法                                                                                   |
| ------------------------ | -------------------------------------------------------------------------------------- |
| `year` / `month` / `day` | 分别匹配年、月、日。`{ month: 9, day: 12 }` 表示每年 9 月 12 日                        |
| `weekDay`                | 数字或数组。周日为 `1`，周六为 `7`。`[1, 7]` 匹配周末                                  |
| `from` / `every`         | 起点时间戳按零点对齐，默认 `0`。间隔为正整数天数，默认 `1`。指定起点后只从当天开始匹配 |

用 `clock.matches(weekend)` 查询今天，也能把同一条规则交给[人物日程](../npc/schedule.md)。

一次睡过多个进货日，改用 `dates` 逐日结算。下面从指定日期起，每 14 天进一次货。

```javascript
maplebirch.once(':storyinit', () => {
  const clock = maplebirch.dynamic.Time;
  const delivery = { from: new DateTime(2022, 9, 4).timeStamp, every: 14 };
  clock.add('onAfter', 'cafe:delivery', {
    action(data) {
      for (const date of clock.dates(data, delivery)) {
        V.myMod.time.lastDelivery = date.timeStamp;
        V.myMod.time.stock = (V.myMod.time.stock ?? 0) + 12;
      }
    }
  });
});
```

`dates` 只枚举向前跨过的零点，包含终点。只需要次数时，`clock.periods(data, 3600)` 直接计算跨过几个整点，倒退时返回负数。

第三个参数可传对齐用的时间戳。

### 调整行动耗时

沿用初始化中的 `halfDuration` 选项，以下代码演示如何把正常推进耗时减半：

```javascript
maplebirch.dynamic.Time.add('onBefore', 'myMod:halfDuration', {
  cond: () => V.myMod?.time?.halfDuration === true,
  action: data => {
    // 这里的单位是秒。直接改本次时长，再调用 Time.pass 会重入同一事件。
    data.passed = data.passed / 2;
  }
});
```

这个开关由自己的设置界面或剧情维护，初始为 `false`。`onBefore` 只提供 `prevDate`、`prev`、`passed`、`timeStamp`，此时还没有 `currentDate`。

多个 `onBefore` 回调共享同一份数据，按优先级依次修改，最终有效的 `passed` 才交给原版。`0` 有效；最终为负数、非数值或非有限值时采用原始耗时。

这个示例会影响全部正常推进，实际玩法若只针对某一行动，应在 `cond` 中检查该行动明确设置的上下文。它不改变时间旅行的目标。

### 时间回退

时间跳转成功后，框架先触发 `:timeChange`，再派发 `onTimeTravel`。天气模块在 `onTimeTravel` 中重新检查天气事件。

跳转失败会恢复日期和天气关键点，并跳过成功通知。旧代码使用的 `dynamic.Time.onTravel` 已移除，请用 `dynamic.Time.add()` 添加跳转回调。

只在游戏时间系统已就绪后的实际行动中调用：

```javascript
// 从当前游戏时间跳转。需要记录这次跳转时，先安装下方的 onTimeTravel 监听。
maplebirch.dynamic.Time.timeTravel({
  addDays: 2,
  addHours: 6
});
```

这会请求相对于当前日期跳转，返回是否完成。不要把调用直接放到注册脚本顶层，否则每次加载都会尝试跳转。

若需要记录最近一次跳转，可在脚本中另行登记：

```javascript
maplebirch.dynamic.Time.add('onTimeTravel', 'myMod:recordTravel', {
  action: data => {
    V.myMod.time.lastTravel = {
      from: data.prevDate.timeStamp,
      to: data.currentDate.timeStamp,
      direction: data.direction
    };
  }
});
```

> [!CAUTION]
> 这里只保存数字和字符串，不把运行时 `DateTime` 对象当作任务记录。跳转不重放 `onDay`、`onHour` 等普通事件，也不等于逐步模拟经过日期内的所有剧情。

| 参数                                                                       | 行为                                                     |
| :------------------------------------------------------------------------- | :------------------------------------------------------- |
| `target`                                                                   | 指定一个有效 `DateTime`；提供时优先使用                  |
| `year`、`month`、`day`、`hour`、`minute`、`second`                         | 指定绝对日期的一部分，未指定部分沿用当前值               |
| `addYears`、`addMonths`、`addDays`、`addHours`、`addMinutes`、`addSeconds` | 只在没有 `target` 和绝对日期字段时用于相对跳转；可为负数 |

不要混写绝对与相对字段并期待两者叠加。目标必须处于原版允许的日期范围内。

## 配置与 API 速查

### 时间事件参数

| 字段           | 类型               | 必填 | 默认值  | 说明/示例                                                                                                         |
| -------------- | ------------------ | ---- | ------- | ----------------------------------------------------------------------------------------------------------------- |
| `action(data)` | `TimeData→void`    | 否   | —       | 同步处理本次变化                                                                                                  |
| `cond(data)`   | `TimeData→boolean` | 否   | `true`  | 无副作用的资格判断，默认成立                                                                                      |
| `priority`     | `number`           | 否   | `0`     | 同类型内从大到小排序，默认 `0`                                                                                    |
| `once`         | `boolean`          | 否   | `false` | 触发后移除本次运行中的登记，不是存档标记                                                                          |
| `exact`        | `boolean`          | 否   | `false` | 要求跨过对应单位边界                                                                                              |
| `date`         | `DateRule`         | 否   | —       | 所有日期条件都满足时才执行。推进前检查起点，推进后检查终点。                                                      |
| `cooldown`     | `number`           | 否   | `0`     | 距上次成功触发至少经过多少游戏秒，默认 `0`。                                                                      |
| `accumulate`   | `AccumulateConfig` | 否   | —       | `{ unit, target }`；单位为 `sec/min/hour/day/week/month/year`，目标向下取整且至少为 `1`；省略 `target` 时为 `1`。 |

正常推进完成后的回调可读取以下字段。部分字段在类型上可选，`onBefore` 不提供完整结果：

| 数据                           | 含义                                             |
| :----------------------------- | :----------------------------------------------- |
| `prevDate`、`currentDate`      | 推进前、后的日期；`prev`、`current` 为别名       |
| `passed`                       | 本次采用的推进秒数                               |
| `diffSeconds`、`sec`           | 实际日期差，时间旅行向后时为负                   |
| `changes`                      | 秒至周为绝对经过时间的完整单位数；月、年为日历差 |
| `min/hour/day/week/month/year` | 对应 `changes` 中的值                            |
| `exactPoints`                  | 是否跨过分钟至年的单位边界                       |
| `weekday`                      | `[推进前星期, 推进后星期]`                       |
| `detailedDiff`                 | 原版日期比较结果                                 |
| `direction`                    | `forward` 或 `backward`                          |
| `isLeap`                       | 推进后所在年份是否为闰年                         |
| `triggeredByAccumulator`       | 累积触发时的 `unit`、`target`、`count`           |

可以用 `events` 检查同一类型下的 ID。这个例子在推进结束于闰年二月时，输出日期和本次经过的天数。跨过午夜时，经过的时间可能不足一天。要逐日结算，请用前文的 `dates`。

```javascript
const clock = maplebirch.dynamic.Time;
console.log(clock.events.onDay.has('myMod:newDay'));
clock.add('onDay', 'myMod:calendar', {
  cond: data => data.isLeap && data.currentDate.month === 2,
  action: data =>
    console.log(data.currentDate.day, data.diffSeconds / clock.TimeConstants.secondsPerDay)
});
```

#### 时间边界检查

用独立存档分别检查：同小时内推进、跨整点但不足一小时、一次跨多小时、跨午夜、保存／重启／读档、向前与向后时间旅行。尤其确认长时间推进的结算次数，以及切换存档是否保留各自余数。

避免在真实存档中用跳转反复试验奖励。
[剧情事件](events-passage.md)负责把这些状态变成页面提示或场景；奖励仍在实际结算中发放。

## 常见问题与排错

- 为什么跨数个周期只触发一次？普通单位事件每次推进最多运行一次。
- 累计为什么少结算了一轮？完整周期先被消耗，再检查日期、条件与冷却。
- 时间回退没有触发普通事件？时间旅行用 `onTimeTravel`。
