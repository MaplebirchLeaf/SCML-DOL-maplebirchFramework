# Translations and language switching

[Guide index](../README.md) · [中文](../../CN/tool/language.md)

Read a translation by key with `maplebirch.t(key)`. Use `maplebirch.auto(text)` to match existing text. Keep passage names, character IDs and asset paths unchanged.

[Translation API](#translation-api) · [Importing through boot.json](#importing-through-bootjson) · [Translation files](#translation-files) · [Lookup by key with t](#lookup-by-key-with-t) · [Matching text with auto](#matching-text-with-auto) · [Language switching](#language-switching) · [Defining and checking keys in scripts](#defining-and-checking-keys-in-scripts) · [Translations in Twee](#translations-in-twee)

## Translation API

```javascript
maplebirch.t(key);
maplebirch.auto(text);
maplebirch.Language;
maplebirch.services.translator.set(key, translations);
maplebirch.services.translator.has(key);
```

```mermaid
flowchart LR
  B["boot.json / set()"] --> DB["IndexedDB language store"]
  DB --> T["maplebirch.t(key)"]
  T -->|hit| R["Return localized string"]
  T -->|missing| F["Return '[key]' fallback"]
```

## Importing through boot.json

For the default layout, the framework looks for `translations/CN.json`, `.yml`, and `.yaml`, plus the corresponding `EN` files. When more than one format exists, files merge in **JSON → YML → YAML** order:

```json
"language": [
  "CN",
  "EN"
]
```

For one custom file per language:

```json
"language": {
  "CN": "language/cn.yml",
  "EN": "language/en.yml"
}
```

For multiple files in a language, use an ordered array. If `ui.yml` repeats a key from `common.yml`, its later value wins:

```json
"language": {
  "CN": [
    "i18n/CN/common.yml",
    "i18n/CN/ui.yml"
  ],
  "EN": [
    "i18n/EN/common.yml",
    "i18n/EN/ui.yml"
  ]
}
```

Use one file list per language, ordered from shared text to UI-specific text. The `"CN": { "file": "i18n/cn.yml" }` form is also supported, including an array for `file`.

On the next import:

| Your change                                           | Result                                                                             |
| :---------------------------------------------------- | :--------------------------------------------------------------------------------- |
| Repeat a key in a later file                          | Use the later value                                                                |
| Remove a file from the list, or a key from its file   | Remove old text supplied only by that source                                       |
| Keep a file in the list, but it is missing or invalid | Log the error and retain the previous complete set; do not import a partial result |

> [!TIP]
> Keep one language's files together in a single ordered array (shared text first, UI text later) rather than splitting them across separate `language` entries.

## Translation files

The supported languages are `CN` and `EN`. Paths are relative to the ZIP root. Use keys such as `modName:category.name`.

```json
{
  "myMod:title": "My Mod",
  "myMod:enable": "Enable",
  "myMod:disable": "Disable"
}
```

Keys may contain colons and dots while the file stays flat. For a UI category, write:

```yaml
# The dot is part of the key; do not wrap these in a nested ui object.
myMod:ui.title: 'Library duty'
myMod:ui.ask: 'Ask Sydney about a book'
myMod:ui.leave: 'Leave the library'
```

Read the complete key, such as `maplebirch.t('myMod:ui.title')`. JSON, YML and YAML are supported.

> [!NOTE]
> Translation files must stay flat: dots and colons in keys are literal characters. Nested objects are ignored, and numbers/booleans are converted to strings.

Later files in the same language override duplicate keys. Between mods, later imports take priority, so a `myMod:` prefix helps prevent accidental collisions.

## Lookup by key with t

```javascript
maplebirch.t('myMod:title');
```

Missing keys return `[key]`.

The optional second argument appends a space after English text:

```javascript
maplebirch.t('myMod:prefix', true);
```

A missing key appears in square brackets.

```javascript
maplebirch.t('missing.key'); // [missing.key]
```

## Matching text with auto

```javascript
maplebirch.auto('Robin');
```

`auto()` attempts to match already imported text and returns the current-language version. If no match exists, it returns the original text.

> [!NOTE]
> The same word can mean different things. In Chinese, **Golden** is 金色调 for a skin undertone and 金黄色 for a hair colour. `auto()` cannot infer the intended meaning from the word alone. Use `maplebirch.t('npc.tone.golden')` and `maplebirch.t('colour.golden')` for these labels.

## Language switching

```javascript
maplebirch.Language = 'EN';
```

Listen for language changes:

```javascript
maplebirch.on(':language', () => {
  console.log(maplebirch.Language);
});
```

> [!IMPORTANT]
> Custom DOM nodes written by scripts do not update automatically when the language changes—refresh them in a `:language` listener, or use `lanLink` / `lanButton` macros in SugarCube.

## Defining and checking keys in scripts

Use this for a few runtime-generated labels; file imports are preferable for larger sets:

```javascript
maplebirch.services.translator.set('myMod:button.save', {
  CN: '保存',
  EN: 'Save'
});
if (maplebirch.services.translator.has('myMod:button.save')) {
  console.log(maplebirch.t('myMod:button.save'));
}
```

## Translations in Twee

Use `maplebirch.t()` directly for translation keys. No `language` wrapper is needed:

```twee
<h3><<= maplebirch.t('myMod:title')>></h3>
<<link `maplebirch.t('myMod:enable')`>>
  <<set $myMod.enabled to true>>
<</link>>
```

The example assumes your mod has initialized `$myMod`. `<<= ...>>` and `<<link>>` are native SugarCube syntax: one outputs the translation, the other reads the label when creating the link.

Use `lanLink`, `lanButton` or related macros when existing labels need to refresh after a language change. For short bilingual prose without translation keys, see the [language macro](macros.md#language). Write ordinary single-language prose directly.
