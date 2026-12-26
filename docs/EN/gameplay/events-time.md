# Time events

[Guide index](../README.md) · [中文](../../CN/gameplay/events-time.md)

Use the game clock for resets, interval settlement, and duration changes. Use [weather events](events-weather.md) for weather transitions.

Use `boot.json` only to load the script. These events or actions are registered in JS; there is no corresponding static configuration.

[Time events](#time-events) · [Calendar and recurrence rules](#calendar-and-recurrence-rules) · [Changing the duration of an action](#changing-the-duration-of-an-action) · [Time travel](#time-travel) · [Time event parameters](#time-event-parameters)

## Quick example

**`framework.js`:** Load through [`params.script`](../core/boot.md) and include the file in `additionFile`.

```javascript
maplebirch.dynamic.Time.add('onDay', 'myMod:newDay', {
  exact: true, // Cross midnight, even if the action ends after it.
  action: () => maplebirch.log('The calendar day changed')
});
```

## Clock events and elapsed time

### Time events

Time events use the game clock. The examples store progress in `V.myMod.time`.

See [events and saves](../core/lifecycle.md) for initialization.

#### Registration and execution order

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

IDs must be unique within a type. A duplicate returns `false` without replacing the existing event.

Removal requires both type and ID:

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

Unit events run only when their elapsed-time or boundary conditions apply; accumulated events are described below. Higher `priority` runs earlier within the same type.

It cannot move `onAfter` ahead of `onBefore`.

| Type                                   | Purpose                                                             |
| :------------------------------------- | :------------------------------------------------------------------ |
| `onBefore`                             | Read the old date and optionally adjust this advancement's duration |
| `onThread`                             | Process the new time before unit events                             |
| `onSec`, `onMin`, `onHour`             | Process second, minute, or hour changes                             |
| `onDay`, `onWeek`, `onMonth`, `onYear` | Process calendar boundaries or larger units                         |
| `onAfter`                              | Process after all unit events                                       |
| `onTimeTravel`                         | Process time travel separately from normal advancement              |

#### Elapsed time and interval boundaries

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

#### Daily reset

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

The actual successful help action sets `$myMod.time.helpUsed = true`; check it both for link visibility and on click. The next normal advancement across a day resets it.

Crossing three days still needs only one reset here because no rewards are being backfilled.

`helpUsed` is saved; event registration is rebuilt on startup. Time travel only triggers `onTimeTravel` and will not run this daily reset.

If your feature permits a reset through time travel, implement that policy explicitly in a travel event.

#### Accumulated time and remainder

```mermaid
flowchart LR
  A["Advance the game clock"] --> B["Add elapsed units"]
  B --> C{"Threshold reached and optional boundary passed?"}
  C -- "No" --> D["Keep accumulated progress"]
  C -- "Yes" --> E["Consume whole intervals; keep remainder"]
  E --> F["Check date, condition and cooldown"]
  F --> G{"Eligible?"}
  G -- "Yes" --> H["Run once with count"]
  G -- "No" --> I["Skip; consumed intervals are not replayed"]
```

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

### Calendar and recurrence rules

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

All conditions in `date` must match. Omit a calendar field to leave it unrestricted.

| Field                    | Usage                                                                                                                                                                     |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `year` / `month` / `day` | Match a year, month or day. `{ month: 9, day: 12 }` matches 12 September every year                                                                                       |
| `weekDay`                | A number or array. Sunday is `1` and Saturday is `7`. Use `[1, 7]` for weekends                                                                                           |
| `from` / `every`         | The starting timestamp is aligned to midnight and defaults to `0`. The interval is a positive number of whole days, default `1`. An explicit start excludes earlier dates |

Check today with `clock.matches(weekend)` or share the rule with an [NPC schedule](../npc/schedule.md).

Use `dates` to process each delivery even after sleeping through several. This shop receives stock every 14 days starting on the specified date.

```javascript
maplebirch.once(':storyinit', () => {
  const clock = maplebirch.dynamic.Time;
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

`dates` yields midnights crossed moving forward, including the endpoint. For counts alone, `clock.periods(data, 3600)` returns the number of hourly boundaries crossed, negative when moving backward.

An optional third argument sets the reference timestamp.

### Changing the duration of an action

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

All `onBefore` callbacks share the same data and modify it in priority order. The final valid `passed` is supplied to native time handling.

`0` is valid; a negative, nonnumeric, or nonfinite final value falls back to the original duration. This example affects all normal advancement.

For a specific action, have that action provide an explicit context and check it in `cond`. It does not change time-travel targets.

### Time travel

After a successful jump the framework emits `:timeChange`, then dispatches `onTimeTravel`. The weather module uses this event to recheck weather conditions.

If the jump fails, the framework restores the date and weather keypoints and skips success notifications. The previous `dynamic.Time.onTravel` method has been removed.

Use `dynamic.Time.add()` to add a time travel callback.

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

## Configuration and API reference

### Time event parameters

| Field          | Type               | Required | Default | Notes / example                                                                                                                 |
| -------------- | ------------------ | -------- | ------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `action(data)` | `TimeData→void`    | No       | —       | Synchronously handle this change                                                                                                |
| `cond(data)`   | `TimeData→boolean` | No       | `true`  | Read-only eligibility check; defaults to true                                                                                   |
| `priority`     | `number`           | No       | `0`     | Descending order within a type; defaults to `0`                                                                                 |
| `once`         | `boolean`          | No       | `false` | Remove this runtime registration after triggering; not a saved flag                                                             |
| `exact`        | `boolean`          | No       | `false` | Require crossing the corresponding unit boundary                                                                                |
| `date`         | `DateRule`         | No       | —       | Require all calendar fields to match. Check the start date before a move and the end date afterward.                            |
| `cooldown`     | `number`           | No       | `0`     | Minimum game seconds since the last successful trigger. Defaults to `0`.                                                        |
| `accumulate`   | `AccumulateConfig` | No       | —       | `{ unit, target }`; unit is `sec/min/hour/day/week/month/year`; target is floored and at least `1` The default `target` is `1`. |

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
| `isLeap`                       | Whether the year at the destination is a leap year                                                           |
| `triggeredByAccumulator`       | Accumulated trigger's `unit`, `target`, and `count`                                                          |

Use `events` to check an ID within its event type. When a time advance ends in February of a leap year, this example logs the day of the month and the elapsed days. Crossing midnight can take less than a full day. Use `dates` above to process each date separately.

```javascript
const clock = maplebirch.dynamic.Time;
console.log(clock.events.onDay.has('myMod:newDay'));
clock.add('onDay', 'myMod:calendar', {
  cond: data => data.isLeap && data.currentDate.month === 2,
  action: data =>
    console.log(data.currentDate.day, data.diffSeconds / clock.TimeConstants.secondsPerDay)
});
```

#### Boundary checks

With a separate save, check advancement within an hour, across an hour with less than one hour elapsed, across several hours, across midnight, saving/restarting/loading, and forward/backward travel. Check settlement counts for long jumps and save-specific remainder behavior.

Avoid repeatedly experimenting with jump rewards in a real playthrough.

[State events](events-passage.md) can turn these flags into page notices or scenes; grant rewards at actual settlement.

## Troubleshooting

- Why did a jump trigger only once? Unit events run at most once per advancement.
- Why was an accumulated period not paid? Complete intervals are consumed before date, condition and cooldown checks.
- Why did travel not fire a normal event? Use `onTimeTravel` for time travel.
