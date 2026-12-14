# Data extensions

[Guide index](../README.md) · [中文](../../CN/patch/catalog.md)

Sidebar tips come from `setup.tips`. Start with `maplebirch.tool.patch.tips.add` for a single line. The second half shows how to accept contributions to a data table that your mod owns.

> [!NOTE]
> Use `setup` for definitions and `V` for per-save progress. Load a second slot to check that the records change independently.

[Add one tip to the pool](#add-one-tip-to-the-pool) · [Publish a catalog](#publish-a-catalog)

## Add one tip to the pool

Tip registration adds new text to vanilla `setup.tips` categories. Access it through `maplebirch.tool.patch.tips.add()`.

### Adding Tips

```javascript
maplebirch.tool.patch.tips.add('general', 'The first mod tip.', 'The second mod tip.');
```

- The first argument is an existing or new tip category.
- The remaining arguments are the tip texts to add.

> [!NOTE]
> Empty or whitespace-only strings and duplicate tips are ignored automatically. Vanilla categories continue to follow vanilla content settings, while custom categories are treated as always enabled and join the random pool after `generateTipsList` runs.

The framework calls `apply()` after vanilla `init_tips`, so registration does not replace or prevent vanilla tip initialization. Normal scripts loaded through `maplebirchAddon` may call `add()` directly.

### Registering through boot.json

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

## Publish a catalog

`maplebirch.tool.patch` is a reusable patch registry. The DoL integration registers the built-in vanilla-data extensions, such as traits and locations; another game can register only the extensions it needs. Each extension is mounted by name on `patch` and registers its APIs and lifecycle handlers through `.add(name, definition)`.

### Entry Point

```javascript
maplebirch.tool.patch.add(name, definition);
maplebirch.tool.patch.get(name);
```

**`name`** is the unique extension name; both `myMod:catalog` and `myMod-catalog` work. **`definition.api`** declares the members to add to `patch`; other fields are optional.

Built-in extensions are available as `patch.traits`, `patch.feats`, `patch.featBoosts`, `patch.location`, `patch.bodywriting`, `patch.fishing`, `patch.foodstuff`, `patch.antiques`, `patch.tips` and `patch.pills`. Use `get(name)` for dynamic names; it returns `undefined` when absent. Use `require(name)` when absence should throw, and `has(name)` or `names()` to inspect registrations.

From 5.7.x, each extension exposes its members only under its own name. For example, `patch.traits.add()` and `patch.tips.add()` update different data. Use `patch.add()` to define an extension. Choose a name that does not collide with existing members such as `get` and `add`.

> [!IMPORTANT]
> Blank or duplicate extension names throw in `.add()`. Register during startup; late registration does not replay completed lifecycle phases.

### Minimal Example

```typescript
const api = {
  myCatalog: new Map<string, string>()
};

maplebirch.tool.patch.add('myMod:catalog', {
  api,
  available() {
    // Checked before each init or state call. Returning false skips the current phase.
    return Boolean(setup.myCatalog);
  },
  init() {
    // Merge static configuration into setup
  },
  state() {
    // Fill missing save data in V
  }
});

// Look up the API by its exact name. A typo makes require throw.
const catalog = maplebirch.tool.patch.require<typeof api>('myMod:catalog');
catalog.myCatalog.set('example', 'value');
```

### Starting Feat Boosts

See [Feat Boosts](rewards.md#grant-a-starting-bonus) for starting feat boosts.

### Lifecycle

| Handler       | Timing                                                                                        | Purpose                                                         |
| ------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `available()` | Before each lifecycle handler                                                                 | Skip this extension when it returns `false`                     |
| `init()`      | During StoryInit, after vanilla static initialization                                         | Merge setup catalogs without creating save variables            |
| `state()`     | On `Start`, `Start2`, load and refresh, before [`:variable`](../core/events.md#save-and-load) | Fill missing V entries while preserving quantities and progress |

```mermaid
flowchart TD
  Start["patch.apply(phase) ('init' | 'state')"] --> Next["Next extension in registration order"]
  Next --> HasCb{"Has definition[phase]?"}
  HasCb -- "No" --> Next
  HasCb -- "Yes" --> CheckAvail{"Has available()?"}
  CheckAvail -- "No" --> Run["Run definition[phase]()"]
  CheckAvail -- "Yes" --> EvalAvail{"available() === true?"}
  EvalAvail -- "No" --> Next
  EvalAvail -- "Yes" --> Run
  Run -- "OK" --> Next
  Run -- "Throws" --> Log["Record diagnostics error and continue"] --> Next
```

Handlers run synchronously in registration order. `available()` can return `false` when a required vanilla structure is absent, skipping `init` or `state`. Errors are logged without stopping subsequent handlers.

> [!NOTE]
> `available()` is evaluated each time without caching. `setup` catalogs are merged only during `init`; loading a save does not initialize `setup` again.

Locations, bodywriting, food, fish and tips merge static data during init. They silently skip when their vanilla catalog is absent and do not create missing vanilla `setup` roots. Food inventory and antique state fill missing entries during state. Antique text, donation and tip lists use [macro hooks](../tool/macros.md#use-and-extend-sugarcube-macros).

Related docs:

- [boot.json Configuration](../core/boot.md)
- [Traits](rewards.md#display-a-trait)
- [Achievement Definitions](rewards.md#unlock-a-feat)
- [Tips](#add-one-tip-to-the-pool)
- [Location Config](places.md#change-a-location-image)
- [Bodywriting](markings.md)
- [Clothing](../char/model.md#add-clothing-and-equipment-slots)
- [Foodstuff](items.md#define-ingredients-and-recipes)
- [Fishing Extensions](items.md#add-a-fish-and-bait)
- [Antiques](places.md#track-a-collectible)
- [Pills](items.md#connect-cabinet-buttons).

---

[Guide index](../README.md) · [中文](../../CN/patch/catalog.md)
