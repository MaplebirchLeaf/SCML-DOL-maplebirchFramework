# Worked example · Schedules, memories and one-time events

[Guide index](README.md) · [中文](../CN/library.md)

Extend `SchoolNote` from the [quick start](bedroom.md). A schedule controls when the dialogue is available. An NPC memory records the choice, and a separate save field controls a one-time reminder.

[Files](#files) · [Passage, area and schedule location](#passage-area-and-schedule-location) · [Registering the widget and event](#registering-the-widget-and-event) · [Recording the choice and displaying the reminder](#recording-the-choice-and-displaying-the-reminder) · [Checking the trigger conditions](#checking-the-trigger-conditions) · [Troubleshooting](#troubleshooting)

## Files

Keep `boot.json`. Append the script and Twee examples to the corresponding files, then rebuild the ZIP. Replace any earlier definitions of the same events or widgets.

```text
SchoolNote.mod.zip
├── boot.json       Keep the dependencies and paths from the first lesson
├── framework.js    Add the library hook and bedroom event
└── widgets.twee    Add the conversation and reminder
```

## Passage, area and schedule location

After the school library passage renders, inspect the three values in the console.

```javascript
// Run this after the passage finishes rendering.
console.table({
  passage: SugarCube.State.passage,
  player: V.location,
  sydney: maplebirch.npc.Schedule.get('Sydney').location
});
```

| What you checked            | Result during a shift | Where to use it                                      |
| --------------------------- | --------------------- | ---------------------------------------------------- |
| Passage                     | `School Library`      | Mount the widget here                                |
| Player’s area               | `school`              | Use this only if every school passage should qualify |
| Sydney’s scheduled location | `library`             | Decide whether to show the conversation              |

> [!TIP]
> On the opening Sunday, Sydney may be at the temple. Check again at 3 pm on a Monday in term. Special events can change the result. Use the [actual schedule](npc/schedule.md).

## Registering the widget and event

Add the dialogue to `School Library` in `framework.js`. The `append` event runs only in `Bedroom` while `readLater` is `true`.

```javascript
// The widget itself checks whether Sydney is on duty.
maplebirch.tool.addTo('Footer', {
  passage: 'School Library',
  widget: 'libraryReading'
});

maplebirch.dynamic.State.add('append', 'schoolNote:reading', {
  // Visiting the hallway or wardrobe leaves the reminder pending.
  extra: { passage: ['Bedroom'] },
  cond: () => V.schoolNote.readLater === true,
  action: () => {
    // Clear this flag before rendering. Sydney keeps the memory.
    V.schoolNote.readLater = false;
  },
  output: 'bookReminder'
});
```

The previous lesson’s `:variable` callback creates `V.schoolNote`. Until the first click, `readLater` is absent and `cond` returns false. Checking a condition should leave state unchanged.

## Recording the choice and displaying the reminder

Add these passages to `widgets.twee`. `<<linkreplace>>` defers both writes until the player clicks. The example leaves the game’s loan records and inventory unchanged.

```twee
:: Library Reading [widget]
<<widget "libraryReading">>
  <<if maplebirch.npc.Schedule.get("Sydney").location is "library" and !$combat>>
    <<if !maplebirch.npc.memory("Sydney").has("library:asked")>>
      <<linkreplace "Ask Sydney to recommend a book">>
        <<set $schoolNote.readLater to true>>
        <<npcRemember "Sydney" "library:asked">>
        Sydney picks a book from the returns basket and hands it to you.
      <</linkreplace>>
    <</if>>
    <<npcRecall "Sydney" "library:asked">>
      Sydney glances at the basket. “Did you finish that book?”
    <</npcRecall>>
  <</if>>
<</widget>>

:: Book Reminder [widget]
<<widget "bookReminder">>
  There is time for a page or two before bed.
<</widget>>
```

`<<npcRecall>>` already ran when the passage rendered. Clicking only replaces the link. The next time this conversation renders, Sydney asks “Did you finish that book?”

> [!IMPORTANT]
> Let `bookReminder` display its text unconditionally. Since `action` has already set `readLater` to `false`, checking that flag again in the widget would hide the reminder.

## Checking the trigger conditions

| Action                                          | Sydney remembers | Reminder | What you see                            |
| ----------------------------------------------- | ---------------- | -------- | --------------------------------------- |
| Visit while Sydney is away                      | No               | None     | No choice                               |
| Visit during a shift and leave without clicking | No               | None     | The choice is still available next time |
| Click the choice                                | Yes              | Pending  | Sydney hands over the book              |
| Visit another location first                    | Yes              | Pending  | The reminder waits                      |
| Return to the bedroom                           | Yes              | Shown    | The reading reminder appears            |
| Enter the bedroom again                         | Yes              | Shown    | No reading reminder                     |
| Visit Sydney on duty again                      | Yes              | Shown    | The follow-up replaces the choice       |

### Saving before and after passage navigation

In DoL 0.5.14.1, compare four exports made with `SugarCube.Save.serialize()` and loaded with `SugarCube.Save.deserialize()`.

| When you export                                      | What you see on load                             | Next entry to the bedroom |
| ---------------------------------------------------- | ------------------------------------------------ | ------------------------- |
| Just after the click, still in the library           | The choice is available again                    | No reading reminder       |
| After using “Leave the library” to reach `Hallways`  | Sydney remembers and the reminder is pending     | One reminder              |
| The first time the reminder appears in the bedroom   | This visit renders again, including the reminder | No further reminder       |
| After leaving and entering the bedroom a second time | Sydney remembers and the reminder is gone        | No further reminder       |

> [!WARNING]
> `<<linkreplace>>` updates the current link in place. Loading this kind of export restores the state at the start of the passage and renders it again. To test the saved conversation, leave for the hallway before exporting. To check that the reminder fires once, look at the next visit.

Visit the school library again when Sydney’s location is `library`. Check `maplebirch.npc.memory('Sydney').history('library:asked').length` in the console. It should return `1`. Rendering the follow-up adds no new record.

## Troubleshooting

- **No choice**　Inspect `SugarCube.State.passage`, `T.sydney_location` and `V.combat`. Then check the [passage filter](tool/zones.md#configuration-object).
- **Just visiting creates a memory**　Check that `<<npcRemember>>` is inside the link body. Viewing a choice should leave [NPC memories](npc/memory.md) unchanged.
- **Every visit gives the reminder**　Check that `action` and `cond` refer to the same field. Review [execution order](dynamic/state.md#execution-order).
- **Loading loses progress**　Look for initialization that replaces the entire `V.schoolNote` object. See [save and load](core/events.md#save-and-load).
