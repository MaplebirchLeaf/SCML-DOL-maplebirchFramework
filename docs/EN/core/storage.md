# Save data and migrations

[Guide index](../README.md) · [中文](../../CN/core/storage.md)

Keep player progress in `V`, not in `setup`. For hook order see [lifecycle](lifecycle.md).

[Save and load](#save-and-load) · [Moving a field](#moving-a-field) · [Migration helpers](#migration-helpers) · [Filling defaults](#filling-defaults)

## Set a default for a save field

`framework.js`

```javascript
maplebirch.on(':variable', () => {
  V.myMod ??= {};
  V.myMod.visitCount ??= 0;
});
```

## Save hooks and field changes

### Save and load

> [!NOTE]
> `:variable` runs for new games and loads. Use `??=` to preserve `0`, `false` and empty strings. See [save migrations](#moving-a-field) for renamed fields or type changes.

> [!IMPORTANT]
> `:onSave`, `:onLoad` and `:variable` callbacks must run synchronously. SugarCube does not wait for promises.

During `:onLoad`, global `V` still points to the previous game. Use `save.V` to migrate incoming data before the passage starts.

Save and load callbacks receive a `save` object with `saveObj`, `details`, `V` and `use()`.

`:variable` reads and writes the active `V`. After each macro below, the framework runs each Patch extension’s `state()` handler, emits `:variable` synchronously, then renders the `State` zone widgets.

| When                             | Vanilla macro                      | Available data                                                                                                                             |
| -------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Opening screen (`Start`)         | `gameStartOnly`                    | Vanilla has created `$options` and the framework has filled `$options.maplebirch`. Set defaults for the options screen here.               |
| Confirming a new game (`Start2`) | `variablesStart2`                  | The same settings carry over. Fields that depend on character choices and game time can now be filled.                                     |
| Load, refresh or version update  | `backComp` inside `doVersionCheck` | Vanilla has migrated the save and the framework has filled missing settings. The caller has yet to set `_saveLoaded` or call `Time.set()`. |

> [!NOTE]
> DoLX 0.22.7 skips `backComp` when the save matches the game version. The framework emits `:variable` once after `xchange-loadinit`, when `Time.set()` has already run. Use `source === 'backComp'` to identify a load in both games.

A new game triggers both startup calls. To catch the first one, subscribe in your startup script or module’s `preInit()`.

Waiting until `Init()` misses `Start`. Fill missing values here and grant items or advance quests in player actions.

Ordinary passage changes skip initialization.

```javascript
// Fields used on Start belong here. The callback runs again on Start2 and on load.
maplebirch.on(':variable', () => {
  V.myMod ??= {};
  V.myMod.flags ??= {};
  // Asking about a book saves true. Keep it when the player loads the save.
  V.myMod.flags.askedForBook ??= false;
});
```

#### Extending V.player

Vanilla creates the player in `gameStartOnly`. Supply defaults directly in `:variable`.

```javascript
maplebirch.on(':variable', () => {
  // This runs on load as well. Preserve any saved visit count.
  V.player.myMod ??= {};
  V.player.myMod.visits ??= 0;
});
```

Use the source argument to wait for NPC memories in DoL 0.5.14.x. Vanilla calls `initNNPCMemories` inside `variablesStart2` and `backComp`.

```javascript
maplebirch.on(':variable', source => {
  // The Start screen opens before vanilla creates NPC memories.
  if (source === 'gameStartOnly') return;
  // On load, vanilla has already migrated these memories. Read the saved progress.
  console.log(V.npcMemories.Robin.length);
});
```

Use `:onLoad` when the data must change before loading, for example when moving an old field.

```javascript
maplebirch.on(':onLoad', save => {
  // Global V still belongs to the previous game. Edit only the incoming save.V.
  const mod = save.V.myMod;
  if (mod?.askedForBook == null) return;

  // If both fields exist, keep the newer one. Remove the old key after migration.
  mod.flags ??= {};
  mod.flags.askedForBook ??= mod.askedForBook;
  delete mod.askedForBook;
});
```

If an existing function reads global `V` and must run before loading, use `save.use()` to switch variables temporarily.

```javascript
function initMyModWithGlobalV() {
  V.myMod ??= {};
  V.myMod.flags ??= {};
  V.myMod.flags.askedForBook ??= false;
}

maplebirch.on(':variable', initMyModWithGlobalV);
maplebirch.on(':onLoad', save => {
  // Temporarily expose a copy of the incoming variables through V during this call.
  save.use(save.V, initMyModWithGlobalV);
});
```

`use()` writes changes back on success and discards the copy's changes on error, restoring the live variables afterward. Keep its callback synchronous; do not await requests inside it.

Static `setup` registration still belongs in startup initialization.

[Modules](lifecycle.md) · [Time and weather](../gameplay/events-time.md)

### Moving a field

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

### Versions and execution order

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

Selection first looks for the current version as an exact start, then falls back to `'*'`. Within each group, it chooses the highest destination no later than the target.

`data.version` updates only after each successful step. A single `run()` call executes at most 100 steps.

### Migration helpers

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

### Filling defaults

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

## Local database

Store story progress in `V`. Use the framework’s IndexedDB for device-local data shared across saves. Clearing local framework data also removes these records.

Add `library-db.js` to `additionFile`. Use `module` in `params` and subscribe at file scope. The first database opening has already happened by `preInit` or an ordinary `script`.

```json
{ "module": ["library-db.js"] }
```

**`library-db.js`**

```javascript
const store = 'myMod:library';
maplebirch.once(':indexedDB', () => {
  maplebirch.idb(store, { keyPath: 'id' }, [
    { name: 'byShelf', keyPath: 'shelf', options: { unique: false } }
  ]);
});

maplebirch.once(':idbReady', async () => {
  await maplebirch.with(store, 'readwrite', tx =>
    tx.objectStore(store).put({ id: 'guide', shelf: 'reference', title: 'Local guide' })
  );
  const books = await maplebirch.with(store, 'readonly', tx =>
    tx.objectStore(store).index('byShelf').getAll('reference')
  );
  console.log(books.map(book => book.title));
});
```

The example updates the same sample record on each launch. The console should show `["Local guide"]`.

| Parameter                       | Usage                                                                                                                                                                                 |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `idb(name, options?, indexes?)` | Prefix the unique store name with your mod ID. Duplicates return `false`. Defaults are `{ keyPath: 'id' }` and an empty index array                                                   |
| `indexes[]`                     | Supply an index `name`, a `keyPath` string or compound key array and optional `options`. Existing indexes with the same name remain unchanged                                         |
| `with(stores, mode, callback)`  | Supply one store name or an array. Read with `readonly` and write with `readwrite`. The promise returns the callback result after commit. A thrown error requests a transaction abort |

Prepare network responses and file contents before opening a write transaction.

## Configuration and API reference

| Field       | Type             | Required | Default | Notes                                    |
| ----------- | ---------------- | -------- | ------- | ---------------------------------------- |
| `:onLoad`   | (save) => void   | No       | —       | Edit incoming `save.V`, not global `V`   |
| `:onSave`   | (save) => void   | No       | —       | Before writing                           |
| `:variable` | (source) => void | No       | —       | Defaults on active `V`                   |
| `save.use`  | function         | No       | —       | Temporarily apply the supplied variables |

## Troubleshooting

- Keep saved false/0: fill with `??=` rather than `||=`.
- Do not grant rewards from a hook that runs again on load.
- For decrypting or syncing slots use [services](../utils/services.md).
