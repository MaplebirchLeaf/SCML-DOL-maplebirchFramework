# Source patches

[Guide index](../README.md) · [中文](../../CN/ui/source-patch.md)

Use `maplebirch.tool.inject` for a verified source edit. If you only need to insert visible UI, use [zones](zones.md).

## Quick example

`twee/reward.twee`

```twee
:: MyMod Reward
<<set $myModRewardSettled to true>>
```

List the Twee file in `tweeFileList` and the script in both `additionFile` and `params.script`.

`framework.js`

```javascript
maplebirch.tool.inject({
  locationPassage: {
    'MyMod Reward': [
      {
        src: '<<set $myModRewardClaimed to true>>',
        applyafter: '<<set $myModRewardSettled to true>>',
        // Require a unique match. Zero or multiple matches skip the rule and avoid duplicate rewards.
        expected: 1
      }
    ]
  }
});
```

## Common configurations and scenarios

> [!NOTE]
> Prefer an existing zone. See [data extensions](../data/overview.md) for game catalogs.

Use `maplebirch.tool.inject()` to change vanilla content or an internal execution branch. Put ordinary passages in `locationPassage` and widget-tagged passages in `widgetPassage`.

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
