# NPC 日程

[指南目录](../README.md) · [English](../../EN/npc/schedule.md)

查询或覆盖人物在某时刻的地点与活动；出场仍由剧情控制。服装规则见 [NPC 服装](clothes.md)。

[段落与地点查询](#段落与地点查询) · [普通 NPC 的日程](#普通-npc-的日程) · [具名 NPC 的日程](#具名-npc-的日程) · [覆盖原版日程](#覆盖原版日程) · [自定义日程](#自定义日程)

## 快速示例

**场景 JavaScript（进入游戏后）**

```javascript
console.log(maplebirch.npc.Schedule.get('Robin').location);
```

```mermaid
flowchart TD
    A["查询日程"] --> B{"when / special 有匹配？"}
    B -->|"有"| C["取第一条命中的安排"]
    B -->|"无"| D{"设置了 at / daily？"}
    D -->|"有"| E["从本小时向前找，允许跨午夜"]
    D -->|"无"| F["沿用原版可用的日程"]
```

## 日程查询与安排

### 段落与地点查询

`SugarCube.State.passage` 是段落名，`V.location` 是玩家所在区域。日程单独返回 NPC 所在地点。

以下示例在学校图书馆渲染完成后运行。

```javascript
// 段落渲染完成后，分别读取段落名、玩家所在地和悉尼的日程地点。
console.table({
  passage: SugarCube.State.passage,
  player: V.location,
  sydney: maplebirch.npc.Schedule.get('Sydney').location
});
```

三个结果可能分别为 `School Library`、`school` 和 `library`。原版 `sydneySchedule` 会写入临时变量。

查询结果为空时，检查 `T.sydney_location`，避免重复执行日程。

### 普通 NPC 的日程

沿用[店员的存档键](overview.md)。脚本启动时登记日程。

店员平日八点上班，十八点下班，周末整天休息。

```javascript
const { Schedule } = maplebirch.npc;
const offDuty = { location: '', activity: 'offDuty' };
Schedule.set('per:cafe:clerk', plan =>
  plan
    .at(8, 'cafe')
    .at(18, offDuty)
    .when({ weekDay: [1, 7] }, offDuty)
);
```

进入段落时用 `Schedule.present('cafe')` 查询此刻按框架日程在店里的人物标识。店员尚未创建、已下班或已经移除时，查询结果不包含这位店员。

由剧情决定谁实际出场。`when` 也接受[日期与周期条件](../gameplay/events-time.md)。

### 具名 NPC 的日程

```javascript
// 先读原版，尤其注意初遇之前 Robin 可能没有地点。
const robin = maplebirch.npc.Schedule.get('Robin');
console.log(robin.current);
```

要给自己的界面标出“正在复习”，只需追加一条框架规则。下面只在玩家已经选择复习、当天上课、时间为下午四点时生效。

```javascript
// 放在加载脚本里。不要在每次进入卧室时重新添加。
const plan = maplebirch.npc.Schedule.get('Robin');
const studying = date => Time.schoolDay && date.isHour(16) && V.schoolNote?.study;
plan.when(studying, { location: 'orphanage', activity: 'study' });
// 不再使用这条规则时，传入同一个函数引用。
// plan.remove(studying);
```

### 覆盖原版日程

下面是独立的写法。`bind()` 会影响这个角色的整份日程，先读 `date.original`，保留原版已经安排的上课、睡眠和特殊剧情。

```javascript
const { npc } = maplebirch;
npc.Schedule.get('Robin')
  .bind()
  .when(
    // 只有原本就在孤儿院、时间也合适时才补活动。
    date => date.original?.location === 'orphanage' && date.isHour(16) && V.schoolNote?.study,
    { location: 'orphanage', activity: 'study' }
  );

npc.Schedule.get('Sydney')
  .bind()
  .when(
    // 不改上课或神殿安排。原版已经安排图书馆值班时才显示整理书架的活动。
    date => date.original?.location === 'library' && npc.memory('Sydney').has('library:asked'),
    { location: 'library', activity: 'shelving' }
  );
```

`bind()` 支持 Robin、Sydney、Kylar、Bailey 和 Gwylan。Robin 的返回值和 `_robin_location` 会同步。

Kylar 分别使用 `area` 和 `state`。Sydney 的 `message` 对应 `_sydney_location_message`，在神殿的 `activity` 对应 `$sydney_templeWork`。

规则不会替换回放中的原版结果。

`bind()` 影响整份日程。配置对象可写 `native: true`。

只移除自己的规则请传入原条件函数。用 `bind(false)` 停止整份日程对原版的覆盖。

Bailey 和 Gwylan 依赖原版提供对应地点入口，Avery 只可读取已算出的状态。

写死在段落里的出场条件仍由剧情控制。

### 自定义日程

**`framework.js`** · 给[具名 NPC](named-npc.md) `LibraryClerk` 排班。周末休息，工作日 8 点到岗，18 点下班。

两种配置任选其一。`Schedule.set` 会替换该人物的整张日程表。

```javascript
maplebirch.npc.Schedule.set('LibraryClerk', {
  daily: [
    { time: [8, 17], location: 'library', activity: 'work' },
    { time: [18, 7], location: 'home' }
  ],
  special: [{ condition: { weekDay: [1, 7] }, location: 'home' }]
});
```

**链式写法**

```javascript
maplebirch.npc.Schedule.set('LibraryClerk', plan =>
  plan
    .at([8, 17], { location: 'library', activity: 'work' })
    .at([18, 7], 'home')
    .when({ weekDay: [1, 7] }, 'home')
);
```

| 配置              | 执行结果                             |
| ----------------- | ------------------------------------ |
| `[8, 17]`         | 包含两端，17:59 仍在图书馆           |
| `[18, 7]`         | 跨午夜，到次日 07:59 都在家          |
| `weekDay: [1, 7]` | 周日和周六都在家，优先于 `daily`     |
| `activity`        | 剧情读取的活动标识，不会自动触发出场 |

只在原有安排上加条件时，使用 `Schedule.get(name).when(...)`。也可以把配置对象直接交给 `npc.add` 的 `schedule` 字段。

#### 修改与移除规则

```javascript
const plan = maplebirch.npc.Schedule.get('LibraryClerk');
const visit = date => date.isHour(16);

// 首次添加后，重新传入同一个函数可以调整地点，保留原顺序。
plan.when(visit, 'school');
plan.when(visit, 'library');

// 剧情结束时只删除自己的安排。
plan.remove(visit);
```

按声明顺序采用首个命中的条件。没有条件命中就读当前小时，缺失时向前查找，可跨午夜。

没有日常安排才沿用原版。后写入的 `at` 覆盖同一时段。

要替换整份日程可用 `Schedule.set(name, config)`，用 `Schedule.clear(name)` 清空。

#### 查询和撤销

```javascript
const { Schedule } = maplebirch.npc;
const clerk = Schedule.get('LibraryClerk');
const weekend = date => date.weekEnd;
clerk.when(weekend, 'park');
console.log(clerk.bound, clerk.current, Schedule.present('park'));
clerk.remove(weekend);
```

| 操作                                           | 范围                                                                            |
| ---------------------------------------------- | ------------------------------------------------------------------------------- |
| `Schedule.npcList` / `Schedule.location`       | 已命名人物、存档中带 `per:` 前缀的普通人物和已有日程的人物 ID，以及对应的地点表 |
| `Schedule.present(location)`                   | 仅查已建立日程且当前地点匹配的人物。不会扫描全部原版人物                        |
| `bind(false)` / `bound`                        | 关闭原版接管并保留配置，或查询绑定状态。配置对象用 `native: true` 开启          |
| `remove(condition)`                            | 使用原来的函数或条件对象引用，只移除该条特例                                    |
| `Schedule.clear(name)` / `Schedule.clearAll()` | 重新建立一个人的空日程，或清除所有模组的日程。通常只清自己的角色                |

`get(name)` 查询不存在的名字时会建立空日程。只想读地点时可用 `Schedule.location[name]`。

### 日期查询方法

`condition` 和动态 `location` 函数会收到增强日期对象。它基于 `DateTime` 和 `Time`，并补充了一些便捷属性与方法。

常用属性：

| 属性                                      | 说明                                     |
| :---------------------------------------- | :--------------------------------------- |
| `schoolDay`                               | 是否上学日                               |
| `weekEnd`                                 | 是否周末                                 |
| `spring` / `summer` / `autumn` / `winter` | 当前季节                                 |
| `dawn` / `daytime` / `dusk` / `night`     | 当前时段                                 |
| `schedule`                                | 一个新的 `Schedule` 实例，可用于嵌套日程 |

常用方法：

```javascript
const schedule = maplebirch.npc.Schedule.get('LibraryClerk');

schedule.when(date => {
  // 调试时查看各项判断的 true/false，正式脚本可删去 console.table。
  console.table({
    atNine: date.isAt(9), // 仅 09:00，不包含 09:01。
    atHalfPastTwo: date.isAt([14, 30]), // 仅 14:30，这里的数组是“时、分”。
    afterNoon: date.isAfter(12), // 晚于 12:00，不含 12:00。
    beforeSix: date.isBefore(18), // 早于 18:00，不含 18:00。
    daytime: date.isBetween(9, 17), // 09:00～17:00，含两端。
    morning: date.isBetween([8, 30], [12, 0]), // 08:30～12:00，含两端。
    selectedHours: date.isHour(8, 12, 18), // 8 点、12 点或 18 点的任意分钟。
    schoolHours: date.isHourBetween(9, 16), // 9～16 点的任意分钟。
    firstHalfHour: date.isMinuteBetween(0, 30) // 每小时的第 0～30 分钟。
  });

  return date.isBetween([8, 30], [12, 0]);
}, 'library');
```

上例会在查询日程时输出各项判断，方便在控制台对照当前时间。正式脚本去掉 `console.table()`，保留最后的 `return`，就是一条 08:30～12:00 去图书馆的安排。

> [!TIP]
> 注意两类数组的含义不同：`schedule.at([14, 16], ...)` 填写 **14～16 点三个小时**，`date.isAt([14, 30])` 则只匹配 **14:30**。要跳过某条 `special` 规则，必须让 `condition` 返回 `false`；一旦条件成立，在 `location` 中返回空字符串不会继续尝试下一条。

`isBetween`、`isHourBetween` 和 `isMinuteBetween` 支持跨界，包含首尾。

```javascript
const schedule = maplebirch.npc.Schedule.get('LibraryClerk');
schedule.when(
  date => date.isHourBetween(21, 5), // 21:00～次日 05:59。
  'home'
);
```

也可以用 `date.hour >= 21 || date.hour <= 5` 表达同一范围。

## 配置与 API 速查

没有独立的 `params.npc.Schedule` 字段。具名 NPC 可内联 `params.npc.NamedNPC` 第二项的 `schedule`；需要回调时改用脚本的 `npc.Schedule.set`。

| 字段        | 类型                               | 必填     | 默认值  | 说明/示例                                                                                    |
| ----------- | ---------------------------------- | -------- | ------- | -------------------------------------------------------------------------------------------- |
| `name`      | `string`                           | 是       | `—`     | 已命名 ID 或 per: 键。                                                                       |
| `config`    | `ScheduleConfig / ScheduleBuilder` | 是       | `—`     | 覆盖整张日程；支持对象或构建函数。                                                           |
| `native`    | `boolean`                          | 否       | `false` | 覆盖有原版入口的人物日程。仅需临时改动时优先用 `special`                                     |
| `daily`     | 数组                               | 否       | 空      | 先查当前小时，缺项时向前查找最近一条，可跨午夜。只填一个小时会沿用一整天                     |
| `time`      | 整数或数组                         | 日常必填 | —       | `0` 至 `23` 的整点或 `[开始, 结束]`，含首尾。重叠小时以后写为准                              |
| `special`   | 数组                               | 否       | 空      | 按顺序采用首条命中的特例，优先于日常安排                                                     |
| `condition` | 日期规则或函数                     | 特例必填 | —       | [日期与周期条件](../gameplay/events-time.md#日期与周期条件)或接收增强日期的函数              |
| `location`  | 字符串                             | 是       | —       | 日常填写地点 ID。特例还接受 `{ location, activity, message }` 或返回地点、对象或子日程的函数 |
| `activity`  | 字符串                             | 否       | —       | 地点对应的活动 ID。日常与 `location` 同级，特例中写在地点对象内                              |
| `message`   | 字符串                             | 否       | —       | 与 `activity` 同级。绑定 Sydney 时对应 `_sydney_location_message`                            |

以下日程在 9 月 12 日全天盘点。其他日期从 18 点到次日 7:59 都沿用 `home`。

```javascript
const { Schedule } = maplebirch.npc;
const plan = Schedule.set('LibraryClerk', {
  daily: [
    { time: 8, location: 'library' },
    { time: 18, location: 'home' }
  ],
  special: [
    {
      condition: { month: 9, day: 12 },
      location: { location: 'library', activity: 'inventory', message: 'Stocktake' }
    }
  ]
});
console.log(plan.current);
```

## 常见问题与排错

- **有日程却不出场？** 先检查剧情是否引入人物。
- **小时区段重叠？** 后一次 at 覆盖相同小时。
- **要恢复原版？** 清除自定义日程时检查是否还绑定了原版覆盖。
