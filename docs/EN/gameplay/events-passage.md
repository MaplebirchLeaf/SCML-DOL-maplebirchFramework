# Passage events

[Guide index](../README.md) · [中文](../../CN/gameplay/events-passage.md)

`maplebirch.dynamic.State` checks `gate` before the passage body and `append` after it. Register events once in a startup script or in `preInit()`.

Use [page zones](../ui/zones.md) for content that always appears.

Use `boot.json` only to load the script. These events or actions are registered in JS; there is no corresponding static configuration.

[Triggers and state changes](#triggers-and-state-changes) · [Event registration](#event-registration) · [Options](#options) · [Events before the passage](#events-before-the-passage) · [Events after the passage](#events-after-the-passage)

## Quick example

**`framework.js`:** Load through [`params.script`](../core/boot.md) and include the file in `additionFile`.

```javascript
maplebirch.dynamic.State.add('append', 'myMod:bedroomLog', {
  extra: { passage: ['Bedroom'] },
  action: () => maplebirch.log('Bedroom visited')
});
```

## Registration and conditions

### Triggers and state changes

> [!IMPORTANT]
> Conditions may run more than once. Change values or spend items in `action` or a click handler.

| Stage          | Responsibility                                | Reminder example                    |
| :------------- | :-------------------------------------------- | :---------------------------------- |
| Saved defaults | Fill missing state without resetting progress | `noticePending` defaults to `false` |
| Actual action  | Queue pending work                            | Set it to `true` after success      |
| `cond`         | Query eligibility and page scope              | Read the pending flag               |
| `action`       | Synchronously settle or consume state         | Clear the dispatched flag           |
| Output widget  | Display the result or offer follow-up actions | Reminder text and any required exit |

### Event registration

```javascript
maplebirch.dynamic.State.add('gate', 'myMod:notice', options);
maplebirch.dynamic.State.remove('gate', 'myMod:notice');
```

Both return a success boolean. Each event type has its own registry and rejects duplicate IDs.

#### Execution order

```mermaid
flowchart TD
    A["Passage starts: trigger gate"] --> B["Sort gate events by priority descending"]
    B --> C["Run matching non-blocking events: action + collect output"]
    C --> D["Recheck matching blocking candidates (forceExit)"]
    D --> E{"Produces output and forceExit?"}
    E -- Yes --> F["Append output + exitAll (stop passage body)"]
    E -- No --> G["Render passage body"]
    G --> H["Passage ends: trigger append"]
    H --> I["Run matching append events by priority descending"]
```

Gate events are nonblocking by default. Matching nonblocking events run their actions in descending priority order and collect output.

Blocking candidates run last and recheck their conditions. The first candidate that produces output and still requests an exit ends the passage body.

An action without output cannot interrupt it by itself.

> [!IMPORTANT]
> Conditions and function-valued `forceExit` must be side-effect-free and may run more than once. Put state changes needed by later events in `action`, rather than in an output macro that has not rendered yet.

Append events collect output at the end of the passage. Use gate for passage-start reminders.

Either type may provide only an action.

> [!NOTE]
> `once: true` removes the registration for the current runtime, rather than storing a save-specific flag. Reminders that must only appear once per save also need saved acknowledgement state.

## Configuration and API reference

### Options

| Field           | Type               | Required | Default | Notes / example                                            |
| --------------- | ------------------ | -------- | ------- | ---------------------------------------------------------- |
| `output`        | `string`           | No       | —       | Widget name, not arbitrary Twine text                      |
| `action()`      | `callback`         | No       | —       | Synchronous state update                                   |
| `cond`          | `predicate(s)`     | No       | —       | A predicate or an array of predicates that must all pass   |
| `cooldown`      | `number`           | No       | `0`     | Game seconds between successful triggers of the same event |
| `priority`      | `number`           | No       | `0`     | Higher values run first                                    |
| `once`          | `boolean`          | No       | `false` | Remove the runtime registration after triggering           |
| `forceExit`     | `boolean/callback` | No       | `false` | Boolean or function, blocking only for gate events         |
| `extra.passage` | `string[]`         | No       | —       | Allowed passage-title array                                |
| `extra.exclude` | `string[]`         | No       | —       | Excluded passage-title array                               |
| `extra.match`   | `RegExp`           | No       | —       | Passage-title regular expression                           |

All scope conditions apply together. Condition and action failures are logged in framework diagnostics.

For example, show a weekend café tip and wait an hour before showing it again, even if the player leaves and returns.

```javascript
maplebirch.dynamic.State.add('append', 'cafe:tip', {
  extra: { passage: ['Cafe'] },
  cond: [() => maplebirch.dynamic.Time.matches({ weekDay: [1, 7] }), () => V.myMod?.open],
  cooldown: 3600,
  output: 'cafeTip'
});
```

Story, time and weather events share `cooldown`. Each save keeps its timers.

Weather cooldowns limit re-entry only. Use `once` to remove an event for the current run.

Save permanent quest completion in your own mod data.

#### Check a cooldown

Run this in the game to print the seconds remaining for the café tip. Check registration by ID in `State.events.gate` or `State.events.append`. Calling `State.trigger` actually runs eligible events in that group, starting cooldowns and consuming one-time events.

```javascript
const { dynamic } = maplebirch;
const id = 'cafe:tip';
if (dynamic.State.events.append.has(id)) {
  const { last } = dynamic.timer('append:' + id);
  const now = dynamic.now;
  const remaining = last == null || now < last ? 0 : Math.max(0, last + 3600 - now);
  console.log(remaining);
}
```

In DoL, `dynamic.now` is the game timestamp in seconds. The first call to `timer('group:eventID')` creates a record in the current game. For events with a cooldown, `last` records the last successful trigger. The wait is zero before the first trigger or after travelling back past `last`. Passage and story conditions still apply.

### Events before the passage

Create `V.myMod` during your mod’s state initialization. Register the event in JavaScript and define the output widget in Twee:

```javascript
maplebirch.dynamic.State.add('gate', 'myMod:notice', {
  // Supply a widget name. The framework generates <<myModNotice>>.
  output: 'myModNotice',
  cond: () => V.myMod?.noticePending === true,
  action: () => {
    // Consume the pending notice so the next passage fails the condition.
    V.myMod.noticePending = false;
  },
  forceExit: false,
  extra: {
    exclude: ['Start', 'Start2']
  }
});
```

```twee
:: My Mod Notices [widget]
<<widget 'myModNotice'>>
  <span class='teal'>Something needs your attention.</span><br><br>
<</widget>>
```

Here `action` clears the flag before the output widget renders, recording that the reminder has been handed to the page. Let the widget display its text directly: another `noticePending` check would hide it because the flag has already been cleared.

Player acknowledgement needs a click handler like the one below.

For an acknowledgement-based reminder, remove `action` from the registration above, retain `cond`, and replace the widget with:

```twee
:: My Mod Notices [widget]
<<widget 'myModNotice'>>
  <span class='teal'>Something needs your attention.</span>
  <<linkreplace 'Understood'>>
    <<set $myMod.noticePending to false>>
    Acknowledged.
  <</linkreplace>>
  <br><br>
<</widget>>
```

> [!TIP]
> Choose one consumption method rather than registering the same ID twice. The second retains pending state until clicked and appears again on an eligible page or when loading an unacknowledged save. State events provide checks and output, not persistent read receipts. An inline `linkreplace` does not create a new history moment. To capture acknowledgement in the next saved snapshot, clear the flag in the link that actually leaves the notice scene.

#### Replacing the passage and providing an exit

```javascript
maplebirch.dynamic.State.add('gate', 'myMod:encounter', {
  output: 'myModEncounter',
  cond: () => V.myMod?.encounterPending === true,
  // This widget takes over the passage body. Include a way for the player to leave.
  forceExit: true,
  priority: 10,
  extra: {
    passage: ['My Mod Road']
  }
});
```

> [!WARNING]
> When `forceExit` interrupts a passage, the output widget must provide a complete scene and a usable exit—otherwise the player can get stuck. The example passages belong to the mod, rather than vanilla:

```twee
:: My Mod Encounters [widget]
<<widget 'myModEncounter'>>
  Someone blocks the road.<br><br>
  <<link 'Leave' 'My Mod Safe Place'>>
    <<set $myMod.encounterPending to false>>
  <</link>>
<</widget>>
```

### Events after the passage

`append` adds output at the end of a passage. For a one-time reminder, save a pending flag.

This extract from the [worked example](../guide/walkthrough.md) assumes the choice sets `$schoolNote.readLater` to `true`.

```javascript
maplebirch.dynamic.State.add('append', 'schoolNote:reading', {
  extra: { passage: ['Bedroom'] },
  cond: () => V.schoolNote.readLater === true,
  action: () => {
    V.schoolNote.readLater = false;
  },
  output: 'bookReminder'
});
```

```twee
:: Book Reminder [widget]
<<widget "bookReminder">>
  There is time for a page or two before bed.
<</widget>>
```

## Troubleshooting

- Why does it not block? A gate must return widget output and still request an exit.
- Why did it fire again after reload? `once` is a runtime option, not saved progress.
- Can I mutate in a condition? Use `action`; eligibility can be checked again.
