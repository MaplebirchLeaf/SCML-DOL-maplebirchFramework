# Traits and feats

[Guide index](../README.md) · [中文](../../CN/patch/rewards.md)

Open Traits and Feats from the sidebar. Traits describe the character now. Feats record accomplishments. Decide whether the entry should remain when the triggering condition disappears.

> [!IMPORTANT]
> A feat definition supplies metadata. Call `<<earnFeat>>` when the condition is met, then check the feat page and the next new game.

[Display a trait](#display-a-trait) · [Unlock a feat](#unlock-a-feat) · [Grant a starting bonus](#grant-a-starting-bonus)

## Display a trait

Trait registration lets a mod add custom traits to the vanilla trait display via `maplebirch.tool.patch.traits.add(...traits)`.

> [!IMPORTANT]
> This API only registers visibility and description text; it does **not** grant gameplay bonuses automatically. Any stat effects described in `text` must be implemented separately by your mod. The example courage, resistance, and class values belong to your own story under `V.myMod` and are not native fields.

### Entry Point

```javascript
maplebirch.tool.patch.traits.add(...traits);
```

Accepts one or more trait config objects. `title` and `name` are required; registering the same `title` and `name` again updates the existing entry.

### Basic Example

```javascript
maplebirch.tool.patch.traits.add({
  title: 'General Traits',
  name: 'Quick learner',
  colour: 'blue',
  has: true,
  text: 'Learns new skills quickly.'
});
```

### Trait Config

| Field     | Type             | Description                                                                 |
| :-------- | :--------------- | :-------------------------------------------------------------------------- |
| `title`   | string           | Trait category, required                                                    |
| `name`    | string/function  | Trait name, required                                                        |
| `replace` | string/RegExp    | Optional original name or regular expression to replace within the category |
| `colour`  | string/function  | Display color, defaults to `""`                                             |
| `has`     | boolean/function | Whether the trait is active, defaults to `false`                            |
| `text`    | string/function  | Description text, defaults to `""`                                          |

### Known Categories

`replace` matches names before rendering and keeps the original position. Strings match exactly, while regular expressions can match both English and Chinese native names. If absent or unmatched, registration retains same-name replacement and append behavior. If an existing trait has a function as its name, matching reads its return value only while the trait is active; hidden name functions are left unevaluated. This field is available through script registration:

```javascript
maplebirch.tool.patch.traits.add({
  title: 'General Traits',
  replace: /^(?:Rite of Promise:|承诺仪式：)/,
  name: () => 'Rite of Promise: ' + maplebirch.auto('Robin'),
  colour: 'blue',
  has: () => V.myMod?.promised,
  text: 'A promise recognised by the temple.'
});
```

Built-in categories use the native keys below (automatically translated in Chinese builds):

| Category key        |
| :------------------ |
| `General Traits`    |
| `Medicinal Traits`  |
| `Special Traits`    |
| `School Traits`     |
| `Trauma Traits`     |
| `NPC Traits`        |
| `Hypnosis Traits`   |
| `Acceptance Traits` |

> [!NOTE]
> Unknown category names are kept as-is when creating or matching categories.

### Dynamic Trait

```javascript
maplebirch.tool.patch.traits.add({
  title: 'Medicinal Traits',
  name: 'Poison resistance',
  colour: () => {
    const level = V.myMod?.poisonResistance ?? 0;
    if (level >= 80) return 'green';
    if (level >= 50) return 'yellow';
    return 'red';
  },
  has: () => (V.myMod?.poisonResistance ?? 0) > 0,
  text: () => `Poison resistance: ${V.myMod?.poisonResistance ?? 0}%`
});
```

### boot.json

`traits` registers multiple entries as an array under `params.framework` in `boot.json`:

```json
{
  "params": {
    "framework": [
      {
        "traits": [
          {
            "title": "General Traits",
            "name": "Strong",
            "colour": "brown",
            "has": "V.myMod?.strength > 70",
            "text": "Strong enough to stand out."
          },
          {
            "title": "School Traits",
            "name": "Honor student",
            "colour": "yellow",
            "has": "V.myMod?.grades >= 90",
            "text": "Known for strong grades."
          }
        ]
      }
    ]
  }
}
```

In `boot.json`, `has` accepts a boolean or JavaScript condition, while `name`, `colour`, and `text` are plain strings (use script registration when those fields need functions).

> [!CAUTION]
> String `has` expressions in `boot.json` are evaluated in the game context (with access to `V`, `Time`, `Weather`, etc.). Only use trusted expressions.

External `.json`, `.yaml`, or `.yml` files are also supported:

```json
{
  "params": {
    "framework": {
      "traits": "data/traits.yaml"
    }
  }
}
```

## Unlock a feat

Mods can add achievements through a startup script or `boot.json`. The framework adds the definitions to vanilla's `setup.feats` during StoryInit.

> [!IMPORTANT]
> Registering a feat only defines its metadata in `setup.feats`; it does **not** award the achievement automatically. Your mod must still call vanilla `<<earnFeat "id">>` in a passage when the condition is met.

### Startup Script

Call `maplebirch.tool.patch.feats.add(id, config)` before StoryInit. It returns `true` if the configuration is valid and not already registered, or `false` otherwise.

```javascript
const { feats } = maplebirch.tool.patch;

feats.add('MyMod First Delivery', {
  title: ['First Delivery', '首次交付'],
  description: ['Complete your first delivery.', '完成首次交付。'],
  difficulty: 1,
  series: 'myMod:deliveries'
});
```

Use stable achievement IDs. The first valid definition added for an ID takes precedence among mod entries. Existing vanilla definitions take priority.

### JSON Configuration

You can also add `framework` to the `maplebirchAddon` entry's `params` in `boot.json`.

```json
{
  "framework": [
    {
      "feats": "data/feats.json"
    }
  ]
}
```

`data/feats.json` accepts an object keyed by achievement ID or an array with `key` on each entry. These two achievements belong to the same series.

```json
{
  "MyMod First Delivery": {
    "title": ["First Delivery", "首次交付"],
    "description": ["Complete your first delivery.", "完成首次交付。"],
    "difficulty": 1,
    "series": "myMod:deliveries"
  },
  "MyMod Ten Deliveries": {
    "title": ["Ten Deliveries", "十次交付"],
    "description": ["Complete ten deliveries.", "完成十次交付。"],
    "difficulty": 2,
    "series": "myMod:deliveries"
  }
}
```

YAML, inline data and arrays of file paths are also supported. See [boot.json Configuration](../core/boot.md#framework).

### Fields

| Field               | Description                                                                           |
| :------------------ | :------------------------------------------------------------------------------------ |
| `title`             | Achievement title, required                                                           |
| `description`       | Achievement description, required                                                     |
| `hint`              | Clue shown before the achievement is earned, optional                                 |
| `difficulty`        | Vanilla difficulty, required integer from 1 to 5                                      |
| `series`            | Series ID, omitted for standalone achievements                                        |
| `filter`            | Array of filter categories, defaults to `['All', 'General']`                          |
| `hidden`            | `true` hides the achievement until it is earned, optional                             |
| `softLockable`      | `true` makes the achievement subject to the vanilla soft-mode lock, optional          |
| `pregnancyLockable` | `true` makes the achievement subject to the vanilla pregnancy settings lock, optional |

`title`, `description` and `hint` accept strings or `[English, Chinese]` pairs. Bilingual text follows the game language. With a `hint`, the vanilla achievement screen shows the clue and hides the title until it is earned.

> [!TIP]
> Include `'All'` in a custom `filter` array so the achievement appears under Show All.

### Series

Give achievements in a series the same `series` and `filter` values, and add them in progression order. For the selected filter, the vanilla achievement screen shows only the first eligible locked achievement in the series.

### Awarding Achievements

Use the native macro when gameplay meets the achievement's condition. Pass the ID used in the definition.

```twine
<<earnFeat "MyMod First Delivery">>
```

Related docs

- [Patch Registration](catalog.md#publish-a-catalog)
- [Starting Feat Boosts](#grant-a-starting-bonus)

## Grant a starting bonus

`maplebirch.tool.patch.featBoosts.add(key, config)` adds a mod boost to the native feat booster menu, using the game's feats, VrelCoin budget, purchase levels and refund controls.

> [!IMPORTANT]
> Purchasing, refunding, and displaying a boost do **not** grant any gameplay effects on their own. `effect` runs only through the native `applyFeatBoosts` new-game booster flow when the player starts a new game with feat points—never immediately upon purchase.

### Registration

Register during startup, before vanilla calls `setupFeatBoosts`. Prefix boost keys with your mod's name. `add()` returns `true` when accepted, or `false` if validation fails.

```javascript
maplebirch.tool.patch.featBoosts.add('myMod:boost', {
  name: 'Example Boost',
  required: ['Thief'],
  cost: 60,
  max: 1,
  missing: 'Obtain the Thief feat to unlock this boost.',
  text: 'Start with the example trait.',
  upgrade: 'Unlock this trait at the start of a new game.',
  effect: '<<myModFeatBoost>>'
});
```

`effect` is Twee source and may call an existing mod widget. The mod must define and load `myModFeatBoost` from this example.

| Field           | Description                                                                               |
| :-------------- | :---------------------------------------------------------------------------------------- |
| `name`          | Boost name shown in the menu; required                                                    |
| `required`      | Array of feat keys; owning any one unlocks the boost; defaults to no prerequisite         |
| `cost`          | VrelCoins per level; required nonnegative safe integer                                    |
| `max`           | Purchase limit after unlocking; nonnegative safe integer                                  |
| `maxMultiplier` | Purchases granted per earned prerequisite feat; positive safe integer; ignored with `max` |
| `exclusive`     | Key of another boost that is mutually exclusive with this one                             |
| `missing`       | Message shown while locked                                                                |
| `text`          | Boost description                                                                         |
| `upgrade`       | Effect description in the purchase area                                                   |
| `effect`        | Twee source executed for the new game                                                     |

> [!NOTE]
> Without `max`, the limit is the number of earned prerequisite feats multiplied by `maxMultiplier` (default `1`); a boost with no prerequisites counts as one. In scripts, `name`, `missing`, `text`, and `upgrade` accept strings or callbacks returning strings and pass through `maplebirch.auto()`. In `boot.json`, use plain strings.

### Define the effect widget

**widgets.twee** — add to `tweeFileList`; keep the name identical to `effect` above.

```twine
:: My Mod Feat Boost [widget]
<<widget "myModFeatBoost">>
  /* The new game may not have mod state yet; only create missing data. */
  <<if !$myMod>><<set $myMod to {}>><</if>>
  <<set $myMod.featBoostApplied to true>>
<</widget>>
```

**framework.js**

```javascript
maplebirch.tool.patch.traits.add({
  title: 'General Traits',
  name: 'Head start',
  colour: 'gold',
  // Purchasing does not set this flag; show only after the new-game effect runs.
  has: () => V.myMod?.featBoostApplied === true,
  text: 'You began this journey with a feat boost.'
});
```

### JSON Configuration

Alternatively, add a separate entry under `framework` in `boot.json`:

```json
{
  "framework": [
    {
      "featBoosts": "data/feat-boosts.json"
    }
  ]
}
```

`data/feat-boosts.json` accepts an object keyed by boost id, or an array with `key` on each entry:

```json
{
  "myMod:boost": {
    "name": "Example Boost",
    "required": ["Thief"],
    "cost": 60,
    "max": 1,
    "effect": "<<myModFeatBoost>>"
  }
}
```

YAML, inline data and arrays of file paths are also supported. See [boot.json Configuration](../core/boot.md#framework).

### Application

The framework wraps two native macros:

- `setupFeatBoosts`: adds mod boosts after native initialization. Ordinary reopening preserves purchases; native import and reset flows recalculate limits and clear purchases.
- `applyFeatBoosts`: runs purchased `effect` sources before vanilla cleans up the boost data.

---

[Guide index](../README.md) · [中文](../../CN/patch/rewards.md)
