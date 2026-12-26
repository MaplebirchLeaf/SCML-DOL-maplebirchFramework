# NPC schedules

[Guide index](../README.md) · [中文](../../CN/npc/schedule.md)

Query or override a character’s location and activity at a game time. Scenes still control presence; see [NPC outfits](clothes.md) for wardrobe rules.

[Passage and location lookup](#passage-and-location-lookup) · [Ordinary NPC schedules](#ordinary-npc-schedules) · [Named NPC schedules](#named-npc-schedules) · [Overriding the game schedule](#overriding-the-game-schedule) · [Custom schedules](#custom-schedules)

## Quick example

**Passage JavaScript (after entering the game)**

```javascript
console.log(maplebirch.npc.Schedule.get('Robin').location);
```

```mermaid
flowchart TD
    A["Read schedule"] --> B{"Match in when / special?"}
    B -->|"Yes"| C["First matching rule"]
    B -->|"No"| D{"Any at / daily entries?"}
    D -->|"Yes"| E["Look back by hour across midnight"]
    D -->|"No"| F["Use the game schedule if available"]
```

## Looking up and setting schedules

### Passage and location lookup

`SugarCube.State.passage` identifies the passage. `V.location` gives the player’s area.

The schedule reports the NPC location separately. Run this example after the school library passage renders.

```javascript
// Run this after the passage finishes rendering.
console.table({
  passage: SugarCube.State.passage,
  player: V.location,
  sydney: maplebirch.npc.Schedule.get('Sydney').location
});
```

The three results can be `School Library`, `school` and `library`. The game’s `sydneySchedule` writes temporary variables.

If the result is empty, check `T.sydney_location` before running the schedule again.

### Ordinary NPC schedules

Use the [shop assistant’s save key](overview.md) and register this schedule at startup. The clerk works from 08:00 to 18:00 on weekdays and takes weekends off.

```javascript
const { Schedule } = maplebirch.npc;
const offDuty = { location: '', activity: 'offDuty' };
Schedule.set('per:cafe:clerk', plan =>
  plan
    .at(8, 'cafe')
    .at(18, offDuty)
    .when({ weekDay: [1, 7] }, offDuty)
);
```

Use `Schedule.present('cafe')` for IDs scheduled at the café now. This skips clerks who have yet to appear, are off duty or have been removed.

Your story decides who actually appears. `when` also accepts [calendar rules](../gameplay/events-time.md).

### Named NPC schedules

```javascript
// Robin may have no location before the first encounter.
const robin = maplebirch.npc.Schedule.get('Robin');
console.log(robin.current);
```

To label study time in your own UI, add a framework rule. It applies at four on a school day when the player has opted in.

```javascript
// Install once in the loading script. Re-entering the bedroom should add no rules.
const plan = maplebirch.npc.Schedule.get('Robin');
const studying = date => Time.schoolDay && date.isHour(16) && V.schoolNote?.study;
plan.when(studying, { location: 'orphanage', activity: 'study' });
// Use the same function reference when removing this rule.
// plan.remove(studying);
```

### Overriding the game schedule

Use this example separately. `bind()` affects the whole schedule.

Check `date.original` first to keep the game’s classes, sleep and special scenes.

```javascript
const { npc } = maplebirch;
npc.Schedule.get('Robin')
  .bind()
  .when(
    // Add the activity only when Robin is already at the orphanage.
    date => date.original?.location === 'orphanage' && date.isHour(16) && V.schoolNote?.study,
    { location: 'orphanage', activity: 'study' }
  );
npc.Schedule.get('Sydney')
  .bind()
  .when(
    // Leave classes and temple duties intact. Only change library duties.
    date => date.original?.location === 'library' && npc.memory('Sydney').has('library:asked'),
    { location: 'library', activity: 'shelving' }
  );
```

`bind()` supports Robin, Sydney, Kylar, Bailey and Gwylan. Robin's return value matches `_robin_location`.

Kylar uses `area` and `state`. Sydney uses `_sydney_location_message` for `message` and `$sydney_templeWork` for temple activities.

Replays keep the original result.

`bind()` applies to the entire schedule. Object configuration accepts `native: true`.

Remove your own rule by passing the original condition function. Use `bind(false)` to stop the entire schedule from overriding vanilla.

Bailey and Gwylan require native location functions. Avery’s computed status is read-only.

Conditions written directly into passages remain in control of those scenes.

### Custom schedules

**`framework.js`** · Set shifts for a [named NPC](named-npc.md) called `LibraryClerk`. Weekdays run from 8 am to 6 pm, with weekends off.

Choose one of the two forms. Each `Schedule.set` call replaces the character’s entire schedule.

```javascript
maplebirch.npc.Schedule.set('LibraryClerk', {
  daily: [
    { time: [8, 17], location: 'library', activity: 'work' },
    { time: [18, 7], location: 'home' }
  ],
  special: [{ condition: { weekDay: [1, 7] }, location: 'home' }]
});
```

**Builder form**

```javascript
maplebirch.npc.Schedule.set('LibraryClerk', plan =>
  plan
    .at([8, 17], { location: 'library', activity: 'work' })
    .at([18, 7], 'home')
    .when({ weekDay: [1, 7] }, 'home')
);
```

| Setting           | Result                                                     |
| ----------------- | ---------------------------------------------------------- |
| `[8, 17]`         | Includes both hours, still in the library at 17:59         |
| `[18, 7]`         | Wraps past midnight through 07:59                          |
| `weekDay: [1, 7]` | Sunday and Saturday at home, overriding `daily`            |
| `activity`        | Activity ID for dialogue checks. The scene controls entry. |

Use `Schedule.get(name).when(...)` to extend an existing plan. You can also supply the object as `schedule` in the options passed to `npc.add`.

#### Changing and removing rules

```javascript
const plan = maplebirch.npc.Schedule.get('LibraryClerk');
const visit = date => date.isHour(16);

// Reuse the same function to change a destination without changing its position.
plan.when(visit, 'school');
plan.when(visit, 'library');

// When the story ends, remove just this rule.
plan.remove(visit);
```

The first matching condition wins. Otherwise the schedule reads the current hour, searching backwards across midnight for missing entries.

Without a daily entry, it uses vanilla. A later `at` overwrites overlapping hours.

Use `Schedule.set(name, config)` to replace a schedule and `Schedule.clear(name)` to clear it.

#### Looking up and removing rules

```javascript
const { Schedule } = maplebirch.npc;
const clerk = Schedule.get('LibraryClerk');
const weekend = date => date.weekEnd;
clerk.when(weekend, 'park');
console.log(clerk.bound, clerk.current, Schedule.present('park'));
clerk.remove(weekend);
```

| Operation                                      | Scope                                                                                                                               |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `Schedule.npcList` / `Schedule.location`       | IDs and locations for named NPCs, stored ordinary NPCs prefixed with `per:` and registered schedules                                |
| `Schedule.present(location)`                   | Checks only created schedules whose current location matches. It does not scan every vanilla NPC                                    |
| `bind(false)` / `bound`                        | Disable native overrides while retaining rules, or read the binding flag. Use `native: true` to enable overrides in a configuration |
| `remove(condition)`                            | Supply the original function or condition object reference to remove one special rule                                               |
| `Schedule.clear(name)` / `Schedule.clearAll()` | Replace one person’s schedule with an empty one or clear schedules from all mods. Normally clear only your own character            |

`get(name)` creates an empty schedule for an unknown name. Use `Schedule.location[name]` for a read-only lookup.

### Date methods

Schedule conditions and dynamic locations receive an enhanced date object based on `DateTime` and `Time`.

Common properties:

| Property                                  | Description                                         |
| :---------------------------------------- | :-------------------------------------------------- |
| `schoolDay`                               | Whether it is a school day                          |
| `weekEnd`                                 | Whether it is a weekend                             |
| `spring` / `summer` / `autumn` / `winter` | Current season                                      |
| `dawn` / `daytime` / `dusk` / `night`     | Current day state                                   |
| `schedule`                                | A new `Schedule` instance for nested schedule logic |

Common methods:

```javascript
const schedule = maplebirch.npc.Schedule.get('LibraryClerk');

schedule.when(date => {
  // Inspect true/false while debugging; remove console.table from the finished script.
  console.table({
    atNine: date.isAt(9), // Only 09:00, not 09:01.
    atHalfPastTwo: date.isAt([14, 30]), // Only 14:30; this array means hour and minute.
    afterNoon: date.isAfter(12), // After 12:00, excluding 12:00.
    beforeSix: date.isBefore(18), // Before 18:00, excluding 18:00.
    daytime: date.isBetween(9, 17), // 09:00–17:00, both endpoints included.
    morning: date.isBetween([8, 30], [12, 0]), // 08:30–12:00, both endpoints included.
    selectedHours: date.isHour(8, 12, 18), // Any minute in hour 8, 12 or 18.
    schoolHours: date.isHourBetween(9, 16), // Any minute in hours 9 through 16.
    firstHalfHour: date.isMinuteBetween(0, 30) // Minutes 0 through 30 of each hour.
  });

  return date.isBetween([8, 30], [12, 0]);
}, 'library');
```

The example logs each check when querying the schedule. Remove `console.table()` for the finished script and keep the final `return` to visit the library from 08:30 through 12:00.

> [!TIP]
> The two array forms differ: `schedule.at([14, 16], ...)` fills **hours 14 through 16**, while `date.isAt([14, 30])` matches only **14:30**. To skip a `special` rule, return `false` from `condition`; once matched, returning an empty string from `location` will not fall through to the next rule.

`isBetween`, `isHourBetween` and `isMinuteBetween` wrap across boundaries and include both endpoints.

```javascript
const schedule = maplebirch.npc.Schedule.get('LibraryClerk');
schedule.when(
  date => date.isHourBetween(21, 5), // 21:00 through 05:59 next morning.
  'home'
);
```

`date.hour >= 21 || date.hour <= 5` expresses the same range.

## Configuration and API reference

There is no standalone `params.npc.Schedule`. Inline an object in the second element of a `params.npc.NamedNPC` tuple as `schedule`; for callbacks use `npc.Schedule.set` in a script.

| Field       | Type                               | Required | Default | Notes / Example                                                                                                                                             |
| ----------- | ---------------------------------- | -------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`      | `string`                           | Yes      | `—`     | Named ID or per: key.                                                                                                                                       |
| `config`    | `ScheduleConfig / ScheduleBuilder` | Yes      | `—`     | Replace the entire schedule; object or builder.                                                                                                             |
| `native`    | `boolean`                          | No       | `false` | Override a supported vanilla schedule. Use `special` for temporary changes                                                                                  |
| `daily`     | array                              | No       | Empty   | Missing hours inherit the most recent entry, including across midnight. One scheduled hour can cover the entire day                                         |
| `time`      | integer or array                   | Daily    | —       | Whole hour from `0` to `23` or inclusive `[start, end]`. Later entries win on overlap                                                                       |
| `special`   | array                              | No       | Empty   | The first matching rule takes priority over the daily plan                                                                                                  |
| `condition` | date rule or function              | Special  | —       | A [calendar rule](../gameplay/events-time.md#calendar-and-recurrence-rules) or a function of the enhanced date                                              |
| `location`  | string                             | Yes      | —       | Daily entries use a location ID. A special rule also accepts `{ location, activity, message }` or a function returning a location, entry or nested schedule |
| `activity`  | string                             | No       | —       | Activity ID. Put it next to `location` in a daily entry or inside the destination object in a special rule                                                  |
| `message`   | string                             | No       | —       | Place next to `activity`. A bound Sydney schedule writes it to `_sydney_location_message`                                                                   |

The clerk takes inventory all day on 12 September. On other dates, `home` carries over from 18:00 until 07:59 the following morning.

```javascript
const { Schedule } = maplebirch.npc;
const plan = Schedule.set('LibraryClerk', {
  daily: [
    { time: 8, location: 'library' },
    { time: 18, location: 'home' }
  ],
  special: [
    {
      condition: { month: 9, day: 12 },
      location: { location: 'library', activity: 'inventory', message: 'Stocktake' }
    }
  ]
});
console.log(plan.current);
```

## Troubleshooting

- **Scheduled but absent?** Check that the scene introduces the actor.
- **Hours overlap?** The later at call overwrites those hours.
- **Returning to vanilla?** Clear custom entries and check whether the vanilla override is still bound.
