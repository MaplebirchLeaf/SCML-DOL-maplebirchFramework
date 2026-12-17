# Relationships and social stats

[Guide index](../README.md) · [中文](../../CN/npc/social.md)

Use `npc.social.relate` for a relationship between characters and `npc.addStats` for a named NPC's social stats. Store individual events and dialogue choices in [NPC memories](memory.md).

[Relationships](#relationships) · [Custom social stats](#custom-social-stats) · [Values and ordering](#values-and-ordering) · [boot.json configuration](#bootjson-configuration)

## Relationships

This example adds a colleague relationship from a [saved ordinary NPC](profile.md) to Robin.

```javascript
const { social } = maplebirch.npc;
const clerk = 'per:cafe:clerk';
social.relate(clerk, 'Robin', 'cafe:colleague');
const coworkers = social.relations(clerk, 'Robin').includes('cafe:colleague');
```

Relationships have a direction. Swap the first two arguments to add the reverse link. Use `pc` for the player. Pass `false` as the last argument to `relate` to remove the tag. Tags follow the save and leave native romance and parentage checks intact.

## Custom social stats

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

`addStats` declares the field for every named NPC. `value` reads the card being drawn through `T.npcData`. `requirements` limits which card may show it. The game also checks the introduction, important NPC status and a positive value.

### Updating a stat on click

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

## Values and ordering

All fields are optional in the type contract. Supply the values and display information your feature needs.

| Field             | Purpose                                                                                                    |
| :---------------- | :--------------------------------------------------------------------------------------------------------- |
| `default`         | Value for an absent field, defaults to `0`                                                                 |
| `min`, `max`      | Range metadata available to your mod; does not constrain the current value                                 |
| `position`        | Insert into the native important-NPC stat list; accepts a zero-based index, `'first'`, `'last'` or `false` |
| `position: false` | Register the definition without automatically adding it to that list                                       |

### Social panel fields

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

## boot.json configuration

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
