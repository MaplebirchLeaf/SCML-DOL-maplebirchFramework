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

**`maplebirchFramework`** is a **_SugarCube 2 ModLoader_** extension framework for **_Degrees of Lewdity_** mod authors. It provides public APIs for scripts and resources, translations, audio, UI zones, NPCs, characters, combat, and dynamic events. Optional services include mod encryption, self-hosted cloud saves, and the Repair assistant.

Its guiding idea is simple: **extend the game through public interfaces instead of replacing large pieces of vanilla content.** Use it when your mod needs to add UI or NPC content, react to game events, or load scripts, translations, and audio in a consistent way.

> [!TIP]
> This branch targets **DoL 0.5.14.x**. Start with [Getting started](docs/EN/bedroom.md), then use the [mod author documentation](docs/EN/README.md) to look up specific fields and features.

---

## Contents

- [Overview](#overview)
- [Installation](#installation)
- [Script Loading](#script-loading)
- [Framework Services](#framework-services)
  - [Mod Encryption](#mod-encryption)
  - [Cloud Save](#cloud-save)
  - [Repair assistant](#repair-assistant)
- [Recommended Structure](#recommended-structure)
- [Type Package](#type-package)
- [Documentation](#documentation)
- [boot.json Quick Reference](#bootjson-quick-reference)
- [Feedback and Updates](#feedback-and-updates)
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

**Choose a path:** content mods can start with [NPC registration](docs/EN/npc/profile.md#create-and-introduce-a-named-npc), [state events](docs/EN/dynamic/state.md), [zones](docs/EN/tool/zones.md), and [translations](docs/EN/tool/language.md). UI or tooling mods can start with [boot.json](docs/EN/core/boot.md), [SugarCube macros](docs/EN/tool/macros.md), and [HTML tools](docs/EN/tool/macros.md#compose-and-insert-styled-text). Character and combat mods can follow the [character](docs/EN/char/model.md), [transformation](docs/EN/char/transformation.md), and [combat action](docs/EN/combat.md#put-an-action-in-the-list) guides.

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

**Most mods need only `script`.** Use `module` only when you intentionally need the earlier framework-module extension stage. When loading via `params.script`, list the file in `additionFile` and leave it out of `scriptFileList` so it runs once (see [Getting started](docs/EN/bedroom.md) for a full `boot.json`).

## Framework Services

### Mod Encryption

Authors can package a mod as a `.modpack` with [DoL Mod Protection Tools](https://github.com/MaplebirchLeaf/Dol-Mod-Protection-Tools). If a mod asks for a credential, paste the one issued by its author. You can retry after a typo. Closing the prompt skips the mod for this launch. You can unlock it next time.

The default build includes `CredentialVault`. Keep this service in custom builds even for encrypted packages that skip the prompt. See [Packaging, renewal and access](docs/EN/services.md#configure-access-to-encrypted-content).

### Cloud Save

Cloud Save syncs DoL's local IndexedDB slots and save export codes to a **player-owned** Cloudflare Worker + R2 deployment. Open **Saves** → **Cloud Save** and enter the Worker URL and matching `MAPLEBIRCH_TOKEN` to upload, restore or delete cloud saves.

> [!WARNING]
> The framework does not provide a public save server. Uploaded records are plain JSON: use HTTPS, a strong random token, and a private R2 bucket. The token is not persisted by default, but the in-game “Remember token on this device” option stores it in browser local storage. See [Cloud Save](docs/EN/services.md#deploy-and-try-cloud-saves).

### Repair assistant

In the framework settings in ModLoader, select **Enable debug mode**, then **Repair assistant**. If a bedroom option disappears after a mod update, reproduce the problem and have the assistant review the patch report. After saving a proposal, reload and revisit the same passage to test it.

> [!WARNING]
> **Analyze** sends diagnostics, relevant source code and selected save fields to the model API you configure. Fees may apply. Your full save stays local. See [Setup, preview and retesting](docs/EN/services.md#repair-assistant).

## Recommended Structure

Upgrading from 5.6.x? See the [5.7 API changes](docs/EN/changes-5.7.md).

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

- [Getting started](docs/EN/bedroom.md)
- [A conversation in the school library](docs/EN/library.md)
- [5.7 API changes](docs/EN/changes-5.7.md)
- [English documentation index](docs/EN/README.md)
- [boot.json configuration](docs/EN/core/boot.md)
- [Utilities](docs/EN/tool/values.md)
- [Numerical tools](docs/EN/tool/numpy.md)
- [Event emitter](docs/EN/core/events.md)
- [Translation service](docs/EN/tool/language.md)
- [SugarCube macros](docs/EN/tool/macros.md)
- [Audio manager](docs/EN/audio.md)
- [Module management](docs/EN/core/modules.md)
- [Mod encryption](docs/EN/services.md#configure-access-to-encrypted-content)
- [Cloud save](docs/EN/services.md#deploy-and-try-cloud-saves)
- [Repair assistant](docs/EN/services.md#repair-assistant)

Feature areas:

- [Time events](docs/EN/dynamic/time.md#count-the-intervals-crossed-in-one-action)
- [State events](docs/EN/dynamic/state.md)
- [Weather events](docs/EN/dynamic/time.md#react-when-rain-starts-and-stops)
- [Zone manager](docs/EN/tool/zones.md)
- [Random system](docs/EN/tool/random.md)
- [Data migration](docs/EN/tool/migration.md)
- [Text builder](docs/EN/tool/macros.md#compose-and-insert-styled-text)
- [Traits](docs/EN/patch/rewards.md#display-a-trait)
- [Achievement definitions](docs/EN/patch/rewards.md#unlock-a-feat)
- [Tips](docs/EN/patch/catalog.md#add-one-tip-to-the-pool)
- [Location config](docs/EN/patch/places.md#change-a-location-image)
- [Bodywriting](docs/EN/patch/markings.md)
- [Foodstuff](docs/EN/patch/items.md#define-ingredients-and-recipes)
- [Antiques](docs/EN/patch/places.md#track-a-collectible)
- [Character layers](docs/EN/char/model.md)
- [Transformation system](docs/EN/char/transformation.md)
- [NPC profiles and types](docs/EN/npc/profile.md#read-a-profile-and-its-type)
- [Named NPC](docs/EN/npc/profile.md#create-and-introduce-a-named-npc)
- [NPC memories](docs/EN/npc/memory.md)
- [NPC stats](docs/EN/npc/social.md)
- [NPC schedule](docs/EN/npc/schedule.md)
- [NPC clothes](docs/EN/npc/clothes.md)
- [NPC sidebar](docs/EN/npc/sidebar.md)
- [NPC transformation](docs/EN/npc/sidebar.md#reflect-transformation-progress)
- [Fishing extensions](docs/EN/patch/items.md#add-a-fish-and-bait)
- [Combat actions](docs/EN/combat.md#put-an-action-in-the-list)
- [Combat companions](docs/EN/combat.md#give-a-companion-a-turn)

Complete Chinese docs:

- [中文文档目录](docs/CN/README.md)

## boot.json Quick Reference

Start with one script, then add only the fields your mod uses. For field details and multi-file translations, see the [boot.json guide](docs/EN/core/boot.md).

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
