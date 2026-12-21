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

Mods depending on this framework should declare the dependency:

```json
"dependenceInfo": [
  {
    "modName": "maplebirch",
    "version": ">=required framework version"
  }
]
```

> [!IMPORTANT]
> The `@scml-dol-maplebirch/types` package provides editor completions only; players still need the framework mod. Set the dependency range to the oldest framework version you actually tested.

## Script Loading

Use **`maplebirchAddon`** to load JavaScript files that depend on the framework:

```json
"addonPlugin": [
  {
    "modName": "maplebirch",
    "addonName": "maplebirchAddon",
    "modVersion": "^required framework version",
    "params": {
      "script": ["framework.js"]
    }
  }
]
```

**Most mods need only `script`.** Use `module` only when you intentionally need the earlier framework-module extension stage. When loading via `params.script`, list the file in `additionFile` and leave it out of `scriptFileList` so it runs once (see [Quick start](docs/EN/guide/quickstart.md) for a full `boot.json`).

## Framework Services

### Mod Encryption

Authors can package a mod as a `.modpack` with [DoL Mod Protection Tools](https://github.com/MaplebirchLeaf/Dol-Mod-Protection-Tools). If a mod asks for a credential, paste the one issued by its author. You can retry after a typo. Closing the prompt skips the mod for this launch. You can unlock it next time.

The default build includes `CredentialVault`. Keep this service in custom builds even for encrypted packages that skip the prompt. See [Encrypted mod access](docs/EN/utils/services.md#encrypted-mod-access).

### Cloud Save

Cloud Save syncs DoL's local IndexedDB slots and save export codes to a **player-owned** Cloudflare Worker + R2 deployment. Open **Saves** → **Cloud Save** and enter the Worker URL and matching `MAPLEBIRCH_TOKEN` to upload, restore or delete cloud saves.

> [!WARNING]
> The framework does not provide a public save server. Uploaded records are plain JSON: use HTTPS, a strong random token, and a private R2 bucket. The token is not persisted by default, but the in-game “Remember token on this device” option stores it in browser local storage. See [Cloud saves](docs/EN/utils/services.md#cloud-saves).

## Recommended Structure

Upgrading from 5.6.x? See the [5.7 API changes](docs/EN/guide/upgrade-5.7.md).

For a small mod:

```text
framework.js
```

For a larger mod:

```text
framework.js
modules/options.js
modules/events.js
modules/npc.js
modules/combat.js
modules/sidebar.js
```

Example:

```javascript
// Define MyModOptions in Twee. It renders when the player opens mod settings.
maplebirch.tool.addTo('Options', 'MyModOptions');

maplebirch.dynamic.Time.add('onDay', 'myMod:dailyCheck', {
  // Read the active save when the day changes. Run the daily action only if enabled.
  cond: () => V.myMod?.enabled,
  action: () => setup.myMod?.dailyCheck?.()
});

// Define the starting value and limits here. Award trust when the story action resolves.
maplebirch.npc.addStats({
  myModTrust: {
    min: 0,
    max: 100,
    default: 0,
    position: 1
  }
});
```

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

Start with one script, then add only the fields your mod uses. For field details and multi-file translations, see the [Mod loading and boot.json](docs/EN/core/boot.md).

```json
"addonPlugin": [
  {
    "modName": "maplebirch",
    "addonName": "maplebirchAddon",
    "modVersion": "^required framework version",
    "params": {
      "script": ["framework.js"]
    }
  }
]
```

| Optional field | Purpose                                                                             |
| :------------- | :---------------------------------------------------------------------------------- |
| `language`     | Import CN/EN translations; each language may use an ordered list of files.          |
| `audio`        | Import audio folders from the mod ZIP.                                              |
| `framework`    | Add zone widgets and register DoL content extensions.                               |
| `npc`          | Register NPCs, stats, sidebar assets, transformations, and pregnancy configuration. |
| `module`       | Load early scripts for framework-module extensions.                                 |

> [!NOTE]
> Audio files must also be listed in the mod's `boot.json` `additionFile`; `params.audio` alone does not package them.

## Feedback and Updates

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
