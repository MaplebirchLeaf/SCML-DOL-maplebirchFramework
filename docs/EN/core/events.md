# Events and saves

[Guide index](../README.md) · [中文](../../CN/core/events.md)

Subscribe to framework events with `maplebirch.on`. Use `:variable` to initialize save fields and `:passageend` to inspect a displayed passage.

[Subscriptions](#subscriptions) · [Custom events](#custom-events) · [Framework events](#framework-events) · [Save and load](#save-and-load)

## Subscriptions

| Goal                                                | Call                                      |
| --------------------------------------------------- | ----------------------------------------- |
| Fill missing values on every start or load          | `maplebirch.on(':variable', initData)`    |
| Prepare once when the story is ready                | `maplebirch.once(':storyready', prepare)` |
| Refresh a label once after the next language change | `maplebirch.after(':language', refresh)`  |
| Remove the initialisation listener                  | `maplebirch.off(':variable', initData)`   |

> [!TIP]
> Supply your own `initData`, `prepare` and `refresh` functions. Pass each function without `()`. To remove a listener, pass the original function again.

### Listener methods

```javascript
maplebirch.on(eventName, callback, description);
maplebirch.once(eventName, callback, description);
maplebirch.off(eventName, identifier);
await maplebirch.trigger(eventName, ...args);
maplebirch.after(eventName, callback);
```

### Adding and removing listeners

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

### One-time listeners

`once()` runs once. Use the original function reference to cancel it before the event fires. The same event will not accept a duplicate function across `on()` and `once()`.

```javascript
maplebirch.once(':storyready', () => {
  setup.myModReady = true;
});
```

### After an event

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

### Language change example

```javascript
maplebirch.on(':language', () => {
  $('.my-mod-title').text(maplebirch.t('myMod:title'));
});
```

### DOM controls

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

## Custom events

`trigger()` runs listeners in registration order and waits for asynchronous callbacks. Use a mod prefix such as `myMod:eventName`. Reusing the same listener for one event returns `false`.

```javascript
maplebirch.on('myMod:refresh', data => {
  console.log(data);
});

await maplebirch.trigger('myMod:refresh', {
  source: 'options'
});
```

## Framework events

```mermaid
flowchart LR
  I[":passageinit"] --> S[":passagestart"]
  S --> R[":passagerender"]
  R --> D[":passagedisplay"]
  D --> E[":passageend"]
```

| Event             | Arguments          | Timing                                                                                                             |
| ----------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------ |
| `:indexedDB`      | —                  | Declare stores before the database opens                                                                           |
| `:idbReady`       | —                  | Read or write the database                                                                                         |
| `:import`         | —                  | Configuration processed, zone edits still accepted                                                                 |
| `:modLoaderEnd`   | —                  | ModLoader finished and the control panel is initialized                                                            |
| `:sugarcube`      | —                  | Scripts loaded and SugarCube is available                                                                          |
| `:storyinit`      | —                  | Vanilla widgets and static data are ready at the end of StoryInit                                                  |
| `:storyready`     | —                  | First passage displayed                                                                                            |
| `:passageinit`    | `passage`          | Current passage set                                                                                                |
| `:passagestart`   | `passage, content` | Modules initialized before rendering, except on Start and Downgrade Waiting Room                                   |
| `:passagerender`  | `passage, content` | Content rendered and available for DOM edits                                                                       |
| `:passagedisplay` | `passage, content` | Content displayed                                                                                                  |
| `:passageend`     | `passage, content` | Passage processing complete                                                                                        |
| `:onSave`         | `save`             | Before writing a save                                                                                              |
| `:onLoad`         | `save`             | Migrate an incoming save                                                                                           |
| `:variable`       | `source`           | Fill defaults after vanilla initialization or migration                                                            |
| `:options`        | `action`           | Successful settings reset or restore, with `reset` or `restore`                                                    |
| `:language`       | `language`         | New language code, emitted only when the selected language changes                                                 |
| `:npcInit`        | `name`             | First initialization of a named NPC completed                                                                      |
| `:npcInject`      | `name, index`      | Named NPC entered the scene at a zero-based index                                                                  |
| `:npcMemory`      | `name, key, entry` | A new [NPC memory](../npc/memory.md) was recorded. Receives a copy                                                 |
| `:timeChange`     | `data`             | Read `diffSeconds` and other fields after time advances or jumps                                                   |
| `:modifyWeather`  | —                  | Before adding the first weather layer                                                                              |
| `:onWeather`      | `change?`          | Vanilla provides `previousWeatherIndex` and `incomingWeatherIndex`. A time jump rechecks weather without arguments |
| `:audio`          | `event`            | Audio notification with `type` and `data`                                                                          |

See [ModLoader integration](../tool/zones.md#resources-and-diagnostics) for addon phases. The type package exports `EventMap` with the built-in argument lists. Use your own names for custom events.

`:sugarcube`, `:storyinit`, `:onSave`, `:onLoad`, `:variable`, `:npcInit`, `:npcInject`, `:modifyWeather` and `:options` run synchronously during the vanilla call. If a callback returns a promise, the framework reports an error and continues to the next listener.

## Save and load

> [!NOTE]
> `:variable` runs for new games and loads. Use `??=` to preserve `0`, `false` and empty strings. See [save migrations](../tool/migration.md) for renamed fields or type changes.

> [!IMPORTANT]
> `:onSave`, `:onLoad` and `:variable` callbacks must run synchronously. SugarCube does not wait for promises.

During `:onLoad`, global `V` still points to the previous game. Use `save.V` to migrate incoming data before the passage starts. Save and load callbacks receive a `save` object with `saveObj`, `details`, `V` and `use()`.

`:variable` reads and writes the active `V`. After each macro below, the framework runs each Patch extension’s `state()` handler, emits `:variable` synchronously, then renders the `State` zone widgets.

| When                             | Vanilla macro                      | Available data                                                                                                                             |
| -------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Opening screen (`Start`)         | `gameStartOnly`                    | Vanilla has created `$options` and the framework has filled `$options.maplebirch`. Set defaults for the options screen here.               |
| Confirming a new game (`Start2`) | `variablesStart2`                  | The same settings carry over. Fields that depend on character choices and game time can now be filled.                                     |
| Load, refresh or version update  | `backComp` inside `doVersionCheck` | Vanilla has migrated the save and the framework has filled missing settings. The caller has yet to set `_saveLoaded` or call `Time.set()`. |

A new game triggers both startup calls. To catch the first one, subscribe in your startup script or module’s `preInit()`. Waiting until `Init()` misses `Start`. Fill missing values here and grant items or advance quests in player actions. Ordinary passage changes skip initialization.

```javascript
// Fields used on Start belong here. The callback runs again on Start2 and on load.
maplebirch.on(':variable', () => {
  V.myMod ??= {};
  V.myMod.flags ??= {};
  // Asking about a book saves true. Keep it when the player loads the save.
  V.myMod.flags.askedForBook ??= false;
});
```

### Extending V.player

Vanilla creates the player in `gameStartOnly`. Supply defaults directly in `:variable`.

```javascript
maplebirch.on(':variable', () => {
  // This runs on load as well. Preserve any saved visit count.
  V.player.myMod ??= {};
  V.player.myMod.visits ??= 0;
});
```

Use the source argument to wait for NPC memories in DoL 0.5.14.1. Vanilla calls `initNNPCMemories` inside `variablesStart2` and `backComp`.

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

`use()` writes changes back on success and discards the copy's changes on error, restoring the live variables afterward. Keep its callback synchronous; do not await requests inside it. Static `setup` registration still belongs in startup initialization.

[Modules](modules.md) · [Time and weather](../dynamic/time.md)
