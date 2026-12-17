# Data extensions

[Guide index](../README.md) · [中文](../../CN/data/overview.md)

Use the catalog’s own API for new entries, or `tool.patch.add` to expose a catalog to other mods. For display tips only, see [Tips](tips.md).

## Overview

```mermaid
flowchart LR
  A{"What do you want to register?"} --> B["Static entries in a supported catalog: boot.json"]
  A --> C["Entries with callbacks: framework.js"]
  A --> D["New catalog: tool.patch.add"]
```

## Quick example

File: `framework.js` (load through the framework add-on’s `script`). Register custom catalogs in JavaScript only.

```javascript
const api = { entries: new Map() };
maplebirch.tool.patch.add('myMod:catalog', { api });
maplebirch.tool.patch.require('myMod:catalog').entries.set('example', 'value');
```

## Common configurations and scenarios

### Custom data extensions

Give each extension a unique name. Other mods use that name to look up its public API.

The framework calls initialization functions at the phases declared by the extension.

#### Declaring an extension

```javascript
maplebirch.tool.patch.add(name, definition);
maplebirch.tool.patch.get(name);
```

`name` is the unique extension name; both `myMod:catalog` and `myMod-catalog` work. `definition.api` declares the members to add to `patch`; other fields are optional.

Built-in extensions are available as `patch.traits`, `patch.feats`, `patch.featBoosts`, `patch.location`, `patch.bodywriting`, `patch.fishing`, `patch.foodstuff`, `patch.antiques`, `patch.tips` and `patch.pills`. Use `get(name)` for dynamic names; it returns `undefined` when absent.

Use `require(name)` when absence should throw, and `has(name)` or `names()` to inspect registrations.

From 5.7.x, each extension exposes its members only under its own name. For example, `patch.traits.add()` and `patch.tips.add()` update different data.

Use `patch.add()` to define an extension. Choose a name that does not collide with existing members such as `get` and `add`.

> [!IMPORTANT]
> Blank or duplicate extension names throw in `.add()`. Register during startup; late registration does not replay completed lifecycle phases.

#### Custom catalog example

```javascript
const api = {
  myCatalog: new Map()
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
const catalog = maplebirch.tool.patch.require('myMod:catalog');
catalog.myCatalog.set('example', 'value');
```

### Execution phases

| Handler       | Timing                                                                             | Purpose                                                         |
| ------------- | ---------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `available()` | Before each lifecycle handler                                                      | Skip this extension when it returns `false`                     |
| `init()`      | During StoryInit, after vanilla static initialization                              | Merge setup catalogs without creating save variables            |
| `state()`     | On `Start`, `Start2`, load and refresh, before [`:variable`](../core/lifecycle.md) | Fill missing V entries while preserving quantities and progress |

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

Handlers run synchronously in registration order. `available()` can return `false` when a required vanilla structure is absent, skipping `init` or `state`.

Errors are logged without stopping subsequent handlers.

> [!NOTE]
> `available()` is evaluated each time without caching. `setup` catalogs are merged only during `init`; loading a save does not initialize `setup` again.

Locations, bodywriting, food, fish and tips merge static data during `init`. The `state` phase fills missing food inventory and collectible entries.

Antique text, donation and tip lists use [macro hooks](../ui/macros.md).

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
