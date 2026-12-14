# Time and weather

[Guide index](../README.md) · [中文](../../CN/dynamic/time.md)

Sleep from 7 am Sunday to 7 am Monday. One date changed and 24 hours passed. Use `onDay` to update today’s timetable. To charge for elapsed hours compare `prevDate` with `currentDate`. Counting callbacks would miss skipped intervals.

> [!IMPORTANT]
> One action can span several hours. Use the start and end times to count elapsed intervals. Test midnight and rewinds separately.

[Count the intervals crossed in one action](#count-the-intervals-crossed-in-one-action) · [React when rain starts and stops](#react-when-rain-starts-and-stops)

## Count the intervals crossed in one action

A daily help reset or a progress update after every ten hours can start with a time event. Register the rule as the script loads; the framework checks which events apply when the game advances time.

Those hours are **game time**. Leaving a page open for a real-world hour does not trigger `onHour` by itself.

Start with a daily reset below, then explore accumulated time and time travel. The examples keep progress in `V.myMod.time`; see the [development workflow](../bedroom.md) if saved-state initialization is still unfamiliar.

### 1. Registration and execution order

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

### 2. Elapsed time versus crossed boundaries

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

### 3. Complete example: reset a daily usage flag

Prepare these saved fields in `framework.js`; the later examples use them too:

```javascript
// Start at zero in a new game. Resume the saved elapsed time on load.
maplebirch.on(':variable', () => {
  V.myMod ??= {};
  V.myMod.time ??= {};
  V.myMod.time.helpUsed ??= false;
  V.myMod.time.elapsedSeconds ??= 0;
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

### 4. Count each accumulated ten-hour interval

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

> [!WARNING]
> Before choosing this version, consider where the remainder lives:
>
> - Its remainder lives in the event object, not the save. Restarting loses it; switching saves does not switch to a save-specific remainder.
> - Time accumulates even when `cond` is false. At the threshold, the count is consumed before checking eligibility. This does not mean “count only time while the condition holds”.
> - Seconds through weeks accumulate elapsed seconds; months and years use calendar differences. Time travel does not feed these normal unit accumulators.

**If the ten-hour progress belongs to the save, replace the preceding version with this one. Do not register both.** It saves both the remainder and settlement count:

```javascript
maplebirch.dynamic.Time.add('onAfter', 'myMod:elapsedReward', {
  action: data => {
    const state = V.myMod.time;
    const period = 10 * maplebirch.dynamic.Time.TimeConstants.secondsPerHour;
    state.elapsedSeconds += Math.max(0, data.diffSeconds ?? 0);
    const count = Math.floor(state.elapsedSeconds / period);
    // Save the remaining seconds so the next session resumes at the same point.
    state.elapsedSeconds %= period;
    state.rewardCount += count;
  }
});
```

This counts normally advanced game time, not real offline time. Each advancement updates the remainder, and loading restores saved progress. One `25`-hour advancement and five `5`-hour advancements give the same result. To restrict it to training or work, identify the actual actions whose duration counts; the location after advancement does not prove that the entire interval was spent working.

### 5. Adjust a normal action's duration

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

### 6. Time travel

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

### Configuration and callback reference

| Option         | Meaning                                                                                            |
| :------------- | :------------------------------------------------------------------------------------------------- |
| `action(data)` | Synchronously handle this change                                                                   |
| `cond(data)`   | Read-only eligibility check; defaults to true                                                      |
| `priority`     | Descending order within a type; defaults to `0`                                                    |
| `once`         | Remove this runtime registration after triggering; not a saved flag                                |
| `exact`        | Require crossing the corresponding unit boundary                                                   |
| `accumulate`   | `{ unit, target }`; unit is `sec/min/hour/day/week/month/year`; target is floored and at least `1` |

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

### Verify boundaries

With a separate save, check advancement within an hour, across an hour with less than one hour elapsed, across several hours, across midnight, saving/restarting/loading, and forward/backward travel. Check settlement counts for long jumps and save-specific remainder behavior. Avoid repeatedly experimenting with jump rewards in a real playthrough.

[State events](state.md) can turn these flags into page notices or scenes; grant rewards at actual settlement.

## React when rain starts and stops

A rain notice can begin in `onEnter` and finish in `onExit`. Weather events follow the moments a condition becomes active or inactive, making them useful for behavior that starts and ends with the weather.

Register in a loading script, then let weather-change notifications drive the checks. They are not minute-by-minute or render-by-render checks; use time or state events for logic tied only to time or location.

`maplebirch.dynamic.Weather` also offers weather-data and renderer integration. Those have different roles from event callbacks and are covered separately below.

### Complete example: rain and clearing notices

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

```twine
:: My Mod Weather Notices [widget]
<<widget "myModRainBegins">>
  <span class="blue">Raindrops begin to fall.</span><br><br>
<</widget>>

<<widget "myModRainEnds">>
  <span class="blue">The rain has stopped.</span><br><br>
<</widget>>
```

Result: a rain transition queues one notice for the next eligible page; continuing rain does not enter again. Restarting or switching saves does not restore the runtime active set, so do not use onEnter as proof that a one-time reward is due. The standalone checks, matching examples, and renderer integration remain below.

### 1. A directly usable event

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

### 2. Cold nights: express midnight wrapping explicitly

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

Checks are driven by weather notifications. A condition based only on time, quests, or location needs an appropriate check when that state changes; a weather event alone does not guarantee execution precisely at `20:00`. Prefer [time events](#count-the-intervals-crossed-in-one-action) for time-only conditions and [state events](state.md) for page conditions.

### 3. Options and matching fields

| Option        | Meaning                                                      |
| :------------ | :----------------------------------------------------------- |
| `condition()` | Read-only eligibility check; defaults to true                |
| `onEnter()`   | Synchronous entry callback                                   |
| `onExit()`    | Synchronous exit callback                                    |
| `priority`    | Descending check order; defaults to `0`                      |
| `once`        | Remove immediately after first entry; no later exit callback |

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

### 4. Active state and saves

> [!IMPORTANT]
> The previous active state lives in a runtime set, not the save. A matching first check after restart can enter again. Loading a different save within one runtime does not restore that save's active set either.

Query `Weather` directly when you need the current weather. A saved boolean maintained only through `onEnter`/`onExit` can disagree with the runtime active record after loading.

For a one-time weather quest, store completion in your own saved object and check it in the entry callback. `once: true` only controls this runtime; it does not replace that flag and is unsuitable for effects that rely on `onExit` to undo their changes.

### 5. Renderer layers and effects

These APIs accept actual layer/effect names and fields from the target game's renderer:

```javascript
maplebirch.dynamic.Weather.addLayer(layerName, patch, 'merge');
maplebirch.dynamic.Weather.addEffect(effectName, patch, 'merge');
```

> [!NOTE]
> This is the interface form: replace `layerName`, `effectName`, and `patch` with verified configuration. The framework does not define generic `damageRate`, `particleColor`, `animation.speed`, or weather-damage behavior. Adding invented fields does not make the renderer or combat system read them.

Modes `replace` (default), `merge`, and `concat` use the framework's cover, merge, and append helpers. These modes modify the matching native layer/effect object; `replace` does not recreate the entire renderer.

Register early through the recommended `script` loader. Matching layer modifications are applied and consumed during layer creation. Effect modifications look up objects in the native effects table and clear the queue after processing. Missing effects are not created automatically; late registration does not guarantee an existing layer is immediately updated.

### 6. Custom weather and date exceptions

Both use `maplebirch.dynamic.Weather.addWeatherData(data)`, with different structures:

| Data           | Required contents                                                                                                                                     | Destination                            |
| :------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------- |
| Weather type   | `name`, `value`, four-season `probability`, `cloudCount.small/large` functions, `tanningModifier`, `overcast`, `precipitationIntensity`, `visibility` | `setup.WeatherGeneration.weatherTypes` |
| Date exception | `date()` returning a date, `duration`, an existing `weatherType`, optional `temperature`                                                              | `setup.WeatherExceptions`              |

A type may also provide `iconType`. Units, valid values, and resource names follow the target version's native generation and renderer implementation. A new weather name does not supply icons, particles, audio, or damage; prepare the resources and verify native fields before integration.

Register data during script loading; initialization later adds it to the native configuration. Duplicate weather-type names are skipped; exceptions are appended. A return value of `true` or `undefined` reflects the registration kind, not whether the weather has occurred. Late registration does not automatically rerun initialization.

### Verification path

Start with the log event: inactive → active → still active → inactive should enter and exit once each. Then check startup while already active, loading, restarting, removal, `once`, and midnight wrapping. For visuals, separately verify that the target layer/effect exists and the renderer reads the modified fields.

[Development workflow](../bedroom.md) · [Time events](#count-the-intervals-crossed-in-one-action) · [State events](state.md)

---

[Guide index](../README.md) · [中文](../../CN/dynamic/time.md)
