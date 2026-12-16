# Maplebirch modding guide

[Project home](../../README.EN.md) · [中文](../CN/README.md) · [5.7 API changes](changes-5.7.md)

These guides cover **DoL 0.5.14.x** and **Maplebirch 5.7.0**. The first two lessons build one playable mod. If you already have a project, use the topic index below.

## Start in the game

1. **[Show a school reminder in the orphanage bedroom](bedroom.md)**　Install a three-file mod. Ask DoL whether there is school tomorrow, add an Options switch and verify that a saved choice survives loading.
2. **[Ask Sydney for a book in the school library](library.md)**　Extend that mod with a conversation that follows Sydney’s schedule. Sydney remembers the conversation while the bedroom shows a reminder once. Test saves after clicking, leaving the library and returning home.

> [!TIP]
> To add content to a page, start with the [zone list](tool/zones.md#common-zones). To run a scene when conditions are right, check [scene events](dynamic/state.md). To run code around a game macro, see [before and after hooks](tool/macros.md#running-code-before-and-after-a-macro).

## Contents

- [Reading the examples](#reading-the-examples)
- [Framework](#framework)
- [Pages and text](#pages-and-text)
- [Dynamic events](#dynamic-events)
- [NPCs](#npcs)
- [Character art](#character-art)
- [Combat](#combat)
- [Audio](#audio)
- [Game data](#game-data)
- [Developer tools](#developer-tools)
- [Integration and diagnostics](#integration-and-diagnostics)
- [Optional services](#optional-services)

## Reading the examples

| What you see                               | Where it comes from                  | Where it belongs                                                                                             |
| :----------------------------------------- | :----------------------------------- | :----------------------------------------------------------------------------------------------------------- |
| `maplebirch.*`                             | Framework API                        | Usually a JavaScript file listed in `params.script`. Compile TypeScript first                                |
| `<<widget>>`, `<<link>>`, `<<set>>`        | SugarCube macros                     | A Twee file listed in `tweeFileList`. Define reusable widgets in a passage tagged `[widget]`                 |
| `Time`, `C.npc`, `<<person>>`              | DoL                                  | Read them once the game has prepared the relevant data. Presence and an introduction are separate conditions |
| `V.schoolNote` and `$schoolNote`           | The same saved variable              | Use `V` in JavaScript and `$` in Twee. Initialize only missing fields                                        |
| `T.sydney_location` and `_sydney_location` | Temporary passage data               | Read it after the game calculates the schedule. Store progress that must survive a passage change in `V`     |
| `setup`                                    | Runtime configuration and functions  | Scripts recreate these on reload. Keep player choices in story variables                                     |
| `myMod`, `SchoolNote`, `LibraryClerk`      | Identifiers supplied by the examples | Choose names for your own mod and use them consistently in scripts, Twee and configuration                   |

> [!NOTE]
> Even in a translated game, `School Library` is the passage title, `school` is the player’s area and `library` is a location in Sydney’s schedule. [Inspect all three in the game](npc/schedule.md).

## Framework

| Topic                                                | What you will find                                                                          |
| :--------------------------------------------------- | :------------------------------------------------------------------------------------------ |
| [Mod loading](core/boot.md)                          | Check dependencies, file lists and execution order in `boot.json`.                          |
| [Script entry points](core/boot.md#script)           | When should `params.script` and `params.module` run? How do you avoid running a file twice? |
| [Modules and lifecycle](core/modules.md)             | Define a module, declare dependencies and choose a lifecycle hook.                          |
| [Option defaults](core/modules.md#default-options)   | Use `var.options.define` to fill missing keys while preserving a saved `false`.             |
| [Event listeners](core/events.md)                    | Choose `on`, `once`, `off`, `after` or `trigger` and check callback arguments.              |
| [Event list](core/events.md#common-events)           | Look up event names and timing from mod loading to passage end.                             |
| [New games and saves](core/events.md#save-and-load)  | Check which data is available in `:variable`, `:onSave` and `:onLoad`.                      |
| [Player variables](core/events.md#extending-vplayer) | Add fields to `V.player` and keep existing progress when loading.                           |

## Pages and text

| Topic                                                                          | What you will find                                                                  |
| :----------------------------------------------------------------------------- | :---------------------------------------------------------------------------------- |
| [Zones and widgets](tool/zones.md)                                             | Add content to a passage, the Options screen or the sidebar.                        |
| [Zone names](tool/zones.md#common-zones)                                       | Find the placement of `Options`, `Footer`, `CaptionDescription` and other zones.    |
| [Passage links](tool/zones.md#link-zones)                                      | Insert a choice by link position and restrict it to selected passages.              |
| [SugarCube macros](tool/macros.md)                                             | Look up arguments for `lanButton`, `lanLink`, `lanListbox` and other controls.      |
| [Native overlays](tool/macros.md#maplebirchreplace)                            | Use `maplebirchReplace` to swap content, set a size or omit a title.                |
| [Custom macros](tool/macros.md#custom-macros)                                  | Define a macro and choose the event that installs it.                               |
| [Before and after hooks](tool/macros.md#running-code-before-and-after-a-macro) | Supply arguments with `macro.before` or read the result with `macro.after`.         |
| [Styled text](tool/macros.md#compose-and-insert-styled-text)                   | Build a heading and details separately, then insert both with `tool.text`.          |
| [Translation](tool/language.md)                                                | Load language files and distinguish identifiers, translation keys and display text. |
| [Bilingual text](tool/macros.md#lanswitch)                                     | Switch short lines in Twee with `lanSwitch`.                                        |

## Dynamic events

| Topic                                                                | What you will find                                                                |
| :------------------------------------------------------------------- | :-------------------------------------------------------------------------------- |
| [Scene events](dynamic/state.md)                                     | Choose `gate` or `append` and separate checks, actions and output.                |
| [Interrupting a passage](dynamic/state.md#replacing-passage-content) | Provide an exit when `forceExit` replaces the passage body.                       |
| [One-time messages](dynamic/state.md#passage-end-addition)           | Keep a reminder pending until the next visit to the bedroom.                      |
| [Time events](dynamic/time.md)                                       | Count elapsed intervals even when the player sleeps through multiple hours.       |
| [Time travel](dynamic/time.md#6-time-travel)                         | Handle `onTimeTravel` separately from elapsed game time.                          |
| [Weather events](dynamic/time.md#react-when-rain-starts-and-stops)   | React to rain starting or stopping, overnight conditions and saved weather state. |
| [Weather rendering](dynamic/time.md#5-renderer-layers-and-effects)   | Adjust layers, effects and display conditions.                                    |

## NPCs

| Topic                                                                            | What you will find                                                                                        |
| :------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------- |
| [Profiles and scene slots](npc/profile.md)                                       | Choose the right data from `V.NPCList`, `C.npc` and stored characters.                                    |
| [Profile tooltips](npc/profile.md#profile-tooltips)                              | How does `<<person>>` choose whose name, pronoun, age and species to show?                                |
| [Species and defaults](npc/profile.md#types-and-defaults)                        | Extend an existing `type` or set generation rules for a new species.                                      |
| [Named NPCs and introductions](npc/profile.md#create-and-introduce-a-named-npc)  | Add a library clerk, introduce the character, end the encounter and read the record again.                |
| [Social stats](npc/social.md)                                                    | Add a bar to Robin’s card with `addStats` and award points on click.                                      |
| [Relationships](npc/profile.md#npc-memories-handholding-and-love-interest-slots) | Check native memories, handholding, eligibility and love interest slots.                                  |
| [Pregnancy and cycles](npc/profile.md#pregnancy-and-cycles)                      | Set cycle options on a named NPC and read the native records.                                             |
| [Offspring species](npc/profile.md#children)                                     | Connect a species definition to the game’s base type.                                                     |
| [Memories and dialogue](npc/memory.md)                                           | Use `npcRemember` and `npcRecall` to change later visits. Distinguish native flags from mod events.       |
| [Memory queries](npc/memory.md#storage-and-queries)                              | Filter by time, deduplicate by record ID and listen to `:npcMemory`.                                      |
| [Schedules and activities](npc/schedule.md)                                      | Check Sydney’s location and add time windows.                                                             |
| [Native schedule overrides](npc/schedule.md#let-the-game-read-the-result)        | Decide when to call `bind()`, preserve special events and remove a rule.                                  |
| [Outfits and wardrobes](npc/clothes.md)                                          | Choose interaction outfits, model wardrobes or artist configurations. Dress for a place, time or weather. |
| [Sidebar portraits](npc/sidebar.md)                                              | Load a portrait, layered model or PC model and check paths and display conditions.                        |
| [NPC transformations](npc/sidebar.md#reflect-transformation-progress)            | Read part and growth states and update the appearance with progress.                                      |

## Character art

| Topic                                                                         | What you will find                                                       |
| :---------------------------------------------------------------------------- | :----------------------------------------------------------------------- |
| [Main canvas and layers](char/model.md)                                       | Add layers with `char.use` and control preprocessing, drawing and masks. |
| [Face assets](char/model.md#add-face-assets)                                  | Prepare base images and check directories and game options.              |
| [Clothes and equipment slots](char/model.md#add-clothing-and-equipment-slots) | Connect clothing to the wardrobe and equipment flow.                     |
| [Character transformations](char/transformation.md)                           | Configure parts, growth, decay and coexistence.                          |
| [Transformation hints](char/transformation.md#preview-a-choice)               | Preview an effect before the player clicks.                              |

## Combat

| Topic                                                  | What you will find                                                            |
| :----------------------------------------------------- | :---------------------------------------------------------------------------- |
| [Actions and buttons](combat.md)                       | Use `combat.actions` to add actions, change buttons and resolve effects.      |
| [Vanilla warnings](combat.md#keeping-vanilla-warnings) | Check warning colours in button and list modes.                               |
| [Companion turns](combat.md#give-a-companion-a-turn)   | Add a companion and handle responses, hits, stun and departure.               |
| [Turns and saves](combat.md#turns-and-saves)           | Distinguish a redraw from a submitted turn and verify the team after loading. |

## Audio

| Topic                                                   | What you will find                                            |
| :------------------------------------------------------ | :------------------------------------------------------------ |
| [Music and playlists](audio.md)                         | Import a directory and control playback, volume and progress. |
| [Ambience](audio.md#independent-ambience-layers)        | Turn down rain indoors while the music continues.             |
| [Effects and voices](audio.md#short-effects-and-voices) | Play a click, a page turn or a short line.                    |

## Game data

| Topic                                                                    | What you will find                                                   |
| :----------------------------------------------------------------------- | :------------------------------------------------------------------- |
| [Tips](patch/catalog.md)                                                 | Start with a sidebar tip to see how `tool.patch` adds an entry.      |
| [Custom data tables](patch/catalog.md#publish-a-catalog)                 | Accept contributions from other mods.                                |
| [Traits](patch/rewards.md#display-a-trait)                               | Determine visibility and descriptions from the character’s state.    |
| [Feats](patch/rewards.md#unlock-a-feat)                                  | Define a feat and call `<<earnFeat>>` when its conditions are met.   |
| [Starting bonuses](patch/rewards.md#grant-a-starting-bonus)              | Connect a feat to a bonus when starting a game.                      |
| [Fishing](patch/items.md#add-a-fish-and-bait)                            | Configure bait, fish and weights per fishing spot.                   |
| [Ingredients and recipes](patch/items.md#define-ingredients-and-recipes) | Use ingredients in a recipe and check the kitchen.                   |
| [Medicine cabinet](patch/items.md#connect-cabinet-buttons)               | Add pills and available actions.                                     |
| [Location art](patch/places.md#change-a-location-image)                  | Switch image layers by condition and choose how to combine settings. |
| [Antiques and the museum](patch/places.md#track-a-collectible)           | Follow discovery, donation and display states.                       |
| [Tattoos and markings](patch/markings.md)                                | Add text or images and control availability.                         |

## Developer tools

| Topic                                              | What you will find                                                            |
| :------------------------------------------------- | :---------------------------------------------------------------------------- |
| [Data utilities](tool/values.md)                   | Check whether a helper such as `clone`, `equal` or `merge` changes its input. |
| [Images and binary data](tool/values.md#loadimage) | Load images and convert bytes and Base64 data.                                |
| [Numerical tools](tool/numpy.md)                   | Compare shifts, track rolling averages and sample a normal distribution.      |
| [Random numbers](tool/random.md)                   | Set a seed, make a draw and reproduce a sequence.                             |
| [Saving random state](tool/random.md#save-data)    | Continue from the previous draw after loading.                                |
| [Mod save migration](tool/migration.md)            | Call `tool.migration` for a mod’s own fields, type changes and defaults.      |

## Integration and diagnostics

| Topic                                                                             | What you will find                                                                       |
| :-------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------- |
| [Module diagnostics](core/modules.md#inspecting-diagnostics)                      | Inspect load order, missing dependencies and disabled modules.                           |
| [AddonPlugin integration](tool/zones.md#inspect-sources-images-and-patch-reports) | Follow scripts, resources and hooks through the loading phases.                          |
| [Source patches](tool/zones.md#source-patches)                                    | When a hook is unavailable, target a fragment and check the match count with `expected`. |
| [Patch and conflict reports](tool/zones.md#patch-reports)                         | Distinguish a missing target, duplicate matches and conflicts.                           |
| [5.7 API changes](changes-5.7.md)                                                 | Find a replacement by the old name and check the DoL 0.5.14.1 changes.                   |

## Optional services

| Topic                                                                          | What you will find                                                                 |
| :----------------------------------------------------------------------------- | :--------------------------------------------------------------------------------- |
| [Cloud saves](services.md#deploy-and-try-cloud-saves)                          | Deploy a Worker and R2 and sync slots from the game.                               |
| [Encrypted mods and access](services.md#configure-access-to-encrypted-content) | Package a protected mod and check credential prompts and expiry.                   |
| [Repair assistant](services.md#repair-assistant)                               | Connect a model, preview changes, then retest or disable a repair after reloading. |
