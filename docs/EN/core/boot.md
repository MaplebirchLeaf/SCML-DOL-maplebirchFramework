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

## Common configurations and scenarios

Put `boot.json` at the ZIP root. All local paths are ZIP-relative, use `/`, and must match the case in the archive.

For framework-managed files, list files under `additionFile` when not covered by a standard asset list; do not register the same JS in `scriptFileList`. For when modules, scripts and boot configuration run, see [lifecycle](lifecycle.md).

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
