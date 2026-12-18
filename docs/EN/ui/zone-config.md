# Zone configuration

[Guide index](../README.md) · [中文](../../CN/ui/zone-config.md) · [All zones and positions](zones.md)

[Sidebar buttons](#sidebar-buttons) · [Fields](#fields) · [Passage filters](#passage-filters) · [Link positions](#link-positions) · [Initialization and callbacks](#initialization-and-callbacks) · [Manual refresh](#manual-refresh)

## Sidebar buttons

Put these two files at the root of your ZIP. In the bedroom, click School reminder below Social to check whether there is school tomorrow. Grades and Journal appear together below Stats and Feats.

**`boot.json`**

```json
{
  "name": "SchoolMenuDemo",
  "version": "1.0.0",
  "styleFileList": [],
  "scriptFileList": [],
  "tweeFileList": ["widgets.twee"],
  "imgFileList": [],
  "dependenceInfo": [{ "modName": "maplebirch", "version": ">=5.7.0" }],
  "addonPlugin": [
    {
      "modName": "maplebirch",
      "addonName": "maplebirchAddon",
      "modVersion": ">=5.7.0",
      "params": {
        "framework": [
          { "addto": "MenuBig", "widget": "SchoolMenu" },
          { "addto": "MenuSmall", "widget": "SchoolTools" }
        ]
      }
    }
  ]
}
```

**`widgets.twee`**

```twee
:: School Menu Widgets [widget]
<<widget "SchoolMenu">>
  <<lanButton ['School reminder', '上课提醒']>>
    <<maplebirchReplace 'SchoolNotes'>>
  <</lanButton>>
<</widget>>

<<widget "SchoolNotes">>
  <<if Time.isSchoolDay(Time.tomorrow)>>
    <<lanSwitch 'School tomorrow.' '明天上课。'>>
  <<else>>
    <<lanSwitch 'No school tomorrow.' '明天不用上课。'>>
  <</if>>
<</widget>>

<<widget "SchoolTools">>
  <<lanButton ['Grades', '成绩']>><<overlayReplace 'characteristics'>><</lanButton>>
  <<lanButton ['Journal', '日志']>><<overlayReplace 'journal'>><</lanButton>>
<</widget>>
```

`MenuBig` contains one button. In `MenuSmall`, put both buttons next to each other to use the game's split row. Grades opens Characteristics, which includes school performance. School reminder opens a custom panel with [maplebirchReplace](macros.md#maplebirchreplace).

### Registering through a script

Keep `widgets.twee`. Replace the entire `params` above with `{ "script": ["framework.js"] }`. Add `"additionFile": ["framework.js"]` at the top level and include this file in the ZIP. Choose one registration method to avoid duplicate buttons.

**`framework.js`**

```javascript
maplebirch.tool.addTo('MenuBig', 'SchoolMenu');
maplebirch.tool.addTo('MenuSmall', 'SchoolTools');
```

## Fields

`addonPlugin[].params.framework` takes one object or an array of objects. Each registration pairs `addto` with `widget`. Use `addto` in JSON and `addTo` in JavaScript. This example replaces the entire `params` value and uses `SchoolNotes` from above.

```json
{
  "framework": {
    "addto": "Journal",
    "widget": { "widget": "SchoolNotes", "passage": ["Bedroom", "School Library"] }
  }
}
```

| Level             | Field     | Type                             | Required or default behavior                                                                                |
| ----------------- | --------- | -------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `framework` entry | `addto`   | string                           | Required for placement. Copy a case-sensitive [zone ID](zones.md)                                           |
| `framework` entry | `widget`  | string, object or position tuple | Required for placement. Use `SchoolMenu` without `<< >>`. Position tuples are exclusive to `CustomLinkZone` |
| `widget` object   | `widget`  | string                           | Required. Use the widget name or a unique ID for a callback                                                 |
| `widget` object   | `passage` | string or string[]               | All passages. A list matches any listed title. An empty list allows all                                     |
| `widget` object   | `exclude` | string[]                         | No exclusions. A match skips the entry                                                                      |
| `widget` object   | `match`   | RegExp, JS only                  | No pattern test. A JSON string does not become a regular expression                                         |
| `widget` object   | `type`    | `'function'`, JS only            | Defaults to a regular widget call                                                                           |
| `widget` object   | `func`    | `() => unknown`, JS only         | Supply a synchronous callback with `type: 'function'`. See [callbacks](#initialization-and-callbacks)       |

> [!IMPORTANT]
> The outer `widget` selects the content. The inner `widget` supplies its name. Put filters such as `passage` inside the object. Use a `framework` array for multiple registrations. `widget: ["A", "B"]` cannot register two widgets.

## Passage filters

In `framework.js`, call `maplebirch.tool.addTo(zone, ...widgets)`. Items run in registration order. Filters are checked on every render.

```javascript
// Include the bedroom and school, except the library which has its own hint.
maplebirch.tool.addTo('Footer', {
  widget: 'SchoolNotes',
  match: /^(Bedroom$|School( |$))/,
  exclude: ['School Library']
});
```

`exclude` takes precedence. Both `match` and `passage` must pass if supplied. Use the exact case of DoL passage titles. For a short list of fixed locations, use `passage: ['Bedroom', 'School Library']` alone.

## Link positions

Suppose the passage has three visible link lines. Each line has two equivalent indices. Choose one.

```text
BeforeLinkZone
  0 or -3  → before the first link
  1 or -2  → before the second link
  2 or -1  → before the last link
Any remaining text
AfterLinkZone
```

These examples show different positions. Use the ones you need.

```javascript
const { tool } = maplebirch;
tool.addTo('BeforeLinkZone', { widget: 'SchoolNotes', passage: 'Bedroom' });
tool.addTo('CustomLinkZone', [1, { widget: 'SchoolMenu', passage: 'Bedroom' }]);
tool.addTo('AfterLinkZone', { widget: 'SchoolTools', passage: 'Bedroom' });
```

To insert a button before the last visible bedroom link through `boot.json`, use this entire `params` value.

```json
{
  "framework": {
    "addto": "CustomLinkZone",
    "widget": [-1, { "widget": "SchoolMenu", "passage": "Bedroom" }]
  }
}
```

| One argument to `CustomLinkZone`                                 | Placement                                |
| ---------------------------------------------------------------- | ---------------------------------------- |
| `'SchoolMenu'` or `{ widget: 'SchoolMenu', passage: 'Bedroom' }` | Defaults to `0`                          |
| `[2, 'SchoolMenu']`                                              | Before the third link                    |
| `[-1, { widget: 'SchoolMenu', passage: 'Bedroom' }]`             | Before the last link in the bedroom only |
| `{ widget: [-1, 'SchoolMenu'], passage: 'Bedroom' }`             | Equivalent JS object form                |

- Only visible `.macro-link` elements with a nonzero size in `#passage-content` count. Items at one position retain registration order. New links added by zones do not affect this count.
- Use integers. Out-of-range and fractional positions are skipped. `-1` inserts before the last link. Use `AfterLinkZone` to follow all body text. All three zones require a visible link.
- The framework looks for the start of the target line and keeps a directly preceding icon with its link. Check the layout when several links share a line.
- `CustomLinkZone` ignores a bare function. Put the logic in the widget or supply `type` and `func` in the object inside a position tuple.

## Initialization and callbacks

`tool.onInit('SchoolSetup')` adds an existing widget to `Init`. `tool.onInit(fn)` runs a function once at `:storyinit`. Use either `State` or `:variable` to initialize save data.

```javascript
// Keep the saved value even when the player has unchecked the option.
maplebirch.tool.addTo('State', () => {
  V.schoolNote ??= { show: true };
});

// An unfiltered callback reads the current value when Mod Statistics opens.
maplebirch.tool.addTo('Statistics', () => `School performance ${V.school}`);
```

For a filtered callback, use a unique name prefixed with your mod ID. Reusing a name shares the callback. The function receives no arguments. Strings render as Wiki text. Returning `null` or `undefined` produces no output.

```javascript
maplebirch.tool.addTo('StatusBar', {
  widget: 'SchoolMenuDemo:tomorrow',
  passage: 'Bedroom',
  type: 'function',
  func: () => {
    if (V.schoolNote?.show && Time.isSchoolDay(Time.tomorrow)) return '<<SchoolNotes>>';
  }
});
```

Use the event arguments when you need a named NPC's name and scene index.

```javascript
maplebirch.on(':npcInit', name => console.log('First initialization', name));
maplebirch.on(':npcInject', (name, index) => console.log(name, index, V.NPCList[index]));
```

## Manual refresh

The framework processes links at `:storyready` and `:passagedisplay`. Refresh manually only after replacing the links in the current passage without navigating.

```javascript
// Run once after replacement to remove old zones and detect links again.
const found = maplebirch.tool.link.apply({ debug: true });
console.log(found);
```

`tool.link.apply(options)` returns whether it found visible links. The following overrides apply to this call. Even with a custom container, the operation removes the page's existing link zones.

| Option                      | Default and purpose                                                                                         |
| --------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `containerId`               | `'passage-content'`, element ID without `#`                                                                 |
| `linkSelector`              | `'.macro-link'`, CSS selector within that container                                                         |
| `beforeMacro`, `afterMacro` | Functions returning Wiki markup, each reading its matching zone by default                                  |
| `customMacro`               | Function returning `{ position, macro }[]`, grouped by position from `CustomLinkZone` by default            |
| `zoneStyle`                 | Wrapper styles start with `display: 'none'` and `verticalAlign: 'top'`. Content determines final visibility |
| `onBeforeApply`             | Unset by default. Calls `() => void` before removing previous zones                                         |
| `onAfterApply`              | Unset by default. Calls `(found, config) => void` after the attempt                                         |
| `debug`                     | `false` by default. Enable to log link placement                                                            |

[Inspect registrations and markup](zones.md#troubleshooting) · [Full manifest](../core/boot.md) · [Bilingual buttons and links](macros.md#lanbutton) · [Zone defaults and source patches](source-patch.md#injection-options)
