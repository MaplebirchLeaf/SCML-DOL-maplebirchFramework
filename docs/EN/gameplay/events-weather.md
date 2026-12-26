# Weather events and rendering

[Guide index](../README.md) · [中文](../../CN/gameplay/events-weather.md)

React to entering or leaving a weather condition, or extend the weather renderer. Use [time events](events-time.md) for clock-only logic.

Use `boot.json` only to load the script. These events or actions are registered in JS; there is no corresponding static configuration.

[Weather events](#weather-events) · [Weather rendering](#weather-rendering) · [Custom weather and date exceptions](#custom-weather-and-date-exceptions)

## Quick example

**`framework.js`:** Load through [`params.script`](../core/boot.md) and include the file in `additionFile`.

```javascript
maplebirch.dynamic.Weather.add('myMod:rain', {
  precip: 'rain',
  onEnter: () => maplebirch.log('Rain began'),
  onExit: () => maplebirch.log('Rain ended')
});
```

## Weather events and rendering

### Weather events

A rain notice can begin in `onEnter` and finish in `onExit`. Weather events follow the moments a condition becomes active or inactive, making them useful for behavior that starts and ends with the weather.

Register in a loading script, then let weather-change notifications drive the checks. They are not minute-by-minute or render-by-render checks; use time or state events for logic tied only to time or location.

`maplebirch.dynamic.Weather` also offers weather-data and renderer integration. Those have different roles from event callbacks and are covered separately below.

#### Rain starting and stopping

**framework.js**

```javascript
// Prepare the notice field in the active save on a new game and after loading.
maplebirch.on(':variable', () => {
  V.myMod ??= {};
  V.myMod.weather ??= {};
  V.myMod.weather.notice ??= ''; // Retain a pending notice when loading.
});

maplebirch.dynamic.Weather.add('myMod:rainNotice', {
  // Rain belongs to precipitation; name is a type such as clear or lightClouds.
  condition: () => Boolean(V.myMod?.weather) && Weather.precipitation === 'rain',
  onEnter: () => {
    // Queue the change now. The next gate displays the matching widget.
    V.myMod.weather.notice = 'rain';
  },
  onExit: () => {
    if (V.myMod?.weather) V.myMod.weather.notice = 'clear';
  }
});

// Map each state to an output widget; clear its flag before returning fixed output.
for (const [state, widget] of [
  ['rain', 'myModRainBegins'],
  ['clear', 'myModRainEnds']
]) {
  maplebirch.dynamic.State.add('gate', `myMod:weather:${state}`, {
    output: widget,
    cond: () => V.myMod?.weather?.notice === state,
    action: () => {
      V.myMod.weather.notice = '';
    },
    forceExit: false, // Continue the original page after the notice.
    extra: { exclude: ['Start', 'Start2'] }
  });
}
```

**widgets.twee** — include in boot.json's `tweeFileList`.

```twee
:: My Mod Weather Notices [widget]
<<widget "myModRainBegins">>
  <span class="blue">Raindrops begin to fall.</span><br><br>
<</widget>>

<<widget "myModRainEnds">>
  <span class="blue">The rain has stopped.</span><br><br>
<</widget>>
```

Result: a rain transition queues one notice for the next eligible page; continuing rain does not enter again. Restarting or switching saves does not restore the runtime active set, so do not use onEnter as proof that a one-time reward is due.

The standalone checks, matching examples, and renderer integration remain below.

#### Registering a weather event

Put this in a script loaded through `params.script`:

```javascript
maplebirch.dynamic.Weather.add('myMod:rainyDay', {
  condition: () => Weather.precipitation === 'rain',
  onEnter: () => {
    maplebirch.log('The rain condition became active');
  },
  onExit: () => {
    maplebirch.log('The rain condition is no longer active');
  },
  priority: 5
});
```

Watch the log first to see when the event enters and exits. If it is already raining on startup, the first check counts as entry too; registration itself does not call the callbacks immediately.

```mermaid
flowchart TD
    A["Weather change notification"] --> B{"tryMatch()"}
    B -- "True & not active" --> C["Add to activeEvents -> onEnter()"]
    C --> D{"once: true?"}
    D -- Yes --> E["Remove registration"]
    B -- "True & already active" --> F["No callback"]
    B -- "False & was active" --> G["Remove from activeEvents -> onExit()"]
    B -- "False & not active" --> F
```

| Two consecutive checks | Result               |
| :--------------------- | :------------------- |
| Inactive → active      | Run `onEnter` once   |
| Active → active        | Do not enter again   |
| Active → inactive      | Run `onExit` once    |
| Inactive → inactive    | Run neither callback |

IDs are unique. A duplicate returns `false` without replacing the existing event.

Remove an event with:

```javascript
maplebirch.dynamic.Weather.remove('myMod:rainyDay');
```

> [!WARNING]
> Removal clears the event and its runtime active record; it **does not call `onExit`**. Clean up any applied effect before explicitly unregistering it.

#### Conditions across midnight

For a more specific event, suppose we want cold autumn or winter nights: clear or partly cloudy, at most `5` degrees, from 20:00 until before 06:00. Built-in fields and `condition` can describe that together:

```javascript
maplebirch.dynamic.Weather.add('myMod:coldNight', {
  weather: ['clear', 'lightClouds'],
  temp: {
    max: 5
  },
  season: ['winter', 'autumn'],
  condition: () => Time.hour >= 20 || Time.hour < 6,
  onEnter: () => {
    maplebirch.log('Cold-night conditions became active');
  },
  onExit: () => {
    maplebirch.log('Cold-night conditions ended');
  }
});
```

> [!TIP]
> `{ min: 20, max: 6 }` is an ordinary inclusive interval, not a wrapped interval. No normal hour can be both at least `20` and at most `6`. Use `||` for the two parts, as above, with `06:00` explicitly excluded.

Checks are driven by weather notifications. A condition based only on time, quests, or location needs an appropriate check when that state changes; a weather event alone does not guarantee execution precisely at `20:00`.

Prefer [time events](events-time.md#time-events) for time-only conditions and [state events](events-passage.md) for page conditions.

#### Weather conditions

[Event field reference](#configuration-and-api-reference)

Built-in fields:

| Field                   | Source                                    |
| :---------------------- | :---------------------------------------- |
| `weather`               | `Weather.name`                            |
| `temp`                  | `Weather.temperature`                     |
| `precip`                | `Weather.precipitation`                   |
| `season`, `hour`        | `Time.season`, `Time.hour`                |
| `dayState`              | `Weather.dayState`                        |
| `bloodMoon`, `freezing` | `Weather.bloodMoon`, `Weather.isFreezing` |
| `overcast`, `fog`       | `Weather.overcast`, `Weather.fog`         |

`weather` uses native weather-type names such as `clear`, `lightClouds`, and `lightPrecipitation`. Use `precip` or `Weather.precipitation` for `none`, `rain`, or `snow`.

A scalar uses strict equality; an array accepts any listed value; `{ min, max }` is inclusive and permits either bound to be omitted. Additional fields search same-name properties in `V`, `T`, `Weather`, then `Time`, using the first non-`undefined` value.

Dotted paths are not resolved.

All fields and `condition` must match. Query your own nested state directly in `condition`, such as `V.myMod?.weatherQuest === 'active'`, rather than moving quest flags to the native variables root for field matching.

#### Active state and saves

> [!IMPORTANT]
> Loading clears active weather events and restores their cooldowns. The first matching check can enter again once the cooldown has expired.

Query `Weather` directly when you need the current weather. A saved boolean maintained only through `onEnter`/`onExit` can disagree with the runtime active record after loading.

For a one-time weather quest, store completion in your own saved object and check it in the entry callback. `once: true` only controls this runtime; it does not replace that flag and is unsuitable for effects that rely on `onExit` to undo their changes.

### Weather rendering

These APIs accept actual layer/effect names and fields from the target game's renderer:

```javascript
maplebirch.dynamic.Weather.addLayer(layerName, patch, 'merge');
maplebirch.dynamic.Weather.addEffect(effectName, patch, 'merge');
```

> [!NOTE]
> This is the interface form: replace `layerName`, `effectName`, and `patch` with verified configuration. The framework does not define generic `damageRate`, `particleColor`, `animation.speed`, or weather-damage behavior. Adding invented fields does not make the renderer or combat system read them.

Modes `replace` (default), `merge`, and `concat` use the framework's cover, merge, and append helpers. These modes modify the matching native layer/effect object; `replace` does not recreate the entire renderer.

Register early through the recommended `script` loader. Matching layer modifications are applied and consumed during layer creation.

Effect modifications look up objects in the native effects table and clear the queue after processing. Missing effects are not created automatically; late registration does not guarantee an existing layer is immediately updated.

### Custom weather and date exceptions

Both use `maplebirch.dynamic.Weather.addWeatherData(data)`, with different structures:

| Data           | Required contents                                                                                                                                     | Destination                            |
| :------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------- |
| Weather type   | `name`, `value`, four-season `probability`, `cloudCount.small/large` functions, `tanningModifier`, `overcast`, `precipitationIntensity`, `visibility` | `setup.WeatherGeneration.weatherTypes` |
| Date exception | `date()` returning a date, `duration`, an existing `weatherType`, optional `temperature`                                                              | `setup.WeatherExceptions`              |

A type may also provide `iconType`. Units, valid values, and resource names follow the target version's native generation and renderer implementation.

A new weather name does not supply icons, particles, audio, or damage; prepare the resources and verify native fields before integration.

Register data during script loading; initialization later adds it to the native configuration. Duplicate weather-type names are skipped; exceptions are appended.

A return value of `true` or `undefined` reflects the registration kind, not whether the weather has occurred. Late registration does not automatically rerun initialization.

#### Weather on a specific date

In `framework.js`, schedule clear skies from 9 am on 12 September each year. `duration` is the minimum duration in **hours**. Optional `temperature` sets the average for the whole day. Check the result when the game generates weather for that date.

```javascript
maplebirch.dynamic.Weather.addWeatherData({
  date: () => new DateTime(Time.year, 9, 12, 9),
  duration: 2,
  weatherType: 'clear'
});
```

#### Add a weather type

At `:storyinit`, copy the icon, transition value and rendering settings from the vanilla `lightClouds` preset. This variant has positive weights only in spring and autumn. Replace each nested object as a whole to leave the original preset intact.

```javascript
maplebirch.once(':storyinit', () => {
  const base = setup.WeatherGeneration.weatherTypes.find(type => type.name === 'lightClouds');
  maplebirch.dynamic.Weather.addWeatherData({
    ...base,
    name: 'orchardClouds',
    probability: { spring: 0.1, summer: 0, autumn: 0.1, winter: 0 },
    cloudCount: { small: () => 2, medium: () => 1, large: () => 0 },
    overcast: 0.2,
    visibility: 1
  });
});
```

| New weather field                                           | How the game uses it                                                                                                                                                                |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name` / `iconType`                                         | Unique name and collapsed sidebar icon. The icon accepts a string or a function returning one                                                                                       |
| `value` / `probability`                                     | The first controls transitions between adjacent types. Set weights for `spring`, `summer`, `autumn` and `winter`. Each competes with other types in the same season                 |
| `cloudCount` / `overcast`                                   | Functions `small` and `large` return cloud counts. Vanilla presets also supply `medium`. `overcast` takes an opacity or a function returning one                                    |
| `tanningModifier` / `precipitationIntensity` / `visibility` | A tanning multiplier of `1` leaves tanning unchanged. Set precipitation intensity to `0` for dry weather. Framework types require `visibility`, which vanilla 0.5.14.4 presets omit |

#### Checking weather events

Start with the log event: inactive → active → still active → inactive should enter and exit once each. Then check startup while already active, loading, restarting, removal, `once`, and midnight wrapping.

For visuals, separately verify that the target layer/effect exists and the renderer reads the modified fields.

[Development workflow](../guide/quickstart.md) · [Time events](events-time.md#time-events) · [State events](events-passage.md)

## Configuration and API reference

| Field         | Type        | Required | Default | Notes / example                                                    |
| ------------- | ----------- | -------- | ------- | ------------------------------------------------------------------ |
| `cooldown`    | `number`    | No       | `0`     | Minimum game seconds between entries. Exits still run immediately. |
| `condition()` | `predicate` | No       | `true`  | Read-only eligibility check; defaults to true                      |
| `onEnter()`   | `callback`  | No       | —       | Synchronous entry callback                                         |
| `onExit()`    | `callback`  | No       | —       | Synchronous exit callback                                          |
| `priority`    | `number`    | No       | `0`     | Descending check order; defaults to `0`                            |
| `once`        | `boolean`   | No       | `false` | Remove immediately after first entry; no later exit callback       |

## Troubleshooting

- Why did nothing happen on registration? Wait for the first weather check.
- Why did a time-only condition miss its hour? Weather checks follow weather notifications.
- Does removing the registration clean up effects? It does not call `onExit`.
