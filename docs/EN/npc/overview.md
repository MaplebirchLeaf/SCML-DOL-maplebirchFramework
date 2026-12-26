# NPC overview

[Guide index](../README.md) · [中文](../../CN/npc/overview.md)

Resolve scene actors, saved ordinary NPCs, and named NPCs. To register a character, see [Named NPCs](named-npc.md).

[Character lookup](#character-lookup) · [Saving and loading ordinary NPCs](#saving-and-loading-ordinary-npcs) · [Types and defaults](#types-and-defaults)

## Overview

```mermaid
flowchart LR
  A["Scene actor"] --> B["Ordinary NPC (V.NPCList)"]
  B --> C["Saved identity: per:key"]
  C --> D["Reintroduce or look up by ID"]
  A --> E["Named NPC (nam)"]
  E --> F["Register → meet → enter scene"]
  F --> D
```

## Quick example

**Passage JavaScript (after entering the game)**

```javascript
console.log(maplebirch.npc.profile('Sydney'));
```

## Manifest fields

`addonPlugin[].params.npc` takes a single object. All five fields are optional and case-sensitive. The table follows processing order. Put multiple characters in the same `NamedNPC` array.

| Field            | Value                                              | Usage                                                                                                                                      |
| ---------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `Types`          | Type ID → configuration                            | Define a species before referencing it in `type`. Use JavaScript for `match`                                                               |
| `NamedNPC`       | Array of `[data, options?, translations?]`         | [Data](named-npc.md) requires `nam`. Use `{}` as the second entry to supply translations alone                                             |
| `Stats`          | Stat name → number or configuration                | A number sets a hidden initial value. See [social stats](memory-and-social.md) to display it                                               |
| `Transformation` | Character name → transformation ID → configuration | [Define the transformation](appearance.md), then advance its progress. Supply callbacks in JavaScript                                      |
| `Sidebar`        | Asset object                                       | Use an array of NPC names for `image`, [layered portrait](appearance.md) paths for `config` and [wardrobe](clothes.md) paths for `clothes` |

This complete `params` value defines a species and a hidden counter. `Stats` applies to every named NPC. Put species-specific defaults in `Types.dryad.data`.

```json
{
  "npc": {
    "Types": { "dryad": { "name": "Dryad", "data": { "affinity": 0 } } },
    "NamedNPC": [
      [
        { "nam": "LibraryClerk", "gender": "f", "type": "dryad", "adult": 1, "teen": 0 },
        { "important": true },
        { "LibraryClerk": { "EN": "Library clerk", "CN": "图书管理员" } }
      ]
    ],
    "Stats": { "booksLent": 0 },
    "Transformation": {
      "LibraryClerk": { "cat": { "levels": [5, 10], "parts": { "cat_ears": { "level": 1 } } } }
    }
  }
}
```

Once in the game, check `C.npc.LibraryClerk.type` and `C.npc.LibraryClerk.booksLent`. Expect `"dryad"` and `0` respectively. Use `maplebirch.npc.add` when a schedule or romance condition requires a function.

## Lookups, persistence and defaults

### Character lookup

> [!IMPORTANT]
> Scene slots are reused. Store a stable character ID across passages and look up the current object when needed.

#### Profile tooltip

Hover over a description with a dotted underline or focus it with Tab to see the profile. Move the pointer away or press Escape to dismiss it.

On a touchscreen, tap the description to open the tooltip and tap elsewhere to close it.

The game’s tooltip works with `<<person>>`, `<<persons>>`, `<<combatperson>>`, `<<combatpersons>>`, `<<combatPerson>>` and `<<combatPersons>>`. Existing links and buttons keep their actions.

Each tooltip shows the person present when the description appeared, even if the passage later changes `$index`.

- Gender uses the individual’s `pronoun`. Only `m` and `f` map to Male and Female. Other pronouns hide this row. The global `$pronoun` can refer to a group.
- A birth date gives age in completed years. Otherwise the tooltip uses a positive `age`, then the vanilla `adult` or `teen` group. Unidentified characters keep their scene description.
- Each call to `npc.profile(target)` creates a snapshot with `name`, `pronoun`, `age`, `type`, `birth` and four booleans, `birthday`, `known`, `child` and `lover`. An empty slot returns `undefined`. Query again after a change or load.
- Registration scripts run again on page reload. Character fields come from the save. The passage recreates the tooltip. Keep `Profile` instances and callbacks out of `V`.

> [!NOTE]
> **Child** means the NPC is the player's child. A mod must link the NPC to a vanilla child record via `childId`, and the player must know about the birth and parentage. **Love Interest** requires a known identity and a positive result from the game's `isLoveInterest`. Unconfirmed ties show **No** to avoid spoilers.

```javascript
const { npc } = maplebirch;

// Omit the target to use V.index or pass a slot number.
const current = npc.profile();
const first = npc.profile(0);

// Write progress to the underlying game record.
const robin = npc.profile('Robin');
const guard = V.per_npc.farm_tower_guard;
if (guard) console.log(npc.profile(guard));
```

An ordinary NPC needs both `name` and a true `name_known` for the scene tooltip to show a name. Set `V.NPCList[0].name_known = true` after the introduction, replacing `0` with the actual scene slot.

### Saving and loading ordinary NPCs

`NPCBase` describes the TypeScript fields shared by ordinary and named NPCs. Use the following vanilla objects at runtime.

| Game object                     | Purpose                                                                                                                                 |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `setup.baseNPC`                 | Template for empty slots. Vanilla creates six slots in `<<npcList>>` and clones the template again when clearing them.                  |
| `V.NPCList[index]`              | Current scene characters. Slots start at zero and are reused.                                                                           |
| `V.per_npc[key]`                | Returning ordinary NPCs. `<<saveNPC 0 "key">>` saves a copy and `<<loadNPC 0 "key">>` copies it back into a slot.                       |
| `V.storedNPCs[key].npc`         | Special records created by `storeNPC()`. Vanilla copies selected fields. The framework also carries over fields declared for this type. |
| `setup.baseNNPC`, `C.npc[name]` | Named character template and current record. See [named NPCs](named-npc.md#registering-and-introducing-named-npcs).                     |

```javascript
// Reapply the template on each startup. Include only fields every new slot needs.
maplebirch.once(':storyinit', () => {
  setup.baseNPC.myMod = { visits: 0 };
});
```

Saves exclude `setup`. Changing a template leaves existing slots and persistent NPCs intact.

For properties specific to a type, use the `data` field below. Loading fills missing defaults on existing records of that type and preserves saved progress.

#### Returning to a scene by save key

Suppose a scene has generated a shop assistant in slot 0. Set their birth date and choose a stable save key when the first meeting ends.

Run this only once.

```twee
<<set $NPCList[0].birth to new DateTime(2000, 2, 29).timeStamp>>
<<saveNPC 0 "cafe:clerk">>
```

In the next scene use `<<loadNPC 0 "cafe:clerk">>` in a free slot. Pass the save key to the game macros and prefix it with `per:` for framework lookups.

Edit `V.NPCList[0]` during a scene and end the scene normally. For `mod:person` keys the framework preserves birth date, name recognition and appearance.

```javascript
const id = 'per:cafe:clerk';
const person = maplebirch.npc.profile(id);
if (person) console.log(person.age, person.birth, person.birthday);
```

Saves store `birth` as a timestamp. The profile returns a date and a `birthday` flag for today.

February 29 birthdays fall on February 28 in ordinary years. Vanilla age groups stay unchanged.

Named NPCs also accept `birth`.

> [!IMPORTANT]
> To remove the clerk permanently, end the scene first and then call `<<clearNPC "cafe:clerk">>`. This also clears their framework memories and relationships. Check `maplebirch.npc.get(id)` before bringing them back.

### Types and defaults

Read the species from `type`. Vanilla copies it on entry and in `storeNPC()`.

Use the existing key to add data without changing the type.

```javascript
const { npc } = maplebirch;

// The profile shows name. Defaults only fill missing fields.
npc.addType('plant', {
  name: 'Plant',
  data: { leafColour: 'green' },
  child: { base: 'human' }
});

// A named character can override one of the defaults.
npc.add({ nam: 'LibraryClerk', type: 'plant', leafColour: 'gold' });
```

#### Custom types

```javascript
// Check the condition when generating a character in the grove.
maplebirch.npc.addType('myMod:dryad', {
  name: 'Dryad',
  model: true,
  match: person => person.type === 'human' && V.location === 'myModGrove'
});
```

Custom species use the same string in `C.npc[name].type`, `V.per_npc[key].type` or `V.NPCList[slot].type`. Set `model: true` for a humanoid species.

Rendering leaves the stored type unchanged.

`generateNPC` and `generateBEAST` use the first matching rule. Call `npc.setType(person, 'myMod:dryad')` to change an existing character.

The new value affects vanilla checks such as `type === 'human'`. Keep `human` and add properties to the character if they still need those branches.

Use `npc.types.get(type)` to read a definition. Static options go in `params.npc.Types`.

Loading fills only missing defaults and preserves zero and empty arrays.

#### Offspring types

Optional `child.base` selects one of the vanilla growth models, `human`, `wolf` or `hawk`. Vanilla handles pairing, generation and growth.

Child records keep their original `species` field. Put any extra fields in `child.data`.

This does not create a named NPC or add scenes. See [NPC pregnancy](named-npc.md#pregnancy-and-cycles) for cycle settings.

## Configuration and API reference

Choose `params.npc.Types` or `maplebirch.npc.addType` for the same type. Saving or reintroducing an ordinary NPC is not a static declaration.

| Field        | Type                        | Required       | Default   | Notes / Example                                |
| ------------ | --------------------------- | -------------- | --------- | ---------------------------------------------- |
| `target`     | `string / number / NPCBase` | No             | `V.index` | Named ID, per: key, scene slot, or NPC object. |
| `match`      | `(npc, slot) => boolean`    | No             | `—`       | Match a scene NPC; register callbacks in JS.   |
| `child.base` | `human / wolf / hawk`       | Yes (see note) | `—`       | Required when declaring child.                 |

## Troubleshooting

- **What survives a passage change?** Keep a stable ID, not a scene slot.
- **Why is lookup empty?** Confirm registration or a previous save of the actor.
- **Can I remap a vanilla child species?** No; add a custom species instead.
