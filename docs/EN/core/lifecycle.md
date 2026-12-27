# Modules, events and lifecycle

[Guide index](../README.md) · [中文](../../CN/core/lifecycle.md)

Use this page for initialization order and event subscriptions. For save fields and migrations, see [storage](storage.md).

[Module registration](#module-registration) · [Module lookup](#module-lookup) · [Lifecycle methods](#lifecycle-methods) · [Subscriptions](#subscriptions) · [Custom events](#custom-events) · [Framework events](#framework-events)

## Lifecycle at a glance

```mermaid
flowchart TD
    A["boot.json (manifest read)"] --> B["module scripts → IndexedDB → preInit()"]
    B --> C[":addon:early → registerMod (queue boot configuration)"]
    C --> D["script files → :addon:prepare → flush boot handlers"]
    D --> E[":import → :addon:zones → :addon:patch → :addon:patched → :addon:preload"]
    E --> F[":modLoaderEnd → :sugarcube (connect history and save events)"]
    F --> G[":storyinit (StoryInit completed)"]
    G --> H{"New game, restore, or regular passage?"}
    H --> N["Start / Start2: vanilla initialization"]
    H --> L[":onLoad (incoming save.V) → loadInit() if mounted → :historyupdate → game load initialization"]
    H --> P[":passageinit → :historyupdate → :passagestart"]
    N --> V["Patch state() → :variable → State widgets (outputs discarded)"]
    L --> V
    V -. "Runs inside vanilla initialization or migration" .-> Q["Passage render/display chain"]
    P --> Q
    Q --> R[":passagerender → :passagedisplay → :passageend"]
    R --> S[":storyready (first display only)"]
    R -. "On save" .-> T[":onSave (before write)"]
```

ModLoader reads manifests before either script group; boot **handlers** process queued data after ordinary scripts. The position of `:variable` within a passage transition depends on the vanilla path, so it is not a fixed step of every render.

## Register your first module

Start with the [quick start](../guide/quickstart.md) ZIP. Add `modules/register.js`, then update these two fields in `boot.json`. Keep the existing `framework.js`.

| Field                   | New value                                                           |
| ----------------------- | ------------------------------------------------------------------- |
| `additionFile`          | `["modules/register.js", "framework.js"]`                           |
| `addonPlugin[0].params` | `{ "module": ["modules/register.js"], "script": ["framework.js"] }` |

**`modules/register.js`**

```javascript
class MyModFeature {
  preInit() {
    maplebirch.once(':storyinit', () => {
      setup.myMod ??= {};
      setup.myMod.ready = true;
    });
  }
}

maplebirch.define('MyModFeature', new MyModFeature(), ['tool']);
```

Reload and inspect `setup.myMod.ready` on the start screen. Both it and `maplebirch.dependencyGraph.MyModFeature.lifecycle` should be `true`.

> [!IMPORTANT]
> `define` takes an object. For a class, pass `new MyModFeature()`. Passing the class itself can register the name while leaving the instance method `preInit()` out of reach. Run the registration examples below separately. Each name can be registered once.

## Modules and listeners

### Module registration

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

#### Accessing a custom module

Register custom feature modules under their full names and read them with `maplebirch.get(name)`. They do not need `exposed`.

Missing or disabled modules return `undefined`, so use an optional chain or check first:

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

#### Option defaults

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

Register defaults in `preInit()` without creating `$options` yourself. The framework fills missing keys in `V.options.maplebirch.MyModFeature` after the game initializes or checks a loaded save.

If settings are already available, `define` fills them immediately.

> [!TIP]
> When extending a group, supply just the new keys. For example, `maplebirch.var.options.define('npcsidebar', { showMood: true })` keeps the built-in `pet` and `fluid_minutes` defaults, even after a reset.

For nested objects, only missing or `undefined` keys are filled. Existing `false`, `0`, `null`, custom arrays and unregistered keys are retained.

Defaults and player settings do not share references.

#### Exposing a module

Exposure is optional and normally unnecessary for new feature modules. `exposed: true` mounts the module at `maplebirch[name]`.

Only exposed API modules without lifecycle methods enter the `EXPOSED` state.

```javascript
maplebirch.define('myApi', {
  exposed: true,
  hello() {
    return 'Hello';
  }
});

maplebirch.myApi.hello();
```

Pure exposed modules without lifecycle methods are mounted as API modules and are not shown as disableable modules in the GUI. If an exposed module also defines lifecycle methods such as `Init`, it still mounts to `maplebirch[name]`, runs through the normal initialization flow, and can be disabled unless it is protected.

Registration fails if the target name is already occupied.

Pure exposed modules still follow dependency disabling: disabling a prerequisite also disables its dependent API modules and removes their `maplebirch[name]` properties.

Use `exposed: 'window'` to mount a module at `window[name]`; registration fails on a name collision. The service attaches `this.log(message, level?, ...objects)` to extensible registered modules, feeding the shared `maplebirch.infra.diagnostics` store.

The framework mounts the modules in `meta.core` early in dependency order and prevents disabling them. The dependency graph uses `protected` for modules that cannot be disabled and `state` for initialization status.

Set `protected: true` at registration to keep a required entry point enabled. For example, `maplebirch.define('MyGuide', { protected: true, Init() {} }, ['tool'])`.

The module panel omits its toggle, `setModuleStates` rejects changes to it, and previous disable settings have no effect. Normal initialization order and access rules still apply.

Use protected dependencies for this entry point so it can initialize even when players disable optional modules. Players can still disable the entire mod in ModLoader.

### Module lookup

```javascript
const feature = maplebirch.get('MyModFeature');
console.log(feature, maplebirch.dependencyGraph.MyModFeature);
```

If `get` returns `undefined`, look up the name in the dependency graph. A missing record points to the script path or load order. For an existing record, inspect `state` and `dependencies` to see which modules are enabled. Protected built-ins such as `npc` have no disable switch.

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

#### Module states

Current `ModuleState` values:

| State        | Value | Meaning                                                 |
| :----------- | :---- | :------------------------------------------------------ |
| `REGISTERED` | `0`   | Registered and waiting for initialization               |
| `MOUNTED`    | `1`   | Main initialization completed                           |
| `ERROR`      | `2`   | Initialization failed                                   |
| `EXPOSED`    | `3`   | Exposed module mounted directly on the framework object |
| `DISABLED`   | `4`   | Disabled and skipped                                    |

Completing `preInit` does not change the public module state. The module enters `MOUNTED` only after main initialization succeeds.

### Lifecycle methods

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

### Dependency rules

> [!IMPORTANT]
> Module dependencies control initialization inside the framework. ModLoader checks `dependenceInfo` before running scripts. Place the framework before mods that depend on it.

> [!WARNING]
> Disabling a module cascades to all transitive dependents, and changes take effect only after reloading the game.

Use `maplebirch.services.gui.setModuleStates({ myModule: false, anotherModule: true })` to update only named modules; pass one key for a single module. Unnamed module states are preserved.

If dependency rules would change an unnamed module too, the call rejects until that module is included explicitly. Reload the game after saving for the lifecycle state to change.

Suppose your outfit preview needs your wardrobe, and the wardrobe needs NPC. List each module’s direct dependencies when you register the two objects.

```javascript
maplebirch.define('myModWardrobe', wardrobe, ['npc']);
maplebirch.define('myModPreview', preview, ['myModWardrobe']);
```

- The order is `npc` → `myModWardrobe` → `myModPreview`. Making the wardrobe depend on the preview would create a cycle and prevent registration.
- If the preview fails to start, check the wardrobe and NPC first. A disabled or failed dependency prevents the preview from starting.
- To disable both custom modules together, pass `{ myModWardrobe: false, myModPreview: false }`. Protected modules cannot be disabled in the panel.

### Subscriptions

| Goal                                                | Call                                      |
| --------------------------------------------------- | ----------------------------------------- |
| Fill missing values on every start or load          | `maplebirch.on(':variable', initData)`    |
| Prepare once when the story is ready                | `maplebirch.once(':storyready', prepare)` |
| Refresh a label once after the next language change | `maplebirch.after(':language', refresh)`  |
| Remove the initialisation listener                  | `maplebirch.off(':variable', initData)`   |

> [!TIP]
> Supply your own `initData`, `prepare` and `refresh` functions. Pass each function without `()`. To remove a listener, pass the original function again.

#### Listener methods

```javascript
maplebirch.on(eventName, callback, description);
maplebirch.once(eventName, callback, description);
maplebirch.off(eventName, identifier);
await maplebirch.trigger(eventName, ...args);
maplebirch.after(eventName, callback);
```

#### History

Maplebirch forwards `:historyupdate` from 5.7.6 onward. Redrawing the current passage with `Engine.show()` does not trigger it.

When restoring a moment, SugarCube fires `:historyupdate` before `:passageinit`. On a new turn the order is reversed. Read the passage name and position from `State`. Wait for `:passagedisplay` to access the new passage’s DOM.

```javascript
maplebirch.on(':historyupdate', () => {
  const { State } = maplebirch.SugarCube;
  // Going back decreases the current position and keeps the total count.
  console.log(State.passage, State.length, State.size);
});
```

#### Adding and removing listeners

```javascript
maplebirch.on(
  ':passagestart',
  () => {
    console.log('passage started');
  },
  'myMod:passage-hook'
);
```

Remove it:

```javascript
maplebirch.off(':passagestart', 'myMod:passage-hook');
```

You can also remove a listener by passing the same function reference.

```javascript
function handler() {
  console.log('Passage started');
}
maplebirch.on(':passagestart', handler);
maplebirch.off(':passagestart', handler);
```

#### One-time listeners

`once()` runs once. Use the original function reference to cancel it before the event fires.

The same event will not accept a duplicate function across `on()` and `once()`.

```javascript
maplebirch.once(':storyready', () => {
  setup.myModReady = true;
});
```

#### After an event

Use `after()` for one callback after this round of listeners finishes. This example uses the imported `myMod:title` translation key and an existing title element:

```javascript
maplebirch.after(':language', () => {
  const title = document.querySelector('.my-mod-title');
  if (title) title.textContent = maplebirch.t('myMod:title');
});
```

`after()` runs once. Use `on(':language', ...)` to refresh after every language change.

`:indexedDB`, `:idbReady`, `:sugarcube`, `:storyinit`, `:storyready`, `:modLoaderEnd` and `:language` retain their latest arguments. Listeners registered after they finish can receive that result immediately:

```javascript
// Runs once even if the story was ready before this script loaded.
maplebirch.once(':storyready', () => {
  console.log('The story is ready for page integration.');
});
```

#### Language change example

```javascript
maplebirch.on(':language', () => {
  $('.my-mod-title').text(maplebirch.t('myMod:title'));
});
```

#### DOM controls

`on()` receives lifecycle events forwarded by the framework and custom events sent with `trigger()`. Controls handle DOM events such as input `change` and link `click`.

For a Twee interface you own, its container can refresh through `onchange`. To read state before a native link executes, use the passage lifecycle to attach a capture listener to the current content:

```javascript
function capture(event) {
  // Observe passage links only; ignore other clicks.
  if (!(event.target instanceof Element)) return;
  const link = event.target.closest('a[data-passage]');
  if (!link) return;

  // Capture runs before the normal link click handler, so inspect money before the action.
  console.log({
    destination: link.getAttribute('data-passage'),
    moneyBefore: V.money
  });
}

maplebirch.on(':passagerender', (_passage, content) => {
  content.addEventListener('click', capture, true);
});
```

The listener can be collected with the old content instead of remaining on `document`. Registering the same function on the same node again does not add another listener.

### Custom events

`trigger()` runs listeners in registration order and waits for asynchronous callbacks. The example uses `void` to continue immediately. When the next step depends on completion, use `await maplebirch.trigger(...)` inside an `async` function. Prefix custom events with the mod name, as in `myMod:eventName`.

Reusing the same listener for one event returns `false`.

```javascript
maplebirch.on('myMod:refresh', data => {
  console.log(data);
});

void maplebirch.trigger('myMod:refresh', {
  source: 'options'
});
```

### Initialization

To run initialization functions around `StoryInit`:

```javascript
maplebirch.tool.onInit(() => {
  // SugarCube rebuilds setup on startup. Keep static data here and player progress in V.
  setup.myMod ??= {};
  setup.myMod.name = 'myMod';
});
```

Multiple functions can be passed together:

```javascript
maplebirch.tool.onInit(initData, initOptions, initWidgets);
```

When a string is passed, it is invoked as an `Init` zone widget:

```javascript
maplebirch.tool.onInit('MyModInitWidget');
```

Use the `State` zone for widgets that need vanilla variables. It runs after [`:variable`](../core/storage.md) and discards the rendered output.

Fill only missing fields because the widget runs on both `Start` and `Start2` and again when a save loads.

## Configuration and API reference

### Framework events

| Event             | Arguments          | Timing                                                                                                             |
| ----------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------ |
| `:indexedDB`      | —                  | Declare stores before the database opens                                                                           |
| `:idbReady`       | —                  | Read or write the database                                                                                         |
| `:addon:early`    | `addon`            | Early loading finished. Subscribe in `preInit` through `params.module`                                             |
| `:addon:prepare`  | `addon`            | Ordinary scripts have run. Queued configuration will be processed next                                             |
| `:import`         | —                  | Configuration processed, zone edits still accepted                                                                 |
| `:addon:zones`    | `addon`            | Build zones and patch passages. Submit rules by the preceding `:import` event                                      |
| `:addon:patch`    | `addon`            | Begin applying game scripts and styles                                                                             |
| `:addon:patched`  | `addon`            | The loader has finished applying patches                                                                           |
| `:addon:preload`  | `addon`            | The loader has finished preloading                                                                                 |
| `:modLoaderEnd`   | —                  | ModLoader finished and the control panel is initialized                                                            |
| `:sugarcube`      | —                  | Scripts loaded and SugarCube is available                                                                          |
| `:storyinit`      | —                  | Vanilla widgets and static data are ready at the end of StoryInit                                                  |
| `:storyready`     | —                  | First passage displayed                                                                                            |
| `:historyupdate`  | —                  | SugarCube activates a history moment on a new turn, back, forward, load or session restore                         |
| `:passageinit`    | `passage`          | Current passage set                                                                                                |
| `:passagestart`   | `passage, content` | Modules initialized before rendering, except on Start and Downgrade Waiting Room                                   |
| `:passagerender`  | `passage, content` | Content rendered and available for DOM edits                                                                       |
| `:passagedisplay` | `passage, content` | Content displayed                                                                                                  |
| `:passageend`     | `passage, content` | Passage processing complete                                                                                        |
| `:onSave`         | `save`             | Before writing a save                                                                                              |
| `:onLoad`         | `save`             | Migrate an incoming save                                                                                           |
| `:variable`       | `source`           | [Fill missing fields](storage.md). The phase is `gameStartOnly`, `variablesStart2` or `backComp`                   |
| `:options`        | `action`           | Successful settings reset or restore, with `reset` or `restore`                                                    |
| `:language`       | `language`         | New language code, emitted only when the selected language changes                                                 |
| `:npcInit`        | `name`             | First initialization of a named NPC completed                                                                      |
| `:npcInject`      | `name, index`      | Named NPC entered the scene at a zero-based index                                                                  |
| `:npcMemory`      | `name, key, entry` | A new [NPC memory](../npc/memory-and-social.md) was recorded. Receives a copy                                      |
| `:timeChange`     | `data`             | Read `diffSeconds` and other fields after time advances or jumps                                                   |
| `:modifyWeather`  | —                  | Before adding the first weather layer                                                                              |
| `:onWeather`      | `change?`          | Vanilla provides `previousWeatherIndex` and `incomingWeatherIndex`. A time jump rechecks weather without arguments |
| `:audio`          | `event`            | Audio notification with `type` and `data`                                                                          |

See [the startup and save/load flow](#lifecycle-at-a-glance) for addon phases. The type package exports `EventMap` with the built-in argument lists.

Use your own names for custom events.

`:sugarcube`, `:storyinit`, `:historyupdate`, `:onSave`, `:onLoad`, `:variable`, `:npcInit`, `:npcInject`, `:modifyWeather` and `:options` run synchronously during the vanilla call. If a callback returns a promise, the framework reports an error and continues to the next listener.

### Inspecting registration

Use this in `framework.js` with the [combined manifest example](boot.md#loading-scripts-alongside-data). Check registrations here. Game variables are unavailable at this stage.

```javascript
maplebirch.once(':import', () => {
  console.log(maplebirch.tool.zone.play('Journal', 'Bedroom'));
});
```

## Troubleshooting

- No `Init()` on Start? Register Start defaults in `preInit()` or an ordinary startup script using `:variable`.
- First load from the title? Initialize caches in `Init()` as well as `loadInit()`.
- Need async work? Use `preInit()`; synchronous events do not await promises.
