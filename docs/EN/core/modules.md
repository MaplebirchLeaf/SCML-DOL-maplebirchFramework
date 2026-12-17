# Modules and lifecycle

[Guide index](../README.md) · [中文](../../CN/core/modules.md)

Use `maplebirch.define()` for code that depends on other modules or needs several initialization stages. Load ordinary scripts through [`params.script`](boot.md#script).

[Module registration](#module-registration) · [Module lookup](#module-lookup) · [Lifecycle methods](#lifecycle-methods) · [Dependency rules](#dependency-rules) · [Loading diagnostics](#loading-diagnostics) · [Clear local framework data](#clear-local-framework-data)

## Module registration

```javascript
maplebirch.define(name, module, dependencies);
```

| Argument       | Description                                      |
| :------------- | :----------------------------------------------- |
| `name`         | Module name                                      |
| `module`       | Module object, optionally with lifecycle methods |
| `dependencies` | Optional dependency names                        |

Example:

```javascript
maplebirch.define('myModule', {
  Init() {
    this.log('module initialized', 'INFO');
  }
});
```

With dependencies:

```javascript
maplebirch.define(
  'myModule',
  {
    Init() {
      this.log('runs after tool and npc', 'INFO');
    }
  },
  ['tool', 'npc']
);
```

The module object can also declare `dependencies`; they are merged with dependencies passed to `define`.

```javascript
maplebirch.define(
  'myModule',
  {
    dependencies: ['tool'],
    Init() {}
  },
  ['npc']
);
```

### Accessing a custom module

Register custom feature modules under their full names and read them with `maplebirch.get(name)`. They do not need `exposed`. Missing or disabled modules return `undefined`, so use an optional chain or check first:

```javascript
maplebirch.define(
  'MyModFeature',
  {
    enabled: true,
    Init() {
      this.log('feature initialized');
    }
  },
  ['tool']
);

const feature = maplebirch.get('MyModFeature');
if (feature) console.log(feature.enabled);
```

TypeScript mods should extend the type package’s `Extensions` interface so `get()` returns their module type:

```typescript
import type { MaplebirchCore } from '@scml-dol-maplebirch/types';

class MyModFeature {
  constructor(readonly core: MaplebirchCore) {}
  enabled = true;
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly MyModFeature: MyModFeature;
  }
}
```

Core modules such as `tool`, `npc`, and `char` are mounted by the framework and retain their short entry points.

### Option defaults

Register default options in the module's `preInit()`:

```javascript
maplebirch.var.options.define('MyModFeature', {
  enabled: true,
  volume: 0.5,
  display: {
    hints: true
  }
});
```

Register defaults in `preInit()` without creating `$options` yourself. The framework fills missing keys in `V.options.maplebirch.MyModFeature` after the game initializes or checks a loaded save. If settings are already available, `define` fills them immediately.

> [!TIP]
> When extending a group, supply just the new keys. For example, `maplebirch.var.options.define('npcsidebar', { showMood: true })` keeps the built-in `pet` and `fluid_minutes` defaults, even after a reset.

For nested objects, only missing or `undefined` keys are filled. Existing `false`, `0`, `null`, custom arrays and unregistered keys are retained. Defaults and player settings do not share references.

### Exposing a module

Exposure is optional and normally unnecessary for new feature modules. `exposed: true` mounts the module at `maplebirch[name]`. Only exposed API modules without lifecycle methods enter the `EXPOSED` state.

```javascript
maplebirch.define('myApi', {
  exposed: true,
  hello() {
    return 'Hello';
  }
});

maplebirch.myApi.hello();
```

Pure exposed modules without lifecycle methods are mounted as API modules and are not shown as disableable modules in the GUI. If an exposed module also defines lifecycle methods such as `Init`, it still mounts to `maplebirch[name]`, runs through the normal initialization flow, and can be disabled unless it is protected. Registration fails if the target name is already occupied.

Pure exposed modules still follow dependency disabling: disabling a prerequisite also disables its dependent API modules and removes their `maplebirch[name]` properties.

Use `exposed: 'window'` to mount a module at `window[name]`; registration fails on a name collision. The service attaches `this.log(message, level?, ...objects)` to extensible registered modules, feeding the shared `maplebirch.infra.diagnostics` store. The framework mounts the modules in `meta.core` early in dependency order and prevents disabling them. The dependency graph uses `protected` for modules that cannot be disabled and `state` for initialization status.

Set `protected: true` at registration to keep a required entry point enabled. For example, `maplebirch.define('MyGuide', { protected: true, Init() {} }, ['tool'])`. The module panel omits its toggle, `setModuleStates` rejects changes to it, and previous disable settings have no effect. Normal initialization order and access rules still apply. Use protected dependencies for this entry point so it can initialize even when players disable optional modules. Players can still disable the entire mod in ModLoader.

## Module lookup

```javascript
const npcModule = maplebirch.get('npc');
console.log(maplebirch.dependencyGraph.npc);
```

If `npcModule` is `undefined`, check whether NPC is enabled in the modules panel. In `dependencyGraph.npc`, read `dependencies` to see which modules it needs and `dependents` to see which ones you would affect by disabling it.

| Field             | Description                                          |
| :---------------- | :--------------------------------------------------- |
| `protected`       | Whether this is a protected module                   |
| `exposed`         | Whether it is exposed on the core object or `window` |
| `lifecycle`       | Whether it implements lifecycle hooks                |
| `dependencies`    | Direct dependencies                                  |
| `dependents`      | Modules that depend on this module                   |
| `allDependencies` | Transitive dependencies                              |
| `state`           | Current module state                                 |
| `source`          | Source mod name when recorded by the loader          |

### Module states

Current `ModuleState` values:

| State        | Value | Meaning                                                 |
| :----------- | :---- | :------------------------------------------------------ |
| `REGISTERED` | `0`   | Registered and waiting for initialization               |
| `MOUNTED`    | `1`   | Main initialization completed                           |
| `ERROR`      | `2`   | Initialization failed                                   |
| `EXPOSED`    | `3`   | Exposed module mounted directly on the framework object |
| `DISABLED`   | `4`   | Disabled and skipped                                    |

Completing `preInit` does not change the public module state. The module enters `MOUNTED` only after main initialization succeeds.

## Lifecycle methods

```mermaid
flowchart LR
  R["REGISTERED (0)"] --> P["preInit() (async ok)"]
  P --> I["Init() (first :passagestart, sync)"]
  I --> M["MOUNTED (1)"]
  I -. "error" .-> E["ERROR (2)"]
  M --> L["loadInit() (on save load, sync)"]
  M --> O["postInit() (each passage start, sync)"]
  L --> O
```

All hooks are optional.

| Hook         | Timing                                                             | Typical use                                          |
| :----------- | :----------------------------------------------------------------- | :--------------------------------------------------- |
| `preInit()`  | After `afterInjectEarlyLoad`, once IndexedDB and logging are ready | Prepare resources, config, or caches (async allowed) |
| `Init()`     | During `:passagestart` when normal gameplay begins                 | Main setup with `setup` and `V` available            |
| `loadInit()` | When loading a save after main initialization is complete          | Restore save-dependent state                         |
| `postInit()` | Each passage start after main/load init                            | Refresh passage-scoped behavior                      |

> [!IMPORTANT]
> Only `preInit()` may return a `Promise`. `Init()`, `loadInit()`, and `postInit()` must execute synchronously; returning a `Promise` throws an error.

The first save loaded from the title screen runs `Init()` and `postInit()` in the restored passage. Restore any state needed on that first load in `Init()` as well.

Example:

```javascript
class MyModule {
  // The framework initializes tool first and also includes npc from define below.
  dependencies = ['tool'];

  preInit() {
    // Register now. Read V only when vanilla has prepared the active save.
    maplebirch.on(':variable', () => {
      V.myMod ??= {};
      V.myMod.visited ??= [];
    });
  }

  Init() {
    // Create the runtime cache on first entry, including a load from the title screen.
    this.cache = new Map();
  }

  loadInit() {
    // Drop the previous game’s cache. V points to a working copy of the incoming save here.
    this.cache.clear();
  }

  postInit() {
    // This can run on every passage and after a load. Only read progress here.
    this.visitedCount = V.myMod?.visited?.length ?? 0;
  }
}

maplebirch.define('myModule', new MyModule(), ['npc']);
```

## Dependency rules

> [!IMPORTANT]
> Module dependencies control initialization inside the framework. ModLoader checks `dependenceInfo` before running scripts. Place the framework before mods that depend on it.

> [!WARNING]
> Disabling a module cascades to all transitive dependents, and changes take effect only after reloading the game.

Use `maplebirch.services.gui.setModuleStates({ myModule: false, anotherModule: true })` to update only named modules; pass one key for a single module. Unnamed module states are preserved. If dependency rules would change an unnamed module too, the call rejects until that module is included explicitly. Reload the game after saving for the lifecycle state to change.

Suppose your outfit preview needs your wardrobe, and the wardrobe needs NPC. List each module’s direct dependencies when you register the two objects.

```javascript
maplebirch.define('myModWardrobe', wardrobe, ['npc']);
maplebirch.define('myModPreview', preview, ['myModWardrobe']);
```

- The order is `npc` → `myModWardrobe` → `myModPreview`. Making the wardrobe depend on the preview would create a cycle and prevent registration.
- If the preview fails to start, check the wardrobe and NPC first. A disabled or failed dependency prevents the preview from starting.
- To disable both custom modules together, pass `{ myModWardrobe: false, myModPreview: false }`. Protected modules cannot be disabled in the panel.

## Loading diagnostics

Select **Copy diagnostics** in the framework settings to copy the game version, language, mod load order, disabled modules and failed patches to the clipboard.

> [!NOTE]
> **Restore Defaults** resets current options. **Load Saved Settings** restores settings previously saved on this device.

For development, read `maplebirch.export` in the console for detailed logs.

```javascript
console.log(maplebirch.export);
```

> [!TIP]
> Inside a module lifecycle method, call `this.log(message, level)` for a module-scoped record. Use `maplebirch.log(message, level)` in ordinary scripts.

## Clear local framework data

Use this procedure to take a copy of the current game back to an installation without the framework.

1. Return to a standard game passage that allows saving. Keep a backup, especially if a mod controls the current scene.
2. Enable debug mode in the framework panel in ModLoader. Select **Clear local framework data** and confirm.
3. After clearing, open **Saves** → **Export/Import**. Choose **Save to file** or select **Get Save Data** and copy the full text. Stay in the same passage until export finishes. Avoid loading a save or refreshing the page.
4. Import the copy into the game without the framework. Check the current location, characters and inventory.

| Scope        | Removed data                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Current game | `V.maplebirch`, `V.options.maplebirch` and corresponding passage history data, plus framework-added appearance fields, registered entries and equipment slots |
| IndexedDB    | The `maplebirch` database, including settings, imported assets, cached credentials and mod data stored there                                                  |
| localStorage | Saved options, notice status, player and NPC pet positions, cloud connection settings and the remembered token                                                |

> [!IMPORTANT]
> Export is manual. Existing save slots, autosaves and remote saves remain unchanged. Loading an original slot restores its framework fields. Independent mod variables and the effects of earlier story choices may remain.
