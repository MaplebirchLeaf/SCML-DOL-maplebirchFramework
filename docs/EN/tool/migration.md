# Mod save migrations

[Guide index](../README.md) · [中文](../../CN/tool/migration.md)

`maplebirch.tool.migration` updates a mod's own save data by version. Migrations run only when the mod calls `run`. Add defaults for new fields during [save initialization](../core/events.md#save-and-load).

[Moving a field](#moving-a-field) · [Versions and execution order](#versions-and-execution-order) · [Migration helpers](#migration-helpers) · [Filling defaults](#filling-defaults)

## Moving a field

Move `show` to `settings.show` and keep the original boolean value.

```javascript
const migrator = maplebirch.tool.migration.create();
migrator.add('1.0.0', '1.1.0', (data, utils) => {
  utils.move(data, 'show', 'settings.show');
});

// Check this example in the console first, then wire it into your mod.
const note = { version: '1.0.0', show: false };
migrator.run(note, '1.1.0');
console.log(note); // { version: '1.1.0', settings: { show: false } }
```

## Versions and execution order

Use numeric version segments such as `1.0.0`. A missing `data.version` is treated as `0.0.0`.

`add(from, to, apply)` registers a synchronous transition; `from` accepts a version or `'*'`. Duplicate version pairs and steps that cannot advance the version are ignored.

```mermaid
flowchart TD
  Start["run(data, targetVersion)"] --> Init["current = data.version || '0.0.0'"]
  Init --> Check{"current < targetVersion and steps < 100?"}
  Check -- "No" --> Done["Finish migration"]
  Check -- "Yes" --> Exact["Find exact match: from === current and to <= targetVersion"]
  Exact --> FoundExact{"Found?"}
  FoundExact -- "Yes" --> Pick["Pick step with highest destination to"]
  FoundExact -- "No" --> Wild["Find wildcard: from === '*' and to <= targetVersion"]
  Wild --> FoundWild{"Found?"}
  FoundWild -- "No" --> Done
  FoundWild -- "Yes" --> Pick
  Pick --> Apply["Run apply(data, utils)"]
  Apply -- "Success" --> Update["data.version = next.to"] --> Check
  Apply -- "Throws" --> Fail["Wrap fromVersion / toVersion / cause and rethrow"]
```

For a save at `1.0.0` targeting `1.2.0`, registered steps determine the route:

| Registered steps                    | Execution                                            |
| :---------------------------------- | :--------------------------------------------------- |
| `1.0.0 → 1.1.0` and `1.1.0 → 1.2.0` | Run both in sequence                                 |
| Those two plus `1.0.0 → 1.2.0`      | Run the direct step only                             |
| Only `1.0.0 → 1.1.0`                | Stop at `1.1.0`; do not assign `1.2.0` automatically |

> [!WARNING]
> **A direct step must include all necessary intermediate conversions.** A thrown error stops execution and is wrapped with `fromVersion`, `toVersion`, and `cause`; changes already made to the data are not automatically rolled back.

Selection first looks for the current version as an exact start, then falls back to `'*'`. Within each group, it chooses the highest destination no later than the target. `data.version` updates only after each successful step. A single `run()` call executes at most 100 steps.

## Migration helpers

The callback's second argument provides the same helpers as `migrator.utils`.

| Method                          | Description                                                                                  |
| :------------------------------ | :------------------------------------------------------------------------------------------- |
| `path(obj, route, create?)`     | Resolve a dotted path to `{ parent, key }` or `null`; `create` defaults to `false`           |
| `move(data, from, to)`          | Move or rename a property; returns `true` on success                                         |
| `remove(data, route)`           | Delete an existing property; returns `true` on success                                       |
| `transform(data, route, fn)`    | Convert an existing value; returns `true` on success                                         |
| `fill(target, defaults, mode?)` | Recursively fill missing defaults; `mode` is `'merge'` or `'cover'`, defaulting to `'merge'` |
| `log(message, level, ...data)`  | Write a migration log entry                                                                  |

> [!NOTE]
> Paths traverse own properties only and reject `__proto__`, `prototype`, and `constructor`. The input to `transform()` is `unknown`; narrow its type before using it. If the callback throws, the old value is retained, the error is logged, and the helper returns `false`.

Moving to the same path keeps the value; moving an object into its own descendant is rejected. An existing destination property is overwritten by `move()`.

## Filling defaults

```javascript
const migrator = maplebirch.tool.migration.create();

migrator.add('*', '1.2.0', (data, utils) => {
  // Fill missing fields while keeping the player's saved false.
  utils.fill(data, {
    settings: {
      enabled: true,
      volume: 0.8
    },
    flags: {}
  });
});

const data = {
  version: '1.1.0',
  settings: { enabled: false } // Keep this saved choice rather than replacing it with true.
};
migrator.run(data, '1.2.0');

console.log(data.settings); // { enabled: false, volume: 0.8 }
console.log(data.version); // '1.2.0'
```

`fill()` preserves existing scalars and arrays, descends into existing plain objects to add missing fields, and skips the root `version`. For example, `{ settings: { enabled: false } }` keeps `false` and gains `volume`.

> [!TIP]
> Default filling suits additive changes. Register specific transitions for renamed fields or changed types; callbacks can also narrow and edit `data` directly.
