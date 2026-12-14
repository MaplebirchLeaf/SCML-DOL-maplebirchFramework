# NPC 记忆

[指南目录](../README.md) · [English](../../EN/npc/memory.md)

在 `School Library` 请悉尼推荐一本书。下一次值班时，悉尼记得这件事。先跟着[日程页](schedule.md)确认 `library` 是悉尼当前的位置。这个选项可以和[卧室提醒](../bedroom.md)放在同一份模组里。

## 添加一个有记忆的选项

假设玩家在图书馆请悉尼推荐过一本书。脚本只负责把 widget 放到正确的段落。

```javascript
// 追加到学校图书馆。只有原版日程确认人在场时才显示选项。
maplebirch.tool.zone.addTo('Footer', {
  passage: 'School Library',
  widget: 'libraryReading'
});
```

```twine
:: Library Reading [widget]
<<widget "libraryReading">>
  <<if maplebirch.npc.Schedule.get("Sydney").location is "library" and !$combat>>
    <<if !maplebirch.npc.memory("Sydney").has("library:asked")>>
      <<linkreplace "请悉尼推荐一本书">>
        <<npcRemember "Sydney" "library:asked">>
        悉尼把一本书从还书篮里挑出来，递给你。
      <</linkreplace>>
    <</if>>
    <<npcRecall "Sydney" "library:asked">>
      悉尼朝还书篮看了一眼。“上次那本看完了吗？”
    <</npcRecall>>
  <</if>>
<</widget>>
```

> [!TIP]
> 开局的周日去图书馆，悉尼通常在神殿。换到学期内的周一下午三点，再查 `T.sydney_location`。原版日程会考虑临时安排，实际值为 `library` 且没有战斗时才出现选项。

第一次点击只显示递书的回答。下次悉尼值班时再进图书馆，才会看到问候。这个示例不发放物品，不改原版借书记录。

> [!IMPORTANT]
> `<<npcRemember>>` 记录一次，`<<npcRecall>>` 按任意命中的键显示正文。SugarCube 的 `<<remember>>` 有自己的用途。给模组事件加上 `library:` 前缀，就不必向原版申请新键。

## 区分原版标记和模组记录

```javascript
// 原版已经定义过的键直接查 Memories。必须在原版初始化记忆之后调用。
const walkedTogether = Memories.Gwylan.has('walkedToCafeWithRobin');

// 这是模组自己的事件。只在实际发生借阅时调用，归还后还可继续查询。
const books = maplebirch.npc.memory('Sydney');
const added = books.record('library:loan', { shelf: 'history' }, 'receipt-18');
if (added) console.log('这张借阅单记了一次');
```

原版 `Memories` 会校验自己的键。`npc.memory('Gwylan').has('walkedToCafeWithRobin')` 查询相同的原版标记。带前缀的事件单独进入 `V.maplebirch.npc`，不会改变原版按记忆条数判断的初遇进度。

给[新增的具名角色](profile.md)声明 `memories: ['onDuty']` 后，可通过 `Memories.LibraryClerk` 和 `npc.memory('LibraryClerk')` 读写同一份 `V.npcMemories.LibraryClerk`。只写模组事件时省略这一步。

### 查询与保存

事件键采用 `模组ID:事件`，无需预先登记。用固定的键表示同一类事件，将消息编号放在第三个参数。每个人物的每个键最多保留最近 **8 条**。每条记录都有游戏秒数 `at`、首次发生时间 `first` 和截至该次的累计次数 `count`，还可包含 `data` 和 `id`。只传适合存档的小型数据。

| 调用                                             | 含义                                                                                      |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| `record(key, data, id?)`                         | 写入一条，成功返回 `true`。保留范围内可见的同 ID 记录会阻止重复写入。省略 ID 时每次都计数 |
| `recall(key)`                                    | 当前时间可见的最后一条，缺失时为 `undefined`                                              |
| `history(key, since?)`                           | 从早到晚返回可见记录。可传入绝对游戏时间戳作为下限，包含该时刻                            |
| `recent(key, seconds)`                           | 上次发生距今严格少于指定秒数                                                              |
| `add(key)`                                       | 首次写入返回 `true`，已有记录时返回 `false` 并保留原数据                                  |
| `has(key)`、`hasAny(...keys)`、`hasAll(...keys)` | 可以合查扩展记忆和原版标记                                                                |
| `delete(key)`                                    | 删除该键的记录及累计次数                                                                  |

查询返回副本。时间回退会隐藏未来记录，在同键写入新事件时才丢弃未来分支。超出 8 条窗口的明细和 ID 无法找回。永久的一次性解锁适合单独使用 `add('myMod:unlocked')`。

```javascript
// 只在写入一条新的扩展记忆后通知。读取、重复写入和原版标记不触发。
maplebirch.on(':npcMemory', (name, key, entry) => {
  if (key === 'library:loan') console.log(name, entry.count, entry.at);
});
```

### 在 TypeScript 里声明记录内容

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
