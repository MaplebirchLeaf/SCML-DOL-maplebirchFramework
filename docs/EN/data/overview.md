# Data extensions

[Guide index](../README.md) · [中文](../../CN/data/overview.md)

Put static data in `addonPlugin[].params.framework` in [boot.json](../core/boot.md). For callbacks, use `maplebirch.tool.patch` in `framework.js`.

## Find a field by game feature

| Game feature                                          | `framework` field      | `tool.patch` method               |
| ----------------------------------------------------- | ---------------------- | --------------------------------- |
| [Sidebar tips](tips.md)                               | `tips`                 | `tips.add`                        |
| [Traits](rewards.md#traits)                           | `traits`               | `traits.add`                      |
| [Feats and feat boosts](rewards.md#feats)             | `feats` / `featBoosts` | `feats.add` / `featBoosts.add`    |
| [Bodywriting](markings.md)                            | `bodywriting`          | `bodywriting.add`                 |
| [Locations and housing](places.md)                    | `places`               | `location.add`                    |
| [Antiques](places.md#antiques)                        | `antiques`             | `antiques.add`                    |
| [Ingredients and recipes](items.md)                   | `foodstuff`            | `foodstuff.add`                   |
| [Fish and bait](items.md#fish-and-bait)               | `fish` / `bait`        | `fishing.add` / `fishing.addBait` |
| [Fishing spot weights](items.md#fishing-spot-weights) | `locations`            | `fishing.configure`               |
| [Medicine drawer](items.md#medicine-drawer)           | Script only            | `pills.add`                       |

The following fields also go under `framework`. Follow the linked guides for their individual formats.

| Feature                                          | `framework` field  | Script API                               |
| ------------------------------------------------ | ------------------ | ---------------------------------------- |
| [Insert a widget](../ui/zone-config.md)          | `addto` + `widget` | `tool.zone.addTo`                        |
| [Clothes, outfits and slots](../char/clothes.md) | `clothes`          | `char.clothes.set` / `char.clothes.slot` |

## Load two data files

Merge the object below into `addonPlugin[].params`. Include both files under `data/` in the ZIP.

```json
{
  "framework": {
    "foodstuff": "data/food.yaml",
    "traits": "data/traits.json"
  }
}
```

**`data/food.yaml`**

```yaml
my_mod_berry:
  name: strange berry
  plural: strange berries
  cn: { name: 奇异浆果 }
  category: fruit
  shop:
    sell_price: 80
    available_in: [supermarket]
```

**`data/traits.json`**

```json
[
  {
    "title": "General Traits",
    "name": "Berry collector",
    "colour": "green",
    "has": "V.foodstuff?.my_mod_berry?.amount > 0",
    "text": "You have a strange berry."
  }
]
```

> [!TIP]
> Buy a berry at the supermarket and look for **Berry collector** under **Traits**. Use the last berry and reopen Traits. Both files use the same inventory key, `my_mod_berry`.

Buy one berry in a test save. Run these lines individually in the console. The second line uses one berry.

```javascript
console.log(V.foodstuff.my_mod_berry.amount); // 1
maplebirch.tool.patch.foodstuff.consume('my_mod_berry');
console.log(V.foodstuff.my_mod_berry.amount); // 0
```

| File contents                               | Format                                                   |
| ------------------------------------------- | -------------------------------------------------------- |
| Keyed data such as `foodstuff` and `places` | Object keyed by ID, or an array with a `key` per entry   |
| `traits`                                    | Array with `title` and `name` per entry                  |
| `tips`                                      | Array of strings or a map of categories to string arrays |
| Multiple files for a field                  | `"foodstuff": ["data/fruit.yaml", "data/dishes.json"]`   |

### Paths and inline data

- Each data field in the table accepts inline data, one path or an ordered list of paths. Use `.json`, `.yaml` or `.yml`. Put the field’s value at the file root and list each file in `additionFile`.
- Supply `key` on each entry of a keyed array. Keep paths and objects in separate arrays. `traits` takes an array of objects. A string array under `tips` counts as paths only if every string has a supported file extension.
- `places` defines locations and housing. `locations` configures fishing weights. Use `location.configure` from a script to add location images.

## Custom data extensions

Call `patch.add` in `framework.js`. Choose a unique name that avoids existing members such as `get` and `add`.

| Goal                                                   | Call                                           |
| ------------------------------------------------------ | ---------------------------------------------- |
| Read an optional API, returning `undefined` if missing | `patch.get('myMod:catalog')`                   |
| Require the API, throwing if missing                   | `patch.require('myMod:catalog')`               |
| Check a name or list all APIs                          | `patch.has('myMod:catalog')` / `patch.names()` |

### Custom catalog

```javascript
// Register once in framework.js. Other mods can read the entries.
const patch = maplebirch.tool.patch;
const entries = new Map();
patch.add('myMod:catalog', { api: { entries } });
entries.set('myMod:berry', { price: 80 });
```

```javascript
// In the consuming mod, run after the provider has loaded.
const catalog = maplebirch.tool.patch.require('myMod:catalog');
console.log(catalog.entries.get('myMod:berry').price); // 80
```

### Execution phases

| Handler       | Timing                                                                             | Purpose                                                         |
| ------------- | ---------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `available()` | Before each lifecycle handler                                                      | Skip this extension when it returns `false`                     |
| `init()`      | During StoryInit, after vanilla static initialization                              | Merge setup catalogs without creating save variables            |
| `state()`     | On `Start`, `Start2`, load and refresh, before [`:variable`](../core/lifecycle.md) | Fill missing V entries while preserving quantities and progress |

```mermaid
flowchart TD
    A["Register the extension"] --> B["StoryInit → init"]
    B --> C["Merge definitions into setup"]
    C --> D["Start or load → state"]
    D --> E["Fill missing inventory in V"]
    E --> F[":variable → read progress"]
```

> [!NOTE]
> Each phase checks `available()` separately. Preserve existing counts, including zero, when loading. Register before the phase you need.

## Configuration and API reference

| Field       | Type            | Required | Default | Notes / example                      |
| ----------- | --------------- | -------- | ------- | ------------------------------------ |
| `api`       | object          | Yes      | —       | API object returned by get / require |
| `available` | `() => boolean` | No       | —       | Skip the current phase when false    |
| `init`      | `() => void`    | No       | —       | Set up static content                |
| `state`     | `() => void`    | No       | —       | Backfill missing save data           |

## Troubleshooting

- Name collision? Prefix the catalog name with your mod ID.
- Dynamic lookup missing? `get` returns `undefined`; `require` throws.
- Late registration did not run? Completed phases are not replayed.
