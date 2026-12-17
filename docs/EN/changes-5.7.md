# 5.7 API changes

[Guide index](README.md) · [中文](../CN/changes-5.7.md)

Look up a 5.6.x name to find its 5.7 replacement. The tables cover call signatures, timing and save fields.

[Character and event IDs](#character-and-event-ids) · [Events and initialization](#events-and-initialization) · [Dynamic events and data extensions](#dynamic-events-and-data-extensions) · [Macros and characters](#macros-and-characters) · [Translation keys](#translation-keys) · [DoL 0.5.14.1 changes](#dol-05141-changes)

## Character and event IDs

| Former call                                                   | Current call                                                                                                 |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| NPC uses of `<<remember>>` and `<<recall>>`                   | `<<npcRemember>>` and `<<npcRecall>>…<</npcRecall>>`. The script method `memory.recall(key)` stays available |
| `npc.addSchedule(name, config)`                               | `npc.Schedule.set(name, config)` replaces the plan. Append a rule with `npc.Schedule.get(name).when(...)`    |
| `npc.addClothes(...sets)`                                     | `npc.Clothes.outfitSets.add(...sets)`                                                                        |
| `npc.NPCNameList`                                             | `setup.NPCNameList`                                                                                          |
| `bodyPartdescription()`                                       | `describeBody()`                                                                                             |
| `npc.fluids.reduce(name, part, n)`                            | `npc.fluids.add(name, part, -n)`                                                                             |
| `maplebirch.npc.fluids.decay`, `maplebirch.weather`, `notice` | `maplebirch:decayFluids`, `maplebirch:refreshWeather`, `maplebirch:notice`                                   |

> [!IMPORTANT]
> This branch targets DoL 0.5.14.x. The framework leaves old fields untouched. Mod authors can explicitly use `tool.migration` on their own data.

## Events and initialization

The old names below have been removed. See [framework events](core/events.md#subscriptions) for call order and arguments.

| Previous name                                                                                 | 5.7.x                                                                                                        | Purpose                                                                               |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| `FrameworkHost`                                                                               | `Host`                                                                                                       | The instance property remains `maplebirch.host`.                                      |
| `FrameworkInfra`                                                                              | `Infra`                                                                                                      | The instance property remains `maplebirch.infra`.                                     |
| `FrameworkServices`                                                                           | `Services`                                                                                                   | The instance property remains `maplebirch.services`.                                  |
| `tool.zone.install()`                                                                         | Remove this call. The DoL entry installs passage handling.                                                   | Use `tool.addTo()` to fill an existing zone.                                          |
| `CoreEvents`                                                                                  | `EventMap`                                                                                                   | Import this type to look up callback arguments by event name.                         |
| `:addon:afterEarlyLoad`                                                                       | `:addon:early`                                                                                               | Early script loading has finished.                                                    |
| `:addon:preparePatch`                                                                         | `:addon:prepare`                                                                                             | Runs before processing mod configuration.                                             |
| `:addon:beforePatch`                                                                          | `:addon:zones`                                                                                               | Apply zone edits. Use `:import` to contribute edits before this step.                 |
| `:addon:patchStart`                                                                           | `:addon:patch`                                                                                               | Start merging game scripts.                                                           |
| `:addon:afterPatch`                                                                           | `:addon:patched`                                                                                             | Runs after merging.                                                                   |
| `:addon:afterPreload`                                                                         | `:addon:preload`                                                                                             | Preloading is complete.                                                               |
| `:rest-options`                                                                               | `:options`                                                                                                   | Receive `reset` or `restore` after a successful operation.                            |
| `tool.zone.onInit(...)`, `tool.onInit({ init })`, `tool.onInit({ name, func })`               | `tool.onInit(fn)` or `tool.onInit('WidgetName')`                                                             | Functions share the queue with `once(':storyinit', fn)`. Strings go to the Init zone. |
| `npc.vanillaInit`, `npc.vanillaInject`                                                        | Listen for `:npcInit` and `:npcInject`                                                                       | Vanilla macros trigger these automatically.                                           |
| `DoLX.PreservedTraits`                                                                        | `DoLX.Transformations.PreservedTraits`                                                                       | Includes shared and DoLX-specific traits                                              |
| `DoLX.extend`                                                                                 | `DoLX.Transformations.extend`                                                                                | The active branch's cleanup hook calls this automatically                             |
| `DoLP.Transformations.AnimalTransforms`, `AnimalMacros`, `HistoryTransforms`, `BuildUpdaters` | `animalTransforms`, `animalMacros`, `historyTransforms`, `buildUpdaters` on `maplebirch.char.transformation` | Read the merged rules for the current game at `:storyready`                           |

Callbacks that ignore arguments still work. `:variable` receives the vanilla macro name, `:language` receives the language code and `:onWeather` receives the previous and incoming indices on vanilla weather changes. Registering the same function with `once()` and `on()` for one event returns `false` on the second call.

## Dynamic events and data extensions

Here `dynamic` means `maplebirch.dynamic` and `patch` means `maplebirch.tool.patch`. Members in the same cell share the prefix. Keep the argument order. If you already call the `State`, `Time` or `Weather` manager directly, replace `register` and `unregister` with `add` and `remove`.

| Previous API                                                                          | 5.7.x API                                                                                                                                             |
| ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dynamic.regStateEvent` / `delStateEvent`                                             | `dynamic.State.add` / `remove`                                                                                                                        |
| `dynamic.regTimeEvent` / `delTimeEvent`                                               | `dynamic.Time.add` / `remove`                                                                                                                         |
| `dynamic.regWeatherEvent` / `delWeatherEvent`                                         | `dynamic.Weather.add` / `remove`                                                                                                                      |
| `dynamic.trigger`                                                                     | `dynamic.State.trigger`                                                                                                                               |
| `dynamic.StateEvents` / `TimeEvents`                                                  | `dynamic.State.events` / `dynamic.Time.events`                                                                                                        |
| `dynamic.timeTravel`                                                                  | `dynamic.Time.timeTravel`                                                                                                                             |
| `dynamic.addWeather`                                                                  | `dynamic.Weather.addWeatherData`                                                                                                                      |
| `patch.addTraits` / `traitsData` / `injectTraits`                                     | `patch.traits.add` / `data` / `inject`                                                                                                                |
| `patch.configureLocation` / `locationData` / `applyLocation`                          | `patch.location.configure` / `data` / `apply`                                                                                                         |
| `patch.addBodywriting` / `deleteBodywriting` / `bodywritingData` / `applyBodywriting` | `patch.bodywriting.add` / `delete` / `data` / `apply`                                                                                                 |
| `patch.addFish` / `addBait` / `configureFishingLocation` / `applyFishing`             | `patch.fishing.add` / `addBait` / `configure` / `apply`                                                                                               |
| `patch.fishData` / `fishingLocationData`                                              | `patch.fishing.data` / `locations`                                                                                                                    |
| Generated `foodstuff.index`                                                           | Read `setup.foodstuff[key]` and `V.foodstuff[key]` by key. Use [`patch.foodstuff.consume`](patch/items.md#buying-and-consuming-items) for story costs |
| `npc.Sidebar.appearance.colours`                                                      | `char.colours(kind, current)` for shared player and NPC palettes                                                                                      |
| `patch.addFoodstuff` / `foodstuffData` / `applyFoodstuff`                             | `patch.foodstuff.add` / `data` / `apply`                                                                                                              |
| `patch.addAntiques` / `antiquesData` / `injectAntiques`                               | `patch.antiques.add` / `data` / `inject`                                                                                                              |
| `patch.addTips` / `tipsData` / `applyTips` / `injectTips`                             | `patch.tips.add` / `data` / `apply` / `inject`                                                                                                        |
| `patch.set` / `slot` / `slots`, `patch.clothes`                                       | [`char.clothes.set` / `slot` / `slots`](char/model.md#clothing-and-equipment-slots). Keep file settings in `params.framework.clothes`                 |

- For [custom Patch extensions](patch/catalog.md#custom-data-extensions), remove `legacy` and use `patch.extension.method`. Extensions may share method names such as `add`. Each extension needs a unique name that doesn’t collide with a Patch member.
- Fill [save defaults](core/events.md#save-and-load) in `:variable`. A new game runs it on the opening screen and again after confirmation. Use `??=` to preserve choices.
- For [custom clothing slots](char/model.md#equipment-slots), use the DoL 0.5.14.1 widgets `wardrobeWearItem` and `wardrobeTakeOff` and remove the old wardrobe selection variables.

## Macros and characters

> [!WARNING]
> SugarCube provides `<<remember>>`. Change only legacy NPC memory calls to `<<npcRemember>>`.

| Previous use                                                             | 5.7.x                                                                                                                                                                 |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Installation phases such as `'storyinit'`                                | Short names still work. The final argument also accepts `:variable`, `:passageend` or custom events, following [once timing](tool/macros.md#installation-timing).     |
| Assuming `V.maplebirch.player.clothing` exists                           | New games skip this empty object. Existing data survives. Read worn items from `V.worn` and initialize extensions on [`:variable`](core/events.md#extending-vplayer). |
| `combat.CombatAction`                                                    | [`combat.actions`](combat.md#combat-actions). Keep the existing `reg`, `modify` and `remove` calls                                                                    |
| `npc.vanillaNPCConfig`, `npc.applyStatDefaults`                          | Create a character with `npc.add` and add social stats with `npc.addStats`.                                                                                           |
| `char.patchCanvasModel`, `char.faceStyleImagePaths`, `char.faceStyleMap` | Add layers with `char.use` and masks with `char.mask`. Package [face images](char/model.md#face-styles-and-demeanours) by folder.                                     |
| Checking `npcPregnancyEnabled` for named NPCs                            | 0.5.14.1 checks `nnpcPregnancyEnabled`. See [NPC pregnancy](npc/profile.md#pregnancy-and-cycles) for eligibility and lists.                                           |

## Translation keys

Update direct calls to `maplebirch.t()` and language macros that use the old keys. The common keys `import`, `export` and `reset` stay the same.

| Old key                                                               | 5.7.x                                                |
| --------------------------------------------------------------------- | ---------------------------------------------------- |
| `reset defaults` / `save current settings` / `restore saved settings` | `settings.reset` / `settings.save` / `settings.load` |
| `traditional` / `gentle`                                              | `face.traditional` / `face.gentle`                   |
| `low ombré` / `high ombré`                                            | `hair.gradient.low` / `hair.gradient.high`           |
| `Push tail back`                                                      | `tf.tail.back`                                       |
| `male` / `female` / `neutral`                                         | `npc.male` / `npc.female` / `npc.neutral`            |
| `farmer` / `English teacher`                                          | `npc.title.farmer` / `npc.title.englishTeacher`      |
| `General Traits`                                                      | `trait.general`                                      |

> [!TIP]
> Use `maplebirch.auto(npc.title)` for titles supplied by the game. For ambiguous text, choose the key for the context. Both `npc.tone.golden` and `colour.golden` display “Golden” in English, but the Chinese labels differ.

## DoL 0.5.14.1 changes

| Previous usage                                                                         | Recommended in 5.7.x                                                                                                                                                          |
| -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Determine romance eligibility from `$robinromance`, `$kylarenglish` or `$farm_stage`   | Call the game's `isPossibleLoveInterest(name)`. Omit `romance` when adding stats to an existing NPC to keep the native rules                                                  |
| `partners` in `$gwylanSeen`                                                            | Call `Memories.Gwylan.has("loveInterest")` after `variablesStart2` or `backComp`                                                                                              |
| Additional story flags                                                                 | Use [`<<npcRemember>>` and `<<npcRecall>>`](npc/memory.md) directly. Scripts can use `npc.memory(name).add(key)` for a first occurrence or `record` for counts and timestamps |
| Script replacements for Robin, Sydney, Kylar, Bailey or Gwylan schedules               | [`npc.Schedule.get(name).bind().when(...)`](npc/schedule.md) can inspect `date.original` before changing the result                                                           |
| `npc.lineage`, `npc.species`                                                           | [`npc.addType(type, config)`](npc/profile.md#types-and-defaults). Use vanilla `type` on NPCs and `species` on children                                                        |
| `npc.types.add`, `npc.types.apply`                                                     | `npc.addType(type, config)`, `npc.setType(person, type)`. Use `npc.types.get(type)` to look up the definition.                                                                |
| Social lists such as `npc.type.importantNPCs`                                          | `npc.groups.importantNPCs`, `npc.groups.specialNPCs`, `npc.groups.loveInterestNpcs`                                                                                           |
| `npc.scene.get()`, `scene.list`                                                        | `V.NPCList[V.index]`, `V.NPCList`                                                                                                                                             |
| `npc.profile(name).data`                                                               | Use `C.npc[name]` for the live record. [Profiles](npc/profile.md#character-lookup) are snapshots.                                                                             |
| `npc.Pregnancy`, `params.npc.Pregnancy`                                                | [`npc.add(data, { pregnancy })`](npc/profile.md#pregnancy-and-cycles) and native records                                                                                      |
| Schedule IDs and ordering                                                              | [`when(condition, location)`](npc/schedule.md) in declaration order. Delete with `remove(condition)`                                                                          |
| Replacing hints with `difficulty`                                                      | Hints now append. Use [`base`](combat.md#combat-actions) to reuse vanilla checks for a new value                                                                              |
| `schedule.location`                                                                    | Still returns a string. Read both location and activity with [`schedule.current`](npc/schedule.md)                                                                            |
| Player fields                                                                          | Use `V.player.myMod ??= {}` in [`:variable`](core/events.md#subscriptions)                                                                                                    |
| `$player.virginity.handholding`                                                        | The game migrates it to `$player.heldHandsWith`. Call `<<holdHands "LibraryClerk" "romantic">>` in the scene                                                                  |
| Writing love interest slots                                                            | Check eligibility with `isPossibleLoveInterest`, membership with `isLoveInterest` and use `<<loveInterestAdd>>` or `<<loveInterestRemove>>`                                   |
| `bodydata`, `outfits`, `Seen`, `FirstSeen` on `V.maplebirch.npc.libraryclerk`          | Use `C.npc.LibraryClerk` for body and outfits, `Memories.LibraryClerk` for memories and the corresponding `V` fields for story variables                                      |
| `clothes`, `location` on that object                                                   | `maplebirch.npc.Clothes.wardrobe.worn("LibraryClerk")` and `maplebirch.npc.Schedule.get("LibraryClerk").location`                                                             |
| Iterating `Object.keys(C.npc)`                                                         | Use `setup.NPCNameList` for names in game order and `V.NPCName` for the current save’s records.                                                                               |
| `$options.maplebirch.npcsidebar.tan`, `nnpc.tan`                                       | Use `C.npc[name].skincolour` (0–100). In [transformations](npc/sidebar.md#npc-transformations), use `nnpc.skincolour` for the current render.                                 |
| `$maplebirch.npc_fluid_seconds`, `npc.fluids.advance()`                                | The game clock replaces the saved remainder. Set `$options.maplebirch.npcsidebar.fluid_minutes` in game minutes, default 60.                                                  |
| `npc.Sidebar.hair_type(type)`                                                          | `npc.Sidebar.hairStyles(type)` returns the side or fringe choices. Saved `hair_side_type` and `hair_fringe_type` are unchanged.                                               |
| `npc.Sidebar.init`, `npc.Sidebar.config`                                               | Renamed to `mount` and `loadAssets`. Keep `params.npc.Sidebar.config` in `boot.json`.                                                                                         |
| `npc.social.init`, `fill`, `update`                                                    | The framework calls `bindRelations`, `fillStats` and `collectGroups`, respectively. Mods still use `npc.add` and `npc.addStats`.                                              |
| `npc.Clothes.init()`                                                                   | The framework calls `outfitSets.addDefaults()` and `wardrobe.loadBuiltin()` during `Init`. Mods use `npc.Clothes.outfitSets.add` or `wardrobe.load`.                          |
| `new npc.NamedNPC(manager, data)`                                                      | The constructor takes only `data`. Use `npc.add(data, config)` to add characters                                                                                              |
| Static `npc.NamedNPC` helpers, `npc.injectModNPCs()`, `npc.data.get(name).Patch`       | Call `npc.add` by `preInit`. Read declared fields in `npc.data.get(name).Data` and live state in `C.npc[name]`                                                                |
| `transformation._transform`, `_transformationAlteration`, `_transformationStateUpdate` | Use `<<transform>>`, `<<transformationAlteration>>`, `<<transformationStateUpdate>>`. The game handles native decay and history                                               |
| `$winterHint` and `$antiquemoney`                                                      | Use `$museum.antiqueHint` and `$antiqueMoney`. The `antiqueHint` field is absent when there is no current hint                                                                |
| Old shop filter widget                                                                 | Removed the wrapper. The 0.5.14.1 shop and wardrobe share `getClothingTraitOptions`. Provide `setup.shopDetails` entries for visible traits                                   |

At `:storyinit`, the framework selects one compatibility branch in priority order, DoLX, NewWorld, then DoLP. DoLX version strings also include DoLP. Only the DoLX rules run in that case. Mods do not need to install a branch manually.

[Events and saves](core/events.md) · [NPC memories](npc/memory.md)
