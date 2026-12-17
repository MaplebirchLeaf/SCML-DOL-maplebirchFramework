# NPC memories

[Guide index](../README.md) · [中文](../../CN/npc/memory.md)

`maplebirch.npc.memory(id)` reads and writes memories for one character. Use existing keys for game flags and `modName:eventName` for mod records. Records can include data and an ID to prevent duplicates.

[Game flags and mod records](#game-flags-and-mod-records) · [Queries and storage](#queries-and-storage) · [Saved ordinary NPCs](#saved-ordinary-npcs) · [Memory macros](#memory-macros) · [TypeScript declarations](#typescript-declarations)

## Game flags and mod records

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

## Queries and storage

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

## Saved ordinary NPCs

After [saving the clerk](profile.md), record the order when the player confirms it. Use `recall` before the next order to get their previous choice.

```javascript
const clerk = maplebirch.npc.memory('per:cafe:clerk');
clerk.record('cafe:order', { drink: 'tea' });
const last = clerk.recall('cafe:order')?.data;
```

Use `mod:event` keys for ordinary NPCs. Save the ID and query the character again after loading.

## Memory macros

Record an event when the player confirms a choice. At render time, `<<npcRecall>>` displays its contents if any listed key matches.

```twee
<<if !maplebirch.npc.memory("Sydney").has("library:asked")>>
  <<linkreplace "Ask for a recommendation">>
    <<npcRemember "Sydney" "library:asked">>
    Conversation recorded.
  <</linkreplace>>
<</if>>
<<npcRecall "Sydney" "library:asked">>
  You have already asked for a recommendation.
<</npcRecall>>
```

> [!NOTE]
> SugarCube uses `<<remember>>` to persist variables. The [worked example](../library.md) includes the schedule check and one-time reminder.

## TypeScript declarations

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
