# Quick start

[Guide index](../README.md) · [中文](../../CN/guide/quickstart.md)

Create an installable mod with three files. The example displays a school reminder at the end of `Bedroom`, adds a toggle to Options and saves the player's choice.

## Create three files

Place these files at the root of `SchoolNote.mod.zip`.

```text
SchoolNote.mod.zip
├── boot.json
├── framework.js
└── widgets.twee
```

**`boot.json`**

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

**`framework.js`**

```javascript
// Supply the default once. Preserve an explicit false when loading a save.
maplebirch.on(':variable', () => {
  V.schoolNote ??= { show: true };
});

// These are widget names. Put their text in widgets.twee.
maplebirch.tool.addTo('Footer', { passage: 'Bedroom', widget: 'schoolNote' });
maplebirch.tool.addTo('Options', 'schoolNoteOptions');
```

**`widgets.twee`**

```twee
:: School Note Widgets [widget]
<<widget "schoolNote">>
  <<if $schoolNote.show>>
    <div id="school-note">
      <<if Time.isSchoolDay(Time.tomorrow)>>
        <span class="gold">School tomorrow.</span>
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

## Packaging and loading

Zip the three files, then install and enable the ZIP in ModLoader. List Twee files in `tweeFileList`, include the script in `additionFile` and load it through `params.script`.

> [!IMPORTANT]
> Load the framework before `SchoolNote`. This example requires framework `5.7.0` or later. Use the same version range in `dependenceInfo` and `modVersion`. Keep the same script out of `scriptFileList` to avoid running it twice.

## Verify the reminder and saved option

Use the first version of `framework.js` for these checks. Scroll to the bottom of **Options → Mod Settings** to find the checkbox.

| Action                              | Expected result            | First check                                      |
| ----------------------------------- | -------------------------- | ------------------------------------------------ |
| Enter the bedroom                   | One line below the passage | Is `SugarCube.State.passage` equal to `Bedroom`? |
| Walk out                            | The line disappears        | Check that `passage` uses a passage title        |
| Disable the option and return       | The line stays hidden      | Is `V.schoolNote.show` false?                    |
| Save, refresh and reload            | The option stays off       | Does initialization overwrite the choice?        |
| Turn it back on and sleep overnight | The line uses a new date   | Compare with `Time.isSchoolDay(Time.tomorrow)`   |

To verify the passage and calendar, run this in the console while in the bedroom.

```javascript
// The internal passage title is Bedroom even in a translated game.
console.log(SugarCube.State.passage);
// DoL handles the school calendar, including weekends and holidays.
console.log(Time.tomorrow, Time.isSchoolDay(Time.tomorrow));
// Compare with today's answer.
console.log(Time.schoolDay);
```

```mermaid
flowchart TD
    A["boot.json"] --> B["params.script → framework.js"]
    A --> C["tweeFileList → widgets.twee"]
    B --> D["Options → schoolNoteOptions"]
    C --> D
    D -->|"Checked saves true"| E["$schoolNote.show"]
    E -->|"Read on entering Bedroom"| F["Footer → schoolNote"]
```

## Troubleshoot loading

| Symptom                                        | Check first                                                                                                      |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| ModLoader cannot find the mod                  | Open the ZIP. `boot.json` should be at the root. Check the framework version and load order                      |
| The toggle appears but the reminder is missing | Check that `V.schoolNote.show` is `true`, then leave and re-enter the bedroom. `Footer` renders on passage entry |
| Unknown widget `schoolNote`                    | Check `tweeFileList`, the spelling of `widgets.twee` and the `[widget]` tag on the passage                       |

## Change the reminder

Optional. Replace all of `framework.js` with this version and keep the other two files unchanged.

```javascript
// Default to off on first use. Keep the saved choice.
maplebirch.on(':variable', () => {
  V.schoolNote ??= { show: false };
});

// Show the same widget at the top of the bedroom and school library.
maplebirch.tool.addTo('Header', {
  passage: ['Bedroom', 'School Library'],
  widget: 'schoolNote'
});
maplebirch.tool.addTo('Options', 'schoolNoteOptions');
```

## Next steps

The [worked example](walkthrough.md) adds a schedule condition, NPC memory and one-time reminder to the same mod.

[Page zones](../ui/zones.md) · [Time events](../gameplay/events-time.md) · [Bilingual text](../ui/macros.md) · [Mod loading](../core/boot.md)
