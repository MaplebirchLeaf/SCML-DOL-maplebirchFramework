# Named NPCs

[Guide index](../README.md) · [中文](../../CN/npc/named-npc.md)

Register a stable `nam`, then introduce the character in a scene. For ordinary NPCs, see [NPC overview](overview.md).

[Registering and introducing named NPCs](#registering-and-introducing-named-npcs) · [Profile fields](#profile-fields) · [Pregnancy and cycles](#pregnancy-and-cycles) · [Translations](#translations) · [Initialization and loading](#initialization-and-loading)

## Quick example

**framework.js**

```javascript
maplebirch.npc.add({ nam: 'LibraryClerk', gender: 'f', adult: 1, teen: 0 });
```

In the relevant passage in `twee/library.twee`, use `<<npc "LibraryClerk">>` to introduce the character.

## Creating and configuring named NPCs

### Registering and introducing named NPCs

#### Character IDs and data sources

These examples use `LibraryClerk` as the character's `nam`. Use that same identifier, including case, for registration, schedules, wardrobe rules, transformations and pregnancy.

A translated display name does not replace it.

| Location                              | Meaning                                                                                          |
| :------------------------------------ | :----------------------------------------------------------------------------------------------- |
| `npcData`, the first `add()` argument | Initial character data such as gender, hairstyle and title                                       |
| `npcConfig`, the second argument      | Framework and Social configuration, such as the affection display cap and important-NPC flag     |
| `translations`, the third argument    | Optional text translations, not saved progress                                                   |
| `C.npc.LibraryClerk`                  | Character object in the current save, read or changed during scenes                              |
| `$NPCName` / `V.NPCName`              | Native named-character records maintained by the game and framework                              |
| `$NPCList` / `V.NPCList`              | NPC slots generated for the current encounter, separate from named records                       |
| `$npc` / `V.npc`                      | Named NPCs in the current scene, used by sidebar selection                                       |
| `V.maplebirch.npc.libraryclerk`       | Framework extension state for rendering, transformations and fluids; keyed by lowercase NPC name |

Registration records configuration. `C.npc.LibraryClerk` may not exist before a new game has created its character records.

Resolve the current object when a scene runs; do not retain array indexes or NPC objects across loads. Store your own quest progress under your mod's save object, such as `V.myMod`.

```mermaid
flowchart LR
  A["1. Register: maplebirch.npc.add()"] --> B["2. First meeting: &lt;&lt;npc 'LibraryClerk'&gt;&gt; / &lt;&lt;initnpc&gt;&gt;"]
  B --> C["3. Scene state: C.npc.LibraryClerk &amp; V.myMod"]
  C --> D["4. End encounter: &lt;&lt;endevent&gt;&gt;"]
```

#### Script registration

Place this in a script loaded by `params.script` in `boot.json`:

```javascript
maplebirch.npc.add(
  {
    nam: 'LibraryClerk',
    gender: 'f',
    pronoun: 'f',
    adult: 1,
    teen: 0,
    age: 26,
    title: 'librarian',
    description: 'A librarian who enjoys arranging old books',
    hairColour: 'black',
    eyeColour: 'purple',
    hair_sides_length: 400,
    hair_fringe_length: 200
  },
  {
    love: {
      maxValue: 100
    },
    important: true
  }
);
```

> [!IMPORTANT]
> `add()` returns whether registration was accepted; a missing `nam` returns `false`. Repeated registration merges data and configuration for that name. It does **not** create a location or story link, or mean the player has met the character.

#### First encounter

The clerk is available in the school library. Add this [footer hook](../ui/zones.md) to `framework.js`.

```javascript
maplebirch.tool.addTo('Footer', { passage: 'School Library', widget: 'libraryDesk' });
```

Keep the link and conversation in the same Twee file. Let the game clear the encounter on the way back.

```twee
:: Library Desk Widgets [widget]
<<widget "libraryDesk">>
  <<if !$combat>>
    <<link "Ask the clerk" "Library Desk">><</link>>
  <</if>>
<</widget>>

:: Library Desk
<<npc "LibraryClerk">>
The clerk points to the returns basket by the door.

<<link "Back to the library" "School Library">>
  <<endevent>>
<</link>>
```

`<<npc "LibraryClerk">>` uses native encounter generation. Its first call runs `initnpc` and adds the character to the current scene list.

Use native `<<initnpc "LibraryClerk">>` when only first-meeting initialization is needed, without occupying an encounter slot. Keep macro names and capitalization as shown.

> [!WARNING]
> `<<endevent>>` ends the encounter and clears its slots. Put it on the exit that actually ends the scene. Do not reset `init` on every render or rewrite `$NPCList` and `$npc` merely to display a portrait.

#### Reading the current character

After NPC records are loaded, use `C.npc.LibraryClerk`. Identifiers with spaces use bracket access, such as `C.npc['Black Wolf']`.

```twee
<<if C.npc.LibraryClerk and C.npc.LibraryClerk.init is 1>>
  LibraryClerk's title is <<= C.npc.LibraryClerk.title>>.
<</if>>
```

`init === 1` means native first-meeting initialization is complete. See [NPC Stats](memory-and-social.md) for initial values, changes and display.

Native `npcincr` has character and stat whitelists; registering an NPC does not automatically extend them.

### Profile fields

Only `nam` is required. The following are common fields; image-related identifiers must exist in the target game or your mod's resources.

| Field                                     | Type and default                                | Meaning                                                                                                     |
| :---------------------------------------- | :---------------------------------------------- | :---------------------------------------------------------------------------------------------------------- |
| `nam`                                     | Required `string`                               | Stable character identifier                                                                                 |
| `gender`                                  | `'m' / 'f' / 'h' / 'n'`, random                 | Anatomy used for genital configuration                                                                      |
| `pronoun`                                 | `'m' / 'f' / 'i' / 'n' / 't'`                   | Appearance and address for the profile and portrait. If omitted, `gender: 'h'` selects `m` or `f` at random |
| `title`                                   | `string`, `'none'`                              | Title                                                                                                       |
| `description`                             | `string`, character identifier                  | Short description                                                                                           |
| `fullDescription`                         | Optional `string`                               | Full description                                                                                            |
| `type`                                    | `string`, `'human'`                             | Native species; separate from NPC transformation configuration                                              |
| `adult`, `teen`                           | `number`, `0 / 1`                               | Age-group flags; randomly selected when neither is supplied                                                 |
| `birth`                                   | `number`                                        | In-game timestamp of birth. Takes precedence over fixed age.                                                |
| `age`                                     | `number`, `0`                                   | Fixed age. Zero means unknown                                                                               |
| `insecurity`                              | `'weak' / 'looks' / 'ethics' / 'skill'`, random | Native insecurity type                                                                                      |
| `hair_side_type`, `hair_fringe_type`      | `string`, `'default'`                           | Native main-hair and fringe identifiers                                                                     |
| `hair_position`                           | `string`, `'back'`                              | Hair position                                                                                               |
| `hair_sides_length`, `hair_fringe_length` | `number`, each `200`                            | Independent numeric lengths; see [Sidebar](appearance.md#hair-length)                                       |
| `eyeColour`, `hairColour`                 | `string`, random                                | Native colour IDs such as `'purple'` and `'black'`                                                          |
| `bottomsize`                              | `number`                                        | Bottom size, random by default                                                                              |
| `skincolour`                              | `number`, 0–100                                 | Vanilla uses the new game settings when omitted. An explicit `0` selects the lightest tone.                 |
| `penis`, `vagina`                         | `string`                                        | Body-part state, generated from body gender by default                                                      |
| `penissize`, `breastsize`, `ballssize`    | `number`                                        | Sizes, generated from body gender by default                                                                |
| `penisdesc`, `breastdesc`                 | `string`                                        | Body descriptions; omitted values use generated descriptions                                                |
| `chastity`                                | `{ penis, vagina, anus }`                       | Native device IDs; defaults to empty strings                                                                |
| `virginity`                               | `Record<string, boolean>`                       | Native first-experience flags; supply the complete set your story needs                                     |
| `outfits`                                 | `string[]`                                      | Native interaction outfit-set names; the gender's default set is also added                                 |
| `pregnancy`                               | `NPCPregnancyState`, `{}`                       | Native cycle and switch state, not an array of pregnancy records                                            |
| `pregnancyAvoidance`                      | Optional `number`                               | Contraception tendency; preferably set through pregnancy configuration                                      |
| `init`, `intro`                           | `number`, each `0`                              | Native initialization and introduction state, normally maintained by native scenes                          |

Omitted `gender` uses framework weights of 47% male, 47% female, 5% hermaphrodite and 1% neutral. The framework uses `n` for neutral anatomy.

Vanilla starts `gender` and `pronoun` at `'none'` in `setup.baseNNPC` until initialization. Omit unspecified fields when adding a character.

Pronouns `i`, `n` and `t` mean it, one and they respectively.

Colour and hairstyle strings are resource IDs. Each hair length independently defaults to `200` when missing, nonnumeric or nonfinite.

A saved `0` is retained, and changing one length does not change the other.

#### Social and romance settings

| Field                  | Meaning                                                                                                                   |
| :--------------------- | :------------------------------------------------------------------------------------------------------------------------ |
| `love`                 | Native Social card affection configuration, such as `{ maxValue: 100 }`; does not clamp assignments                       |
| `important`, `special` | Boolean or synchronous predicate, adding the character to the corresponding Social categories                             |
| `loveInterest`         | Boolean or function, declaring eligibility for the native love-interest list; does not start a relationship               |
| `romance`              | Synchronous predicates; `isPossibleLoveInterest(name)` returns true when all pass                                         |
| `pregnancy`            | [Pregnancy configuration](#pregnancy-and-cycles) in the second argument. The first argument uses this key for save state. |
| `memories`             | Flags for a new character to share with the game. See [NPC memories](memory-and-social.md) for mod events                 |
| `schedule`             | [Schedule config](schedule.md) or builder, equivalent to calling `npc.Schedule.set(name, config)`                         |
| `loveAlias`            | An `[English, Chinese]` array, or a function returning a string or that array                                             |

These flags do not generate romance scenes. Social cards read `important` and `special` during rendering, while initialization also collects category and love-interest lists.

Put changing romance eligibility in `romance`; registration results are not story progress.

```javascript
maplebirch.npc.add(
  {
    nam: 'LibraryClerk'
  },
  {
    loveInterest: true,
    romance: [
      () => C.npc.LibraryClerk?.init === 1,
      () => V.myMod?.libraryclerkRomanceUnlocked === true
    ],
    loveAlias: () => 'Trust'
  }
);
```

This example adds settings to the existing LibraryClerk entry. Your mod owns `libraryclerkRomanceUnlocked`.

Omit `romance` and `loveAlias` for existing characters to keep the game's eligibility rules and stat labels. For a new character with `loveInterest: true` and no explicit `romance` conditions, the framework declares the `romance` memory key.

Explicit conditions take precedence.

### Pregnancy and cycles

Use the second argument of `npc.add` to set eligibility and initial cycle options. Leave the first argument’s `pregnancy` field to the game to store progress.

```javascript
maplebirch.npc.add(
  { nam: 'LibraryClerk' },
  {
    pregnancy: {
      canBePregnant: true,
      canImpregnatePlayer: false,
      cycle: { days: [26, 30], dangerousDay: 14, fertileLeadDays: [4, 6] }
    }
  }
);
```

| `pregnancy` field     | Usage and defaults                                                                                                        |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `canBePregnant`       | Supplying `pregnancy` adds the NPC to this list by default. `false` skips the addition and leaves existing entries intact |
| `canImpregnatePlayer` | Adds the NPC to this list only when `true`                                                                                |
| `cycle`               | Optional. Applied only when the game first creates and enables the NPC’s cycle. Loading preserves progress                |

| `cycle` field     | Usage                                                                                                                       |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `days`            | Positive whole days or an inclusive range such as `[26, 30]`. The initial day is chosen from 1 through the resulting length |
| `dangerousDay`    | Integer day within the cycle. Use a value valid for every possible length                                                   |
| `fertileLeadDays` | Lead time in days, as an integer or inclusive range                                                                         |
| `pills`           | `'contraceptive'`, `'fertility'` or `null`                                                                                  |
| `analEnabled`     | Boolean for the corresponding NPC setting                                                                                   |
| `avoidance`       | Number assigned to the NPC’s `pregnancyAvoidance`. An existing zero is preserved                                            |

Omitted cycle fields keep the game’s defaults. The settings are `V.settings.nnpcPregnancyEnabled` for named NPCs and `V.settings.npcPregnancyEnabled` for ordinary NPCs. Read the game records after initialisation.

```javascript
const cycle = C.npc.LibraryClerk.pregnancy;
const records = getActivePregnancies('LibraryClerk');
const children = records.flatMap(record => getChildrenOf(record.pregnancyId));
```

See [NPC types](overview.md#types-and-defaults) for child defaults.

#### Family scenes

For a homecoming scene, find children at home, then check that they have been born and the player knows them. Replace `home` with the location used in your scene.

```javascript
const atHome = getChildrenAt('home').filter(
  child => childIsBorn(child) && knowsChild(child.childId, 'pc')
);
for (const child of atHome) console.log(child.name, childAgeOf(child));
```

`childAgeOf(child)` returns the actual age in days. `getChildDays(child.childId)` caps the game's growth counter at 200.

To look up children by parent, use `childrenBetweenParents('pc', 'Robin')` and check the player's knowledge before showing the result. `getPregnancyOf(child)` finds the associated record.

`getChildrenOf(record.pregnancyId)` includes unborn children.

### Game memories, handholding and love interest slots

DoL 0.5.14.x validates vanilla flags. For example, `Memories.Gwylan.has('loveInterest')` checks the love-interest flag.

Unknown keys throw. Use [`npc.memory(name)`](memory-and-social.md) for mod events to retain timestamps and counts without affecting vanilla first-meeting checks.

This alternative LibraryClerk configuration uses the default romance memory. Declare it in the mod script or in `preInit`.

```javascript
maplebirch.npc.add(
  { nam: 'LibraryClerk', title: 'librarian' },
  {
    // Include LibraryClerk in the list of candidates. The story unlocks romance.
    loveInterest: true,
    // Declare story keys here. The default condition already declares romance.
    memories: ['visitedLibrary']
  }
);
```

The game runs `initNNPCMemories` inside `variablesStart2` and `backComp`. Access memories in the corresponding `:variable` callbacks or later scenes.

The game stores the array in `V.npcMemories['LibraryClerk']`. Only the API name drops spaces, so `Memories.BlackWolf` uses `V.npcMemories['Black Wolf']`.

```twee
/* Record an actual visit. Adding the same key twice stores it once. */
<<run Memories.LibraryClerk.add("visitedLibrary")>>

/* Call this in the handholding scene. Romance stays locked. */
<<holdHands "LibraryClerk" "romantic">>

/* Run once when the player agrees. The game handles slots and management UI. */
<<if !Memories.LibraryClerk.has("romance")>>
  <<run Memories.LibraryClerk.add("romance")>>
  <<if !isLoveInterest("LibraryClerk")>><<loveInterestAdd "LibraryClerk">><</if>>
<</if>>
```

- `<<holdHands>>` records the first event per named NPC as `[name, { timestamp, passage, consensual }]` in `$player.heldHandsWith`. Both `romantic` and `consensual` set consent to true. The field can be absent.
- `isPossibleLoveInterest("LibraryClerk")` checks eligibility. `isLoveInterest("LibraryClerk")` checks current slots. The native `isPossibleLoveInterestVirginity("Robin and LibraryClerk")` succeeds if either character qualifies.
- `<<loveInterestAdd>>` checks the candidate list and tries the first free slot. The second and third slots require `$awarelevel >= 2` and `>= 3`. Full slots keep their current occupants. Check eligibility and avoid repeated calls. `<<loveInterestRemove "LibraryClerk">>` removes LibraryClerk and shifts later occupants forward. To revoke default eligibility too, call `Memories.LibraryClerk.delete("romance")`.

`loveAlias` also provides a dedicated bilingual array API:

```javascript
maplebirch.npc.add(
  {
    nam: 'LibraryClerk'
  },
  {
    loveAlias: ['Trust', '信任']
  }
);
```

### Translations

Write ordinary titles and descriptions directly in English. For bilingual names, the third argument maps each text key to `{ EN, CN }`; a `Map` with the same structure also works:

```javascript
maplebirch.npc.add(
  {
    nam: 'LibraryClerk',
    title: 'librarian'
  },
  {},
  {
    LibraryClerk: {
      EN: 'Library clerk',
      CN: '图书馆值班员'
    },
    librarian: {
      EN: 'Librarian',
      CN: '图书管理员'
    }
  }
);
```

Use `maplebirch.auto('LibraryClerk')` for display, retaining `LibraryClerk` for registration and lookup. See [Translator](../ui/i18n.md) for translation files.

#### boot.json configuration

The following is one entry in `addonPlugin`. Choose it or script registration for the same initial character data:

```json
{
  "modName": "maplebirch",
  "addonName": "maplebirchAddon",
  "modVersion": ">=5.7.0",
  "params": {
    "npc": {
      "NamedNPC": [
        [
          {
            "nam": "LibraryClerk",
            "gender": "f",
            "adult": 1,
            "teen": 0,
            "title": "librarian"
          },
          {
            "love": {
              "maxValue": 100
            },
            "important": true
          },
          {
            "LibraryClerk": {
              "EN": "Library clerk",
              "CN": "值班员"
            }
          }
        ]
      ]
    }
  }
}
```

Each entry is `[npcData, npcConfig, translations]`; the last two arguments are optional. Use `{}` for the second argument when supplying only the third.

JSON holds booleans and ordinary data; register callbacks in scripts. See [boot.json Configuration](../core/boot.md) for the full loading structure.

### Initialization and loading

- NPCs join the native new-game character table, and loading adds newly registered characters. Registration is separate from the story's first-meeting initialization.
- For mod NPCs, loading a save fills missing fields both before and after the first meeting. Saved values such as 0, false and empty arrays are preserved. Use registration for initial values and change the current saved object for story-driven titles, outfits and relationships.
- Both vanilla and mod characters have the instance methods of `maplebirch.npc.NamedNPC`. Each `C.npc[name]` refers to the original record in `V.NPCName`. Vanilla still manages the scene slots in `V.NPCList`.
- Overrides to native NPCs apply only explicitly registered fields and are reapplied to the new objects after loading. Random constructor defaults do not replace unrelated native data.
- Repeated `add()` calls merge registered data and configuration. They do not create new encounters. Other subsystems, such as schedules, have their own replacement rules.
- Read body data and outfits from `C.npc.LibraryClerk` and `C.npc.LibraryClerk.outfits`. Use `maplebirch.npc.Schedule.get("LibraryClerk").location` for location and `maplebirch.npc.Clothes.wardrobe.worn("LibraryClerk")` for clothing.

#### Troubleshooting

| Symptom                               | Check                                                                            |
| :------------------------------------ | :------------------------------------------------------------------------------- |
| No `C.npc.LibraryClerk`               | Script loading, completion of the character table and consistent `nam`           |
| No Social entry                       | First-meeting initialization and the intended category flags                     |
| Portrait registered but sidebar empty | Current scene generation, the sidebar display toggle and graphic selection       |
| Stat exists but has no icon           | Display name, `value`, icons and requirements; see [Stats](memory-and-social.md) |
| New schedule creates no meeting link  | Schedules provide location and activity. Your mod supplies scenes and links      |
| Progress resets on load               | Repeated initial-value assignments or scene resolution during rendering/loading  |

[Social stats](memory-and-social.md) · [NPC memories](memory-and-social.md)

## Configuration and API reference

Inline `params.npc.NamedNPC` data requires no `additionFile` entry. For the JS form, list the ZIP-relative `framework.js` in both `params.script` and `additionFile`.

| Field          | Type                               | Required | Default | Notes / Example                                                     |
| -------------- | ---------------------------------- | -------- | ------- | ------------------------------------------------------------------- |
| `nam`          | `string`                           | Yes      | `—`     | Stable, case-sensitive internal ID.                                 |
| `npcConfig`    | `NPCConfig`                        | No       | `{}`    | Story, social, schedule, and pregnancy settings.                    |
| `translations` | `Map / Record`                     | No       | `—`     | Changes display text; preserve nam.                                 |
| `NamedNPC`     | `[data, config?, translations?][]` | No       | `—`     | Static entries; JS equivalent: npc.add(data, config, translations). |

## Troubleshooting

- **Registered but absent?** Add a scene introduction.
- **Need a translated name?** Translate display text without changing nam.
- **Need a callback?** Use JS; JSON does not execute functions.
