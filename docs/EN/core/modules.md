# Modules

[Guide index](../README.md) · [中文](../../CN/core/modules.md)

Try `maplebirch.get('npc') === maplebirch.npc` in the console. The module is called `npc` inside the framework. ModLoader sees a package named `maplebirch`. Keep these two names distinct when declaring dependencies.

> [!IMPORTANT]
> Module dependencies order work inside the framework. ModLoader checks `dependenceInfo` before scripts run. Place the framework before mods that depend on it.

[Registering A Module](#registering-a-module) · [Accessing Custom Modules](#accessing-custom-modules) · [Default options](#default-options) · [Exposed Modules](#exposed-modules) · [Reading Modules](#reading-modules) · [Module States](#module-states) · [Lifecycle Hooks](#lifecycle-hooks) · [Dependency Rules](#dependency-rules) · [Inspecting diagnostics](#inspecting-diagnostics)

> [!NOTE]
> This page is for extending framework modules or investigating load failures. Ordinary content mods can load code through `script` in `boot.json`.

`Modules` manages framework module registration, dependency order, and lifecycle hooks. Most content mods do not need to register framework modules directly; use this only when a mod intentionally extends framework behavior.

Top-level `maplebirch.define()` registers a framework module. Use `maplebirch.idb()` to define an IndexedDB store and `maplebirch.with()` for transactions.

## Registering A Module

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

## Accessing Custom Modules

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

## Default options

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

## Exposed Modules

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

## Reading Modules

```javascript
const npcModule = maplebirch.get('npc');
const graph = maplebirch.dependencyGraph;
```

`get()` returns `undefined` for disabled modules. Registration metadata remains available for the dependency graph and settings UI.

`dependencyGraph` contains dependency and status information for each registered module.

Common fields:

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

## Module States

Current `ModuleState` values:

| State        | Value | Meaning                                                 |
| :----------- | :---- | :------------------------------------------------------ |
| `REGISTERED` | `0`   | Registered and waiting for initialization               |
| `MOUNTED`    | `1`   | Main initialization completed                           |
| `ERROR`      | `2`   | Initialization failed                                   |
| `EXPOSED`    | `3`   | Exposed module mounted directly on the framework object |
| `DISABLED`   | `4`   | Disabled and skipped                                    |

Completing `preInit` does not change the public module state. The module enters `MOUNTED` only after main initialization succeeds.

## Lifecycle Hooks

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

## Dependency Rules

> [!WARNING]
> Disabling a module cascades to all transitive dependents, and changes take effect only after reloading the game.

Use `maplebirch.services.gui.setModuleStates({ myModule: false, anotherModule: true })` to update only named modules; pass one key for a single module. Unnamed module states are preserved. If dependency rules would change an unnamed module too, the call rejects until that module is included explicitly. Reload the game after saving for the lifecycle state to change.

- A module initializes after all dependencies are satisfied.
- Transitive dependencies are collected automatically.
- Pure `EXPOSED` dependencies are treated as satisfied. Exposed modules with lifecycle methods follow the normal dependency flow.
- Disabling a module also disables its transitive dependents. If B depends on A and C depends on B, disabling A puts all three in `DISABLED`: lifecycle hooks do not run, queries return `undefined`, and exposed properties are removed.
- Saved disable settings apply on reload independently of initialization order, including modules with missing dependencies. Modules registered later follow the same settings.
- If a dependency becomes `ERROR`, dependent modules will not continue initialization.
- Circular dependencies are detected during registration.

Use mod-prefixed names to avoid collisions with framework modules or other mods.

Late modules receive `preInit()`. If a `preInit()` hook registers children through `modules.with()`, the outer scheduler prepares those children after the parent hook returns, avoiding a wait on the parent itself.

## Inspecting diagnostics

Select **Copy diagnostics** in the framework settings to copy the game version, language, mod load order, disabled modules and failed patches to the clipboard.

> [!NOTE]
> In the game, **Restore Defaults** resets only your current options. If you used **Save Current Settings**, you can still select **Load Saved Settings** to get them back. In ModLoader debug mode, **Clear local framework data** asks before deleting the framework database, including module settings, repair history, API keys and cached mod credentials. Game saves are kept.

For development, read `maplebirch.export` in the console for detailed logs.

```javascript
console.log(maplebirch.export);
```

> [!TIP]
> Inside a module lifecycle method, call `this.log(message, level)` for a module-scoped record. Use `maplebirch.log(message, level)` in ordinary scripts.

---

[Guide index](../README.md) · [中文](../../CN/core/modules.md)
