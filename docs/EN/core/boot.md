# Mod loading

[Guide index](../README.md) · [中文](../../CN/core/boot.md)

In the [bedroom example](../bedroom.md), the game can compile `widgets.twee` and still show no reminder. Open the ZIP. Does `additionFile` include `framework.js`? Does `params.script` use exactly the same path?

> [!TIP]
> Copy just the fields you use from the combined example. Put functions, conditions and click handlers in your script.

[Purpose](#purpose) · [Basic Structure](#basic-structure) · [params Fields](#params-fields) · [script](#script) · [module](#module) · [language](#language) · [audio](#audio) · [framework](#framework) · [npc](#npc) · [Full Example](#full-example)

> [!IMPORTANT]
> Paths are relative to the mod ZIP root. Verify a minimal `script` entry first; add translations, audio, and NPC resources only as needed.

## Purpose

Use **`boot.json`** when your mod has fixed resources that can be declared at load time: scripts, translation files, audio folders, UI widgets, or basic NPC resources.

Put complex conditions and runtime logic in JavaScript files loaded through **`script`**.

## Basic Structure

```json
"addonPlugin": [
  {
    "modName": "maplebirch",
    "addonName": "maplebirchAddon",
    "modVersion": ">=5.7.0",
    "params": {
      "script": [
        "framework.js"
      ]
    }
  }
]
```

## params Fields

| Field       | Purpose                                                                         |
| :---------- | :------------------------------------------------------------------------------ |
| `script`    | Load normal JavaScript files                                                    |
| `module`    | Load earlier module-extension scripts                                           |
| `language`  | Import translation files                                                        |
| `audio`     | Import audio folders                                                            |
| `framework` | Add UI widgets, traits, tips, bodywriting, foodstuff, antiques, or achievements |
| `npc`       | Register NPC resources                                                          |

```mermaid
flowchart LR
  A["afterInjectEarlyLoad<br/>Run module scripts & preInit"] --> B["registerMod<br/>Queue language / audio / framework / npc"]
  B --> C["afterRegisterMod2Addon<br/>Run script files in order"]
  C --> D["beforePatchModToGame<br/>Flush registered boot handlers"]
```

## script

```json
"script": [
  "framework.js",
  "modules/options.js",
  "modules/events.js",
  "modules/npc.js"
]
```

Use **`script`** for most mod logic: NPC registration, dynamic events, combat actions, character layers, and UI zones.

## module

```json
"module": [
  "modules/register.js"
]
```

Use **`module`** only when you intentionally need earlier module-extension behavior. _Most mods do not need it._

> [!TIP]
> `module` runs during `afterInjectEarlyLoad` (before `preInit`), whereas `script` runs later in `afterRegisterMod2Addon`. Ordinary content mods only need `script`.

## language

```json
"language": [
  "CN",
  "EN"
]
```

Custom files:

```json
"language": {
  "CN": "language/cn.yml",
  "EN": "language/en.yml"
}
```

To split one language across several files, use an ordered array. Later files override duplicate keys:

```json
"language": {
  "CN": [
    "i18n/CN/common.yml",
    "i18n/CN/npc.yml"
  ],
  "EN": [
    "i18n/EN/common.yml",
    "i18n/EN/npc.yml"
  ]
}
```

The object form's `file` field also accepts an array. Files for one language are merged before import; a missing or invalid specified file will not partially replace existing translations. The default `"language": ["CN", "EN"]` merges available JSON, YML, and YAML files in that order. See [Translator](../tool/language.md) for translation keys and runtime usage.

## audio

```json
"audio": [
  "audio"
]
```

Multiple folders:

```json
"audio": [
  "audio/bgm",
  "audio/se"
]
```

## framework

Add a widget to a zone:

```json
"framework": {
  "addto": "Options",
  "widget": "MyModOptions"
}
```

Equivalent JavaScript:

```javascript
maplebirch.tool.addTo('Options', 'MyModOptions');
```

Register framework data:

```json
"framework": [
  {
    "traits": "data/traits.yaml"
  },
  {
    "tips": "data/tips.json"
  },
  {
    "bodywriting": "data/bodywriting.yaml"
  },
  {
    "feats": "data/feats.json"
  },
  {
    "featBoosts": "data/feat-boosts.json"
  },
  {
    "foodstuff": "data/foodstuff.yaml"
  },
  {
    "antiques": "data/antiques.yaml"
  },
  {
    "fish": "data/fish.json",
    "bait": "data/bait.yaml",
    "locations": "data/fishing-locations.yaml"
  }
]
```

A single **`framework`** object may contain multiple data fields. Each field accepts a path or array of paths to **`.json`**, **`.yaml`**, or **`.yml`** files. Files are read in order and use these formats:

| Field                                                                         | Content Format                                                         |
| :---------------------------------------------------------------------------- | :--------------------------------------------------------------------- |
| `traits`                                                                      | Array of trait configurations                                          |
| `tips`                                                                        | Array of tip strings, or an object mapping categories to string arrays |
| `bodywriting`, `feats`, `featBoosts`, `foodstuff`, `antiques`, `fish`, `bait` | Object keyed by unique id, or an array with `key` on each item         |
| `locations`                                                                   | Object mapping fishing spots to fish weights                           |

These formats also work inline. For most keyed fields, later entries replace earlier entries with the same key. `fish`, `bait`, and `locations` target the vanilla 0.5.14.1 fishing system. `feats` preserves existing achievements and adds new entries in declaration order. See [Achievement Definitions](../patch/rewards.md#unlock-a-feat).

`tips.json` may be a string array. This adds every entry to vanilla's always-enabled `general` category:

```json
["The first mod tip.", "Tips may use the same HTML and SugarCube markup as vanilla tips."]
```

To follow vanilla content settings, use an object matching the shape of `setup.tips`:

```json
{
  "general": ["A tip that may always appear."],
  "weather": ["A tip that appears with weather content."],
  "myMod:tips": ["A custom category automatically joins the random pool."]
}
```

Vanilla categories continue to follow vanilla content settings. New categories are always enabled by default and automatically join the pool built by vanilla `generateTipsList`. Scripts may also call `maplebirch.tool.patch.tips.add('myMod:tips', 'A new tip')`. The framework merges tips after vanilla `init_tips` and ignores duplicate text.

Inline `tips` string arrays contain tip text. When every entry ends with `.json`, `.yaml`, or `.yml`, they are read as file paths instead.

> [!NOTE]
> For `traits`, the `has` field accepts a boolean or an expression string evaluated as code—only use trusted expressions. See [Traits](../patch/rewards.md#display-a-trait) for details.

Related docs:

- [Patch Registration](../patch/catalog.md#publish-a-catalog)
- [Traits](../patch/rewards.md#display-a-trait)
- [Tips](../patch/catalog.md#add-one-tip-to-the-pool)
- [Bodywriting](../patch/markings.md)
- [Clothing](../char/model.md#add-clothing-and-equipment-slots)
- [Foodstuff](../patch/items.md#define-ingredients-and-recipes)
- [Fishing Extensions](../patch/items.md#add-a-fish-and-bait)
- [Antiques](../patch/places.md#track-a-collectible)

## npc

```json
"npc": {
  "Types": {},
  "NamedNPC": [[{"nam":"Example"}, {"pregnancy":{"canBePregnant": true, "cycle": {"days":28}}}]],
  "Stats": {},
  "Transformation": {
    "Example": {
      "wolf": {
        "parts": {
          "wolf_ears": {
            "level": 1
          },
          "wolf_tail": {
            "level": 2
          }
        }
      }
    }
  },
  "Sidebar": {
    "image": [],
    "clothes": [],
    "config": []
  }
}
```

| Field             | Purpose                                                                                                                                  |
| :---------------- | :--------------------------------------------------------------------------------------------------------------------------------------- |
| `NamedNPC`        | Register named NPCs                                                                                                                      |
| `Stats`           | Register NPC stats                                                                                                                       |
| `Transformation`  | Register independent transformation configs by NPC name                                                                                  |
| `Types`           | [NPC types](../npc/profile.md#types-and-defaults) keyed by vanilla `type`. Put `pregnancy` in the second argument of a `NamedNPC` entry. |
| `Sidebar.image`   | Import static sidebar images                                                                                                             |
| `Sidebar.clothes` | Import wardrobe config                                                                                                                   |
| `Sidebar.config`  | Import sidebar model layer config                                                                                                        |

Related docs:

- [NPC Registration](../npc/profile.md#create-and-introduce-a-named-npc)
- [NPC Transformation](../npc/sidebar.md#reflect-transformation-progress)

- [NPC Clothes](../npc/clothes.md)
- [NPC Sidebar](../npc/sidebar.md#choose-a-portrait-or-model)

## Full Example

```json
"addonPlugin": [
  {
    "modName": "maplebirch",
    "addonName": "maplebirchAddon",
    "modVersion": ">=5.7.0",
    "params": {
      "language": {
        "CN": "language/cn.yml",
        "EN": "language/en.yml"
      },
      "audio": [
        "audio"
      ],
      "framework": {
        "addto": "Options",
        "widget": "MyModOptions"
      },
      "script": [
        "framework.js",
        "modules/events.js"
      ]
    }
  }
]
```

---

[Guide index](../README.md) · [中文](../../CN/core/boot.md) · [Page integration](../tool/zones.md) · [Events and saves](events.md)
