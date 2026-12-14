# NPC memories

[Guide index](../README.md) · [中文](../../CN/npc/memory.md)

Ask Sydney for a book recommendation in `School Library`. On the next shift Sydney remembers the conversation. Check [the schedule](schedule.md) for the location `library` first. This example can share the [bedroom mod](../bedroom.md).

## Add a choice that Sydney remembers

Suppose the player asks Sydney for a recommendation. Use a script to place the widget in the relevant passage.

```javascript
// The widget itself checks whether Sydney is on duty.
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
      <<linkreplace "Ask Sydney to recommend a book">>
        <<npcRemember "Sydney" "library:asked">>
        Sydney picks a book from the returns basket and hands it to you.
      <</linkreplace>>
    <</if>>
    <<npcRecall "Sydney" "library:asked">>
      Sydney glances at the basket. “Did you finish that book?”
    <</npcRecall>>
  <</if>>
<</widget>>
```

> [!TIP]
> Sydney is normally at the temple on the opening Sunday. Check `T.sydney_location` again at 3 pm on a Monday in term. Special events can change the schedule. The choice requires `library` and no active combat.

The first click shows the reply. Visit again when Sydney is on duty to see the follow-up. The example leaves the game’s inventory and borrowing records unchanged.

> [!IMPORTANT]
> `<<npcRemember>>` writes once. `<<npcRecall>>` displays the body when any supplied key matches. SugarCube has a separate `<<remember>>` macro. A prefix such as `library:` lets your mod use its own keys.

## Choose a native flag or a mod record

```javascript
// Use an existing key after the game initializes native memories.
const walkedTogether = Memories.Gwylan.has('walkedToCafeWithRobin');

// Record a loan only when the transaction succeeds. Keep the same receipt ID on replay.
const books = maplebirch.npc.memory('Sydney');
const added = books.record('library:loan', { shelf: 'history' }, 'receipt-18');
if (added) console.log('Recorded the receipt once');
```

`Memories` validates native keys. `npc.memory('Gwylan').has('walkedToCafeWithRobin')` reads the same flag. Prefixed events live under `V.maplebirch.npc` and leave the game’s count of native memories unchanged.

For a [new named NPC](profile.md), declare `memories: ['onDuty']` to share `V.npcMemories.LibraryClerk` between `Memories.LibraryClerk` and `npc.memory('LibraryClerk')`. Skip this step for prefixed mod events.

### Storage and queries

Use a stable `mod:event` key without prior registration. Pass a message ID separately. Each key keeps the last **8 entries per character**. Each entry stores the game timestamp `at`, the first occurrence `first`, the cumulative `count` at that point, and optional `data` and `id`. Keep payloads small and safe to serialize.

| Call                                             | Behavior                                                                                                                |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| `record(key, data, id?)`                         | Returns `true` on write. A visible retained entry with the same ID blocks duplicates. Omitting the ID counts every call |
| `recall(key)`                                    | Latest visible entry or `undefined`                                                                                     |
| `history(key, since?)`                           | Visible entries in chronological order, optionally starting at an inclusive absolute game timestamp                     |
| `recent(key, seconds)`                           | Whether fewer than the given number of seconds have elapsed                                                             |
| `add(key)`                                       | Returns `true` on insertion, or `false` when an existing entry is left unchanged                                        |
| `has(key)`, `hasAny(...keys)`, `hasAll(...keys)` | Check mod events and vanilla flags together                                                                             |
| `delete(key)`                                    | Removes the key, including its history and count                                                                        |

Reads return copies. Rewinding hides future entries. A new write on the same key discards its future branch. Once an entry leaves the eight-entry window its details and ID are gone. Use a separate flag like `add('myMod:unlocked')` for a permanent unlock.

```javascript
// Fires only for a new mod entry. Reads, duplicates and vanilla flags do not fire it.
maplebirch.on(':npcMemory', (name, key, entry) => {
  if (key === 'library:loan') console.log(name, entry.count, entry.at);
});
```

### Type a memory in TypeScript

In a TypeScript mod, describe your own payload in a declaration file. The editor can then flag a wrong `shelf` type at the `record` call.

```typescript
import '@scml-dol-maplebirch/types';

declare module '@scml-dol-maplebirch/types' {
  interface MemoryMap {
    'library:loan': { shelf: string };
  }
}
```

Back in your mod script, read the typed `shelf` field.

```typescript
const loan = maplebirch.npc.memory('Sydney').recall('library:loan');
console.log(loan?.data?.shelf);
```
