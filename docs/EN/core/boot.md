# Mod loading and boot.json

[Guide index](../README.md) · [中文](../../CN/core/boot.md)

Declare the ZIP manifest here. For a complete first mod, follow the [quick start](../guide/quickstart.md).

## Quick example

`boot.json`

```json
{
  "name": "MyMod",
  "version": "0.1.0",
  "styleFileList": [],
  "scriptFileList": [],
  "tweeFileList": [],
  "imgFileList": [],
  "additionFile": ["framework.js"],
  "dependenceInfo": [{ "modName": "maplebirch", "version": ">=5.7.0" }],
  "addonPlugin": [
    {
      "modName": "maplebirch",
      "addonName": "maplebirchAddon",
      "modVersion": ">=5.7.0",
      "params": { "script": ["framework.js"] }
    }
  ]
}
```

`framework.js`

```javascript
maplebirch.on(':storyinit', () => console.log('MyMod ready'));
```

## Match files to manifest fields

Use ZIP-relative paths with `/` and match the case of each filename.

| File                  | Manifest field                                                      | Purpose                                                             |
| --------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `widgets.twee`        | `tweeFileList`                                                      | Define widgets                                                      |
| `framework.js`        | `additionFile` and `params.script`                                  | Bundle and execute once                                             |
| `data/tips.yaml`      | `params.framework.tips`                                             | Load tips by path                                                   |
| `img/face/…/*.png`    | `additionBinaryFile` and BeautySelectorAddon's `params.imgFileList` | [Faces and demeanours](../char/model.md#face-styles-and-demeanours) |
| `img/ui/nnpc/…/*.png` | `additionBinaryFile` and the framework's `params.npc.Sidebar.image` | [Static portraits](../npc/appearance.md#static-portraits)           |

List the image paths to package in `additionBinaryFile`. BeautySelectorAddon (BSA) loads face assets by path. For static portraits, put NPC names in `image`. The framework finds the matching files and passes them to BSA. For personal use, [import a ZIP in game](../npc/appearance.md#import-and-export).

### Add tips to the quick start

Keep the three [SchoolNote](../guide/quickstart.md) files. Include `data/tips.yaml` in the ZIP and replace the entire `params` value inside `addonPlugin[0]`.

```json
{
  "script": ["framework.js"],
  "framework": { "tips": "data/tips.yaml" }
}
```

**`data/tips.yaml`**

```yaml
general:
  - You can turn off the bedroom school reminder in Options.
```

> [!TIP]
> Start `tips.yaml` with `general`. The `framework` and `tips` keys belong in `boot.json`. Adding `framework.js` to `scriptFileList` as well runs it twice.

## Async scripts

`params.module` and `params.script` run as ordinary function bodies. Try examples containing `await` in the browser console or an `async` callback. To wait for asynchronous work in a startup file, return a promise. This example reads the cached playlist. Wait for `:import` to access audio imported by the current manifest.

```javascript function-body
return (async () => {
  const list = await maplebirch.audio.getPlaylist('myMod');
  console.log(list.length);
})();
```

Bundle imported code into plain JS or expose a module with `maplebirch.define`. Local variables are scoped to one file.

## Find a guide by configuration field

Paths below start at `addonPlugin[].params`. Use a single object or an array of objects for `framework`. An object can combine several fields.

| Task                                      | Field path                                          | Examples                                                                                                  |
| ----------------------------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Sidebar, menus, passage content and links | `framework.addto` + `framework.widget`              | [Find zone IDs](../ui/zones.md) · [Configure MenuBig and MenuSmall](../ui/zone-config.md#sidebar-buttons) |
| Player clothing, sets and slots           | `framework.clothes`                                 | [files, patch, sets and slots](../char/clothes.md)                                                        |
| Locations, antiques, items and rewards    | `framework.places`, `framework.antiques` and others | [All data fields](../data/overview.md)                                                                    |
| NPC resources                             | `npc`                                               | [Five NPC fields](../npc/overview.md#manifest-fields) · [NPC wardrobe](../npc/clothes.md)                 |
| Translations and audio                    | `language` and `audio`                              | [Translations](../ui/i18n.md) · [Audio folders](../gameplay/audio.md)                                     |

## Configuration and API reference

| Field                                                            | Type              | Required | Default | Notes                                                                                            |
| ---------------------------------------------------------------- | ----------------- | -------- | ------- | ------------------------------------------------------------------------------------------------ |
| `name`, `version`                                                | string            | Yes      | —       | ModLoader identity and version                                                                   |
| `styleFileList`, `scriptFileList`, `tweeFileList`, `imgFileList` | string[]          | Yes      | —       | Standard ModLoader assets; use empty arrays when unused                                          |
| `additionFile`                                                   | string[]          | No       | —       | Extra plugin-readable files                                                                      |
| `additionBinaryFile`                                             | string[]          | No       | —       | Package binary files such as images by path. See [file entries](#match-files-to-manifest-fields) |
| `dependenceInfo`                                                 | object[]          | No       | —       | Declare the framework dependency                                                                 |
| `addonPlugin`                                                    | object[]          | No       | —       | Addon descriptor: `modName`, `addonName`, `modVersion`, `params`                                 |
| `params.module`                                                  | string[]          | No       | —       | Early [module registration](lifecycle.md)                                                        |
| `params.script`                                                  | string[]          | No       | —       | Regular JS in listed order                                                                       |
| `params.language`                                                | string[] / object | No       | —       | [Translation ingestion](../ui/i18n.md)                                                           |
| `params.audio`                                                   | string[]          | No       | —       | [Audio folders](../gameplay/audio.md)                                                            |
| `params.framework`                                               | object / object[] | No       | —       | [Zones, clothing and game data](#find-a-guide-by-configuration-field)                            |
| `params.npc`                                                     | object            | No       | —       | [NPC configuration](../npc/overview.md#manifest-fields)                                          |

### Loading scripts alongside data

Replace the whole `params` value in the framework entry of `addonPlugin[]` with this object. Keep one `maplebirchAddon` entry per mod. The framework reads the first matching entry.

```json
{
  "script": ["framework.js"],
  "framework": [
    { "tips": { "general": ["Check the journal for library loans."] } },
    { "addto": "Journal", "widget": "LibraryLog" }
  ],
  "npc": { "Stats": { "booksLent": 0 } }
}
```

List `framework.js` in `additionFile` and the Twee file defining `LibraryLog` in `tweeFileList`. Ordinary scripts run before the framework processes `framework` and `npc`. Inspect the registered entries in an `:import` callback.

## Troubleshooting

- JS runs twice: remove the duplicate from `scriptFileList`.
- File missing: check case, ZIP root, and the asset list.
- Need a callback? Register it from `framework.js` rather than writing it into JSON.
