# Maplebirch modding guide

[Project home](../../README.EN.md) · [中文](../CN/README.md)

For **DoL 0.5.14.x** and **Maplebirch 5.7.x**. JavaScript examples use the root object `maplebirch`.

## Find a guide by task

```mermaid
flowchart TD
    Q["What do I want to do?"]
    Q --> T1["Start a mod"]
    T1 --> G1["Quick start / 5.7 API changes"]
    Q --> T2["Understand startup and saves"]
    T2 --> G2["Mod loading and boot.json / Modules, events and lifecycle / Save data and migrations"]
    Q --> T3["Change pages or text"]
    T3 --> G3["Page zones / Translations and language switching"]
    Q --> T4["Trigger content"]
    T4 --> G4["Passage events / Time events"]
    Q --> T5["Create an NPC or appearance"]
    T5 --> G5["NPC overview / NPC portraits and appearance"]
    Q --> T6["Extend game data"]
    T6 --> G6["Data extensions"]
    Q --> T7["Find utilities and services"]
    T7 --> G7["Utility functions / Cloud saves and mod access"]
```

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

| Guide                                             | Use it to                                  |
| ------------------------------------------------- | ------------------------------------------ |
| [Page zones](ui/zones.md)                         | Mount text, widgets and links by position  |
| [Source patches](ui/source-patch.md)              | Match and patch existing passage source    |
| [SugarCube macros and text output](ui/macros.md)  | Built-in and custom macros, text rendering |
| [Translations and language switching](ui/i18n.md) | Import and use translations in JS and Twee |

## Dynamic events

| Guide                                                      | Use it to                                        |
| ---------------------------------------------------------- | ------------------------------------------------ |
| [Passage events](gameplay/events-passage.md)               | Trigger, replace or append passage content       |
| [Time events](gameplay/events-time.md)                     | Elapsed time, thresholds and recurring triggers  |
| [Weather events and rendering](gameplay/events-weather.md) | Weather conditions, custom weather and rendering |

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

| Guide                                                | Use it to                                          |
| ---------------------------------------------------- | -------------------------------------------------- |
| [Player canvas and appearance assets](char/model.md) | Layers, palettes, faces and equipment slots        |
| [Player transformations](char/transformation.md)     | Configure transformations and their visual effects |

## Combat

| Guide                                               | Use it to                            |
| --------------------------------------------------- | ------------------------------------ |
| [Combat actions and companions](gameplay/combat.md) | Combat choices, companions and turns |

## Audio

| Guide                               | Use it to                                 |
| ----------------------------------- | ----------------------------------------- |
| [Audio playback](gameplay/audio.md) | Music, ambience, sound effects and voices |

## Game data

| Guide                                             | Use it to                                               |
| ------------------------------------------------- | ------------------------------------------------------- |
| [Data extensions](data/overview.md)               | Choose static or JS registration and an execution phase |
| [Tips](data/tips.md)                              | Register tips and their display conditions              |
| [Locations, housing and antiques](data/places.md) | Extend locations, place art and collectibles            |
| [Items and consumption](data/items.md)            | Ingredients, recipes, goods, fishing and medicine       |
| [Traits, feats and feat boosts](data/rewards.md)  | Register rewards and bonuses                            |
| [Body writing and designs](data/markings.md)      | Register text, image designs and conditions             |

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

## Example conventions

| Syntax               | Where it belongs                                                            |
| -------------------- | --------------------------------------------------------------------------- |
| JS                   | For example, `framework.js`, loaded by the `script` entry in `boot.json`    |
| Twee                 | List its file in `tweeFileList`; put widgets in a passage tagged `[widget]` |
| `V.myMod` / `$myMod` | JS / Twee save variables; initialise only missing data                      |
| `T.value` / `_value` | JS / Twee temporary variables for the current passage                       |
| `setup`              | Runtime settings; do not store player progress here                         |
