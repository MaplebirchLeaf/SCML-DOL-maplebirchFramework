# 时间与天气

[指南目录](../README.md) · [English](../../EN/dynamic/time.md)

`dynamic.Time` 按游戏时间和日期条件触发事件，`dynamic.Weather` 处理天气变化和绘制。一次行动可以跨过多个周期，累计结算请比较 `prevDate` 与 `currentDate`。

[时间事件](#时间事件) · [日期与周期条件](#日期与周期条件) · [时间回退](#时间回退) · [时间事件参数](#时间事件参数) · [天气事件](#天气事件) · [天气渲染](#天气渲染) · [自定义天气与日期例外](#自定义天气与日期例外)

## 时间事件

时间事件只计算游戏内经过的时间。以下示例将累计进度保存在 `V.myMod.time`，初始化方法见[事件与存档](../core/events.md)。

### 注册与执行顺序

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

### 经过时间与跨越边界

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

### 跨日重置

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

玩家真正完成帮助行动时，把 `$myMod.time.helpUsed` 设为 `true`，并在显示入口和点击时都检查这个标记。下一次正常推进跨过日期边界，它就会恢复为 `false`。即使一次跳过三天，这里也只需重置一次，因为这个功能没有补发奖励。

`helpUsed` 随存档保存，事件注册在每次启动时重建。时间旅行只触发 `onTimeTravel`，不会执行这个跨日刷新。如果玩法允许通过时间旅行刷新，需要在时间旅行事件中明确实现该策略。

### 累计时间与余量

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

## 日期与周期条件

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

`weekDay` 从周日的 1 排到周六的 7。可以同时指定 `year`、`month`、`day`，所有条件都要满足。用 `clock.matches(weekend)` 查询今天，也能把同一条规则交给[人物日程](../npc/schedule.md)。

一次睡过多个进货日，改用 `dates` 逐日结算。下面从指定日期起，每 14 天进一次货。

```javascript
maplebirch.once(':storyinit', () => {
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

`from` 按所在日的零点对齐，省略时从时间戳 0 算起。`every` 为正整数天数。`dates` 只枚举向前跨过的零点，包含终点。只需要次数时，`clock.periods(data, 3600)` 直接计算跨过几个整点，倒退时返回负数。第三个参数可传对齐用的时间戳。

## 调整行动耗时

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

多个 `onBefore` 回调共享同一份数据，按优先级依次修改，最终有效的 `passed` 才交给原版。`0` 有效；最终为负数、非数值或非有限值时采用原始耗时。这个示例会影响全部正常推进，实际玩法若只针对某一行动，应在 `cond` 中检查该行动明确设置的上下文。它不改变时间旅行的目标。

## 时间回退

时间跳转成功后，框架先触发 `:timeChange`，再派发 `onTimeTravel`。天气模块在 `onTimeTravel` 中重新检查天气事件。跳转失败会恢复日期和天气关键点，并跳过成功通知。旧代码使用的 `dynamic.Time.onTravel` 已移除，请用 `dynamic.Time.add()` 添加跳转回调。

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

## 时间事件参数

| 配置           | 含义                                                                                    |
| :------------- | :-------------------------------------------------------------------------------------- |
| `action(data)` | 同步处理本次变化                                                                        |
| `cond(data)`   | 无副作用的资格判断，默认成立                                                            |
| `priority`     | 同类型内从大到小排序，默认 `0`                                                          |
| `once`         | 触发后移除本次运行中的登记，不是存档标记                                                |
| `exact`        | 要求跨过对应单位边界                                                                    |
| `date`         | 所有日期条件都满足时才执行。推进前检查起点，推进后检查终点。                            |
| `cooldown`     | 距上次成功触发至少经过多少游戏秒，默认 `0`。                                            |
| `accumulate`   | `{ unit, target }`；单位为 `sec/min/hour/day/week/month/year`，目标向下取整且至少为 `1` |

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
| `triggeredByAccumulator`       | 累积触发时的 `unit`、`target`、`count`           |

### 时间边界检查

用独立存档分别检查：同小时内推进、跨整点但不足一小时、一次跨多小时、跨午夜、保存／重启／读档、向前与向后时间旅行。尤其确认长时间推进的结算次数，以及切换存档是否保留各自余数。避免在真实存档中用跳转反复试验奖励。
[剧情事件](state.md)负责把这些状态变成页面提示或场景；奖励仍在实际结算中发放。

## 天气事件

开始下雨时记一条提示，雨停时收尾，可以分别放在天气事件的 `onEnter` 和 `onExit` 中。它们关注的是条件进入和退出的那一刻，适合处理随天气变化开始、结束的事情。

在加载脚本中登记事件后，框架会跟随天气系统的变化通知检查条件。它不按每分钟或每次页面重绘检查；只和时间、地点有关的逻辑，可以交给对应的时间或状态事件。

`maplebirch.dynamic.Weather` 还提供天气数据和渲染层的接入。它们和事件回调各有用途，后面会分别说明。

### 降雨与停雨

**framework.js**

```javascript
// 新游戏和读档都在当前存档里准备通知字段。
maplebirch.on(':variable', () => {
  V.myMod ??= {};
  V.myMod.weather ??= {};
  V.myMod.weather.notice ??= ''; // 读档时保留尚未显示的提示。
});

maplebirch.dynamic.Weather.add('myMod:rainNotice', {
  // 雨属于 precipitation；name 是 clear、lightClouds 等天气类型。
  condition: () => Boolean(V.myMod?.weather) && Weather.precipitation === 'rain',
  onEnter: () => {
    // 这里先记住天气变化，下一次 gate 再显示对应的 widget。
    V.myMod.weather.notice = 'rain';
  },
  onExit: () => {
    if (V.myMod?.weather) V.myMod.weather.notice = 'clear';
  }
});

// 每种状态对应一个输出 widget；先清掉标记，再输出固定内容。
for (const [state, widget] of [
  ['rain', 'myModRainBegins'],
  ['clear', 'myModRainEnds']
]) {
  maplebirch.dynamic.State.add('gate', `myMod:weather:${state}`, {
    output: widget,
    cond: () => V.myMod?.weather?.notice === state,
    action: () => {
      V.myMod.weather.notice = '';
    },
    forceExit: false, // 显示提示后继续原页面。
    extra: { exclude: ['Start', 'Start2'] }
  });
}
```

**widgets.twee** — 加入 boot.json 的 `tweeFileList`。

```twee
:: My Mod Weather Notices [widget]
<<widget "myModRainBegins">>
  <span class="blue">雨点落了下来。</span><br><br>
<</widget>>

<<widget "myModRainEnds">>
  <span class="blue">雨渐渐停了。</span><br><br>
<</widget>>
```

结果：天气通知进入下雨状态后，下一个合适页面显示一次提示；持续下雨时不重复进入。重新启动或切换存档不恢复天气事件的运行时激活集合，因此不要把 onEnter 当成一次性奖励的凭证。下面保留单独测试、条件匹配及渲染扩展的示例。

### 注册天气事件

把下面代码放在 `params.script` 加载的脚本中：

```javascript
maplebirch.dynamic.Weather.add('myMod:rainyDay', {
  condition: () => Weather.precipitation === 'rain',
  onEnter: () => {
    maplebirch.log('雨天条件开始成立');
  },
  onExit: () => {
    maplebirch.log('雨天条件已不再成立');
  },
  priority: 5
});
```

先观察日志，就能看清事件何时进入、何时退出。即使加载时已经在下雨，第一次收到检查通知也会算作进入；登记本身还不会立刻调用回调。

```mermaid
flowchart TD
    A["天气变化通知"] --> B{"tryMatch()"}
    B -- "成立且未激活" --> C["加入 activeEvents -> 执行 onEnter()"]
    C --> D{"once: true?"}
    D -- 是 --> E["移除本次运行登记"]
    B -- "成立且已激活" --> F["不执行回调"]
    B -- "不成立且曾激活" --> G["移出 activeEvents -> 执行 onExit()"]
    B -- "不成立且未激活" --> F
```

| 连续两次检查    | 结果               |
| :-------------- | :----------------- |
| 不成立 → 成立   | 调用一次 `onEnter` |
| 成立 → 成立     | 不重复进入         |
| 成立 → 不成立   | 调用一次 `onExit`  |
| 不成立 → 不成立 | 不执行回调         |

ID 必须唯一，重复登记返回 `false`，不会覆盖已有事件。注销使用：

```javascript
maplebirch.dynamic.Weather.remove('myMod:rainyDay');
```

> [!WARNING]
> 注销只移除事件及其运行时激活记录，**不会调用 `onExit`**。若进入时施加了效果，需要在主动注销前处理对应清理。

### 跨午夜的条件

示例将天气和温度字段与 `condition` 组合，限定为秋冬季晴天或多云、温度不高于 `5`，时间为 20:00 至次日 06:00 前。

```javascript
maplebirch.dynamic.Weather.add('myMod:coldNight', {
  weather: ['clear', 'lightClouds'],
  temp: {
    max: 5
  },
  season: ['winter', 'autumn'],
  condition: () => Time.hour >= 20 || Time.hour < 6,
  onEnter: () => {
    maplebirch.log('进入寒冷夜晚条件');
  },
  onExit: () => {
    maplebirch.log('离开寒冷夜晚条件');
  }
});
```

> [!TIP]
> `{ min: 20, max: 6 }` 是普通闭区间，不能表示跨午夜。它要求同时不小于 `20` 且不大于 `6`，永远无法匹配正常小时。上例用 `||` 拆成两段，并明确排除 `06:00`。

检查由天气通知驱动。如果条件只依赖小时、任务或地点，需要确保该状态变化时有合适的检查机制；仅依赖天气事件不能保证恰在 `20:00` 执行。纯时间条件优先使用[时间事件](#时间事件)，页面条件优先使用[剧情事件](state.md)。

### 天气匹配字段

| 配置          | 含义                                       |
| :------------ | :----------------------------------------- |
| `cooldown`    | 两次进入至少间隔的游戏秒数。退出照常执行。 |
| `condition()` | 无副作用的判断，省略时默认成立             |
| `onEnter()`   | 条件进入时同步执行                         |
| `onExit()`    | 条件退出时同步执行                         |
| `priority`    | 检查顺序从大到小，默认 `0`                 |
| `once`        | 首次进入后立即移除，之后不会再执行退出回调 |

内置字段：

| 字段                    | 读取来源                                  |
| :---------------------- | :---------------------------------------- |
| `weather`               | `Weather.name`                            |
| `temp`                  | `Weather.temperature`                     |
| `precip`                | `Weather.precipitation`                   |
| `season`、`hour`        | `Time.season`、`Time.hour`                |
| `dayState`              | `Weather.dayState`                        |
| `bloodMoon`、`freezing` | `Weather.bloodMoon`、`Weather.isFreezing` |
| `overcast`、`fog`       | `Weather.overcast`、`Weather.fog`         |

`weather` 使用原版天气类型名，例如 `clear`、`lightClouds`、`lightPrecipitation`。雨雪形态则使用 `precip` 或 `Weather.precipitation`，其值为 `none`、`rain` 或 `snow`。

普通值按严格相等匹配；数组表示其中任一值；`{ min, max }` 表示包含两端的范围，任一端可省略。额外字段会依次从 `V`、`T`、`Weather`、`Time` 查找同名属性，取第一个非 `undefined` 的值；不解析点分路径。

所有字段与 `condition` 都要成立。模组自己的嵌套状态建议直接写在 `condition` 中，例如 `V.myMod?.weatherQuest === 'active'`，不要为了匹配而把任务标记移到原版变量根级。

### 激活状态与存档

> [!IMPORTANT]
> 读档会清空天气事件的激活状态。第一次检查时若条件满足且冷却已过，会再次进入。冷却起点随存档恢复。

因此，需要当前是否下雨时直接查询 `Weather`。不要仅靠 `onEnter`／`onExit` 维护一个存档布尔值作为天气真值；它可能在读档后与运行时激活记录不一致。

如果天气会推进一次性任务，在模组自己的存档对象中保存任务完成标记，进入回调先检查该标记。`once: true` 只管本次运行，不能替代该存档标记，也不适合需要依靠 `onExit` 撤销的持续效果。

## 天气渲染

接口如下，参数是当前底版实际使用的渲染层名、效果名及其字段：

```javascript
maplebirch.dynamic.Weather.addLayer(layerName, patch, 'merge');
maplebirch.dynamic.Weather.addEffect(effectName, patch, 'merge');
```

> [!NOTE]
> 这是接口写法，`layerName`、`effectName`、`patch` 需要用核实过的配置替换。框架不定义通用的 `damageRate`、`particleColor`、`animation.speed` 或天气伤害系统；向对象写入这些自造字段，不代表原版渲染器或战斗系统会读取它们。

支持 `replace`（默认）、`merge`、`concat`，分别使用框架的覆盖、合并、追加工具。这些模式修改匹配的原版层／效果对象；`replace` 不表示重新创建整个原版渲染器。

通过推荐的 `script` 提前登记。框架在渲染层创建时应用并消费匹配的层修改；效果修改在原版效果表中查找对应对象，处理后清空队列。缺失的效果不会因为这段配置自动创建；渲染层已创建后再登记，也不保证立刻回改已有层。

## 自定义天气与日期例外

两种数据都用 `maplebirch.dynamic.Weather.addWeatherData(data)`，但结构不同：

| 数据     | 必需内容                                                                                                                                  | 接入位置                               |
| :------- | :---------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------- |
| 天气类型 | `name`、`value`、四季 `probability`、`cloudCount.small/large` 函数、`tanningModifier`、`overcast`、`precipitationIntensity`、`visibility` | `setup.WeatherGeneration.weatherTypes` |
| 日期例外 | 返回日期的 `date()`、`duration`、已有的 `weatherType`，可选 `temperature`                                                                 | `setup.WeatherExceptions`              |

类型还可提供 `iconType`。各字段的单位、合法值和资源名沿用目标版本的原版天气生成与渲染实现。配置一个新天气名不会自动提供图标、粒子、音效或伤害；准备完整资源并核对底版字段后再接入。

数据应在脚本加载时登记，初始化阶段才写入原版配置。同名天气类型不会重复加入；日期例外追加到列表。返回的 `true` 或 `undefined` 反映登记类型，不表示天气已发生。当前运行中初始化完成后再登记，不会自动重新初始化。

### 天气事件检查

检查条件从不成立到成立、持续成立、再到退出的过程。进入和退出回调应各执行一次。再检查首次加载时已成立、读档、重启、注销、`once`，以及跨午夜条件。涉及渲染时，另行核对目标层／效果确实存在且原版实际读取修改字段。
