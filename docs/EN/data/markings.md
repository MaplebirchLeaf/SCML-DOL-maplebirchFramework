# Bodywriting

[Guide index](../README.md) · [中文](../../CN/data/markings.md)

`maplebirch.tool.patch.bodywriting` adds text and designs to `setup.bodywriting`. Keep the registration key stable and translate the display name separately.

[Configuration fields](#configuration-fields) · [Text designs](#text-designs) · [Image designs](#image-designs) · [Conditions and custom content](#conditions-and-custom-content) · [boot.json configuration](#bootjson-configuration)

## Quick example

**`framework.js`**

```javascript
maplebirch.tool.patch.bodywriting.add('my_mod_mark', {
  writing: 'My Mark',
  writ_cn: '我的标记',
  type: 'text'
});
```

Use `writing` for the text and `writ_cn` for its Chinese label. Keep `my_mod_mark` the same in both languages.

## Text and image designs

Put static data in `addonPlugin[].params.framework`. See the [JSON and YAML example](overview.md).

### Registration

```javascript
maplebirch.tool.patch.bodywriting.add(key, config);
```

Use `maplebirch.tool.patch.bodywriting.delete(key)` to remove an entry. Registered operations are applied during initialization; call `maplebirch.tool.patch.bodywriting.apply()` to apply them manually.

Removal also clears the index mapping in `setup.bodywriting_namebyindex`.

#### Basic example

```javascript
maplebirch.tool.patch.bodywriting.add('my_mod_mark', {
  writing: 'My Mark',
  writ_cn: '我的标记',
  type: 'text',
  gender: 'n',
  lewd: 0
});
```

`key` is the unique id. Use a mod prefix to avoid collisions.

It is written into the configuration and the `setup.bodywriting_namebyindex` mapping; registering the same key updates the existing entry.

> [!NOTE]
> `writing` and `writ_cn` are vanilla's English and Chinese data fields. They do not need language macros.

### Configuration fields

| Field      | Type                          | Required | Default | Notes / example               |
| ---------- | ----------------------------- | -------- | ------- | ----------------------------- |
| `writing`  | string                        | No       | -       | English display name          |
| `writ_cn`  | string                        | No       | -       | Chinese display name          |
| `type`     | `'text'` / `'object'`         | No       | `text`  | `text` or `object`            |
| `arrow`    | 0 / 1                         | No       | `0`     | Arrow marker, `0` or `1`      |
| `special`  | string                        | No       | `none`  | Special marker                |
| `gender`   | `'n'` / `'f'` / `'m'` / `'h'` | No       | `n`     | Allowed body type             |
| `lewd`     | 0 / 1                         | No       | `0`     | Lewd flag, `0` or `1`         |
| `degree`   | number                        | No       | `0`     | Intensity                     |
| `featSkip` | boolean                       | No       | `true`  | Skip vanilla feat checks      |
| `sprites`  | string[]                      | No       | -       | Sprite names for object marks |
| `index`    | number                        | No       | Auto    | Bodywriting index             |

Gender values:

| Value | Meaning       |
| :---- | :------------ |
| `n`   | Neutral / all |
| `f`   | Female        |
| `m`   | Male          |
| `h`   | Hermaphrodite |

> [!WARNING]
> Without an explicit `index`, a new entry uses the next value after the current maximum, while an existing entry keeps its index. Specifying an `index` already owned by another entry throws an error during `apply()`.

### Text designs

```javascript
maplebirch.tool.patch.bodywriting.add('my_mod_rune_text', {
  writing: 'Rune',
  writ_cn: '符文',
  type: 'text',
  gender: 'n',
  degree: 1
});
```

### Image designs

```javascript
maplebirch.tool.patch.bodywriting.add('my_mod_phoenix', {
  writing: 'Phoenix',
  writ_cn: '凤凰',
  type: 'object',
  gender: 'n',
  sprites: ['phoenix_left', 'phoenix_right'],
  degree: 3
});
```

> [!IMPORTANT]
> `sprites` only references sprite names; your mod must supply the corresponding tattoo image assets.

### Conditions and custom content

```javascript
maplebirch.tool.patch.bodywriting.add('my_mod_magic_mark', {
  writing: 'Magic Mark',
  writ_cn: '魔法标记',
  type: 'text',
  special: 'magic',
  gender: 'n',
  lewd: 0,
  degree: 2
});
```

To enable vanilla feat checks instead of skipping them, set `featSkip` to `false`:

```javascript
maplebirch.tool.patch.bodywriting.add('my_mod_restricted_mark', {
  writing: 'Restricted Mark',
  writ_cn: '受限标记',
  featSkip: false
});
```

### boot.json configuration

Object-map form. _This is the recommended format when registering multiple entries._

```json
{
  "framework": {
    "bodywriting": {
      "my_mod_rune_text": {
        "writing": "Rune",
        "writ_cn": "符文",
        "type": "text",
        "gender": "n",
        "degree": 1
      },
      "my_mod_phoenix": {
        "writing": "Phoenix",
        "writ_cn": "凤凰",
        "type": "object",
        "gender": "n",
        "sprites": ["phoenix_left", "phoenix_right"],
        "degree": 3
      }
    }
  }
}
```

External `.json`, `.yaml`, or `.yml` files are supported:

```json
{
  "framework": {
    "bodywriting": "data/bodywriting.yaml"
  }
}
```

Array form is also supported. Each item must include `key`:

```yaml
- key: my_mod_rune_text
  writing: Rune
  writ_cn: 符文
  type: text
  gender: n
  degree: 1
- key: my_mod_phoenix
  writing: Phoenix
  writ_cn: 凤凰
  type: object
  gender: n
  sprites:
    - phoenix_left
    - phoenix_right
  degree: 3
```

## Configuration and API reference

| Field         | Type                 | Required | Default | Notes / example   |
| ------------- | -------------------- | -------- | ------- | ----------------- |
| `bodywriting` | keyed object / array | No       | —       | `bodywriting.add` |

## Troubleshooting

- Entry missing after translation? Keep its ID stable and localize only display names.
- Image missing? Check `type: object` and the packaged image resources.
- Removal not visible? Check that the apply phase has run.
