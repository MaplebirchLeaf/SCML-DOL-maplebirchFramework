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

| File               | Manifest field                     | Purpose                                        |
| ------------------ | ---------------------------------- | ---------------------------------------------- |
| `widgets.twee`     | `tweeFileList`                     | Define widgets                                 |
| `framework.js`     | `additionFile` and `params.script` | Bundle and execute once                        |
| `data/tips.yaml`   | `params.framework.tips`            | Load tips by path                              |
| `img/face/…/*.png` | `imgFileList`                      | [Face styles and demeanours](../char/model.md) |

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

## Configuration and API reference

| Field                                                            | Type              | Required | Default | Notes                                                                                                                                                                                                      |
| ---------------------------------------------------------------- | ----------------- | -------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`, `version`                                                | string            | Yes      | —       | ModLoader identity and version                                                                                                                                                                             |
| `styleFileList`, `scriptFileList`, `tweeFileList`, `imgFileList` | string[]          | Yes      | —       | Standard ModLoader assets; use empty arrays when unused                                                                                                                                                    |
| `additionFile`                                                   | string[]          | No       | —       | Extra plugin-readable files                                                                                                                                                                                |
| `dependenceInfo`                                                 | object[]          | No       | —       | Declare the framework dependency                                                                                                                                                                           |
| `addonPlugin`                                                    | object[]          | No       | —       | Addon descriptor: `modName`, `addonName`, `modVersion`, `params`                                                                                                                                           |
| `params.module`                                                  | string[]          | No       | —       | Early [module registration](lifecycle.md)                                                                                                                                                                  |
| `params.script`                                                  | string[]          | No       | —       | Regular JS in listed order                                                                                                                                                                                 |
| `params.language`                                                | string[] / object | No       | —       | [Translation ingestion](../ui/i18n.md)                                                                                                                                                                     |
| `params.audio`                                                   | string[]          | No       | —       | [Audio folders](../gameplay/audio.md)                                                                                                                                                                      |
| `params.framework`                                               | object / object[] | No       | —       | [Page zones](../ui/zones.md), [data](../data/overview.md), [tips](../data/tips.md), [places](../data/places.md), [items](../data/items.md), [rewards](../data/rewards.md), [markings](../data/markings.md) |
| `params.npc`                                                     | object / object[] | No       | —       | [NPC resources](../npc/named-npc.md)                                                                                                                                                                       |

## Troubleshooting

- JS runs twice: remove the duplicate from `scriptFileList`.
- File missing: check case, ZIP root, and the asset list.
- Need a callback? Register it from `framework.js` rather than writing it into JSON.
