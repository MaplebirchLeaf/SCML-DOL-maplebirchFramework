# Contributing to Maplebirch Frameworks

[中文](CONTRIBUTING.md) · [Modding guide](docs/EN/README.md) · [Report an issue](https://github.com/MaplebirchLeaf/SCML-DOL-maplebirchFramework/issues)

| Goal                                 | Start here                                                        | What to check                                                        |
| ------------------------------------ | ----------------------------------------------------------------- | -------------------------------------------------------------------- |
| Report a bug                         | [Reproduce the issue](#reproduce-the-issue)                       | Identify the first failing action and the first error                |
| Edit a guide, example or translation | [Documentation and translations](#documentation-and-translations) | Both languages describe the same behaviour and the example works     |
| Change framework code                | [Run locally](#run-locally) → [Source map](#source-map)           | Check the same scenario before and after installing your local build |
| Build your own DoL mod               | [Add a bedroom reminder](docs/EN/guide/quickstart.md)             | Use the released framework                                           |

Separate instructions cover [porting to another story](#porting-to-another-story) and [publishing a release](#publishing-a-release).

## Reproduce the issue

Keep the first error. When a log names several mods, include the **processor, mod and target passage**. For example, `[TweeReplacer] … [MyMod] … in:[Flats]` points to a rule from `MyMod` that targets `Flats`. See [loading diagnostics](docs/EN/core/resources-and-diagnostics.md#loading-diagnostics).

In a separate test profile, keep the framework, the affected mod and their dependencies. Reload and repeat the steps. If the failure disappears, restore the other mods in batches and record their order.

```text
Environment    DoL version and branch, ModLoader, framework, browser or WebView
Mod list       Required mods, versions and load order
Starting point New game or loaded save, passage and relevant options
Steps          Shortest sequence that triggers the problem
Result         Expected behaviour, actual behaviour and first error
```

> [!WARNING]
> Remove tokens, save codes and personal details before posting logs. Work on a copy of your save. [Clearing local data](docs/EN/core/resources-and-diagnostics.md#clear-local-framework-data) changes the active game and removes locally stored resources.

## Run locally

Use [Bun 1.4.5](package.json) as in [CI](.github/workflows/ci.yml). Install dependencies once at the repository root.

```sh
bun install --frozen-lockfile
```

After editing source files, run these commands at the repository root.

```sh
bun run verify
bun run build
bun run package:zip
bun run package:verify
```

Install the resulting `.mod.zip` from `package/` in your test profile. Enable just one copy of the framework, reload the game and check the version and module states in the browser console.

```javascript
console.log(maplebirch.meta.version);
console.table(maplebirch.dependencyGraph);
```

> [!TIP]
> Two builds can report the same version. Check a visible result of your change as well. The [packager](scripts/zip.ts) reads the existing `dist/inject_early.js`. If you skip `build`, an outdated script can still pass `package:verify`.

## Source map

[src/index.ts](src/index.ts) assembles the framework. The first row shows load order. The second connects each prerequisite to the modules that use it. For example, `audio` and `var` both depend on `tool`, so you can test an audio change independently.

```mermaid
flowchart TD
    subgraph entry["src/index.ts · Load order"]
        direction LR
        main["main.ts / core.ts"] --> services["CredentialVault + CloudSave"]
        services --> game["DoL/index.ts"] --> lock["Lock services"]
    end
    subgraph modules["src/modules/DoL/index.ts · Module dependencies"]
        direction LR
        dynamic --> tool
        tool --> audio
        tool --> vars["var"] --> char --> npc --> combat
    end
    entry -.-> modules
```

| Change                                     | Start with                                                                                           | Follow through to                                                                                                               |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Skipped scripts or disabled modules        | [Manifest and timing](src/services/AddonPlugin.ts)                                                   | [Script execution](src/services/AddonPlugin/Files.ts) · [Dependencies](src/services/Modules.ts)                                 |
| Macros, zones and passages                 | [Shared macros](src/modules/ToolCollection/Macros.ts) · [Zones](src/modules/ToolCollection/Zones.ts) | [DoL zones](src/modules/DoL/ToolCollection/Zones.ts) · [Game integration](src/modules/DoL/Integration.ts)                       |
| New game settings or loading a save        | [Variable initialisation](src/modules/DoL/Variables.ts)                                              | [Save context](src/host/SugarCube.ts) · [Events](src/infra/Emitter.ts)                                                          |
| NPC data, schedules or memory              | [NPC.ts](src/modules/DoL/NPC.ts)                                                                     | [Roster](src/modules/DoL/NPC/Roster.ts) · [Schedule](src/modules/DoL/NPC/Schedule.ts) · [Memory](src/modules/DoL/NPC/Memory.ts) |
| Portraits, clothing and appearance imports | [Canvas](src/modules/DoL/Character/Canvas.ts) · [Clothes](src/modules/DoL/Character/Clothes.ts)      | [Appearance files](src/modules/DoL/NPC/Sidebar/Appearance.ts) · [NPC layers](src/modules/DoL/NPC/Sidebar/Layers.ts)             |
| Time, weather, combat or audio             | [DoL module dependencies](src/modules/DoL/index.ts)                                                  | [Dynamic events](src/modules/DoL/Dynamic/) · [Combat](src/modules/DoL/Combat/) · [Audio](src/modules/Audio.ts)                  |

Export shared features from [main.ts](src/main.ts). Keep DoL passage names, game data and script hooks under [DoL](src/modules/DoL/). For example, change the order of `macro.after` callbacks in the shared macro code. Change `<<lanButton>>` in the [DoL button handler](src/modules/DoL/ToolCollection/Macros/lanButton.ts).

### Where public APIs belong

Follow `ScheduleConfig` through [Schedule.ts](src/modules/DoL/NPC/Schedule.ts) → [NPC.ts](src/modules/DoL/NPC.ts) → [DoL/index.ts](src/modules/DoL/index.ts) → [src/index.ts](src/index.ts). Define types alongside the implementation. Export the public names through their owning module.

| Change                                | Where to edit                                                                                                                                                              |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Shared host or global types           | [types/global.d.ts](src/types/global.d.ts). Check that `/core` still works on its own                                                                                      |
| DoL events, modules or game variables | [DoL/global.d.ts](src/modules/DoL/global.d.ts) and [Story.ts](src/modules/DoL/Story.ts). For events, check the call site too                                               |
| Optional services                     | Extend `MaplebirchServices` in the [service's own declarations](src/services/CredentialVault/global.d.ts). Extend `MaplebirchAddon` for loader methods such as `loadCrypt` |

Use `PascalCase` for classes and `camelCase` for methods and members. Framework events start with `:`, as in `:variable`. Prefix dynamic task IDs with the mod name, as in `myMod:newDay`. Preserve save keys and public Twee names when renaming internals.

> [!NOTE]
> Check the caller for timing. `void core.trigger(...)` continues without waiting for asynchronous callbacks. On load, [AddonPlugin](src/services/AddonPlugin.ts) dispatches `:onLoad` and then runs `loadInit()` inside `save.use(save.V, …)`. Use `save.V` for [incoming save data](docs/EN/core/storage.md).

### Trace a setting

To trace **Mirror**, find the label, follow its saved fields and see which code reads them.

```sh
git grep -n -F 'npc.flip' -- src/modules/DoL
git grep -n -E 'primary_flip|secondary_flip' -- src/modules/DoL
```

1. The [options widget](src/modules/DoL/twee/Options.twee) binds one checkbox per position. [Variables](src/modules/DoL/Variables.ts) sets the defaults.
2. [Appearance](src/modules/DoL/NPC/Sidebar/Appearance.ts) selects fields for import and export. [Layers](src/modules/DoL/NPC/Sidebar/Layers.ts) draws each portrait.
3. Bring two NPCs into the same scene. Toggle each checkbox independently. Check that the other portrait and the player keep their orientation. Save and reload, then test an appearance ZIP separately.

Look for an existing [zone](docs/EN/ui/zones.md) or [macro](docs/EN/ui/macros.md) first. When you need a [source patch](docs/EN/ui/source-patch.md), use a short, stable match and compare `expected` with the actual match count.

## Documentation and translations

Keep matching relative paths in the [Chinese](docs/CN/README.md) and [English](docs/EN/README.md) guides. Link new pages from both indexes and link each page to its translation. Use the same translation key in both languages and match the labels players see in the game.

```sh
bun run docs:check
bunx oxfmt --check
```

The [documentation checker](scripts/check-docs.ts) checks local links, heading anchors, tables, language links, selected source fields and the syntax of JS, TS, JSON and YAML examples. Run the examples too. Give the filename, prerequisites, action and observable result. Render Twee in the game and preview Mermaid diagrams.

## Before you submit

| Area                                | Additional checks                                                                                                                                    |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Initialisation, events or saves     | Start a game, load from the title screen and switch saves during play. Check for duplicate effects. See the [lifecycle](docs/EN/core/lifecycle.md).  |
| Game integration or variant support | Test vanilla and the target variant. Record patch match counts and the resulting behaviour.                                                          |
| Public types                        | Run `bun run types:pack` with npm available. Test the root package and `/core` in separate projects to avoid merged global declarations.             |
| Dependencies                        | Check provenance and the [project licences](README.EN.md#license). After dependency changes, run `bun run notices` and review `THIRD_PARTY_NOTICES`. |

Run `git diff --check` and review the diff. Keep unrelated edits and formatting changes separate. For a pull request, use the outline below and include before-and-after screenshots of the same scene when useful.

```text
Change       Which action behaves differently, affected modules or public APIs
Validation   Game build, starting state, steps and results before and after
Gaps         Scenarios or devices still untested
```

> [!CAUTION]
> `bun run prep` updates the date and deletes both `dist/` and `package/`. `bun run fix` applies automatic fixes across the repository. Use the checks and build commands above for routine testing.

## Porting to another story

Use a separate copy. Keep the shared entry point and final locking calls. Remove the [DoL directory](src/modules/DoL/) and its export from [src/index.ts](src/index.ts). If you remove just the export, the packager still reads the old `boot.json`.

| Optional service                                 | To remove it, delete the directory and this line | Effect                                                 |
| ------------------------------------------------ | ------------------------------------------------ | ------------------------------------------------------ |
| [CloudSave](src/services/CloudSave/)             | `export * from './services/CloudSave';`          | Removes the cloud panel. The game handles local saves. |
| [CredentialVault](src/services/CredentialVault/) | `export * from './services/CredentialVault';`    | Encrypted mods that depend on `loadCrypt` cannot load. |

<details>
<summary>Example · Mount tools and a notebook in another SugarCube story</summary>

Define the two modules in `src/modules/Notebook/index.ts`. The third argument to `define` lists dependencies. `meta.core` lists built-ins to mount and protect.

```ts
import maplebirch, { ToolCollection } from '../../main';
export type * from './global';

export class Notebook {
  opened = false;

  Init(): void {
    maplebirch.once(':storyready', () => {
      this.opened = true;
    });
  }
}

maplebirch.meta.core = ['tool', 'notes'];
maplebirch.define('tool', new ToolCollection(maplebirch));
maplebirch.define('notes', new Notebook(), ['tool']);
```

Declare the mounted modules in `src/modules/Notebook/global.d.ts`.

```ts
import type { ToolCollection } from '../../main';
import type { Notebook } from './index';

declare global {
  interface MaplebirchExtensions {
    readonly tool: ToolCollection;
    readonly notes: Notebook;
  }
}
```

In `src/index.ts`, replace the DoL export with the following line.

```ts
export * from './modules/Notebook';
```

Once the story is ready, inspect `Object.keys(maplebirch.dependencyGraph)` and `maplebirch.notes.opened` in the console. Expect `tool` and `notes` in the list and `true` for the flag.

</details>

The target story needs the dependencies in [package.json](package.json) under `scml.dependenceInfo`. Check `boot.json` in the ZIP and `dist/modules/` for leftover DoL version requirements, aliases or types. Use `@scml-dol-maplebirch/types/core` with a module resolution strategy that supports subpaths, such as `bundler`.

The repository’s `docs:check` reads DoL source files directly. After removing DoL, use these commands in your copy to check the code and package. Adapt the field checks when adding documentation for your story.

```sh
bun run typecheck
bun run types
bun run package:zip
bun run package:verify
```

## Publishing a release

Pushing a `maplebirch-release-vMAJOR.MINOR.PATCH` tag triggers two independent workflows. The version must match `package.json` at the tagged commit.

- [GitHub Release](.github/workflows/release.yml) builds the game package. Check the notes, downloadable assets and game versions.
- [npm types](.github/workflows/publish-types.yml) publishes `dist/` via Trusted Publishing. Verify the exact version. To retry, supply the original `release_tag` manually.

`bun run types:pack` is a dry run. `bun run release` pushes to the remote and `bun run types:publish` attempts publication. Neither is needed to test a contribution.
