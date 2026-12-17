# Sidebar tips

[Guide index](../README.md) · [中文](../../CN/data/tips.md)

Open **Tip Gallery** to see the current pool. The sidebar draws a single tip at a time.

## Quick example

**`framework.js`**

```javascript
maplebirch.tool.patch.tips.add('general', 'Check the weather before leaving.');
maplebirch.tool.patch.tips.add('fishing', 'Pack bait before you go fishing.');
```

## Categories and conditions

| Category              | When it joins the pool                     |
| --------------------- | ------------------------------------------ |
| `general` / `weather` | Always included, even on clear days        |
| `fishing`             | The player owns a fishing rod              |
| `animalTFs`           | Animal transformations enabled             |
| `bodywriting`         | `$settings.bodyWritingLevel` is at least 1 |
| `myMod:tips`          | Custom category, always included           |

## Load tips from a file

Merge this into `addonPlugin[].params` in `boot.json`. Use this method or the script above.

```json
{
  "framework": { "tips": "data/tips.json" }
}
```

**`data/tips.json`**

```json
{
  "general": ["Check the weather before leaving."],
  "fishing": ["Pack bait before you go fishing."]
}
```

## Check a tip

After opening **Tip Gallery**, check the category and pool in the console. The second result is `false` without a rod.

```javascript
const tip = 'Pack bait before you go fishing.';
console.log(setup.tips.fishing.includes(tip), setup.tipsList.includes(tip));
```

> [!NOTE]
> An array of tip strings goes into `general`. Blank tips and exact duplicates within a category are skipped. Use `"tips": ["data/base.yaml", "data/extra.json"]` for multiple files.
