[中文](README.md) | [English](README.EN.md)

# SCML-DOL-maplebirchFramework

[![Author](https://img.shields.io/badge/By-Vrelnir-purple)](https://vrelnir.blogspot.com/)
[![Game](https://img.shields.io/badge/Game-DoL-purple)](https://gitgud.io/Vrelnir/degrees-of-lewdity)
[![ModLoader](https://img.shields.io/badge/SC2-ModLoader-blue)](https://modloader.pages.dev/)
[![CHS](https://img.shields.io/badge/CHS-DOL--CHS-red)](https://github.com/Eltirosto/Degrees-of-Lewdity-Chinese-Localization)
[![Release](https://img.shields.io/github/v/release/MaplebirchLeaf/SCML-DOL-maplebirchFramework?label=release)](https://github.com/MaplebirchLeaf/SCML-DOL-maplebirchFramework/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/MaplebirchLeaf/SCML-DOL-maplebirchFramework/total?label=downloads)](https://github.com/MaplebirchLeaf/SCML-DOL-maplebirchFramework/releases/latest)
[![Stars](https://img.shields.io/github/stars/MaplebirchLeaf/SCML-DOL-maplebirchFramework?label=stars)](https://github.com/MaplebirchLeaf/SCML-DOL-maplebirchFramework/stargazers)
[![Issues](https://img.shields.io/github/issues-raw/MaplebirchLeaf/SCML-DOL-maplebirchFramework?label=issues)](https://github.com/MaplebirchLeaf/SCML-DOL-maplebirchFramework/issues)

**`maplebirchFramework`** is a **_SugarCube 2 ModLoader_** extension framework for **_Degrees of Lewdity_** mod authors. It provides public APIs for scripts and resources, translations, audio, UI zones, NPCs, characters, combat, and dynamic events. Optional services include mod encryption and self-hosted cloud saves.

Its guiding idea is simple: **extend the game through public interfaces instead of replacing large pieces of vanilla content.** Use it when your mod needs to add UI or NPC content, react to game events, or load scripts, translations, and audio in a consistent way.

> [!TIP]
> This branch targets **DoL 0.5.14.x**. Start with [Quick start](docs/EN/guide/quickstart.md), then use the [mod author documentation](docs/EN/README.md) to look up specific fields and features.

---

## Contents

- [Overview](#overview)
- [Installation](#installation)
- [Script Loading](#script-loading)
- [Framework Services](#framework-services)
  - [Mod Encryption](#mod-encryption)
  - [Cloud Save](#cloud-save)
- [Recommended Structure](#recommended-structure)
- [Type Package](#type-package)
- [Documentation](#documentation)
- [boot.json Quick Reference](#bootjson-quick-reference)
- [Feedback and Updates](#feedback-and-updates)
- [License](#license)
- [Acknowledgements](#acknowledgements)
- [Links](#links)

## Overview

Use this framework when your mod needs to:

- Load framework-dependent JavaScript files through `boot.json`.
- Import translation files and audio folders.
- Add widgets to existing UI zones such as options, status bar, menus, and link areas.
- Register SugarCube macros or reusable text builders.
- Register time, state, and weather events.
- Add named NPCs, NPC stats, schedules, clothes, sidebar displays, NPC transformations, and NPC pregnancy extensions.
- Add character layers, face styles, and transformations.
- Add custom combat actions.
- Protect framework-dependent mods with encrypted shells, credential verification, and secure local credential storage.
- Sync local save slots and export codes through a self-hosted Cloudflare Worker and private R2 bucket.
- Use shared helpers such as `maplebirch.utils.clone(source)`, `Object.merge()`, `list.contains()`, `list.either()`, and `Math.clamp()`.

**Choose a path:** content mods can start with [Registering and introducing named NPCs](docs/EN/npc/named-npc.md#registering-and-introducing-named-npcs), [Passage events](docs/EN/gameplay/events-passage.md), [Page zones](docs/EN/ui/zones.md), and [Translations and language switching](docs/EN/ui/i18n.md). UI or tooling mods can start with [Mod loading and boot.json](docs/EN/core/boot.md), [SugarCube macros and text output](docs/EN/ui/macros.md), and [Building and rendering text](docs/EN/ui/macros.md#building-and-rendering-text). Character and combat mods can follow the [Player canvas and appearance assets](docs/EN/char/model.md), [Player transformations](docs/EN/char/transformation.md), and [Combat actions](docs/EN/gameplay/combat.md#combat-actions) guides.

## Installation

Download the framework from [**Releases**](https://github.com/MaplebirchLeaf/SCML-DOL-maplebirchFramework/releases/latest) and load it as a **ModLoader mod**.

Declare the framework dependency in `dependenceInfo` and specify the scripts to run in `addonPlugin`. Use the same minimum version in both places. Choose the oldest version you have tested.

> [!IMPORTANT]
> `@scml-dol-maplebirch/types` provides editor completions only. Players still need to install the framework and load it before dependent mods.

## Script Loading

Place two files at the ZIP root. Save the manifest below as **`boot.json`**, then create **`framework.js`** using the [script example](#recommended-structure).

```json
{
  "name": "MyMod",
  "version": "0.1.0",
  "styleFileList": [],
  "scriptFileList": [],
  "tweeFileList": [],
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

`additionFile` packages the script and `params.script` runs it. Leave `scriptFileList` empty to avoid running the same file twice. Reserve `params.module` for early [module definitions](docs/EN/core/lifecycle.md).

## Framework Services

### Mod Encryption

Authors can package a mod as a `.modpack` with [DoL Mod Protection Tools](https://github.com/MaplebirchLeaf/Dol-Mod-Protection-Tools). If a mod asks for a credential, paste the one issued by its author. You can retry after a typo. Closing the prompt skips the mod for this launch. You can unlock it next time.

The default build includes `CredentialVault`. Keep this service in custom builds even for encrypted packages that skip the prompt. See [Encrypted mod access](docs/EN/utils/services.md#encrypted-mod-access).

### Cloud Save

Cloud Save syncs DoL's local IndexedDB slots and save export codes to a **player-owned** Cloudflare Worker + R2 deployment. Open **Saves** → **Cloud Save** and enter the Worker URL and matching `MAPLEBIRCH_TOKEN` to upload, restore or delete cloud saves.

> [!WARNING]
> The framework does not provide a public save server. Uploaded records are plain JSON: use HTTPS, a strong random token, and a private R2 bucket. The token is not persisted by default, but the in-game “Remember token on this device” option stores it in browser local storage. See [Cloud saves](docs/EN/utils/services.md#cloud-saves).

## Recommended Structure

Save this as **`framework.js`**. Start a game or load a save and look for `[MyMod]` in the browser console. Each log entry shows the vanilla macro that triggered initialization and the current setting.

```javascript
maplebirch.on(':variable', source => {
  V.myMod ??= {};
  V.myMod.enabled ??= true;
  console.log('[MyMod]', source, V.myMod.enabled);
});
```

Register callbacks when the script loads. Read or write the active save in `:variable`. The `??=` operator preserves a saved `false`. Use `:storyinit` for runtime configuration in `setup`.

- [Add a bedroom reminder with a toggle](docs/EN/guide/quickstart.md) · [Schedule a time event](docs/EN/gameplay/events-time.md) · [Add NPC stats](docs/EN/npc/memory-and-social.md)
- For multiple scripts, list every file in both `additionFile` and `params.script`. Order the scripts by dependency. Each runs in its own scope.
- Upgrading from 5.6.x? See the [5.7 API changes](docs/EN/guide/upgrade-5.7.md).

## Type Package

If your mod uses TypeScript, or if you want editor completion for the global `maplebirch` APIs, install the framework type package:

```bash
npm install -D @scml-dol-maplebirch/types
```

Then add it to `tsconfig.json`:

```json
{
  "compilerOptions": {
    "types": ["@types/twine-sugarcube", "@scml-dol-maplebirch/types"],
    "skipLibCheck": true
  }
}
```

This package only provides TypeScript declarations. It does not include runtime framework code, so players still need to load the actual `maplebirchFramework` mod through ModLoader. Keep the type package version close to the framework version your mod depends on.

## Documentation

The [English documentation index](docs/EN/README.md) groups guides by topic. This page keeps direct links to common topics:

- [Quick start](docs/EN/guide/quickstart.md)
- [Worked example · Schedules, memories and one-time events](docs/EN/guide/walkthrough.md)
- [5.7 API changes](docs/EN/guide/upgrade-5.7.md)
- [English documentation index](docs/EN/README.md)
- [Mod loading and boot.json](docs/EN/core/boot.md)
- [Utility functions](docs/EN/utils/values.md)
- [Numerical tools](docs/EN/utils/numpy.md)
- [Subscriptions](docs/EN/core/lifecycle.md#subscriptions)
- [Translations and language switching](docs/EN/ui/i18n.md)
- [SugarCube macros and text output](docs/EN/ui/macros.md)
- [Audio playback](docs/EN/gameplay/audio.md)
- [Module registration](docs/EN/core/lifecycle.md#module-registration)
- [Encrypted mod access](docs/EN/utils/services.md#encrypted-mod-access)
- [Cloud saves](docs/EN/utils/services.md#cloud-saves)

Feature areas:

- [Time events](docs/EN/gameplay/events-time.md#time-events)
- [Passage events](docs/EN/gameplay/events-passage.md)
- [Weather events](docs/EN/gameplay/events-weather.md#weather-events)
- [Page zones](docs/EN/ui/zones.md)
- [Random numbers and seeds](docs/EN/utils/random.md)
- [Save data and migrations](docs/EN/core/storage.md)
- [Building and rendering text](docs/EN/ui/macros.md#building-and-rendering-text)
- [Traits](docs/EN/data/rewards.md#traits)
- [Feats](docs/EN/data/rewards.md#feats)
- [Sidebar tips](docs/EN/data/tips.md)
- [Locations and housing](docs/EN/data/places.md#locations-and-housing)
- [Bodywriting](docs/EN/data/markings.md)
- [Items and consumption](docs/EN/data/items.md)
- [Antiques](docs/EN/data/places.md#antiques)
- [Player canvas and appearance assets](docs/EN/char/model.md)
- [Player clothing](docs/EN/char/clothes.md)
- [Player transformations](docs/EN/char/transformation.md)
- [Character lookup](docs/EN/npc/overview.md#character-lookup)
- [Registering and introducing named NPCs](docs/EN/npc/named-npc.md#registering-and-introducing-named-npcs)
- [NPC memory and social stats](docs/EN/npc/memory-and-social.md)
- [NPC schedules](docs/EN/npc/schedule.md)
- [NPC outfits and wardrobe](docs/EN/npc/clothes.md)
- [NPC portraits and appearance](docs/EN/npc/appearance.md)
- [NPC transformations](docs/EN/npc/appearance.md#npc-transformations)
- [Fish and bait](docs/EN/data/items.md#fish-and-bait)
- [Combat actions](docs/EN/gameplay/combat.md#combat-actions)
- [Companion turns](docs/EN/gameplay/combat.md#companion-turns)

Complete Chinese docs:

- [中文文档目录](docs/CN/README.md)

## boot.json Quick Reference

Add these fields as needed to `params` in the `addonPlugin` entry. See [Mod loading and boot.json](docs/EN/core/boot.md) for file paths, examples and multi-file translations.

| Optional field | Purpose                                                                             |
| :------------- | :---------------------------------------------------------------------------------- |
| `language`     | Import CN/EN translations; each language may use an ordered list of files.          |
| `audio`        | Import audio folders from the mod ZIP.                                              |
| `framework`    | Add zone widgets and register DoL content extensions.                               |
| `npc`          | Register NPCs, stats, sidebar assets, transformations, and pregnancy configuration. |
| `module`       | Load early scripts for framework-module extensions.                                 |
| `script`       | Run ordinary mod scripts in the listed order.                                       |

> [!NOTE]
> Audio files must also be listed in the mod's `boot.json` `additionFile`; `params.audio` alone does not package them.

## Feedback and Updates

- [Contributing and reporting issues](CONTRIBUTING.EN.md)
- [Issue tracker](https://github.com/MaplebirchLeaf/SCML-DOL-maplebirchFramework/issues)
- [Changelog](CHANGELOG.md)
- [Discord](https://discord.com/channels/1103864219620884560/1433136946032410674)

## License

- Framework code, type declarations and code examples use [MITNC-1.0](LICENSE).
- Artwork, in-game text, translations and documentation prose use [CC BY-NC-SA 4.0](LICENSE-CC-BY-NC-SA-4.0).

## Acknowledgements

- Thanks to [Lyoko-Jeremie](https://github.com/Lyoko-Jeremie) for [SugarCube 2 ModLoader](https://github.com/Lyoko-Jeremie/sugarcube-2-ModLoader), the framework's loading foundation.
- Thanks to [狐千月](https://github.com/emicoto) for [Simple Framework](https://github.com/emicoto/SCMLSimpleFramework), an important early influence.
- Thanks to [Muromi-Rikka](https://github.com/Muromi-Rikka) for script improvements, and to [苯环](https://github.com/Nephthelana), [零环](https://github.com/ZeroRing233), [丧心](https://github.com/MissedHeart), and other mod authors for guidance and feedback.
- Thanks to [Aoki Utage](https://github.com/AOKIUTAGE), [miyakoAki4828](https://github.com/miyakoAki4828), and [HCPTangHY](https://github.com/HCPTangHY) for guidance on visual presentation, and to everyone who has tested or discussed the framework.

## Links

- <img decoding="async" src="https://gitgud.io/uploads/-/system/user/avatar/9096/avatar.png" width="24" alt=""> <b>Game Author</b> $\color{purple} {Vrelnir}$
- [Vrelnir's blog](https://vrelnir.blogspot.com/)
- [English game wiki](https://degreesoflewdity.miraheze.org/wiki/Main_Page)
- [Chinese game wiki](https://degreesoflewditycn.miraheze.org/wiki)
- [Degrees of Lewdity source](https://gitgud.io/Vrelnir/degrees-of-lewdity/-/tree/master)
- [ModLoader documentation](https://modloader.pages.dev/)
- [Chinese localization repository](https://github.com/Eltirosto/Degrees-of-Lewdity-Chinese-Localization)
