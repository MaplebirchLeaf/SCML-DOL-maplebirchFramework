# Show tomorrow’s school reminder in the orphanage bedroom

[Guide index](README.md) · [中文](../CN/bedroom.md)

Return to the orphanage bedroom after starting a game. Add a line below the passage telling the player whether they have school tomorrow. Let the player turn it off in Options.

Check the game’s answers in the console first.

```javascript
// The internal passage title is Bedroom even in a translated game.
console.log(SugarCube.State.passage);
// DoL handles the school calendar, including weekends and holidays.
console.log(Time.tomorrow, Time.isSchoolDay(Time.tomorrow));
// Compare with today's answer.
console.log(Time.schoolDay);
```

> [!NOTE]
> `Time` is the DoL game clock. Reading it when the player enters the bedroom is enough for this display. To award something when sleep crosses midnight, use a [time event](dynamic/time.md).

## Put the reminder on the right page

Save this as `framework.js`. The `Footer` zone runs at the end of a passage. Restrict it to `Bedroom` so opening the wardrobe or stepping into the hallway hides the reminder.

```javascript
// Supply the default once. Preserve an explicit false when loading a save.
maplebirch.on(':variable', () => {
  V.schoolNote ??= { show: true };
});

// These are widget names. Put their text in widgets.twee.
maplebirch.tool.zone.addTo('Footer', { passage: 'Bedroom', widget: 'schoolNote' });
maplebirch.tool.zone.addTo('Options', 'schoolNoteOptions');
```

Save the following as `widgets.twee`. Both widgets read `$schoolNote.show`. A change in Options takes effect the next time the bedroom renders.

```twine
:: School Note Widgets [widget]
<<widget "schoolNote">>
  <<if $schoolNote.show>>
    <div id="school-note">
      <<if Time.isSchoolDay(Time.tomorrow)>>
        <span class="gold">School tomorrow. Check where you left your uniform before bed.</span>
      <<else>>
        No school tomorrow.
      <</if>>
    </div>
  <</if>>
<</widget>>

<<widget "schoolNoteOptions">>
  <label><<checkbox "$schoolNote.show" false true autocheck>>Show the school reminder in the bedroom</label>
<</widget>>
```

## Load the ZIP

Place `boot.json` and both files at the root of the archive. ModLoader compiles `tweeFileList`. The `additionFile` list includes the script in the ZIP and `params.script` asks the framework to execute it.

```json
{
  "name": "SchoolNote",
  "version": "0.1.0",
  "styleFileList": [],
  "scriptFileList": [],
  "tweeFileList": ["widgets.twee"],
  "imgFileList": [],
  "additionFile": ["framework.js"],
  "dependenceInfo": [{ "modName": "maplebirch", "version": ">=5.7.0" }],
  "addonPlugin": [
    {
      "modName": "maplebirch",
      "addonName": "maplebirchAddon",
      "modVersion": ">=5.7.0",
      "params": { "script": ["framework.js"] }
    }
  ]
}
```

> [!IMPORTANT]
> Load the framework before `SchoolNote`. This example requires framework `5.7.0` or later. Use the same version range in `dependenceInfo` and `modVersion`. Keep the same script out of `scriptFileList` to avoid running it twice.

## Test in a new game

| Action                              | Expected result            | First check                                      |
| ----------------------------------- | -------------------------- | ------------------------------------------------ |
| Enter the bedroom                   | One line below the passage | Is `SugarCube.State.passage` equal to `Bedroom`? |
| Walk out                            | The line disappears        | Check that `passage` uses a passage title        |
| Disable the option and return       | The line stays hidden      | Is `V.schoolNote.show` false?                    |
| Save, refresh and reload            | The option stays off       | Does initialization overwrite the choice?        |
| Turn it back on and sleep overnight | The line uses a new date   | Compare with `Time.isSchoolDay(Time.tomorrow)`   |

## Where to go next

- Place the reminder under the native quest markers with [`CaptionDescription`](tool/zones.md).
- Show a message only on the first return home with an [`append` event](dynamic/state.md).
- Translate the line with [`lanSwitch`](tool/macros.md#lanswitch).
- Include an image, a soundtrack or a second script in [`boot.json`](core/boot.md).
