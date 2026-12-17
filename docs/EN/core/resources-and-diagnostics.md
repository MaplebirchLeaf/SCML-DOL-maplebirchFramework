# Resources and diagnostics

[Guide index](../README.md) · [中文](../../CN/core/resources-and-diagnostics.md)

Look up packaged resources and inspect patch reports. For how to register source edits, see [source patches](../ui/source-patch.md).

## Quick example

`framework.js`

```javascript
console.table(maplebirch.infra.diagnostics.patches);
console.table(maplebirch.infra.diagnostics.conflicts);
```

## Common configurations and scenarios

### Modifying game content

> [!NOTE]
> The framework no longer exposes `maplebirch.wikify()` rendering interception: the current host accepts callback registration but does not invoke it while SugarCube parses content.

Use [source patches](../ui/source-patch.md) with `expected` to change widget content, or listen for [`:passagedisplay`](lifecycle.md#subscriptions) to edit displayed page nodes. The text Builder's `wikify(content)` only parses supplied text; it is not a rendering hook.

### Image assets

```javascript
const resources = maplebirch.host.modLoader.resources;
const image = await resources.load('img/myMod/icon.png');
if (image !== false) document.querySelector('#myModIcon').src = image;
```

| Method            | Result and behavior                                                                                                 |
| ----------------- | ------------------------------------------------------------------------------------------------------------------- |
| `normalize(path)` | Normalizes relative Mod paths, preserving protocol URLs                                                             |
| `has(path)`       | `true` for present, `false` for absent, `undefined` when providers cannot decide; sends no image request            |
| `load(path)`      | Use `await` to get the image URL. If the mod has no match, it tries the original path. Returns `false` if both fail |
| `clear(path?)`    | Clear one image by path. Omit the path to clear all cached results                                                  |

Still seeing the previous image or a failed load after replacing a file? Clear just that path and try again.

Even when `has()` finds no match, the browser may still open the original path.

```javascript
const resources = maplebirch.host.modLoader.resources;
const path = 'img/myMod/icon.png';
resources.clear(path);
const url = await resources.load(path);
if (url !== false) document.querySelector('#myModIcon').src = url;
```

To fetch a single image, you can also use [loadImage](../utils/values.md#loadimage).

### Conflict reports

```javascript
const diagnostics = maplebirch.infra.diagnostics;
console.table(diagnostics.conflicts);
```

`conflicts` snapshots upstream merge results: `source`, `dataSource`, and arrays of colliding `passages`, `scripts` and `styles`. `undefined` means results are unavailable.

These are resource-name conflicts, not failed source patches or exact attribution of conflicting source changes.

### Patch reports

```javascript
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

The latest result is retained for each kind/target/index. Reads return copies; `clearPatches()` clears the reports.

Third-party patches executed directly are outside this record, and reports do not replace game behavior validation.

## Configuration and API reference

| Field                    | Type                     | Required | Default   | Notes                   |
| ------------------------ | ------------------------ | -------- | --------- | ----------------------- |
| `resources.load(path)`   | Promise<string \| false> | Yes      | —         | Resolve URL or fail     |
| `resources.clear(path?)` | string                   | No       | All paths | Clear cached results    |
| `diagnostics.patches`    | array                    | No       | —         | Copied reports          |
| `diagnostics.conflicts`  | object or undefined      | No       | —         | Upstream merge snapshot |

### Loading diagnostics

Select **Copy diagnostics** in the framework settings to copy the game version, language, mod load order, disabled modules and failed patches to the clipboard.

> [!NOTE]
> **Restore Defaults** resets current options. **Load Saved Settings** restores settings previously saved on this device.

For development, read `maplebirch.export` in the console for detailed logs.

```javascript
console.log(maplebirch.export);
```

> [!TIP]
> Inside a module lifecycle method, call `this.log(message, level)` for a module-scoped record. Use `maplebirch.log(message, level)` in ordinary scripts.

### Clear local framework data

Use this procedure to take a copy of the current game back to an installation without the framework.

1. Return to a standard game passage that allows saving. Keep a backup, especially if a mod controls the current scene.
2. Enable debug mode in the framework panel in ModLoader. Select **Clear local framework data** and confirm.
3. After clearing, open **Saves** → **Export/Import**. Choose **Save to file** or select **Get Save Data** and copy the full text. Stay in the same passage until export finishes. Avoid loading a save or refreshing the page.
4. Import the copy into the game without the framework. Check the current location, characters and inventory.

| Scope        | Removed data                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Current game | `V.maplebirch`, `V.options.maplebirch` and corresponding passage history data, plus framework-added appearance fields, registered entries and equipment slots |
| IndexedDB    | The `maplebirch` database, including settings, imported assets, cached credentials and mod data stored there                                                  |
| localStorage | Saved options, notice status, player and NPC pet positions, cloud connection settings and the remembered token                                                |

> [!IMPORTANT]
> Export is manual. Existing save slots, autosaves and remote saves remain unchanged. Loading an original slot restores its framework fields. Independent mod variables and the effects of earlier story choices may remain.

## Troubleshooting

- A successful patch is not a gameplay test.
- No report? Direct third-party patches are not recorded here.
- After replacing an image, clear its cached path.
