# SugarCube macros and text output

[Guide index](../README.md) · [中文](../../CN/ui/macros.md)

Use built-in macros for UI text and register your own only when needed. For placing UI in passages, see [zones](zones.md).

[Built-in macros](#built-in-macros) · [maplebirchReplace](#maplebirchreplace) · [Custom macros](#custom-macros) · [Wrapping existing macros](#wrapping-existing-macros) · [Building and rendering text](#building-and-rendering-text)

## Quick example

`twee/my-room.twee`

```twee
:: My Room
<<lanButton ['Return', '返回']>>
  <<goto "Start">>
<</lanButton>>
```

## Macros and text output

### Built-in macros

Write single-language prose directly. SugarCube's own `<<button>>` and `<<link>>` are also available.

Use the multilingual macros below when content or labels need to switch languages.

| Macro                      | Purpose                                |
| :------------------------- | :------------------------------------- |
| `<<language>>`             | Display content by language            |
| `<<lanSwitch>>`            | Output language-specific text          |
| `<<lanButton>>`            | Multilingual button                    |
| `<<lanLink>>`              | Multilingual link                      |
| `<<lanListbox>>`           | Multilingual listbox                   |
| `<<radiobuttonsfrom>>`     | Generate radio buttons from data       |
| `<<maplebirchTextOutput>>` | Output registered text builder content |
| `<<maplebirchReplace>>`    | Show a widget in the game overlay      |

#### language

Select content using `maplebirch.Language`. Put the language code on an `option` child tag, rather than on `language`.

Child tags do not need a closing tag. If no option matches, nothing is output.

```twee
<<language>>
  <<option "CN">>中文内容
  <<option "EN">>English content
<</language>>
```

You can continue writing SugarCube code inside each block:

```twee
<<language>>
  <<option "CN">>
    <<link "继续">><<goto "Next">><</link>>
  <<option "EN">>
    <<link "Continue">><<goto "Next">><</link>>
<</language>>
```

> [!WARNING]
> Switching languages parses the selected block again. Keep the body for display; put assignments, resource costs and other state changes inside click handlers or the actual resolution logic.

#### lanSwitch

Output text for the current language.

```twee
<<lanSwitch "Hello" "你好">>
```

If your translation table already defines `myMod.shop.open`, pass that dotted key on its own. The label updates when the language changes.

```twee
<<lanSwitch "myMod.shop.open">>
```

Store object data in a variable before passing it to the macro:

```twee
<<set _greeting to { EN: "Hello", CN: "你好" }>>
<<lanSwitch _greeting>>
```

It can also be called inside expressions:

```twee
<<= lanSwitch("Save", "保存")>>
```

#### lanButton

Create a button whose label updates when the language changes. Its body runs on click.

Use `goto` in the body when navigation is needed.

##### Bilingual labels

The first entry is English and the second is Chinese. Write the array directly, without backticks.

Both entries must be strings containing complete labels, rather than translation segments. An empty entry falls back to the other language.

```twee
<<lanButton ['Open guide', '打开指南'] 'class:teal'>>
  <<set $guideOpen to true>>
<</lanButton>>
```

These labels stay in Twee. They require no translation-key registration and are not added to the translation table.

##### Keys and variables

Shared text may still use translation keys. A variable may contain either a key or a bilingual array:

```twee
<<lanButton "myMod:start">>
  <<goto "StartPassage">>
<</lanButton>>

<<set _label to ['Close guide', '关闭指南']>>
<<lanButton _label>>
  <<set $guideOpen to false>>
<</lanButton>>
```

##### Style parameters

These arguments also apply to `lanLink`. They are separate from the label and target passage:

| Argument                                      | Meaning                                                        |
| :-------------------------------------------- | :------------------------------------------------------------- |
| `title`, `upper`, `lower`, `capitalize`, etc. | Convert text formatting                                        |
| `class:teal`                                  | Add CSS classes, separated by spaces                           |
| `style:font-weight:bold`                      | Add inline styling                                             |
| `icon:mirror.png`                             | Add an icon before the label                                   |
| `icon-only`                                   | Show only the icon, retaining the text as its accessible label |

```twee
<<lanButton ['Open guide', '打开指南'] 'title' 'class:teal'>>
  <<set $guideOpen to true>>
<</lanButton>>
```

#### lanLink

Create a link whose label updates when the language changes. The next string that is not a style argument specifies the target passage.

The body runs on click, followed by navigation.

##### Passage navigation

```twee
<<lanLink ['Go to town (0:02)', '前往城镇 (0:02)'] 'Town'>>
  <<pass 2>>
<</lanLink>>
```

The time in the label is display text. Advancing time still requires `pass` in the body.

Array labels, translation keys, variables, and styling follow the same rules as `lanButton`.

##### Click actions

Without a target passage, the link runs its body without automatic navigation. Apply a colour class to the link when only the action needs emphasis:

```twee
<<lanSwitch 'Reload required.' '需要重载。'>>
<<lanLink ['Reload now', '立即重载'] 'class:teal'>>
  <<run window.location.reload()>>
<</lanLink>>
```

##### Link syntax

Translation keys, variables, backtick expressions, and SugarCube link markup remain supported:

```twee
<<lanLink "myMod:goTown" "Town">><</lanLink>>
<<lanLink [[myMod:goTown|Town]]>><</lanLink>>

<<set _label to ['Go to town', '前往城镇']>>
<<lanLink _label 'Town'>><</lanLink>>
<<lanLink `['Go to town', '前往城镇']` 'Town'>><</lanLink>>
```

> [!NOTE]
> Only `lanLink` and `lanButton` handle leading bilingual arrays themselves. All other arguments use the native parser, and global SugarCube syntax is unchanged. Variables and expressions are evaluated when the control is created; redraw the control to pick up later variable changes. Language changes refresh the labels on existing controls.

##### Display macros in labels

Labels in `lanLink` and `lanButton` can contain display macros such as `<<him>>`, `<<nnpc_him "Robin">>` and `<<print _name>>` directly, without an intermediate text variable:

```twee
<<lanLink ['Ask <<him>> to stay', '请<<him>>留下'] 'My Mod Stay'>><</lanLink>>
```

> [!IMPORTANT]
> The native parser resolves label macros to text when the control is created, so bilingual arrays and loaded dictionary translations retain the pronouns and variable values from that moment; changing language does not rerun those display macros. Use labels for display only, put assignments and time changes in the click body, and keep `capture` where a loop or widget's click body depends on local variables.

Case conversion runs afterwards. Icons and styles still use their own arguments, and plain labels keep their previous display behaviour.

#### lanListbox

Create a multilingual listbox. The first argument is a quoted variable name.

Option values are separate from display labels.

```twee
<<lanListbox "$myMod.mode" autoselect>>
  <<option "myMod:mode.easy" "easy">>
  <<option "myMod:mode.normal" "normal">>
  <<option "myMod:mode.hard" "hard">>
<</lanListbox>>
```

##### Static bilingual options

`option` uses native argument parsing, so arrays require backticks or a variable. Do not copy the bare-array syntax from `lanLink`:

```twee
<<lanListbox "$myMod.mode" autoselect>>
  <<option `['Easy', '简单']` 'easy'>>
  <<option `['Hard', '困难']` 'hard'>>
<</lanListbox>>
```

When the value is omitted, the English label supplies a stable value independent of the current language. Prefer explicit values when you need stable data identifiers.

##### Options from data

`optionsfrom` accepts arrays, objects, Maps, and Sets. Each array or Set entry supplies both its label and value.

Objects and Maps use each key as the label and its corresponding value as the option value:

```twee
<<set _options to new Map([
  ['myMod:mode.easy', 'easy'],
  ['myMod:mode.hard', 'hard']
])>>
<<lanListbox "$myMod.mode" autoselect>>
  <<optionsfrom _options>>
<</lanListbox>>
```

#### radiobuttonsfrom

Generate radio buttons from a string or array.

```twee
<<radiobuttonsfrom "$myMod.mode" "easy|normal|hard">>
<</radiobuttonsfrom>>
```

Put the translation key in brackets. The player sees “Front” and “Back”.

Switching languages leaves the saved value (`front` or `back`) unchanged.

```twee
<<radiobuttonsfrom "$myMod.layer" "front[npc.layer.front]|back[npc.layer.back]">>
<</radiobuttonsfrom>>
```

For an array, put the saved value first and the label second. You can use your own translation keys for the labels.

```twee
<<set _options = [["easy", "myMod.mode.easy"], ["normal", "myMod.mode.normal"]]>>
<<radiobuttonsfrom "$myMod.mode" _options>>
<</radiobuttonsfrom>>
```

The third argument specifies a custom separator:

```twee
<<radiobuttonsfrom "$myMod.mode" "easy|normal|hard" " / ">>
<</radiobuttonsfrom>>
```

#### maplebirchTextOutput

Output content registered by the text tool.

```twee
<<maplebirchTextOutput "myTextKey">>
```

See [Text and HTML tools](#building-and-rendering-text) for details.

### Stat change indicators

Run this after the passage appears. Both methods return a `DocumentFragment` to insert into the page. Apply the actual stat change separately in your story.

```javascript
const macro = maplebirch.tool.macro;
const hint = macro.statChange('Trust', 2, 'green', () => V.myMod?.showHints !== false);
document.getElementById('passage-content').append(hint, macro.grace(1, 'monk'));
```

| Method                                          | Display rules                                                                                                                                                                     |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `statChange(label, amount, colour, condition?)` | Supply the display text and a colour class. Each whole point adds a plus or minus sign. The optional condition defaults to true                                                   |
| `grace(amount, expectedRank?)`                  | Shows `Grace` in green for gains and red for losses. Requires a recognised temple rank. Pass `monk`, `priest` or `bishop` to hide the indicator once the player reaches that rank |

Hidden stats, a failed condition, invalid amounts and values that truncate to zero all produce an empty fragment.

### maplebirchReplace

Vanilla `<<overlayReplace>>` opens or closes the panel. The supplied macro replaces `#customOverlayContent`.

Reopening the same key closes it. Use a mod-specific macro name to avoid a collision with a native panel.

```twee
/* Use the original size and a custom header. */
<<maplebirchReplace 'my-mod-hint' 'title'>>

/* A small panel with no title. Let the content determine its height. */
<<maplebirchReplace 'my-mod-hint' `{width: '22rem'}`>>
```

```javascript
// Open from a click handler. Oversized panels fit the viewport and long content scrolls.
maplebirch.tool.overlay.replace('my-mod-hint', {
  title: true,
  width: '32rem',
  height: '24rem'
});

// Pass an existing element directly. The key identifies the overlay for toggling.
const hint = document.createElement('p');
hint.textContent = 'Come back tomorrow.';
maplebirch.tool.overlay.replace('my-mod-note', { content: hint, width: '18rem' });
```

`width` and `height` accept CSS lengths. Omit both to retain the original dimensions.

Both `title: true` and `'title'` look for `titleMyModHint` first, then `title-my-mod-hint`. Custom headers provide their own close controls.

With no title, the native bar remains in place. The `<<closeButton>>` and `<<closeButtonMobile>>` macros provide the appropriate close control.

### Custom macros

Use `maplebirch.tool.defineS()` to define a SugarCube macro that returns text or a DOM node.

```javascript
maplebirch.tool.defineS('myModHello', name => {
  // In <<myModHello "Robin">>, the first argument becomes name.
  // defineS renders the returned string as Twee at the call site.
  return `Hello, ${name}`;
});
```

Use it in a passage:

```twee
<<myModHello "Robin">>
```

Use `maplebirch.tool.define()` when the handler needs direct access to the SugarCube macro context:

```javascript
// Use a regular function so SugarCube can bind this to the current macro call.
maplebirch.tool.define('myModRaw', function () {
  // Write to this call’s output. The wiki method also parses Twee markup.
  $(this.output).wiki('Custom output');
});
```

> [!WARNING]
> New macros install at `:sugarcube` by default. Vanilla Twee widgets are still pending then. Choose `:storyinit` or a later event to replace one safely.

#### Installation timing

The final argument of `define()`, `defineS()`, `wrap()`, `before()` and `after()` accepts any [framework event](../core/lifecycle.md#subscriptions) or custom event name.

| Event         | When the macro installs                                                                                      |
| ------------- | ------------------------------------------------------------------------------------------------------------ |
| `:sugarcube`  | After game scripts run. Use this for new macros and JS macros. Default for `define` and `defineS`.           |
| `:storyinit`  | After vanilla widgets register, before save restoration and the first passage. Use this for startup widgets. |
| `:storyready` | After the first passage displays. Default for `wrap`, `before` and `after`.                                  |
| `:variable`   | The next time vanilla finishes initializing variables. Subsequent loads do not add more wrappers.            |

Installation follows `once()`. Replayed events install immediately.

Other events wait for the next trigger. An event that fires before SugarCube waits for the macro system.

The short names `'sugarcube'`, `'storyinit'` and `'storyready'` still work.

```javascript
// Define myModHello with defineS first. It still runs unchanged until the event fires.
maplebirch.tool.macro.before(
  'myModHello',
  function () {
    // Read the current save each time the installed wrapper runs.
    if (!this.args.length) this.args.push(V.myMod?.name ?? 'Sydney');
  },
  'myMod:ready'
);

// Prepare defaults when the save is accessible. Later loads will not stack the wrapper.
maplebirch.on(':variable', () => {
  V.myMod ??= {};
  V.myMod.name ??= 'Sydney';
  void maplebirch.trigger('myMod:ready');
});
```

### Wrapping existing macros

`maplebirch.tool.wrap(name, wrapper, phase)` is also available as `maplebirch.tool.macro.wrap(...)`. Within a pending event, definitions install first, followed by wrappers in registration order.

`wrapper` preserves the original macro context and definition properties. Call `next()` to run the previous handler.

Access arguments and output through `this.args`, `this.payload` and `this.output`.

Pass an object with `when` and `fallback` to add fallback content to a `switch` or `if` in the original macro. `when` receives the control macro's context.

When the fallback clause runs, `fallback` returns Twee in the original macro's context and can reference its `_args`. If the macro already has a `<<default>>` or `<<else>>`, set `default` to the existing clause body to match.

Multiple wrappers can target the same fallback clause. The framework starts with the outermost wrapper and uses the first string returned.

Returning `undefined` passes to the next wrapper. Returning an empty string ends the lookup.

A nested widget uses its own fallback rules.

#### Before and after hooks

Put these examples in your mod’s `framework.js` or a module’s `preInit()`. **The third argument sets the installation phase.

The callback runs each time the game calls the macro.** For synchronous macros, `before` and `after` call the original handler and preserve its return value.

##### New game defaults

```javascript
// Start calls <<gameStartOnly>>. Use after so vanilla has finished creating $options.
maplebirch.tool.macro.after(
  'gameStartOnly',
  function () {
    // V.options in JS is $options in Twee. Replace myMod with your mod’s name.
    V.options.myMod ??= {};

    // Default to on only when missing or null. Keep an explicit false.
    V.options.myMod.showGreetings ??= true;
  },
  // Install at the end of StoryInit. The default storyready phase would miss the first call.
  'storyinit'
);
```

Check `V.options.myMod.showGreetings` in the console on the start screen. It should initially be `true`.

Restoring a save can skip `Start`. See [`:variable` and `:onLoad`](../core/storage.md) for adding missing fields to existing saves.

##### Argument defaults

```javascript
// Define myModHello above before installing this hook.
maplebirch.tool.macro.before(
  'myModHello',
  function () {
    // <<myModHello>> uses the default. <<myModHello "Alex">> keeps Alex.
    if (this.args.length === 0) this.args.push('Robin');
  },
  // The framework installs new macros defined with defineS before wrappers in this phase.
  'sugarcube'
);
```

##### Conditional execution

```javascript
maplebirch.tool.macro.wrap(
  'myModHello',
  function (next) {
    // Skip only when explicitly disabled. Older saves with no setting still show the greeting.
    if (V.options.myMod?.showGreetings === false) return;

    // Forward the result. Calling next twice would print two greetings.
    return next();
  },
  'storyinit'
);
```

The last wrapper installed runs first. Disabling greetings in this example skips both the inner `before` callback and the original macro.

The framework logs a warning if the target macro is missing at installation.

#### Macro usage notes

- Multilingual macros refresh their own labels where possible after a language change.
- Prefix translation keys with your mod name.
- `lanButton` and `lanLink` bodies can run arbitrary SugarCube actions.
- Put complex text generation logic into the [Text and HTML tools](#building-and-rendering-text).

## Configuration and API reference

| Field                          | Type  | Required | Default | Notes                       |
| ------------------------------ | ----- | -------- | ------- | --------------------------- |
| `<<language>>`                 | macro | No       | —       | Show language-specific text |
| `<<lanButton>>`, `<<lanLink>>` | macro | No       | —       | Localized control           |
| `<<maplebirchTextOutput>>`     | macro | No       | —       | Render registered text      |

### Building and rendering text

Use `maplebirch.tool.text` to register content, build fragments and edit existing nodes. Pass the page root supplied by an event when editing displayed content.

Replacement methods default to the current page's `#passage-content` only when no root is supplied.

#### Text API

Call static methods on `maplebirch.tool.text`. Create a separate `Store` for each collection of hints.

It keeps the first occurrence of each value in insertion order. Read `play` to join them.

Recreate the collection on reload.

```javascript
const hints = new maplebirch.tool.text.Store();
hints.push('Take an umbrella. ', 'The library closes soon.', 'Take an umbrella. ');
console.log(hints.play); // Take an umbrella. The library closes soon.
```

#### Text example

```typescript
const text = maplebirch.tool.text;
text.add(
  'myMod:relationship',
  tools => {
    tools.text('Relationship details', 'gold');
  },
  'myMod:label'
);

maplebirch.tool.inject({
  widgetPassage: {
    'Widgets Named Npcs': [
      {
        src: '<<relationshiptext>>',
        applyafter: '<<maplebirchTextOutput "myMod:relationship">>',
        expected: 1
      }
    ]
  }
});
```

> [!IMPORTANT]
> Set `expected` to the match count in the target version; a mismatch leaves the passage unchanged and appears in the [patch report](../core/resources-and-diagnostics.md#patch-reports). A real Mod should narrow the target by passage, NPC or display conditions.

#### Registration and rendering

| Method                             | Behavior                                                                                                       |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `add(key, handler, id?)`           | Returns a handler ID; an existing ID under the same key is replaced. Invalid arguments return `false`          |
| `delete(key, idOrHandler?)`        | Removes a handler, or the entire key when the second argument is omitted; returns whether anything was removed |
| `clear()`                          | Removes all text handlers                                                                                      |
| `renderFragment(keys, context?)`   | Returns a new fragment                                                                                         |
| `renderInto(root, keys, context?)` | Appends content to an `Element` or `DocumentFragment`                                                          |
| `render(macro, keys)`              | Renders into a SugarCube macro's output with its context                                                       |

Register separate keys to maintain a heading and its details independently, then render them in the desired order. This standalone example appends information only to the school library:

```typescript
const text = maplebirch.tool.text;

text.add('myMod:header', tools => {
  tools.line(maplebirch.auto('Sydney'), 'gold');
});

text.add('myMod:details', tools => {
  // Custom context values are unknown; check the type before using one.
  const love = tools.context.love;
  if (typeof love !== 'number' || !Number.isFinite(love)) return;
  tools.line(`Current love: ${love}`);
});

maplebirch.on(':passagedisplay', (passage, root) => {
  if (passage.title !== 'School Library') return;

  text.renderInto(root, ['myMod:header', 'myMod:details'], {
    love: C.npc.Sydney?.love ?? 0 // Read current data; do not grant points while drawing.
  });
});
```

Keys render in array order, putting the heading before the details. If one handler throws, it is logged and the others continue.

Handlers can also inspect:

| Field                                | Use                                                                |
| :----------------------------------- | :----------------------------------------------------------------- |
| `args`                               | Readonly array of `unknown` arguments; narrow each item before use |
| `name`, `widgetName`, `passageTitle` | Optional names; account for missing values                         |
| `macro`                              | Complete SugarCube MacroContext when rendering through a macro     |
| Custom fields, such as `love` above  | Supplied for this render; narrow before use                        |

The macro accepts strings, string arrays and comma-separated keys:

```twee
<<maplebirchTextOutput "myMod:header,myMod:details">>
```

`makeTextOutput({ CSV: false })` creates a macro handler without comma splitting. Invalid arguments produce a macro error.

#### Builder

`tools.fragment` is the current output target and `tools.context` holds the current context. Builder methods return the builder for chaining.

| Method                       | Behavior                                                        |
| ---------------------------- | --------------------------------------------------------------- |
| `text(content, className?)`  | Creates a span with translated text and one trailing space      |
| `line(content?, className?)` | Adds a line break and optional text                             |
| `wikify(content)`            | Executes Wiki syntax in the current target                      |
| `raw(content)`               | Adds a Node or literal text without translation or HTML parsing |
| `box(content, className?)`   | Creates a div, translating strings or inserting a Node          |

> [!NOTE]
> `text`, `line` and `wikify` accept strings, numbers and booleans; nullish values (`null` / `undefined`) produce no text. Use `tools.raw(tools.auto(value))` when translated raw text is intended. `Node` instances are moved into the target; clone them yourself when reusing them.

#### Updating existing content

```typescript
maplebirch.on(':passagedisplay', (_passage, root) => {
  const link = root.querySelector('a[data-passage="Town"]');
  if (link) maplebirch.tool.text.renameLink(link, 'Visit town');
});
```

| Method                                   | Behavior                                                                                                                         |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `replaceText(oldText, newText, root?)`   | Replaces matches within individual text nodes and returns the count; skips script/style/textarea and does not match across nodes |
| `renameLink(target, label, root?)`       | Changes the label while retaining the link element, attributes, destination and its listeners; returns whether a link was found  |
| `replaceLink(target, wikiSource, root?)` | Replaces the entire link with newly wikified content, discarding its listeners; returns whether replacement succeeded            |

> [!TIP]
> Prefer passing an already selected element as `target`; selecting by element or `data-passage` avoids depending on the display language. A string selects the first `.macro-link` or `.link-internal` whose displayed text contains that string within `root`, and text arguments retain `lanSwitch` translation.

> [!WARNING]
> `renameLink` replaces label contents, so existing child nodes are removed. `replaceLink` parses before replacing; exceptions or generated `.error` elements leave the original link in place, but Wiki side effects during parsing are not rolled back.

[Translation](i18n.md) · [Page integration](zones.md)

## Troubleshooting

- Use an existing macro for simple localized controls.
- A text Builder parses text; it does not intercept passage rendering.
- After wrapping a macro, verify its original child syntax and return behavior.
