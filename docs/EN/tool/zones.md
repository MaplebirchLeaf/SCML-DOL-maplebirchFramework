# Page zones and resources

[Guide index](../README.md) · [中文](../../CN/tool/zones.md)

Use `maplebirch.tool.addTo` to place a widget in a zone. `Options` targets the settings page and `Footer` the end of a passage. Restrict the widget to specific passages with `passage`.

[Adding widgets to zones](#adding-widgets-to-zones) · [Widget arguments](#widget-arguments) · [Zone reference](#zone-reference) · [Link zones](#link-zones) · [Initialization](#initialization) · [Source changes](#source-changes) · [Resources and diagnostics](#resources-and-diagnostics)

## Adding widgets to zones

The framework adds header, body and footer zones when SugarCube renders the current passage. `Story.get(title).text` retains the passage source. Including another passage will not trigger `gate` again. If your mod sets `Config.passages.onProcess`, keep and call the previous callback.

### Script API

```javascript
maplebirch.tool.addTo(zone, widget);
```

### Options example

Define a SugarCube widget first:

```twee
<<widget "MyModOptions">>
  <h3>My Mod Options</h3>
  <<checkbox "$myMod.enabled" false true autocheck>> Enable feature
<</widget>>
```

Then add it to the Options zone:

```javascript
maplebirch.tool.addTo('Options', 'MyModOptions');
```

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

## Widget arguments

### Widget name

The most common form is a widget name string:

```javascript
maplebirch.tool.addTo('StatusBar', 'MyModStatus');
```

The framework renders it in the target zone as:

```twee
<<MyModStatus>>
```

### Callback

You can pass a function directly:

```javascript
maplebirch.tool.addTo('Information', () => {
  return `Location: ${V.location}`;
});
```

Functions suit simple dynamic text; prefer SugarCube widgets for complex UI.

Functions may update state without returning content. Returning `undefined` or `null` produces no text in the zone.

### Configuration object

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

## Zone reference

`zone` must use a name from the tables below. `passage`, `exclude`, and `match` all test against the passage title. `CustomLinkZone` uses a link index.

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

### Complete example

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

## Link zones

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

Positions are zero-based. Negative positions count from the end: `-1` targets the last link and `-2` the second-last link. The second tuple item accepts a widget name or configuration object.

> [!NOTE]
> Only visible original `.macro-link` elements count, excluding links inserted into zones. Content is inserted before the target link; leading row icons such as `<<icon>>` or `<<getouticon>>` belong to the same link row, so the insertion point stays ahead of the icon instead of splitting it from its label (only when nothing but source whitespace separates the icon from the link; any text, `<br>` or element in between keeps the icon out of that row). Non-integer and out-of-range positions are skipped. Check the passage order before assuming its final link is an exit.

## Initialization

To run initialization functions around `StoryInit`:

```javascript
maplebirch.tool.onInit(() => {
  // SugarCube rebuilds setup on startup. Keep static data here and player progress in V.
  setup.myMod ??= {};
  setup.myMod.name = 'myMod';
});
```

Multiple functions can be passed together:

```javascript
maplebirch.tool.onInit(initData, initOptions, initWidgets);
```

When a string is passed, it is invoked as an `Init` zone widget:

```javascript
maplebirch.tool.onInit('MyModInitWidget');
```

Use the `State` zone for widgets that need vanilla variables. It runs after [`:variable`](../core/events.md#save-and-load) and discards the rendered output. Fill only missing fields because the widget runs on both `Start` and `Start2` and again when a save loads.

## Source changes

> [!NOTE]
> Prefer an existing zone. See [data extensions](../patch/catalog.md) for game catalogs.

Use `maplebirch.tool.inject()` to change vanilla content or an internal execution branch. Put ordinary passages in `locationPassage` and widget-tagged passages in `widgetPassage`.

```javascript
maplebirch.tool.inject({
  locationPassage: {
    'MyMod Reward': [
      {
        src: '<<set $myMod.rewardClaimed to true>>',
        applyafter: '<<myModRewardSettled>>',
        // Require a unique match. Zero or multiple matches skip the rule and avoid duplicate rewards.
        expected: 1
      }
    ]
  }
});
```

> [!WARNING]
> This example uses Mod-owned names and state. Vanilla adapters must target a verified settlement point and place passages in the right group (`locationPassage` without `widget` tag, `widgetPassage` with `widget` tag), or the patch is skipped as `invalid`. Always set `expected` for vanilla patches.

| Field                        | Behavior                                                                     |
| ---------------------------- | ---------------------------------------------------------------------------- |
| `src`                        | Matches literal text and replaces the first occurrence                       |
| `srcmatch`                   | Regex replacement; `g` processes every match                                 |
| `srcmatchgroup`              | Processes all regex matches without re-scanning newly inserted content       |
| `to`                         | Replacement text, supporting JavaScript replace capture references           |
| `applybefore` / `applyafter` | Inserts literal text before/after each match                                 |
| `expected`                   | Optional expected match count; mismatch skips the patch and records mismatch |

```mermaid
flowchart TD
  Start["applySourcePatch(content, patch)"] --> Valid{"Exactly 1 matcher and 1 operation?"}
  Valid -- "No" --> Invalid["status: invalid"]
  Valid -- "Yes" --> Count["Count candidate matches across content"]
  Count --> Exp{"expected set and matches !== expected?"}
  Exp -- "Yes" --> Mismatch["status: mismatch (skip edit)"]
  Exp -- "No" --> Zero{"matches === 0?"}
  Zero -- "Yes" --> Unmatched["status: unmatched (skip edit)"]
  Zero -- "No" --> Mode{"srcmatchgroup or 'g' flag?"}
  Mode -- "Yes" --> All["Replace all matches (applied = matches)"]
  Mode -- "No" --> First["Replace first match only (applied = 1)"]
  All --> Applied["status: applied"]
  First --> Applied
```

Use one matcher and one operation per entry. `matches` counts candidates; `applied` counts replacements. A literal `src` found twice but replaced once reports 2 and 1 respectively. See [patch reports](#patch-reports) for missing targets and other failures.

## Resources and diagnostics

Image resources belong to `maplebirch.host.modLoader.resources`, while `maplebirch.infra.diagnostics` collects diagnostics globally. See [boot.json](../core/boot.md) for configuration and [HTML Tools](macros.md#building-and-rendering-text) for content construction.

```mermaid
flowchart LR
  E["afterInjectEarlyLoad<br/>module scripts / IDB / preInit"] --> F["afterEarlyLoad<br/>:addon:early"]
  F --> R["afterRegisterMod2Addon<br/>run script files"]
  R --> B["beforePatchModToGame<br/>:addon:prepare → flushBoot → :import → :addon:zones"]
  B --> P["PatchModToGame_start<br/>:addon:patch"]
  P --> A["afterPatchModToGame<br/>:addon:patched"]
  A --> L["afterPreload<br/>:addon:preload"]
  L --> S[":modLoaderEnd → :sugarcube → :storyinit → :storyready"]
```

All `:addon:*` callbacks receive the current `AddonPlugin`. Use `:addon:prepare` before configuration and `:import` after configuration, before zone edits. Save hooks install at `:sugarcube`, before the first passage or session restore. See [5.7.x API migration](../changes-5.7.md) for previous names.

### Modifying game content

> [!NOTE]
> The framework no longer exposes `maplebirch.wikify()` rendering interception: the current host accepts callback registration but does not invoke it while SugarCube parses content.

Use [source patches](#source-changes) with `expected` to change widget content, or listen for [`:passagedisplay`](../core/events.md#subscriptions) to edit displayed page nodes. The text Builder's `wikify(content)` only parses supplied text; it is not a rendering hook.

### Image assets

```typescript
const resources = maplebirch.host.modLoader.resources;
const image = await resources.load('img/myMod/icon.png');
if (image !== false) document.querySelector<HTMLImageElement>('#myModIcon')!.src = image;
```

| Method            | Result and behavior                                                                                                 |
| ----------------- | ------------------------------------------------------------------------------------------------------------------- |
| `normalize(path)` | Normalizes relative Mod paths, preserving protocol URLs                                                             |
| `has(path)`       | `true` for present, `false` for absent, `undefined` when providers cannot decide; sends no image request            |
| `load(path)`      | Use `await` to get the image URL. If the mod has no match, it tries the original path. Returns `false` if both fail |
| `clear(path?)`    | Clear one image by path. Omit the path to clear all cached results                                                  |

Still seeing the previous image or a failed load after replacing a file? Clear just that path and try again. Even when `has()` finds no match, the browser may still open the original path.

```javascript
const resources = maplebirch.host.modLoader.resources;
const path = 'img/myMod/icon.png';
resources.clear(path);
const url = await resources.load(path);
if (url !== false) document.querySelector('#myModIcon').src = url;
```

To fetch a single image, you can also use [loadImage](values.md#loadimage).

### Conflict reports

```typescript
const diagnostics = maplebirch.infra.diagnostics;
console.table(diagnostics.conflicts);
```

`conflicts` snapshots upstream merge results: `source`, `dataSource`, and arrays of colliding `passages`, `scripts` and `styles`. `undefined` means results are unavailable. These are resource-name conflicts, not failed source patches or exact attribution of conflicting source changes.

### Patch reports

```typescript
const failures = maplebirch.infra.diagnostics.patches.filter(item => item.status !== 'applied');
console.table(failures);
```

Framework zone patches, `maplebirch.host.modLoader.replace()` and replacement of existing Twine scripts/styles produce reports with `kind`, `target`, `index`, `pattern`, `matches`, `applied`, `status`, and optional `expected`/`error`. Patch indices start at 1; whole-asset operations and target checks use 0.

| Status      | Meaning                                                  |
| ----------- | -------------------------------------------------------- |
| `applied`   | Replacement executed                                     |
| `unmatched` | Target exists but source did not match                   |
| `missing`   | Passage, asset or container is absent                    |
| `invalid`   | Invalid configuration or wrong passage patch group       |
| `mismatch`  | Match count differs from `expected`; replacement skipped |
| `error`     | Execution failed; see error                              |

The latest result is retained for each kind/target/index. Reads return copies; `clearPatches()` clears the reports. Third-party patches executed directly are outside this record, and reports do not replace game behavior validation.
