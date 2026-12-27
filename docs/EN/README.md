# Maplebirch modding guide

[Project home](../../README.EN.md) · [中文](../CN/README.md) · [Contribute to the framework](../../CONTRIBUTING.EN.md)

For **DoL 0.5.14.x** and **Maplebirch 5.7.x**. JavaScript examples use the root object `maplebirch`.

[Quick start](guide/quickstart.md) · [Find a field](core/boot.md#find-a-guide-by-configuration-field) · [Zone directory](ui/zones.md) · [Zone examples](ui/zone-config.md) · [5.7.6 highlights](guide/upgrade-5.7.md#576)

## Choose an entry point

```mermaid
flowchart TD
    A{"What are you adding?"} --> B["UI or story"]
    A --> C["Game data"]
    B --> D["Fixed position → tool.addTo"]
    B --> E["Conditional event → dynamic"]
    C --> F["Characters → npc"]
    C --> G["Items and places → tool.patch"]
```

| Task                                     | Examples in order                                                                                                                                                                                                                            |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Add a bedroom reminder with a toggle     | [Toggle](guide/quickstart.md) → [Zone](ui/zones.md) → [Save data](core/storage.md)                                                                                                                                                           |
| Offer a choice once during a shift       | [Schedule](npc/schedule.md) → [Memory](npc/memory-and-social.md) → [Walkthrough](guide/walkthrough.md)                                                                                                                                       |
| Dress a character                        | [Portrait mode](npc/appearance.md) → [Wardrobe rules](npc/clothes.md)                                                                                                                                                                        |
| Load ingredients or antiques from a file | [File format](data/overview.md) → [Ingredients](data/items.md) / [Antiques](data/places.md)                                                                                                                                                  |
| Add buttons to the sidebar               | [Positions](ui/zones.md#sidebar) → [MenuBig and MenuSmall](ui/zone-config.md#sidebar-buttons)                                                                                                                                                |
| Add portrait or face images              | [Static portraits](npc/appearance.md#static-portraits) · [Faces and demeanours](char/model.md#face-styles-and-demeanours) · [Import in game](npc/appearance.md#import-and-export)                                                            |
| Diagnose a loading error                 | [Read the log](core/resources-and-diagnostics.md#loading-diagnostics) → [Check scripts and macros](core/resources-and-diagnostics.md#check-scripts-and-macros-in-the-game) → [Report an issue](../../CONTRIBUTING.EN.md#reproduce-the-issue) |

## Example conventions

| Syntax               | Where it belongs                                                                                                  |
| -------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `framework.js`       | Include it in `additionFile` and specify its order in `params.script`                                             |
| Twee                 | List its file in `tweeFileList`; put widgets in a passage tagged `[widget]`                                       |
| `V.myMod` / `$myMod` | JS / Twee save variables; initialise only missing data                                                            |
| `T.value` / `_value` | JS / Twee temporary variables for the current passage                                                             |
| `setup`              | Runtime settings; do not store player progress here                                                               |
| `await`              | Use the console or an `async` callback. See [async scripts](core/boot.md#async-scripts) for startup files         |
| `:variable`          | [Initialize save fields on start and load](core/storage.md). Register the callback first and access `V` inside it |

## Guide folders

| Folder      | Topics                                                                                      |
| ----------- | ------------------------------------------------------------------------------------------- |
| `guide/`    | [First mod, worked example and version changes](#getting-started)                           |
| `core/`     | [Manifest, lifecycle, saves and diagnostics](#framework)                                    |
| `ui/`       | [Zones, macros, translation and source patches](#pages-and-text)                            |
| `gameplay/` | [Dynamic events](#dynamic-events) · [Combat](#combat) · [Audio](#audio)                     |
| `npc/`      | [NPC data, behavior and appearance](#npcs)                                                  |
| `char/`     | [Player canvas, clothing and transformations](#character-art)                               |
| `data/`     | [Extending DoL data tables](#game-data)                                                     |
| `utils/`    | [Utilities and numerical tools](#developer-tools) · [Optional services](#optional-services) |

## Getting started

| Guide                                                                            | Use it to                                        |
| -------------------------------------------------------------------------------- | ------------------------------------------------ |
| [Quick start](guide/quickstart.md)                                               | Build and load a small mod                       |
| [Worked example · Schedules, memories and one-time events](guide/walkthrough.md) | Combine schedules, memories and a one-time event |
| [5.7 API changes](guide/upgrade-5.7.md)                                          | Migrate from 5.6.x and look up replacements      |

## Framework

| Guide                                                          | Use it to                                          |
| -------------------------------------------------------------- | -------------------------------------------------- |
| [Mod loading and boot.json](core/boot.md)                      | Manifest, ZIP paths and configuration entry points |
| [Modules, events and lifecycle](core/lifecycle.md)             | Module registration, startup and event order       |
| [Save data and migrations](core/storage.md)                    | Save defaults, loading and migrations              |
| [Resources and diagnostics](core/resources-and-diagnostics.md) | Assets, conflicts and patch reports                |

## Pages and text

| Guide                                             | Use it to                                                             |
| ------------------------------------------------- | --------------------------------------------------------------------- |
| [Zone directory](ui/zones.md)                     | 36 zone IDs, screen positions, conditions and silent zones            |
| [Zone configuration](ui/zone-config.md)           | `MenuBig`, `MenuSmall`, passage filters, link positions and callbacks |
| [Source patches](ui/source-patch.md)              | Match and patch existing passage source                               |
| [SugarCube macros and text output](ui/macros.md)  | Built-in and custom macros, text rendering                            |
| [Translations and language switching](ui/i18n.md) | Import and use translations in JS and Twee                            |

## Dynamic events

| Guide                                                      | Use it to                                        |
| ---------------------------------------------------------- | ------------------------------------------------ |
| [Passage events](gameplay/events-passage.md)               | Trigger, replace or append passage content       |
| [Time events](gameplay/events-time.md)                     | Elapsed time, thresholds and recurring triggers  |
| [Weather events and rendering](gameplay/events-weather.md) | Weather conditions, custom weather and rendering |

## Combat

| Guide                                               | Use it to                            |
| --------------------------------------------------- | ------------------------------------ |
| [Combat actions and companions](gameplay/combat.md) | Combat choices, companions and turns |

## Audio

| Guide                               | Use it to                                 |
| ----------------------------------- | ----------------------------------------- |
| [Audio playback](gameplay/audio.md) | Music, ambience, sound effects and voices |

## NPCs

| Guide                                                   | Use it to                                           |
| ------------------------------------------------------- | --------------------------------------------------- |
| [NPC overview](npc/overview.md)                         | Find and save ordinary NPCs, register types         |
| [Named NPCs](npc/named-npc.md)                          | Register, introduce and configure named NPCs        |
| [NPC schedules](npc/schedule.md)                        | Schedule activity by time and conditions            |
| [NPC memory and social stats](npc/memory-and-social.md) | Track memories, relationships and social stats      |
| [NPC portraits and appearance](npc/appearance.md)       | Choose static, layered or player-model portraits    |
| [NPC outfits and wardrobe](npc/clothes.md)              | Interaction outfits and player-model wardrobe rules |

## Character art

| Guide                                                  | Use it to                                             |
| ------------------------------------------------------ | ----------------------------------------------------- |
| [Player canvas and appearance assets](char/model.md)   | Layers, palettes, face styles and demeanours          |
| [Player clothing and equipment slots](char/clothes.md) | Clothing files, shop sets, wardrobes and the off-hand |
| [Player transformations](char/transformation.md)       | Configure transformations and their visual effects    |

## Game data

| Guide                                             | Use it to                                               |
| ------------------------------------------------- | ------------------------------------------------------- |
| [Data extensions](data/overview.md)               | Choose static or JS registration and an execution phase |
| [Sidebar tips](data/tips.md)                      | Register tips and their display conditions              |
| [Locations, housing and antiques](data/places.md) | Extend locations, place art and collectibles            |
| [Items and consumption](data/items.md)            | Ingredients, recipes, goods, fishing and medicine       |
| [Traits, feats and feat boosts](data/rewards.md)  | Register rewards and bonuses                            |
| [Bodywriting](data/markings.md)                   | Register text, image designs and conditions             |

## Developer tools

| Guide                                       | Use it to                                       |
| ------------------------------------------- | ----------------------------------------------- |
| [Utility functions](utils/values.md)        | Work with values, collections and encodings     |
| [Random numbers and seeds](utils/random.md) | Draw values, rewind and restore generator state |
| [Numerical tools](utils/numpy.md)           | Arrays, statistics, matrices and distributions  |

## Optional services

| Guide                                           | Use it to                                             |
| ----------------------------------------------- | ----------------------------------------------------- |
| [Cloud saves and mod access](utils/services.md) | Deploy cloud saves and configure encrypted mod access |
