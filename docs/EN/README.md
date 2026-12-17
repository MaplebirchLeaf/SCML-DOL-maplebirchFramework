# Maplebirch modding guide

[Project home](../../README.EN.md) · [中文](../CN/README.md) · [5.7 API changes](changes-5.7.md)

For **DoL 0.5.14.x** and **Maplebirch 5.7.x**. Script APIs are relative to `maplebirch`. For example, use `maplebirch.npc.profile` for `npc.profile`.

## Getting started

| Guide                             | Contents                                             |
| --------------------------------- | ---------------------------------------------------- |
| [Quick start](bedroom.md)         | Files, load order, an option toggle and save checks  |
| [Worked example](library.md)      | Schedule conditions, NPC memory and a one-time event |
| [5.7 API changes](changes-5.7.md) | Old and new names, parameters and timing             |

[Framework](#framework) · [Pages and text](#pages-and-text) · [Dynamic events](#dynamic-events) · [NPCs](#npcs) · [Character art](#character-art) · [Combat](#combat) · [Audio](#audio) · [Game data](#game-data) · [Developer tools](#developer-tools) · [Optional services](#optional-services) · [Example conventions](#example-conventions)

## Framework

| Guide                                     | Main API               | Sections                                                                                                                                                                                                                                                                                                           |
| ----------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [Mod loading and boot.json](core/boot.md) | `addonPlugin[].params` | [Manifest structure](core/boot.md#manifest-structure) · [script](core/boot.md#script) · [module](core/boot.md#module) · [framework](core/boot.md#framework) · [npc](core/boot.md#npc)                                                                                                                              |
| [Modules and lifecycle](core/modules.md)  | `maplebirch.define`    | [Module registration](core/modules.md#module-registration) · [Lifecycle methods](core/modules.md#lifecycle-methods) · [Dependency rules](core/modules.md#dependency-rules) · [Loading diagnostics](core/modules.md#loading-diagnostics) · [Clear local framework data](core/modules.md#clear-local-framework-data) |
| [Events and saves](core/events.md)        | `maplebirch.on`        | [Subscriptions](core/events.md#subscriptions) · [Framework events](core/events.md#framework-events) · [Save and load](core/events.md#save-and-load) · [Extending V.player](core/events.md#extending-vplayer)                                                                                                       |
| [Mod save migrations](tool/migration.md)  | `tool.migration`       | [Moving a field](tool/migration.md#moving-a-field) · [Versions and execution order](tool/migration.md#versions-and-execution-order) · [Migration helpers](tool/migration.md#migration-helpers) · [Filling defaults](tool/migration.md#filling-defaults)                                                            |

## Pages and text

| Guide                                                   | Main API       | Sections                                                                                                                                                                                                                                                                                                |
| ------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Page zones and resources](tool/zones.md)               | `tool.addTo`   | [Zone reference](tool/zones.md#zone-reference) · [Widget arguments](tool/zones.md#widget-arguments) · [Link zones](tool/zones.md#link-zones) · [Resources and diagnostics](tool/zones.md#resources-and-diagnostics)                                                                                     |
| [SugarCube macros and text output](tool/macros.md)      | `tool.macro`   | [Built-in macros](tool/macros.md#built-in-macros) · [maplebirchReplace](tool/macros.md#maplebirchreplace) · [Custom macros](tool/macros.md#custom-macros) · [Before and after hooks](tool/macros.md#before-and-after-hooks) · [Building and rendering text](tool/macros.md#building-and-rendering-text) |
| [Translations and language switching](tool/language.md) | `maplebirch.t` | [Importing through boot.json](tool/language.md#importing-through-bootjson) · [Translation files](tool/language.md#translation-files) · [Language switching](tool/language.md#language-switching) · [Translations in Twee](tool/language.md#translations-in-twee)                                        |

## Dynamic events

| Guide                                            | Main API          | Sections                                                                                                                                                                                                                                                                                                      |
| ------------------------------------------------ | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Passage events](dynamic/state.md)               | `dynamic.State`   | [Triggers and state changes](dynamic/state.md#triggers-and-state-changes) · [Options](dynamic/state.md#options) · [Replacing the passage and providing an exit](dynamic/state.md#replacing-the-passage-and-providing-an-exit) · [Events after the passage](dynamic/state.md#events-after-the-passage)         |
| [Time events](dynamic/time.md)                   | `dynamic.Time`    | [Elapsed time and interval boundaries](dynamic/time.md#elapsed-time-and-interval-boundaries) · [Accumulated time and remainder](dynamic/time.md#accumulated-time-and-remainder) · [Calendar and recurrence rules](dynamic/time.md#calendar-and-recurrence-rules) · [Time travel](dynamic/time.md#time-travel) |
| [Weather events](dynamic/time.md#weather-events) | `dynamic.Weather` | [Weather conditions](dynamic/time.md#weather-conditions) · [Active state and saves](dynamic/time.md#active-state-and-saves) · [Weather rendering](dynamic/time.md#weather-rendering) · [Custom weather and date exceptions](dynamic/time.md#custom-weather-and-date-exceptions)                               |

## NPCs

| Guide                                                                       | Main API       | Sections                                                                                                                                                                                                                                                                                            |
| --------------------------------------------------------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [NPC profiles and registration](npc/profile.md)                             | `npc.profile`  | [Profile tooltip](npc/profile.md#profile-tooltip) · [Saving and loading ordinary NPCs](npc/profile.md#saving-and-loading-ordinary-npcs) · [Types and defaults](npc/profile.md#types-and-defaults) · [Registering and introducing named NPCs](npc/profile.md#registering-and-introducing-named-npcs) |
| [Named NPC settings](npc/profile.md#registering-and-introducing-named-npcs) | `npc.add`      | [Profile fields](npc/profile.md#profile-fields) · [Pregnancy and cycles](npc/profile.md#pregnancy-and-cycles) · [Family scenes](npc/profile.md#family-scenes) · [Game memories, handholding and love interest slots](npc/profile.md#game-memories-handholding-and-love-interest-slots)              |
| [NPC schedules](npc/schedule.md)                                            | `npc.Schedule` | [Ordinary NPC schedules](npc/schedule.md#ordinary-npc-schedules) · [Named NPC schedules](npc/schedule.md#named-npc-schedules) · [Overriding the game schedule](npc/schedule.md#overriding-the-game-schedule) · [Date methods](npc/schedule.md#date-methods)                                         |
| [NPC memories](npc/memory.md)                                               | `npc.memory`   | [Memory macros](npc/memory.md#memory-macros) · [Game flags and mod records](npc/memory.md#game-flags-and-mod-records) · [Queries and storage](npc/memory.md#queries-and-storage)                                                                                                                    |
| [Relationships and social stats](npc/social.md)                             | `npc.social`   | [Relationships](npc/social.md#relationships) · [Custom social stats](npc/social.md#custom-social-stats) · [Values and ordering](npc/social.md#values-and-ordering)                                                                                                                                  |
| [NPC portraits and appearance](npc/sidebar.md)                              | `npc.Sidebar`  | [Static portraits](npc/sidebar.md#static-portraits) · [Layered artist models](npc/sidebar.md#layered-artist-models) · [Appearance settings](npc/sidebar.md#appearance-settings) · [Import and export](npc/sidebar.md#import-and-export) · [NPC transformations](npc/sidebar.md#npc-transformations) |
| [NPC outfits and wardrobe](npc/clothes.md)                                  | `npc.Clothes`  | [Interaction outfits](npc/clothes.md#interaction-outfits) · [Player-model wardrobe](npc/clothes.md#player-model-wardrobe) · [Rule selection and current outfit](npc/clothes.md#rule-selection-and-current-outfit) · [Location and outfit conditions](npc/clothes.md#location-and-outfit-conditions) |

## Character art

| Guide                                               | Main API              | Sections                                                                                                                                                                                                                                                                                                  |
| --------------------------------------------------- | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Main canvas and appearance assets](char/model.md)  | `char.use`            | [Canvas layers](char/model.md#canvas-layers) · [Render hooks](char/model.md#render-hooks) · [Shared palettes](char/model.md#shared-palettes) · [Face styles and demeanours](char/model.md#face-styles-and-demeanours) · [Clothing and equipment slots](char/model.md#clothing-and-equipment-slots)        |
| [Character transformations](char/transformation.md) | `char.transformation` | [Coexisting animal transformations](char/transformation.md#coexisting-animal-transformations) · [Custom transformations](char/transformation.md#custom-transformations) · [Configuration fields](char/transformation.md#configuration-fields) · [Choice previews](char/transformation.md#choice-previews) |

## Combat

| Guide                                      | Main API | Sections                                                                                                                                                                                          |
| ------------------------------------------ | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Combat actions and companions](combat.md) | `combat` | [Combat actions](combat.md#combat-actions) · [Game warning colours](combat.md#game-warning-colours) · [Companion turns](combat.md#companion-turns) · [Turns and saves](combat.md#turns-and-saves) |

## Audio

| Guide                      | Main API | Sections                                                                                                                                                                                                                                    |
| -------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Audio playback](audio.md) | `audio`  | [Audio assets](audio.md#audio-assets) · [Music playback](audio.md#music-playback) · [Ambience](audio.md#ambience) · [Effects and voices](audio.md#effects-and-voices) · [Playback state and progress](audio.md#playback-state-and-progress) |

## Game data

| Guide                                              | Main API                 | Sections                                                                                                                                                                                                                                                                                                |
| -------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Data extensions and tips](patch/catalog.md)       | `tool.patch`             | [Tips](patch/catalog.md#tips) · [Custom data extensions](patch/catalog.md#custom-data-extensions) · [Execution phases](patch/catalog.md#execution-phases)                                                                                                                                               |
| [Locations, housing and antiques](patch/places.md) | `tool.patch.location`    | [Locations and housing](patch/places.md#locations-and-housing) · [Location images](patch/places.md#location-images) · [Antiques](patch/places.md#antiques)                                                                                                                                              |
| [Items and consumption](patch/items.md)            | `tool.patch.foodstuff`   | [Data entry points](patch/items.md#data-entry-points) · [Ingredients and recipes](patch/items.md#ingredients-and-recipes) · [Buying and consuming items](patch/items.md#buying-and-consuming-items) · [Fish and bait](patch/items.md#fish-and-bait) · [Medicine Drawer](patch/items.md#medicine-drawer) |
| [Traits, feats and feat boosts](patch/rewards.md)  | `tool.patch.feats`       | [Traits](patch/rewards.md#traits) · [Feats](patch/rewards.md#feats) · [Feat Boosts](patch/rewards.md#feat-boosts)                                                                                                                                                                                       |
| [Body writing and designs](patch/markings.md)      | `tool.patch.bodywriting` | [Configuration fields](patch/markings.md#configuration-fields) · [Text designs](patch/markings.md#text-designs) · [Image designs](patch/markings.md#image-designs) · [Conditions and custom content](patch/markings.md#conditions-and-custom-content)                                                   |

## Developer tools

| Guide                                      | Main API    | Sections                                                                                                                                                                                                                                                          |
| ------------------------------------------ | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Utility functions](tool/values.md)        | `utils`     | [Function index](tool/values.md#function-index) · [merge / append / cover](tool/values.md#merge--append--cover) · [contains](tool/values.md#contains) · [Bytes and Base64](tool/values.md#bytes-and-base64) · [Global functions](tool/values.md#global-functions) |
| [Random numbers and seeds](tool/random.md) | `tool.rand` | [Choosing a random function](tool/random.md#choosing-a-random-function) · [Generator API](tool/random.md#generator-api) · [Rewinding and restoring](tool/random.md#rewinding-and-restoring) · [Saving generator state](tool/random.md#saving-generator-state)     |
| [Numerical tools](tool/numpy.md)           | `numpy`     | [Arrays and axes](tool/numpy.md#arrays-and-axes) · [Statistics and curves](tool/numpy.md#statistics-and-curves) · [Matrices](tool/numpy.md#matrices) · [Random distributions and saves](tool/numpy.md#random-distributions-and-saves)                             |

## Optional services

| Guide                                     | Main API   | Sections                                                                                                                                                                                                                                    |
| ----------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Cloud saves and mod access](services.md) | `services` | [Cloud saves](services.md#cloud-saves) · [Deploying the Worker](services.md#deploying-the-worker) · [Encrypted mod access](services.md#encrypted-mod-access) · [Expiry and invalid credentials](services.md#expiry-and-invalid-credentials) |

## Example conventions

| Example                       | Where to use it                     | Meaning                                                        |
| ----------------------------- | ----------------------------------- | -------------------------------------------------------------- |
| `maplebirch.*`                | Scripts listed in `params.script`   | Compile TypeScript to JavaScript before packaging              |
| `<<widget>>`, `<<link>>`      | Twee files listed in `tweeFileList` | Define reusable widgets in a passage tagged `[widget]`         |
| `V.myMod`, `$myMod`           | Script, Twee                        | Two forms of one save variable. Initialize missing fields only |
| `T.value`, `_value`           | Script, Twee                        | Temporary data for the current passage                         |
| `setup`                       | Runtime configuration               | Rebuilt on reload. Store player progress in `V`                |
| `Time`, `C.npc`, `<<person>>` | Built-in DoL APIs                   | Use after the corresponding game data is ready                 |

`myMod`, `SchoolNote` and `LibraryClerk` are example IDs. Use the same spelling in scripts, Twee and configuration files.
