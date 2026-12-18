# Source patches

[Guide index](../README.md) · [中文](../../CN/ui/source-patch.md)

Use `maplebirch.tool.inject` for a verified source edit. If you only need to insert visible UI, use [zones](zones.md).

## Quick example

Add a `data-school-menu` attribute to the vanilla sidebar button container for use in a CSS selector. Put this code in [`framework.js`](../core/boot.md).

```javascript
maplebirch.tool.inject({
  locationPassage: {
    StoryCaption: [
      {
        src: 'id="overlayButtons"',
        applyafter: ' data-school-menu="true"',
        expected: 1
      }
    ]
  }
});
```

In the bedroom, run `document.querySelector('#overlayButtons')?.dataset.schoolMenu` in the console. It should return the string `"true"`. The leading space in `applyafter` separates the two HTML attributes.

> [!IMPORTANT]
> When the framework runs patches, passages added through your mod’s `tweeFileList` may still be unavailable. The report marks such targets as `missing`. For passages you own, edit the Twee file directly.

## Injection options

Call `maplebirch.tool.inject(...)` in a startup script. All fields are optional. The framework builds zone widgets and applies patches at `:addon:zones`.

| Field             | Value                                       | Effect                                                                                                             |
| ----------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `locationPassage` | Passage title → array of rules              | Edits passages without the `widget` tag                                                                            |
| `widgetPassage`   | Passage title → array of rules              | Edits passages with the `widget` tag                                                                               |
| `specialWidget`   | Array of strings or zero-argument functions | Appends complete `<<widget>>…<</widget>>` definitions                                                              |
| `defaultData`     | Zone ID → string or zero-argument function  | Replaces a zone’s default content, rendered before registered widgets. The three link zones are handled separately |

> [!WARNING]
> Functions in `specialWidget` and `defaultData` run once during generation and return Twee source. Overriding `Init` removes the framework’s `:storyinit` trigger. Use [`tool.addTo`](zone-config.md) to append content.

## Passage matching rules

Choose the field based on the passage’s `widget` tag. A wrong group skips the rule and records `invalid`. Check the actual source and match count before setting `expected` for a vanilla passage.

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

Use one matcher and one operation per entry. `matches` counts candidates; `applied` counts replacements.

A literal `src` found twice but replaced once reports 2 and 1 respectively. See [patch reports](../core/resources-and-diagnostics.md#patch-reports) for missing targets and other failures.

## Configuration and API reference

| Field                             | Type   | Required      | Default | Notes                              |
| --------------------------------- | ------ | ------------- | ------- | ---------------------------------- |
| `src`                             | string | One matcher   | —       | Literal text                       |
| `srcmatch`, `srcmatchgroup`       | RegExp | One matcher   | —       | Regex; group processes all matches |
| `to`, `applybefore`, `applyafter` | string | One operation | —       | Replace or insert                  |
| `expected`                        | number | No            | —       | Skip if match count differs        |

## Troubleshooting

- Check whether the passage carries the widget tag.
- Set `expected` to catch changed upstream source.
- Read [diagnostics](../core/resources-and-diagnostics.md) for failures.
