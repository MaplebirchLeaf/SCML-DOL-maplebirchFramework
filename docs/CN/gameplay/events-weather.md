# 天气事件与渲染

[指南目录](../README.md) · [English](../../EN/gameplay/events-weather.md)

响应天气条件的进入与退出，或接入天气渲染。仅按时间触发请看[时间事件](events-time.md)。

在 `boot.json` 里只声明脚本加载路径；此处的事件或动作由 JS 注册，没有对应的静态配置。

[天气事件](#天气事件) · [天气渲染](#天气渲染) · [自定义天气与日期例外](#自定义天气与日期例外)

## 快速示例

**`framework.js`：** 通过 [`params.script`](../core/boot.md) 加载，并将此文件加入 `additionFile`。

```javascript
maplebirch.dynamic.Weather.add('myMod:rain', {
  precip: 'rain',
  onEnter: () => maplebirch.log('Rain began'),
  onExit: () => maplebirch.log('Rain ended')
});
```

## 天气事件与显示

### 天气事件

开始下雨时记一条提示，雨停时收尾，可以分别放在天气事件的 `onEnter` 和 `onExit` 中。它们关注的是条件进入和退出的那一刻，适合处理随天气变化开始、结束的事情。

在加载脚本中登记事件后，框架会跟随天气系统的变化通知检查条件。它不按每分钟或每次页面重绘检查；只和时间、地点有关的逻辑，可以交给对应的时间或状态事件。

`maplebirch.dynamic.Weather` 还提供天气数据和渲染层的接入。它们和事件回调各有用途，后面会分别说明。

#### 降雨与停雨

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

结果：天气通知进入下雨状态后，下一个合适页面显示一次提示；持续下雨时不重复进入。重新启动或切换存档不恢复天气事件的运行时激活集合，因此不要把 onEnter 当成一次性奖励的凭证。

下面保留单独测试、条件匹配及渲染扩展的示例。

#### 注册天气事件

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

#### 跨午夜的条件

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

检查由天气通知驱动。如果条件只依赖小时、任务或地点，需要确保该状态变化时有合适的检查机制；仅依赖天气事件不能保证恰在 `20:00` 执行。

纯时间条件优先使用[时间事件](events-time.md#时间事件)，页面条件优先使用[剧情事件](events-passage.md)。

#### 天气匹配字段

[事件字段速查](#配置与-api-速查)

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

#### 激活状态与存档

> [!IMPORTANT]
> 读档会清空天气事件的激活状态。第一次检查时若条件满足且冷却已过，会再次进入。冷却起点随存档恢复。

因此，需要当前是否下雨时直接查询 `Weather`。不要仅靠 `onEnter`／`onExit` 维护一个存档布尔值作为天气真值；它可能在读档后与运行时激活记录不一致。

如果天气会推进一次性任务，在模组自己的存档对象中保存任务完成标记，进入回调先检查该标记。`once: true` 只管本次运行，不能替代该存档标记，也不适合需要依靠 `onExit` 撤销的持续效果。

### 天气渲染

接口如下，参数是当前底版实际使用的渲染层名、效果名及其字段：

```javascript
maplebirch.dynamic.Weather.addLayer(layerName, patch, 'merge');
maplebirch.dynamic.Weather.addEffect(effectName, patch, 'merge');
```

> [!NOTE]
> 这是接口写法，`layerName`、`effectName`、`patch` 需要用核实过的配置替换。框架不定义通用的 `damageRate`、`particleColor`、`animation.speed` 或天气伤害系统；向对象写入这些自造字段，不代表原版渲染器或战斗系统会读取它们。

支持 `replace`（默认）、`merge`、`concat`，分别使用框架的覆盖、合并、追加工具。这些模式修改匹配的原版层／效果对象；`replace` 不表示重新创建整个原版渲染器。

通过推荐的 `script` 提前登记。框架在渲染层创建时应用并消费匹配的层修改；效果修改在原版效果表中查找对应对象，处理后清空队列。

缺失的效果不会因为这段配置自动创建；渲染层已创建后再登记，也不保证立刻回改已有层。

### 自定义天气与日期例外

两种数据都用 `maplebirch.dynamic.Weather.addWeatherData(data)`，但结构不同：

| 数据     | 必需内容                                                                                                                                  | 接入位置                               |
| :------- | :---------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------- |
| 天气类型 | `name`、`value`、四季 `probability`、`cloudCount.small/large` 函数、`tanningModifier`、`overcast`、`precipitationIntensity`、`visibility` | `setup.WeatherGeneration.weatherTypes` |
| 日期例外 | 返回日期的 `date()`、`duration`、已有的 `weatherType`，可选 `temperature`                                                                 | `setup.WeatherExceptions`              |

类型还可提供 `iconType`。各字段的单位、合法值和资源名沿用目标版本的原版天气生成与渲染实现。

配置一个新天气名不会自动提供图标、粒子、音效或伤害；准备完整资源并核对底版字段后再接入。

数据应在脚本加载时登记，初始化阶段才写入原版配置。同名天气类型不会重复加入；日期例外追加到列表。

返回的 `true` 或 `undefined` 反映登记类型，不表示天气已发生。当前运行中初始化完成后再登记，不会自动重新初始化。

#### 指定日期的天气

在 `framework.js` 中登记每年 9 月 12 日上午 9 点开始的晴天。`duration` 是天气至少持续的**小时数**。可选的 `temperature` 是当天平均温度，会影响整天。等原版生成对应日期的天气后再检查。

```javascript
maplebirch.dynamic.Weather.addWeatherData({
  date: () => new DateTime(Time.year, 9, 12, 9),
  duration: 2,
  weatherType: 'clear'
});
```

#### 添加天气类型

等 `:storyinit` 读到原版的 `lightClouds`，再复制它的图标、过渡值和渲染设置。下面只在春秋两季赋予新类型权重。整组替换嵌套字段，避免改到原版预设。

```javascript
maplebirch.once(':storyinit', () => {
  const base = setup.WeatherGeneration.weatherTypes.find(type => type.name === 'lightClouds');
  maplebirch.dynamic.Weather.addWeatherData({
    ...base,
    name: 'orchardClouds',
    probability: { spring: 0.1, summer: 0, autumn: 0.1, winter: 0 },
    cloudCount: { small: () => 2, medium: () => 1, large: () => 0 },
    overcast: 0.2,
    visibility: 1
  });
});
```

| 新天气字段                                                  | 对应的原版行为                                                                                               |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `name` / `iconType`                                         | 唯一名称、折叠侧栏的图标类型。图标可传字符串或返回字符串的函数                                               |
| `value` / `probability`                                     | 前者控制相邻天气过渡。后者分别填写 `spring`、`summer`、`autumn`、`winter`，同季节内与其他天气比较权重        |
| `cloudCount` / `overcast`                                   | `small`、`large` 返回云数量。原版预设还提供 `medium`。`overcast` 为阴云不透明度或返回该数值的函数            |
| `tanningModifier` / `precipitationIntensity` / `visibility` | 日晒倍率 `1` 表示不衰减，降水强度 `0` 表示无降水。框架类型要求提供 `visibility`，0.5.14.4 的原版预设未设置它 |

#### 天气事件检查

检查条件从不成立到成立、持续成立、再到退出的过程。进入和退出回调应各执行一次。

再检查首次加载时已成立、读档、重启、注销、`once`，以及跨午夜条件。涉及渲染时，另行核对目标层／效果确实存在且原版实际读取修改字段。

## 配置与 API 速查

| 字段          | 类型        | 必填 | 默认值  | 说明/示例                                  |
| ------------- | ----------- | ---- | ------- | ------------------------------------------ |
| `cooldown`    | `number`    | 否   | `0`     | 两次进入至少间隔的游戏秒数。退出照常执行。 |
| `condition()` | `predicate` | 否   | `true`  | 无副作用的判断，省略时默认成立             |
| `onEnter()`   | `callback`  | 否   | —       | 条件进入时同步执行                         |
| `onExit()`    | `callback`  | 否   | —       | 条件退出时同步执行                         |
| `priority`    | `number`    | 否   | `0`     | 检查顺序从大到小，默认 `0`                 |
| `once`        | `boolean`   | 否   | `false` | 首次进入后立即移除，之后不会再执行退出回调 |

## 常见问题与排错

- 注册时为什么没反应？等第一次天气检查。
- 为何错过某个时刻？检查由天气通知驱动。
- 移除时会清理效果吗？移除不调用 `onExit`。
