# Zone directory

[Guide index](../README.md) · [中文](../../CN/ui/zones.md) · [Configuration and examples](zone-config.md)

Use `MenuBig` for a full-width button below Social. Use `MenuSmall` for a row of buttons below Stats and Feats. [Copy the sidebar example](zone-config.md#sidebar-buttons).

[Sidebar](#sidebar) · [Menus and journal](#menus-and-journal) · [Passages and links](#passages-and-links) · [Characteristics](#characteristics) · [Social](#social) · [Initialization and NPCs](#initialization-and-npcs)

The DoL build has 36 zones. Copy the first column into `addto` in `boot.json` or pass it as the first argument to `maplebirch.tool.addTo`. IDs are case-sensitive.

## Sidebar

Once gameplay begins, the sidebar buttons appear in this order. Your widget supplies the buttons at the marked positions.

```text
┌─────────────────────────────┐
│       Characteristics       │
│            Social           │
│           MenuBig           │
├──────────────┬──────────────┤
│    Traits    │   Journal    │
│    Stats     │    Feats     │
├──────────────┴──────────────┤
│          MenuSmall          │
└─────────────────────────────┘
```

| Zone ID                   | Where it appears                                                                                 | Typical content                                            |
| ------------------------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------- |
| `MenuBig`                 | After Social, before Traits and Journal. Shares the `!$alternateCharacter` condition with Social | One full-width `<<lanButton>>`                             |
| `MenuSmall`               | A new row below Stats and Feats, already wrapped in `sidebarButtonSplit`                         | Two adjacent buttons without extra wrappers or line breaks |
| `CaptionDescription`      | After the quest marker, before the clothing description                                          | A quest objective or location hint                         |
| `CaptionAfterDescription` | After the clothing and body descriptions, before `<<goo>>`                                       | An equipment note                                          |
| `StatusBar`               | Inside the meters, before `<<allurecaption>>`                                                    | A value or progress bar                                    |
| `HintMobile`              | Inside the mobile panel, before the game checks whether to show its meters                       | A hint independent of the meter setting                    |
| `MobileStats`             | After the mobile meters when `$options.sidebarStats` differs from `"disabled"`                   | A value that follows the meter setting                     |

> [!NOTE]
> DoL draws the in-game sidebar when `$intro is 0`. Both `Start` and `Start2` skip the mobile panel. Sidebar widgets can run repeatedly as the game redraws. Read values while rendering and grant rewards on click.

## Menus and journal

| Zone ID       | Open                   | Content position                                                                                            |
| ------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------- |
| `Options`     | Options → Mod Settings | Below the framework settings. Initialize values early because players can open this tab on the title screen |
| `Information` | Options → Information  | After game and framework information                                                                        |
| `Cheats`      | Cheats → Mod Cheats    | Inside the mod tab when the game makes Cheats available                                                     |
| `Statistics`  | Stats → Mod Statistics | Inside the mod tab. Use `Statistics` for the button labelled Stats                                          |
| `Journal`     | Journal                | Below the divider at the end of the main journal. Inventory and Notes use separate views                    |
| `CloudSave`   | Saves → Cloud Save     | After the cloud save panel. Requires the [Cloud Save service](../utils/services.md#cloud-saves)             |

`passage` matches the story passage. If the player opens Options from the bedroom, use `"Bedroom"` as the filter.

## Passages and links

| Zone ID          | Where it appears                                     | When to use it                                                                            |
| ---------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `Header`         | End of `PassageHeader`, above the body               | Works even without links                                                                  |
| `BeforeLinkZone` | Before the first visible link line                   | Introduce the choices                                                                     |
| `CustomLinkZone` | Before a specific link line                          | `0` selects the first, `-1` the last. See [link positions](zone-config.md#link-positions) |
| `AfterLinkZone`  | End of `#passage-content`                            | Appears after any text following the last link                                            |
| `Footer`         | Start of `PassageFooter`, outside the body container | Works even without links                                                                  |

All three link zones require a visible `.macro-link` in the passage body. For a message on a page without choices, use `Header` or `Footer`.

## Characteristics

| Zone ID                  | Position in the original page                               | Output                          |
| ------------------------ | ----------------------------------------------------------- | ------------------------------- |
| `CharaDescription`       | After body writing, before Core Characteristics             | Character description           |
| `DegreesBonusDisplay`    | After core values are prepared, before Purity renders       | Silent, adjust display settings |
| `DegreesBox`             | End of Core Characteristics                                 | Another card                    |
| `SkillsBonusDisplay`     | After skill values are prepared, before Skulduggery renders | Silent, adjust display settings |
| `SkillsBox`              | After Housekeeping                                          | Another skill card              |
| `SubjectBoxBonusDisplay` | After subject values are prepared, before Science renders   | Silent, adjust display settings |
| `SchoolSubjectsBox`      | After History at the end of the subject list                | Another subject card            |
| `SchoolMarksText`        | After the overall school performance text                   | A note on grades                |
| `WeaponBox`              | End of the Weapon Skills list                               | Another weapon skill card       |

## Social

| Zone ID            | Position in the original page                                  | Output                                     |
| ------------------ | -------------------------------------------------------------- | ------------------------------------------ |
| `ReputationModify` | After reputation values are prepared, before Police renders    | Silent, adjust reputation display settings |
| `Reputation`       | After Wolves, inside the reputation list                       | Another reputation entry                   |
| `FameModify`       | After fame values are prepared, before the first entry renders | Silent, adjust fame display settings       |
| `Fame`             | After Overall, before the nickname summary                     | Another fame entry                         |
| `StatusSocial`     | End of the Social page, outside the Fame section               | An independent note                        |

> [!TIP]
> The five silent zones run inside `<<silently>>`. To display text on Social, choose `Reputation`, `Fame` or `StatusSocial`. For a stat tied to a particular NPC, see [NPC memory and social stats](../npc/memory-and-social.md).

## Initialization and NPCs

| Zone ID     | When it runs                                                                                   | How to use it                                                                             |
| ----------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `Init`      | End of `StoryInit`, after the framework fires `:storyinit`                                     | Run a setup widget once. New-game variables may be unavailable                            |
| `State`     | After `gameStartOnly`, `variablesStart2` or `backComp` and the corresponding `:variable` event | Fill missing save defaults. It can run more than once during startup. Output is discarded |
| `NPCinit`   | After `<<initnpc>>` initializes a named NPC whose `init` was `0` on entry                      | Handle first-time setup. Listen to `:npcInit` for the name                                |
| `NPCinject` | After `<<npc>>` puts a named NPC in the active scene slot                                      | Handle each appearance. Listen to `:npcInject` for name and slot                          |

[Initialization examples](zone-config.md#initialization-and-callbacks) · [Lifecycle](../core/lifecycle.md) · [Named NPCs](../npc/named-npc.md)

## Troubleshooting

Inspect installed zones and preview the filtered markup in the browser console.

```javascript
const { zone } = maplebirch.tool;
console.log(Object.keys(zone.data));
console.log(zone.play('MenuBig', 'Bedroom'));
console.table(zone.play('CustomLinkZone', 'Bedroom'));
```

- Missing zone? Check case and spelling, for example `MenuBig`. The older `simpleFrameworks.addto` accepts `ModMenuBig` and `ModMenuSmall`. Use `MenuBig` and `MenuSmall` in framework configuration.
- Markup exists but nothing appears? Check the conditions above, silent zones and [passage filters](zone-config.md#passage-filters). `play` previews the markup without refreshing the page.
- If another mod changes the target, inspect the [patch report](../core/resources-and-diagnostics.md#patch-reports). For changes outside these positions, see [source patches](source-patch.md).
