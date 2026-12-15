# Page integration

[Guide index](../README.md) · [中文](../../CN/tool/zones.md)

Use `CaptionDescription` for a reminder that travels with the player. For a bedroom-only line, use `Footer` with `passage: 'Bedroom'`. Add a switch to `Options` to let the player disable it.

> [!TIP]
> If the same link appears twice, check for duplicate script loading and for a zone and a patch inserting the same link.

[Choose a zone and mount a widget](#choose-a-zone-and-mount-a-widget) · [Inspect sources, images and patch reports](#inspect-sources-images-and-patch-reports)

## Choose a zone and mount a widget

> [!TIP]
> Prefer `maplebirch.tool.addTo()`. Consider [source patches](#source-patches) or [Patch Registration](../patch/catalog.md#publish-a-catalog) only when a zone hook cannot achieve the result.

### Purpose

Zone manager adds widgets to existing game UI areas such as Options, StatusBar, menus, link zones, character panels, journal, and social pages.

If your goal is to place a widget into an existing UI slot, this is usually the right tool.

The framework adds header, body and footer zones when SugarCube renders the current passage. `Story.get(title).text` retains the passage source. Including another passage will not trigger `gate` again. If your mod sets `Config.passages.onProcess`, keep and call the previous callback.

### Entry Point

```javascript
maplebirch.tool.addTo(zone, widget);
```

### Minimal Example

Define a SugarCube widget first:

```twine
<<widget "MyModOptions">>
  <h3>My Mod Options</h3>
  <<checkbox "$myMod.enabled" false true autocheck>> Enable feature
<</widget>>
```

Then add it to the Options zone:

```javascript
maplebirch.tool.addTo('Options', 'MyModOptions');
```

### boot.json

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

### Widget Forms

#### Widget Name

The most common form is a widget name string:

```javascript
maplebirch.tool.addTo('StatusBar', 'MyModStatus');
```

The framework renders it in the target zone as:

```twine
<<MyModStatus>>
```

#### Function

You can pass a function directly:

```javascript
maplebirch.tool.addTo('Information', () => {
  return `Location: ${V.location}`;
});
```

Functions suit simple dynamic text; prefer SugarCube widgets for complex UI.

Functions may update state without returning content. Returning `undefined` or `null` produces no text in the zone.

#### Conditional Config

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

### Link Zones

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

### Initialization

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

### Source Patches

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

### Common Zones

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

### Complete Example

```twine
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

## Inspect sources, images and patch reports

Image resources belong to `maplebirch.host.modLoader.resources`, while `maplebirch.infra.diagnostics` collects diagnostics globally. See [boot.json](../core/boot.md) for configuration and [HTML Tools](macros.md#compose-and-insert-styled-text) for content construction.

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

### Adapting Vanilla Content

> [!NOTE]
> The framework no longer exposes `maplebirch.wikify()` rendering interception: the current host accepts callback registration but does not invoke it while SugarCube parses content.

Use [source patches](#source-patches) with `expected` to change widget content, or listen for [`:passagedisplay`](../core/events.md#listen-for-game-events) to edit displayed page nodes. The text Builder's `wikify(content)` only parses supplied text; it is not a rendering hook.

### Image Resources

```typescript
const resources = maplebirch.host.modLoader.resources;
const image = await resources.load('img/myMod/icon.png');
if (image !== false) document.querySelector<HTMLImageElement>('#myModIcon')!.src = image;
```

| Method            | Result and behavior                                                                                                             |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `normalize(path)` | Normalizes relative Mod paths, preserving protocol URLs                                                                         |
| `has(path)`       | `true` for present, `false` for absent, `undefined` when providers cannot decide; sends no image request                        |
| `load(path)`      | Returns a cached resolved URL or `false`, otherwise a Promise; queries ModLoader before trying the original path in the browser |
| `clear(path?)`    | Clears one path or all cached results; pending requests still complete but cannot restore cleared entries                       |

Concurrent loads of the same path share a request. The cache retains the resolved address, including Mod image data URLs. Browser fallback times out after 15 seconds. `has` reflects cache/provider knowledge; a provider returning false does not rule out a working ordinary URL. Use `load` to resolve it.

> [!TIP]
> Failed loads are cached too. Call `clear(path)` after resource changes or before retrying. The framework clears the cache after early-load.

[loadImage](values.md#loadimage) uses this resolver and retains its sidebar refresh behavior.

### Conflicts

```typescript
const diagnostics = maplebirch.infra.diagnostics;
console.table(diagnostics.conflicts);
```

`conflicts` snapshots upstream merge results: `source`, `dataSource`, and arrays of colliding `passages`, `scripts` and `styles`. `undefined` means results are unavailable. These are resource-name conflicts, not failed source patches or exact attribution of conflicting source changes.

### Patch Reports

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

### Repair assistant

Suppose a bedroom option is missing and the `Bedroom` patch report shows `mismatch`. Compare `expected` with `matches`. If a patch that should match once now matches twice, check which occurrence you want. A `mismatch` skips the patch. `expected` checks the count only. Once that check passes, a literal `src` changes the first match. A global regular expression or `srcmatchgroup` changes both.

See [Setup, preview and retesting](../services.md#repair-assistant) before starting an analysis. Use the limits below when reviewing a proposal.

#### State and Source Permissions

The framework limits changes to targets selected for this analysis. If the log mentions `$ExampleMod.progress.state`, check the path and its previous value in **Repair preview**. Even a well-formed replacement may be wrong for the current story.

##### Save fields

The framework finds static paths such as `V.foo`, `$foo` and `State.variables` in errors and related source, then reads the current values from SugarCube. The same rules cover game and mod variables. Authors do not have to register field names or schemas.

- An analysis includes up to eight non-overlapping state fragments of at most 16 KiB each. Only plain JSON values qualify. Functions, accessors, special objects and cycles are excluded.
- Use complete paths such as `['ExampleMod', 'progress', 'state']`. Both source and destination must stay within the allowed bounds for `set`, `delete`, `rename` and `copy`.
- `merge` combines values recursively. `fill` supplies missing values and preserves existing `false`, `0` and `null`. For example, adding a default should respect a player who turned a reminder off.
- The state root, `V`, `setup`, `window` and prototype fields are off limits. State changes cannot evaluate expressions or run generated code.

##### Source and patches

`replace`, `insertBefore`, `insertAfter` and `delete` must pass target binding, fingerprint and exact match checks. The assistant can send feedback once to the same API for a correctable format or anchor error. It does not retry permission failures, prohibited code, cancellations or API errors.

`type: 'ast'` works on bound JavaScript and independently parseable JavaScript embedded in Twee. `selector: { nodeType, source }` requires an ESTree node type and the complete source of the node. Ignoring whitespace and comments, the selector must match exactly once. Offsets and match counts cannot resolve ambiguity.

| Target                             | `action`                                                |
| ---------------------------------- | ------------------------------------------------------- |
| Expression, statement or block     | `replaceExpression`, `replaceStatement`, `replaceBlock` |
| Insert before or after a statement | `insertBefore`, `insertAfter`                           |
| Remove a complete statement        | `deleteStatement`                                       |

Supply the replacement in `code` for every action except deletion. Acorn parses, checks and locates the target. The framework changes only that range in the original text, reparses the full JavaScript unit and checks Twee macro boundaries.

- The original lexical block determines bindings and write permissions. Declaration kinds, expression positions and token boundaries must stay valid. Existing variables, static properties, JSON, ordinary expressions, existing assignment paths, `return`, `if` and blocks are allowed.
- Existing calls must remain unchanged. Do not alter their arguments, duplicate them or redirect them. New functions, constructors, dynamic properties and network loads are prohibited. Units with dynamic callees, constructors, dynamic imports, tagged templates or prohibited calls cannot use AST repair.
- Twee supports independently parseable macro arguments and script bodies. It does not translate SugarCube syntax such as `to`, `is` or `and`. CSS, state and patch bindings use separate operations.

TweeReplacer bindings can combine `rebase: true` with `expressions: [{ find, replace, expectedMatches: 1 }]`. The framework preserves inherited source before replacing a complete `if/elseif` condition or the right side of one `set`. New expressions may use static reads already visible in the target, literals and ordinary JS operators. Calls and new macro structures are prohibited. Initialize new temporary variables unconditionally before the anchor. Checks run before the native plugin executes and again during final verification.

##### Reload and rollback

All targets must pass validation before the framework applies in-memory source changes. During the synchronous `:variable` event it checks the previous values, writes the state changes and verifies them. A successful load moves the record to `trial`. Retesting and confirming moves it to `active`.

IndexedDB stores proposals in `maplebirch/repair`. Reloading the game or loading a save rechecks targets, syntax and permissions locally. Changed targets, changed permissions and older records that fail validation disable the affected repair.

> [!CAUTION]
> If a later loading phase fails, the framework restores reversible source changes, bindings and state snapshots. Reload the game. Side effects from scripts that have already run may persist.

---

[Guide index](../README.md) · [中文](../../CN/tool/zones.md)
