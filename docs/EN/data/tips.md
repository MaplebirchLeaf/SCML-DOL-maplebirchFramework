# Tips

[Guide index](../README.md) · [中文](../../CN/data/tips.md)

Add entries to the game’s random tips pool. To create a custom catalog, see [Data extensions](overview.md).

## Quick example

File: `framework.js` (load through the framework add-on’s `script`).

```javascript
maplebirch.tool.patch.tips.add('general', 'Check the weather before leaving.');
```

## Common configurations and scenarios

Put static keys below in `addonPlugin[].params.framework`.

External JSON/YAML paths are relative to the ZIP root; the framework reads them directly without `additionFile`. For JavaScript registration, list the script in `params.script` and `additionFile`, not also in `scriptFileList`.

### Tips

Tip registration adds new text to vanilla `setup.tips` categories. Access it through `maplebirch.tool.patch.tips.add()`.

#### Script registration

```javascript
maplebirch.tool.patch.tips.add('general', 'The first mod tip.', 'The second mod tip.');
```

- The first argument is an existing or new tip category.
- The remaining arguments are the tip texts to add.

> [!NOTE]
> Empty or whitespace-only strings and duplicate tips are ignored automatically. Vanilla categories continue to follow vanilla content settings, while custom categories are treated as always enabled and join the random pool after `generateTipsList` runs.

The framework calls `apply()` in the `init` patch phase; it appends entries, rather than replacing the vanilla categories. Normal scripts loaded through `maplebirchAddon` may call `add()` directly.

#### boot.json configuration

Merge this object into your framework add-on’s `addonPlugin[].params`.

```json
{
  "framework": {
    "tips": "data/tips.json"
  }
}
```

`tips.json` may be a string array. Every entry is added to `general`:

```json
["The first mod tip.", "The second mod tip."]
```

It may also be an object matching the shape of `setup.tips`:

```json
{
  "general": ["A tip that may always appear."],
  "weather": ["A tip that appears with weather content."],
  "myMod:tips": ["A custom category automatically joins the random pool."]
}
```

File paths are relative to the root of the mod archive. See [boot.json Configuration](../core/boot.md) for the complete addon structure.

## Configuration and API reference

| Field  | Type                        | Required | Default           | Notes / example                |
| ------ | --------------------------- | -------- | ----------------- | ------------------------------ |
| `tips` | string array / category map | No       | general for array | `tips.add(category, ...texts)` |
| `tips` | file path / array of paths  | No       | —                 | `tips.add(category, ...texts)` |

## Troubleshooting

- Duplicate tip? Blank and duplicate strings are ignored.
- Vanilla category absent? Check the game content settings.
- Config file not found? Check the ZIP-root-relative path.
