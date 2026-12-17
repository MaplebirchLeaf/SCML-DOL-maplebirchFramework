# Page zones

[Guide index](../README.md) · [中文](../../CN/ui/zones.md)

Use a zone for UI placement instead of editing the passage. For edits to original source, see [source patches](source-patch.md).

## Page layout

```mermaid
flowchart LR
    A["Interface"] --> B["Sidebar: StatusBar, MenuBig, MenuSmall"]
    A --> C["Passage"]
    A --> D["Separate menus: Options, Cheats, Information"]
    C --> E["Header → passage content"]
    E --> F["BeforeLinkZone → links (CustomLinkZone) → AfterLinkZone"]
    F --> G["Footer"]
```

## Quick example

`twee/options.twee`

```twee
:: MyMod Options Widgets [widget]
<<widget "MyModOptions">>My options<</widget>>
```

`framework.js`

```javascript
maplebirch.tool.addTo('Options', 'MyModOptions');
```

List the widget in `tweeFileList` and the script under `additionFile` and `params.script`.

## Common configurations and scenarios

### boot.json configuration

Fixed zone entries can be declared directly in `boot.json`:

```json
"framework": {
  "addto": "Options",
  "widget": "MyModOptions"
}
```

Multiple zones can be written as an array:

```json
"framework": [
  {
    "addto": "Options",
    "widget": "MyModOptions"
  },
  {
    "addto": "StatusBar",
    "widget": "MyModStatus"
  }
]
```

See [boot.json Configuration](../core/boot.md) for the full configuration schema.

Use static JSON for fixed widget placements; use JavaScript to compute content or register callbacks. No extra asset is needed for the JSON entry itself.

### Widget arguments

#### Widget name

The most common form is a widget name string:

```javascript
maplebirch.tool.addTo('StatusBar', 'MyModStatus');
```

The framework renders it in the target zone as:

```twee
<<MyModStatus>>
```

#### Callback

You can pass a function directly:

```javascript
maplebirch.tool.addTo('Information', () => {
  return `Location: ${V.location}`;
});
```

Functions suit simple dynamic text; prefer SugarCube widgets for complex UI.

Functions may update state without returning content. Returning `undefined` or `null` produces no text in the zone.

#### Configuration object

Use a configuration object to control where the widget renders:

```javascript
maplebirch.tool.addTo('StatusBar', {
  widget: 'CombatStatus',
  passage: ['Combat', 'Struggle'],
  exclude: ['Victory']
});
```

Fields:

| Field     | Description                      |
| :-------- | :------------------------------- |
| `widget`  | Widget name                      |
| `passage` | Render only in matching passages |
| `exclude` | Skip matching passages           |
| `match`   | RegExp tested on passage title   |

### Link zones

`BeforeLinkZone` and `AfterLinkZone` insert content before or after a group of links:

```javascript
maplebirch.tool.addTo('BeforeLinkZone', 'BeforeLinksHint');
maplebirch.tool.addTo('AfterLinkZone', 'AfterLinksHint');
```

`CustomLinkZone` inserts content at a specific link position:

```javascript
maplebirch.tool.addTo('CustomLinkZone', [0, 'BeforeFirstLink']);
maplebirch.tool.addTo('CustomLinkZone', [2, 'BeforeThirdLink']);
// Negative positions count from the end. Position -1 inserts before the last original link.
maplebirch.tool.addTo('CustomLinkZone', [-1, 'BeforeLastLink']);
maplebirch.tool.addTo('CustomLinkZone', [-2, 'BeforeSecondLastLink']);
```

Positions are zero-based. Negative positions count from the end: `-1` targets the last link and `-2` the second-last link.

The second tuple item accepts a widget name or configuration object.

> [!NOTE]
> Only visible original `.macro-link` elements count, excluding links inserted into zones. Content is inserted before the target link; leading row icons such as `<<icon>>` or `<<getouticon>>` belong to the same link row, so the insertion point stays ahead of the icon instead of splitting it from its label (only when nothing but source whitespace separates the icon from the link; any text, `<br>` or element in between keeps the icon out of that row). Non-integer and out-of-range positions are skipped. Check the passage order before assuming its final link is an exit.

## Configuration and API reference

| Field     | Type              | Required | Default | Notes                          |
| --------- | ----------------- | -------- | ------- | ------------------------------ |
| `widget`  | string            | Yes      | —       | Existing SugarCube widget name |
| `passage` | string / string[] | No       | All     | Allow listed passage titles    |
| `exclude` | string[]          | No       | None    | Skip listed passage titles     |
| `match`   | RegExp            | No       | —       | JS title matcher               |

### Zone reference

`zone` must use a name from the tables below. `passage`, `exclude`, and `match` all test against the passage title.

`CustomLinkZone` uses a link index.

| Zone               | Position                 |
| :----------------- | :----------------------- |
| `Options`          | Options page             |
| `Cheats`           | Cheats page              |
| `Information`      | Options overlay info     |
| `Header`           | Passage header           |
| `Footer`           | Passage footer           |
| `StatusBar`        | Sidebar status           |
| `MenuBig`          | Big menu area            |
| `MenuSmall`        | Small menu area          |
| `BeforeLinkZone`   | Before link area         |
| `AfterLinkZone`    | After link area          |
| `CustomLinkZone`   | Specific link position   |
| `Journal`          | Journal extension        |
| `CharaDescription` | Character description    |
| `StatusSocial`     | Social custom status     |
| `NPCinit`          | NPC first-encounter init |
| `NPCinject`        | NPC spawn init           |

Character and stats zones:

| Zone                      | Position                     |
| :------------------------ | :--------------------------- |
| `CaptionDescription`      | Sidebar description          |
| `CaptionAfterDescription` | After sidebar description    |
| `HintMobile`              | Mobile hint area             |
| `MobileStats`             | Mobile stats area            |
| `DegreesBonusDisplay`     | Before degree bonus display  |
| `DegreesBox`              | Degrees box                  |
| `SkillsBonusDisplay`      | Before skill bonus display   |
| `SkillsBox`               | Skills box                   |
| `SubjectBoxBonusDisplay`  | Before subject bonus display |
| `SchoolSubjectsBox`       | School subjects box          |
| `SchoolMarksText`         | School marks text            |
| `WeaponBox`               | Weapon box                   |

Social page zones:

| Zone               | Position                 |
| :----------------- | :----------------------- |
| `ReputationModify` | Reputation modify area   |
| `Reputation`       | After reputation display |
| `FameModify`       | Fame modify area         |
| `Fame`             | After fame display       |

#### Complete example

```twee
<<widget "MyModStatus">>
  <<if $myMod.enabled>>
    <span class="gold">Mod Status: Enabled</span>
  <</if>>
<</widget>>

<<widget "MyModOptions">>
  <h3>My Mod</h3>
  <label><<checkbox "$myMod.enabled" false true autocheck>> Enable</label>
<</widget>>
```

```javascript
// Options can open on Start. This callback also runs on Start2 and after loading.
maplebirch.on(':variable', () => {
  V.myMod ??= {};
  // Preserve false if the player unchecked the box on Start or in a previous session.
  V.myMod.enabled ??= true;
});

maplebirch.tool.addTo('Options', 'MyModOptions');

maplebirch.tool.addTo('StatusBar', {
  widget: 'MyModStatus',
  exclude: ['Start']
});
```

## Troubleshooting

- UI output not needed? Use the Init or State hooks in [lifecycle](../core/lifecycle.md).
- Wrong link position? Only visible original links count.
- Options can open on Start; initialize the defaults before rendering.
