# NPC memory and social stats

[Guide index](../README.md) · [中文](../../CN/npc/memory-and-social.md)

Record events with memories and manage relationships or stats through the social APIs. For registration, see [Named NPCs](named-npc.md).

[Game flags and mod records](#game-flags-and-mod-records) · [Saved ordinary NPCs](#saved-ordinary-npcs) · [Memory macros](#memory-macros) · [Relationships](#relationships) · [Custom social stats](#custom-social-stats)

## Quick example

**Passage JavaScript (after a successful transaction)**

```javascript
maplebirch.npc.memory('Sydney').record('library:loan', { shelf: 'history' }, 'receipt-18');
```

```mermaid
flowchart TD
    A{"What should persist?"} --> B["Game flag → Memories"]
    A --> C["Mod event → npc.memory"]
    A --> D["Relationship → npc.social"]
    C --> E["Ever happened → has"]
    C --> F["Latest details → recall"]
    D --> G["Directed tags → relations"]
```

**On the next conversation**

```javascript
// Reading the last loan leaves the count unchanged.
const loan = maplebirch.npc.memory('Sydney').recall('library:loan');
if (loan) console.log(loan.data?.shelf, loan.count);
```

## Memories and relationships

### Game flags and mod records

```javascript
// Use an existing key after the game initializes native memories.
const walkedTogether = Memories.Gwylan.has('walkedToCafeWithRobin');

// Record a loan only when the transaction succeeds. Keep the same receipt ID on replay.
const books = maplebirch.npc.memory('Sydney');
const added = books.record('library:loan', { shelf: 'history' }, 'receipt-18');
if (added) console.log('Recorded the receipt once');
```

`Memories` validates native keys. `npc.memory('Gwylan').has('walkedToCafeWithRobin')` reads the same flag.

Prefixed events live under `V.maplebirch.npc` and leave the game’s count of native memories unchanged.

For a [new named NPC](named-npc.md), declare `memories: ['onDuty']` to share `V.npcMemories.LibraryClerk` between `Memories.LibraryClerk` and `npc.memory('LibraryClerk')`. Skip this step for prefixed mod events.

### Queries and storage

Use a stable `mod:event` key without prior registration. Pass a message ID separately.

Each key keeps the last **8 entries per character**. Each entry stores the game timestamp `at`, the first occurrence `first`, the cumulative `count` at that point, and optional `data` and `id`.

Keep payloads small and safe to serialize.

| Call                                             | Behavior                                                                                                                |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| `record(key, data, id?)`                         | Returns `true` on write. A visible retained entry with the same ID blocks duplicates. Omitting the ID counts every call |
| `recall(key)`                                    | Latest visible entry or `undefined`                                                                                     |
| `history(key, since?)`                           | Visible entries in chronological order, optionally starting at an inclusive absolute game timestamp                     |
| `recent(key, seconds)`                           | Whether fewer than the given number of seconds have elapsed                                                             |
| `add(key)`                                       | Returns `true` on insertion, or `false` when an existing entry is left unchanged                                        |
| `has(key)`, `hasAny(...keys)`, `hasAll(...keys)` | Check mod events and vanilla flags together                                                                             |
| `delete(key)`                                    | Removes the key, including its history and count                                                                        |

Reads return copies. Rewinding hides future entries.

A new write on the same key discards its future branch. Once an entry leaves the eight-entry window its details and ID are gone.

Use a separate flag like `add('myMod:unlocked')` for a permanent unlock.

```javascript
// Fires only for a new mod entry. Reads, duplicates and vanilla flags do not fire it.
maplebirch.on(':npcMemory', (name, key, entry) => {
  if (key === 'library:loan') console.log(name, entry.count, entry.at);
});
```

### Saved ordinary NPCs

After [saving the clerk](overview.md), record the order when the player confirms it. Use `recall` before the next order to get their previous choice.

```javascript
const clerk = maplebirch.npc.memory('per:cafe:clerk');
clerk.record('cafe:order', { drink: 'tea' });
const last = clerk.recall('cafe:order')?.data;
```

Use `mod:event` keys for ordinary NPCs. Save the ID and query the character again after loading.

### Memory macros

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
> SugarCube uses `<<remember>>` to persist variables. The [worked example](../guide/walkthrough.md) includes the schedule check and one-time reminder.

### TypeScript declarations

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

### Relationships

This example adds a colleague relationship from a [saved ordinary NPC](overview.md) to Robin.

```javascript
const { social } = maplebirch.npc;
const clerk = 'per:cafe:clerk';
social.relate(clerk, 'Robin', 'cafe:colleague');
const coworkers = social.relations(clerk, 'Robin').includes('cafe:colleague');

// Record the reverse direction only if Robin also considers the clerk a colleague.
social.relate('Robin', clerk, 'cafe:colleague');
```

Use `pc` for the player. Colleague tags persist in the save and leave the game’s romance and parentage checks unchanged.

**When employment ends, remove both directions**

```javascript
const { social } = maplebirch.npc;
social.relate('per:cafe:clerk', 'Robin', 'cafe:colleague', false);
social.relate('Robin', 'per:cafe:clerk', 'cafe:colleague', false);
```

### Custom social stats

Declare the stat in `framework.js`. This example adds a progress bar to Robin’s social panel without registering the character again.

```javascript
// Declare the field now. The game reads value and requirements while drawing each card.
maplebirch.npc.addStats({
  schoolNoteHelp: {
    default: 0,
    min: 0,
    max: 100,
    position: 2,
    name: 'Teamwork',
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

`addStats` declares the field for every named NPC. `value` reads the card being drawn through `T.npcData`.

`requirements` limits which card may show it. The game also checks the introduction, important NPC status and a positive value.

#### Updating a stat on click

Use this choice in a scene where Robin is present. The memory returns `true` only on its first write, so another visit cannot grant the reward again.

```twee
<<linkreplace "Help Robin sort class notes">>
  <<if maplebirch.npc.memory("Robin").add("schoolNote:sorted")>>
    <<set C.npc.Robin.schoolNoteHelp to Math.clamp(C.npc.Robin.schoolNoteHelp + 5, 0, 100)>>
    You put the dated pages in order.
  <<else>>
    The notes are already in order.
  <</if>>
<</linkreplace>>
```

> [!TIP]
> Check `C.npc.Robin.schoolNoteHelp` in the console. A zero points to the click handler. For a five with no bar, check `position` and the native card conditions. Clamp writes in your mod because `min` and `max` describe the range only.

### Values and ordering

All fields are optional in the type contract. Supply the values and display information your feature needs.

| Field             | Purpose                                                                                                    |
| :---------------- | :--------------------------------------------------------------------------------------------------------- |
| `default`         | Value for an absent field, defaults to `0`                                                                 |
| `min`, `max`      | Range metadata available to your mod; does not constrain the current value                                 |
| `position`        | Insert into the native important-NPC stat list; accepts a zero-based index, `'first'`, `'last'` or `false` |
| `position: false` | Register the definition without automatically adding it to that list                                       |

#### Social panel fields

| Field                        | Purpose                                                              |
| :--------------------------- | :------------------------------------------------------------------- |
| `name`                       | Display label                                                        |
| `value`                      | Displayed value, usually read from `T.npcData` through a callback    |
| `minValue`, `maxValue`       | Native progress-bar range, separate from stored `min`/`max` metadata |
| `activeIcon`, `inactiveIcon` | Full image paths; omitted inactive icons use native outlining        |
| `color`                      | Native bar colour, such as `'teal'`                                  |
| `iconOrientation`            | Native icon orientation, such as `'vertical'`                        |
| `requirements`               | Display eligibility, without changing the value                      |

`value`, `name`, icons, colour, orientation and `requirements` accept synchronous callbacks evaluated during card processing. Keep display and eligibility callbacks free of state changes so a redraw cannot repeat progress.

### boot.json configuration

Static definitions can go in `params.npc.Stats`. This fragment registers a stat without automatically displaying it:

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

Place this object inside `maplebirchAddon`'s `params`; see [boot.json Configuration](../core/boot.md). Add dynamic `value`, icons, requirements and ordering in a script when display is needed.

JSON cannot contain callbacks, and function strings are not executed as display callbacks.

## Configuration and API reference

Inline `params.npc.Stats` needs no separate file. Register dynamic stats and events in JS; list the ZIP-relative startup script in `additionFile`.

| Field   | Type                                     | Required | Default | Notes / Example                                     |
| ------- | ---------------------------------------- | -------- | ------- | --------------------------------------------------- |
| `id`    | `string`                                 | Yes      | `—`     | Named ID or existing saved ordinary NPC’s per: key. |
| `key`   | `string`                                 | Yes      | `—`     | Use a namespaced mod:event for custom records.      |
| `data`  | `serializable`                           | No       | `—`     | Small, save-safe data.                              |
| `Stats` | `Record<string, NPCStatConfig / number>` | No       | `—`     | Static stat definitions; use npc.addStats in JS.    |

## Troubleshooting

- **Duplicate log entry?** Use a stable event ID.
- **Event logged, stat unchanged?** A record and a social stat are separate.
- **Stat not displayed?** Check position and visibility requirements.
