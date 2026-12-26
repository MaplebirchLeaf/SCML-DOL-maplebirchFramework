# NPC 记忆与社交

[指南目录](../README.md) · [English](../../EN/npc/memory-and-social.md)

用记忆记录事件，用社交接口管理关系和数值。人物登记见 [具名 NPC](named-npc.md)。

[原版标记与模组记录](#原版标记与模组记录) · [已保存的普通 NPC](#已保存的普通-npc) · [记忆宏](#记忆宏) · [人物关系](#人物关系) · [自定义社交数值](#自定义社交数值)

## 快速示例

**场景 JavaScript（交易成功后）**

```javascript
maplebirch.npc.memory('Sydney').record('library:loan', { shelf: 'history' }, 'receipt-18');
```

```mermaid
flowchart TD
    A{"下次见面要查什么？"} --> B["原版事件 → Memories"]
    A --> C["模组事件 → npc.memory"]
    A --> D["人物之间的关系 → npc.social"]
    C --> E["是否发生 → has"]
    C --> F["上次详情 → recall"]
    D --> G["定向标签 → relations"]
```

**下次对话时**

```javascript
// 读取上次借阅记录。查询不会增加计数。
const loan = maplebirch.npc.memory('Sydney').recall('library:loan');
if (loan) console.log(loan.data?.shelf, loan.count);
```

## 记忆与关系

### 原版标记与模组记录

```javascript
// 原版已经定义过的键直接查 Memories。必须在原版初始化记忆之后调用。
const walkedTogether = Memories.Gwylan.has('walkedToCafeWithRobin');

// 这是模组自己的事件。只在实际发生借阅时调用，归还后还可继续查询。
const books = maplebirch.npc.memory('Sydney');
const added = books.record('library:loan', { shelf: 'history' }, 'receipt-18');
if (added) console.log('这张借阅单记了一次');
```

原版 `Memories` 会校验自己的键。`npc.memory('Gwylan').has('walkedToCafeWithRobin')` 查询相同的原版标记。

带前缀的事件单独进入 `V.maplebirch.npc`，不会改变原版按记忆条数判断的初遇进度。

给[新增的具名 NPC](overview.md)声明 `memories: ['onDuty']` 后，可通过 `Memories.LibraryClerk` 和 `npc.memory('LibraryClerk')` 读写同一份 `V.npcMemories.LibraryClerk`。只写模组事件时省略这一步。

### 查询与保存

事件键采用 `模组ID:事件`，无需预先登记。用固定的键表示同一类事件，将消息编号放在第三个参数。

每个人物的每个键最多保留最近 **8 条**。每条记录都有游戏秒数 `at`、首次发生时间 `first` 和截至该次的累计次数 `count`，还可包含 `data` 和 `id`。

只传适合存档的小型数据。

| 调用                                             | 含义                                                                                      |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| `record(key, data, id?)`                         | 写入一条，成功返回 `true`。保留范围内可见的同 ID 记录会阻止重复写入。省略 ID 时每次都计数 |
| `recall(key)`                                    | 当前时间可见的最后一条，缺失时为 `undefined`                                              |
| `history(key, since?)`                           | 从早到晚返回可见记录。可传入绝对游戏时间戳作为下限，包含该时刻                            |
| `recent(key, seconds)`                           | 上次发生距今严格少于指定秒数                                                              |
| `add(key)`                                       | 首次写入返回 `true`，已有记录时返回 `false` 并保留原数据                                  |
| `has(key)`、`hasAny(...keys)`、`hasAll(...keys)` | 可以合查扩展记忆和原版标记                                                                |
| `delete(key)`                                    | 删除该键的记录及累计次数                                                                  |

查询返回副本。时间回退会隐藏未来记录，在同键写入新事件时才丢弃未来分支。

超出 8 条窗口的明细和 ID 无法找回。永久的一次性解锁适合单独使用 `add('myMod:unlocked')`。

```javascript
// 只在写入一条新的扩展记忆后通知。读取、重复写入和原版标记不触发。
maplebirch.on(':npcMemory', (name, key, entry) => {
  if (key === 'library:loan') console.log(name, entry.count, entry.at);
});
```

### 已保存的普通 NPC

[保存店员](overview.md)后，在玩家确认订单时记录选择。下次点单前用 `recall` 读取上一次的口味。

```javascript
const clerk = maplebirch.npc.memory('per:cafe:clerk');
clerk.record('cafe:order', { drink: 'tea' });
const last = clerk.recall('cafe:order')?.data;
```

普通 NPC 使用 `模组:事件` 键。存档里只需保留人物标识，读档后重新查询。

### 记忆宏

在玩家确认选择时记录事件。`<<npcRecall>>` 会在渲染时检查所列键，任意一项命中就显示正文。

```twee
<<if !maplebirch.npc.memory("Sydney").has("library:asked")>>
  <<linkreplace "请求推荐">>
    <<npcRemember "Sydney" "library:asked">>
    已记录本次对话。
  <</linkreplace>>
<</if>>
<<npcRecall "Sydney" "library:asked">>
  已询问过推荐书目。
<</npcRecall>>
```

> [!NOTE]
> `<<remember>>` 是 SugarCube 的变量持久化宏。完整的日程判断和一次性提醒见[综合示例](../guide/walkthrough.md)。

### TypeScript 类型声明

如果模组用 TypeScript，可以在自己的类型声明里给 `library:loan` 指定借书记录的字段。写错 `shelf` 的类型时，编辑器会在调用 `record` 的地方提示。

```typescript
import '@scml-dol-maplebirch/types';

declare module '@scml-dol-maplebirch/types' {
  interface MemoryMap {
    'library:loan': { shelf: string };
  }
}
```

回到模组脚本中，读取时可以直接使用 `shelf`。

```typescript
const loan = maplebirch.npc.memory('Sydney').recall('library:loan');
console.log(loan?.data?.shelf);
```

### 人物关系

示例给[已保存的普通 NPC](overview.md)添加一条指向罗宾的同事关系。

```javascript
const { social } = maplebirch.npc;
const clerk = 'per:cafe:clerk';
social.relate(clerk, 'Robin', 'cafe:colleague');
const coworkers = social.relations(clerk, 'Robin').includes('cafe:colleague');

// 罗宾也把店员视为同事时，再写反向关系。
social.relate('Robin', clerk, 'cafe:colleague');
```

玩家标识用 `pc`。同事关系随存档保存，原版恋爱和亲子判定保持不变。

**离职时解除双方的同事关系**

```javascript
const { social } = maplebirch.npc;
social.relate('per:cafe:clerk', 'Robin', 'cafe:colleague', false);
social.relate('Robin', 'per:cafe:clerk', 'cafe:colleague', false);
```

### 自定义社交数值

在 `framework.js` 中声明数值字段。示例为罗宾的社交面板添加进度条，无需重新登记人物。

```javascript
// 声明时只配置字段。原版绘制人物卡时才读取 value 和 requirements。
maplebirch.npc.addStats({
  schoolNoteHelp: {
    default: 0,
    min: 0,
    max: 100,
    position: 2,
    name: '互助',
    value: () => T.npcData.schoolNoteHelp,
    requirements: () => T.npcData.nam === 'Robin',
    minValue: 0,
    maxValue: 100,
    activeIcon: 'img/ui/sym-love.png',
    inactiveIcon: 'img/ui/sym-love-empty.png',
    color: 'teal'
  }
});
```

`addStats` 给所有具名 NPC 声明同一个字段。`value` 读正在绘制的 `T.npcData`，`requirements` 限制哪张卡可以显示它。

原版还会判断人物是否初遇、是否属于重要人物、数值是否大于零。

#### 点击时更新数值

把下面的选项放进已确认罗宾在场的剧情里。记忆键首次写入返回 `true`，因此重新进入段落也只能获得一次奖励。

```twee
<<linkreplace "帮罗宾整理讲义">>
  <<if maplebirch.npc.memory("Robin").add("schoolNote:sorted")>>
    <<set C.npc.Robin.schoolNoteHelp to Math.clamp(C.npc.Robin.schoolNoteHelp + 5, 0, 100)>>
    你们把写着日期的讲义按顺序排好。
  <<else>>
    讲义已经排好了。
  <</if>>
<</linkreplace>>
```

> [!TIP]
> 在控制台检查 `C.npc.Robin.schoolNoteHelp`。仍然是 0 就回到点击分支，已经是 5 就去看 `position` 和原版社交卡条件。`min` 和 `max` 只声明范围，实际写入时由模组限幅。

### 数值与排列字段

所有配置字段在类型上均可选，实际使用时应明确提供所需数值和显示信息。

| 字段              | 用途                                                                                 |
| :---------------- | :----------------------------------------------------------------------------------- |
| `default`         | 字段为空时的默认值，省略时为 `0`                                                     |
| `min`、`max`      | 范围元数据，模组修改时可读取；不自动限制当前值                                       |
| `position`        | 加入原版重要人物的状态列表，数值索引从 `0` 开始，也支持 `'first'`、`'last'`、`false` |
| `position: false` | 不自动加入重要人物状态列表，仍登记数值定义                                           |

#### 原版社交显示字段

| 字段                         | 用途                                                     |
| :--------------------------- | :------------------------------------------------------- |
| `name`                       | 显示名称                                                 |
| `value`                      | 当前显示值，通常用函数读取 `T.npcData`                   |
| `minValue`、`maxValue`       | 原版进度条的显示范围，与存储范围元数据 `min`、`max` 分开 |
| `activeIcon`、`inactiveIcon` | 完整图标路径，未指定 `inactiveIcon` 时沿用原版描边处理   |
| `color`                      | 原版进度条颜色名，如 `'teal'`                            |
| `iconOrientation`            | 原版图标排列方向，如 `'vertical'`                        |
| `requirements`               | 是否允许显示，不修改数值                                 |

`value`、`name`、图标、颜色、方向和 `requirements` 可用同步函数，在每次卡片处理时求值。判断与显示回调只读取状态，避免因重绘反复修改进度。

### boot.json 配置

静态定义可写在 `params.npc.Stats` 中。以下片段只登记一个不自动展示的数值：

```json
{
  "npc": {
    "Stats": {
      "schoolNoteHelp": {
        "min": 0,
        "max": 100,
        "default": 0,
        "position": false
      }
    }
  }
}
```

此对象放在 `maplebirchAddon` 的 `params` 中，完整结构见 [boot.json 配置](../core/boot.md)。需要动态显示时，在脚本中补充前述 `value`、图标、条件与排列配置。

JSON 不能直接写函数，也不会把函数字符串当作显示回调执行。

## 配置与 API 速查

`params.npc.Stats` 的内联配置不需要额外文件。动态数值和事件在脚本中登记；将启动脚本的 ZIP 相对路径加入 `additionFile`。

| 字段    | 类型                                     | 必填 | 默认值 | 说明/示例                               |
| ------- | ---------------------------------------- | ---- | ------ | --------------------------------------- |
| `id`    | `string`                                 | 是   | `—`    | 已命名 ID 或已存档普通 NPC 的 per: 键。 |
| `key`   | `string`                                 | 是   | `—`    | 新记录用带命名空间的 mod:event。        |
| `data`  | `serializable`                           | 否   | `—`    | 小型、可存档的数据。                    |
| `Stats` | `Record<string, NPCStatConfig / number>` | 否   | `—`    | 静态字段；动态使用 npc.addStats。       |

## 常见问题与排错

- **重复记账？** 使用稳定的事件 ID。
- **有记录但数值不变？** 记忆和社交数值分别管理。
- **静态数值不显示？** 检查 position 和可见性要求。
