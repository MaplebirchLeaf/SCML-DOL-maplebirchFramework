# NPC schedules

[Guide index](../README.md) · [中文](../../CN/npc/schedule.md)

In `School Library`, open the console. Compare the passage, player location and Sydney’s schedule side by side.

```javascript
// Run this after the passage finishes rendering.
console.table({
  passage: SugarCube.State.passage,
  player: V.location,
  sydney: maplebirch.npc.Schedule.get('Sydney').location
});
```

In `game/overworld-town/loc-school/library.twee` the game sets `$location` to `school`. The value `library` belongs to Sydney’s schedule. Checking `$location is "library"` for the player would hide the link.

> [!NOTE]
> The native `sydneySchedule` writes temporary variables. The framework reads the result already calculated in this passage. For an empty result, check `T.sydney_location` before attempting to run a schedule from a label.

See [NPC memories](memory.md) for a library choice shown while Sydney is on duty. The study rule below uses an opt-in field, `V.schoolNote.study`, supplied by your mod.

## Inspect or change a schedule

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

### Let the game read the result

Use this example separately. `bind()` affects the whole schedule. Check `date.original` first to keep the game’s classes, sleep and special scenes.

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

`bind()` supports Robin, Sydney, Kylar, Bailey and Gwylan. Robin's return value matches `_robin_location`. Kylar uses `area` and `state`. Sydney uses `_sydney_location_message` for `message` and `$sydney_templeWork` for temple activities. Replays keep the original result.

`bind()` applies to the entire schedule. Object configuration accepts `native: true`. Remove your own rule by passing the original condition function. Use `bind(false)` to stop the entire schedule from overriding vanilla. Bailey and Gwylan require native location functions. Avery’s computed status is read-only. Conditions written directly into passages remain in control of those scenes.

### A new character's day

```javascript
maplebirch.npc.Schedule.set('LibraryClerk', schedule =>
  schedule
    .at([22, 5], 'home')
    .at([6, 21], { location: 'library', activity: 'work' })
    .when(date => date.weekEnd, 'home')
);
```

`Schedule.set` replaces the whole schedule. You can also pass `schedule` in the second argument to `npc.add` or use an object with `daily: [{ time: [6, 21], location: 'library' }]` and `special: [{ condition, location }]`.

### Editing a rule

```javascript
const plan = maplebirch.npc.Schedule.get('LibraryClerk');
const visit = date => date.isHour(16);

// Reuse the same function to change a destination without changing its position.
plan.when(visit, 'school');
plan.when(visit, 'library');

// When the story ends, remove just this rule.
plan.remove(visit);
```

The first matching condition wins. Otherwise the schedule reads the current hour, searching backwards across midnight for missing entries. Without a daily entry, it uses vanilla. A later `at` overwrites overlapping hours. Use `Schedule.set(name, config)` to replace a schedule and `Schedule.clear(name)` to clear it.

### Enhanced Date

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
