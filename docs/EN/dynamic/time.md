# Time and weather

[Guide index](../README.md) · [中文](../../CN/dynamic/time.md)

`dynamic.Time` handles elapsed time and calendar conditions. `dynamic.Weather` handles weather changes and rendering. One action can cross several intervals. Compare `prevDate` and `currentDate` to calculate elapsed time.

[Time events](#time-events) · [Calendar and recurrence rules](#calendar-and-recurrence-rules) · [Time travel](#time-travel) · [Time event parameters](#time-event-parameters) · [Weather events](#weather-events) · [Weather rendering](#weather-rendering) · [Custom weather and date exceptions](#custom-weather-and-date-exceptions)

## Time events

Time events use the game clock. The examples store progress in `V.myMod.time`. See [events and saves](../core/events.md) for initialization.

### Registration and execution order

```javascript
maplebirch.dynamic.Time.add('onDay', 'myMod:newDay', {
  action: data => {
    maplebirch.log(
      `The game date is now ${data.currentDate.year}-${data.currentDate.month}-${data.currentDate.day}`
    );
  },
  // Check for a date boundary. Ending at 00:10 still counts as crossing midnight.
  exact: true,
  priority: 5
});
```

IDs must be unique within a type. A duplicate returns `false` without replacing the existing event. Removal requires both type and ID:

```javascript
maplebirch.dynamic.Time.remove('onDay', 'myMod:newDay');
```

Normal advancement runs in this order:

```mermaid
flowchart LR
    A["onBefore (read/adjust passed)"] --> B["Native Time.pass(seconds)"]
    B --> C["onThread"]
    C --> D["Unit events: onYear -> onMonth -> onWeek -> onDay -> onHour -> onMin -> onSec"]
    D --> E["onAfter"]
```

Unit events run only when their elapsed-time or boundary conditions apply; accumulated events are described below. Higher `priority` runs earlier within the same type. It cannot move `onAfter` ahead of `onBefore`.

| Type                                   | Purpose                                                             |
| :------------------------------------- | :------------------------------------------------------------------ |
| `onBefore`                             | Read the old date and optionally adjust this advancement's duration |
| `onThread`                             | Process the new time before unit events                             |
| `onSec`, `onMin`, `onHour`             | Process second, minute, or hour changes                             |
| `onDay`, `onWeek`, `onMonth`, `onYear` | Process calendar boundaries or larger units                         |
| `onAfter`                              | Process after all unit events                                       |
| `onTimeTravel`                         | Process time travel separately from normal advancement              |

### Elapsed time and interval boundaries

A default unit event checks when at least one complete unit elapsed or its boundary was crossed. `exact: true` requires a boundary crossing; it does not require ending exactly on that boundary.

| One advancement | `changes.hour` | `exactPoints.hour` | `onHour` behavior                                                  |
| :-------------- | :------------- | :----------------- | :----------------------------------------------------------------- |
| `10:10 → 10:30` | `0`            | `false`            | Ordinary event does not run; an accumulator can still collect time |
| `10:50 → 11:10` | `0`            | `true`             | Checks once, including with `exact: true`                          |
| `10:10 → 13:10` | `3`            | `true`             | Checks once, not three separate executions                         |

> [!IMPORTANT]
> An advancement from `23:50` to `00:10` the next day crosses a day boundary but ends at minute `10`. Requiring `hour === 0 && minute === 0` would miss it. Base daily resets on crossing the date boundary rather than ending at midnight.
>
> `currentDate` is the final date. Processing production for three elapsed days requires your mod to define its own catch-up behavior; one callback does not supply three separate historical dates.

### Daily reset

Prepare these saved fields in `framework.js`; the later examples use them too:

```javascript
// Start at zero in a new game. Resume the saved elapsed time on load.
maplebirch.on(':variable', () => {
  V.myMod ??= {};
  V.myMod.time ??= {};
  V.myMod.time.helpUsed ??= false;
  V.myMod.time.rewardCount ??= 0;
  V.myMod.time.halfDuration ??= false;
});
```

Register this in the same script:

```javascript
maplebirch.dynamic.Time.add('onDay', 'myMod:resetHelp', {
  action: () => {
    V.myMod.time.helpUsed = false;
  },
  exact: true
});
```

The actual successful help action sets `$myMod.time.helpUsed = true`; check it both for link visibility and on click. The next normal advancement across a day resets it. Crossing three days still needs only one reset here because no rewards are being backfilled.

`helpUsed` is saved; event registration is rebuilt on startup. Time travel only triggers `onTimeTravel` and will not run this daily reset. If your feature permits a reset through time travel, implement that policy explicitly in a travel event.

### Accumulated time and remainder

This uses the framework accumulator after the initialization above:

```javascript
maplebirch.dynamic.Time.add('onHour', 'myMod:elapsedReward', {
  action: data => {
    // Advancing 25 hours from zero calls this once with count = 2 and leaves 5 hours.
    V.myMod.time.rewardCount += data.triggeredByAccumulator.count;
  },
  accumulate: {
    unit: 'hour',
    target: 10
  }
});
```

Advancing `25` hours at once gives `count: 2` and leaves `5` hours in the accumulator. This only records settlement count; implement actual money or item effects in this branch when needed.

> [!NOTE]
> The remaining five hours follow the save. Complete intervals are consumed before checking the date, condition and cooldown. Skipped intervals never pay out later. Seconds through weeks use elapsed seconds. Months and years use calendar changes.

## Calendar and recurrence rules

Use `date` to check the date at the end of an action. For example, show a weekend shop reminder at most once per game hour.

```javascript
const clock = maplebirch.dynamic.Time;
const weekend = { weekDay: [1, 7] };
clock.add('onAfter', 'cafe:open', {
  date: weekend,
  cooldown: 3600,
  action: () => {
    V.myMod.time.notice = true;
  }
});
```

`weekDay` runs from 1 for Sunday to 7 for Saturday. Combine it with `year`, `month` and `day` to require all fields. Check today with `clock.matches(weekend)` or share the rule with an [NPC schedule](../npc/schedule.md).

Use `dates` to process each delivery even after sleeping through several. This shop receives stock every 14 days starting on the specified date.

```javascript
maplebirch.once(':storyinit', () => {
  const delivery = { from: new DateTime(2022, 9, 4).timeStamp, every: 14 };
  clock.add('onAfter', 'cafe:delivery', {
    action(data) {
      for (const date of clock.dates(data, delivery)) {
        V.myMod.time.lastDelivery = date.timeStamp;
        V.myMod.time.stock = (V.myMod.time.stock ?? 0) + 12;
      }
    }
  });
});
```

`from` aligns to midnight on the supplied date and defaults to timestamp 0. Use a positive whole number of days for `every`. `dates` yields midnights crossed moving forward, including the endpoint. For counts alone, `clock.periods(data, 3600)` returns the number of hourly boundaries crossed, negative when moving backward. An optional third argument sets the reference timestamp.

## Changing the duration of an action

Using the initialized `halfDuration` option, this halves the duration of normal advancement:

```javascript
maplebirch.dynamic.Time.add('onBefore', 'myMod:halfDuration', {
  cond: () => V.myMod?.time?.halfDuration === true,
  action: data => {
    // The duration is in seconds. Edit it here. Calling Time.pass again would reenter this event.
    data.passed = data.passed / 2;
  }
});
```

Your settings UI or story controls the flag, which defaults to `false`. `onBefore` only provides `prevDate`, `prev`, `passed`, and `timeStamp`; `currentDate` is not available yet.

All `onBefore` callbacks share the same data and modify it in priority order. The final valid `passed` is supplied to native time handling. `0` is valid; a negative, nonnumeric, or nonfinite final value falls back to the original duration. This example affects all normal advancement. For a specific action, have that action provide an explicit context and check it in `cond`. It does not change time-travel targets.

## Time travel

After a successful jump the framework emits `:timeChange`, then dispatches `onTimeTravel`. The weather module uses this event to recheck weather conditions. If the jump fails, the framework restores the date and weather keypoints and skips success notifications. The previous `dynamic.Time.onTravel` method has been removed. Use `dynamic.Time.add()` to add a time travel callback.

Call this only from an actual action after the game's time system is ready:

```javascript
// Jump relative to the current game time. Install the onTimeTravel listener below first to record this jump.
maplebirch.dynamic.Time.timeTravel({
  addDays: 2,
  addHours: 6
});
```

It requests a relative jump and returns whether it completed. Do not place it directly at the top level of a registration script: that would attempt a jump on every load.

To record the latest jump, register this separately:

```javascript
maplebirch.dynamic.Time.add('onTimeTravel', 'myMod:recordTravel', {
  action: data => {
    V.myMod.time.lastTravel = {
      from: data.prevDate.timeStamp,
      to: data.currentDate.timeStamp,
      direction: data.direction
    };
  }
});
```

> [!CAUTION]
> Only numbers and strings are saved here, rather than runtime `DateTime` objects as quest history. Travel does not replay normal events such as `onDay` and `onHour`, nor simulate every story event in the skipped interval.

| Parameter                                                                  | Behavior                                                                             |
| :------------------------------------------------------------------------- | :----------------------------------------------------------------------------------- |
| `target`                                                                   | A valid `DateTime`; takes precedence when supplied                                   |
| `year`, `month`, `day`, `hour`, `minute`, `second`                         | Set part of an absolute date; omitted components retain current values               |
| `addYears`, `addMonths`, `addDays`, `addHours`, `addMinutes`, `addSeconds` | Relative offsets, including negatives; used only without `target` or absolute fields |

Do not mix absolute and relative fields expecting both to apply. The target must be within the game's supported date range.

## Time event parameters

| Option         | Meaning                                                                                              |
| :------------- | :--------------------------------------------------------------------------------------------------- |
| `action(data)` | Synchronously handle this change                                                                     |
| `cond(data)`   | Read-only eligibility check; defaults to true                                                        |
| `priority`     | Descending order within a type; defaults to `0`                                                      |
| `once`         | Remove this runtime registration after triggering; not a saved flag                                  |
| `exact`        | Require crossing the corresponding unit boundary                                                     |
| `date`         | Require all calendar fields to match. Check the start date before a move and the end date afterward. |
| `cooldown`     | Minimum game seconds since the last successful trigger. Defaults to `0`.                             |
| `accumulate`   | `{ unit, target }`; unit is `sec/min/hour/day/week/month/year`; target is floored and at least `1`   |

Callbacks after normal advancement can read these fields. Types mark some fields optional; `onBefore` does not contain the full result:

| Data                           | Meaning                                                                                                      |
| :----------------------------- | :----------------------------------------------------------------------------------------------------------- |
| `prevDate`, `currentDate`      | Dates before and after; `prev` and `current` are aliases                                                     |
| `passed`                       | Adopted advancement duration in seconds                                                                      |
| `diffSeconds`, `sec`           | Actual signed date difference; negative for backward travel                                                  |
| `changes`                      | Complete units of absolute elapsed time for seconds through weeks; calendar differences for months and years |
| `min/hour/day/week/month/year` | Corresponding values from `changes`                                                                          |
| `exactPoints`                  | Boundary-crossing flags for minutes through years                                                            |
| `weekday`                      | `[weekdayBefore, weekdayAfter]`                                                                              |
| `detailedDiff`                 | Native date comparison result                                                                                |
| `direction`                    | `forward` or `backward`                                                                                      |
| `triggeredByAccumulator`       | Accumulated trigger's `unit`, `target`, and `count`                                                          |

### Boundary checks

With a separate save, check advancement within an hour, across an hour with less than one hour elapsed, across several hours, across midnight, saving/restarting/loading, and forward/backward travel. Check settlement counts for long jumps and save-specific remainder behavior. Avoid repeatedly experimenting with jump rewards in a real playthrough.

[State events](state.md) can turn these flags into page notices or scenes; grant rewards at actual settlement.

## Weather events

A rain notice can begin in `onEnter` and finish in `onExit`. Weather events follow the moments a condition becomes active or inactive, making them useful for behavior that starts and ends with the weather.

Register in a loading script, then let weather-change notifications drive the checks. They are not minute-by-minute or render-by-render checks; use time or state events for logic tied only to time or location.

`maplebirch.dynamic.Weather` also offers weather-data and renderer integration. Those have different roles from event callbacks and are covered separately below.

### Rain starting and stopping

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

Result: a rain transition queues one notice for the next eligible page; continuing rain does not enter again. Restarting or switching saves does not restore the runtime active set, so do not use onEnter as proof that a one-time reward is due. The standalone checks, matching examples, and renderer integration remain below.

### Registering a weather event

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

IDs are unique. A duplicate returns `false` without replacing the existing event. Remove an event with:

```javascript
maplebirch.dynamic.Weather.remove('myMod:rainyDay');
```

> [!WARNING]
> Removal clears the event and its runtime active record; it **does not call `onExit`**. Clean up any applied effect before explicitly unregistering it.

### Conditions across midnight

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

Checks are driven by weather notifications. A condition based only on time, quests, or location needs an appropriate check when that state changes; a weather event alone does not guarantee execution precisely at `20:00`. Prefer [time events](#time-events) for time-only conditions and [state events](state.md) for page conditions.

### Weather conditions

| Option        | Meaning                                                            |
| :------------ | :----------------------------------------------------------------- |
| `cooldown`    | Minimum game seconds between entries. Exits still run immediately. |
| `condition()` | Read-only eligibility check; defaults to true                      |
| `onEnter()`   | Synchronous entry callback                                         |
| `onExit()`    | Synchronous exit callback                                          |
| `priority`    | Descending check order; defaults to `0`                            |
| `once`        | Remove immediately after first entry; no later exit callback       |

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

A scalar uses strict equality; an array accepts any listed value; `{ min, max }` is inclusive and permits either bound to be omitted. Additional fields search same-name properties in `V`, `T`, `Weather`, then `Time`, using the first non-`undefined` value. Dotted paths are not resolved.

All fields and `condition` must match. Query your own nested state directly in `condition`, such as `V.myMod?.weatherQuest === 'active'`, rather than moving quest flags to the native variables root for field matching.

### Active state and saves

> [!IMPORTANT]
> Loading clears active weather events and restores their cooldowns. The first matching check can enter again once the cooldown has expired.

Query `Weather` directly when you need the current weather. A saved boolean maintained only through `onEnter`/`onExit` can disagree with the runtime active record after loading.

For a one-time weather quest, store completion in your own saved object and check it in the entry callback. `once: true` only controls this runtime; it does not replace that flag and is unsuitable for effects that rely on `onExit` to undo their changes.

## Weather rendering

These APIs accept actual layer/effect names and fields from the target game's renderer:

```javascript
maplebirch.dynamic.Weather.addLayer(layerName, patch, 'merge');
maplebirch.dynamic.Weather.addEffect(effectName, patch, 'merge');
```

> [!NOTE]
> This is the interface form: replace `layerName`, `effectName`, and `patch` with verified configuration. The framework does not define generic `damageRate`, `particleColor`, `animation.speed`, or weather-damage behavior. Adding invented fields does not make the renderer or combat system read them.

Modes `replace` (default), `merge`, and `concat` use the framework's cover, merge, and append helpers. These modes modify the matching native layer/effect object; `replace` does not recreate the entire renderer.

Register early through the recommended `script` loader. Matching layer modifications are applied and consumed during layer creation. Effect modifications look up objects in the native effects table and clear the queue after processing. Missing effects are not created automatically; late registration does not guarantee an existing layer is immediately updated.

## Custom weather and date exceptions

Both use `maplebirch.dynamic.Weather.addWeatherData(data)`, with different structures:

| Data           | Required contents                                                                                                                                     | Destination                            |
| :------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------- |
| Weather type   | `name`, `value`, four-season `probability`, `cloudCount.small/large` functions, `tanningModifier`, `overcast`, `precipitationIntensity`, `visibility` | `setup.WeatherGeneration.weatherTypes` |
| Date exception | `date()` returning a date, `duration`, an existing `weatherType`, optional `temperature`                                                              | `setup.WeatherExceptions`              |

A type may also provide `iconType`. Units, valid values, and resource names follow the target version's native generation and renderer implementation. A new weather name does not supply icons, particles, audio, or damage; prepare the resources and verify native fields before integration.

Register data during script loading; initialization later adds it to the native configuration. Duplicate weather-type names are skipped; exceptions are appended. A return value of `true` or `undefined` reflects the registration kind, not whether the weather has occurred. Late registration does not automatically rerun initialization.

### Checking weather events

Start with the log event: inactive → active → still active → inactive should enter and exit once each. Then check startup while already active, loading, restarting, removal, `once`, and midnight wrapping. For visuals, separately verify that the target layer/effect exists and the renderer reads the modified fields.

[Development workflow](../bedroom.md) · [Time events](#time-events) · [State events](state.md)
