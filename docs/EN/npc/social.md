# Social stats

[Guide index](../README.md) · [中文](../../CN/npc/social.md)

Open Social and find Robin. Add a “Teamwork” bar to that card. The first time the player helps sort class notes it gains five points. Reopening Social should leave it at five.

## Choose where to store the value

Use [`npc.memory`](memory.md) for a single fact in dialogue. To show progress on Social, declare a numeric field with `addStats` in `framework.js`. Robin already has a record.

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

`addStats` declares the field for every named NPC. `value` reads the card being drawn through `T.npcData`. `requirements` limits which card may show it. The game also checks the introduction, important NPC status and a positive value.

## Award points on click

Use this choice in a scene where Robin is present. The memory returns `true` only on its first write, so another visit cannot grant the reward again.

```twine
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

## Numeric and Ordering Fields

All fields are optional in the type contract. Supply the values and display information your feature needs.

| Field             | Purpose                                                                                                    |
| :---------------- | :--------------------------------------------------------------------------------------------------------- |
| `default`         | Value for an absent field, defaults to `0`                                                                 |
| `min`, `max`      | Range metadata available to your mod; does not constrain the current value                                 |
| `position`        | Insert into the native important-NPC stat list; accepts a zero-based index, `'first'`, `'last'` or `false` |
| `position: false` | Register the definition without automatically adding it to that list                                       |

## Native Social Display Fields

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

## boot.json Data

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

Place this object inside `maplebirchAddon`'s `params`; see [boot.json Configuration](../core/boot.md). Add dynamic `value`, icons, requirements and ordering in a script when display is needed. JSON cannot contain callbacks, and function strings are not executed as display callbacks.
