# NPC portraits and appearance

[Guide index](../README.md) · [中文](../../CN/npc/appearance.md)

Choose a static portrait, artist layers, or the player model. To change outfits rather than rendering mode, see [NPC outfits](clothes.md).

[Static portraits](#static-portraits) · [Layered artist models](#layered-artist-models) · [Appearance settings](#appearance-settings) · [Player model and wardrobe](#player-model-and-wardrobe) · [Preview two portraits](#preview-two-portraits) · [Display troubleshooting](#display-troubleshooting) · [NPC transformations](#npc-transformations)

## Overview

```mermaid
flowchart TD
  A["Complete image"] --> D["Static portrait"]
  B["Independent image parts"] --> E["Artist layers"]
  C["Reuse vanilla parts"] --> F["Player model"]
```

## Quick example

**twee/alex-preview.twee** (Configure [wardrobe rules](clothes.md) or artwork for Alex. Enable Show NPC Portraits and Use Player Model, then enter this passage in game.)

```twee
:: Alex Portrait Preview
<<npc "Alex">>
<<set C.npc.Alex.blush to 2>>
<<updatesidebarimg>>
<<link [[Return to the bedroom|Bedroom]]>><</link>>
```

## Portrait modes and character settings

### Display modes

[Introduce the NPC into the scene](named-npc.md#registering-and-introducing-named-npcs) before testing. Registering artwork or scheduling a visit alone won’t put the character on screen. The player model shows named NPCs first and can fill spare slots with ordinary NPCs.

| Method                   | Resources                                                   | Settings                                                 |
| :----------------------- | :---------------------------------------------------------- | :------------------------------------------------------- |
| Complete static portrait | `img/ui/nnpc/<npc>/` or in-game import                      | Uncheck “Use Player Model” and select the NPC's image    |
| Artist layer model       | Image configuration loaded by `Sidebar.config`              | Uncheck “Use Player Model” and select that configuration |
| PC model                 | Native body assets, NPC appearance and the sidebar wardrobe | Select “Use Player Model”                                |

**Show NPC Portraits** controls the sidebar. **Show NPC Pets** works independently.

Both share the same appearance. A named NPC needs a supported model and a matching wardrobe template. If either is missing, the framework tries the selected layered or static portrait. With no usable artwork, the next eligible NPC takes the spot.

Each character uses one drawing method at a time.

The **Portrait** picker lists NPCs with installed artwork. It defaults to the first available portrait.

You can pick a number before the game assigns pronouns. If that number has no matching image in play, the sidebar uses the first matching portrait.

Choose **None** to hide that NPC’s flat and layered artwork. Appearance exports preserve this choice.

Use **Named NPC Settings** to edit [individual appearances and exchange files](#appearance-settings). For a fully illustrated character, see [artist layers](#layered-artist-models).

Named characters keep their appearance in `V.NPCName`. Scripts can read it through `C.npc[name]`.

Ordinary NPCs use the current scene slot. Two characters on screen can have different skin and face settings.

The game still manages `skincolour` (0–100) and the special skin colour for ghosts.

```mermaid
flowchart TD
  A["Named and ordinary NPCs in the scene"] --> B{"Sidebar or pets enabled?"}
  B -- "No" --> X["Hidden"]
  B -- "Yes" --> C{"Player model enabled and supported?"}
  C -- "Yes" --> M{"Ordinary NPC or matching wardrobe template?"}
  M -- "Yes" --> D["Render NPC appearance + transformations + wardrobe"]
  M -- "No" --> E
  C -- "No" --> N{"Named NPC?"}
  N -- "No" --> X
  N -- "Yes" --> E{"Selected portrait?"}
  E -- "Sidebar.config" --> F["Render artist layer config"]
  E -- "Sidebar.image" --> G["Render static portrait"]
  E -- "none" --> X
```

### Static portraits

#### Image directories

**Give an existing NPC a portrait**

1. In **Options → Mod Settings → Maplebirch Framework**, select **Export**. Even with no portraits installed, the ZIP has a folder for each named NPC in your game.
2. Unzip it and add your image, for example `img/ui/nnpc/robin/default.png`. Use a different filename for each additional choice.
3. Zip just the `img/` folder and select **Import** on the same page. This adds images and keeps your current settings. An image at the same path replaces the previous one.
4. Enable **Show NPC Portraits**, disable **Use Player Model** and choose the image under **Portrait**. Visit a scene with Robin to see it.

> [!TIP]
> Use **Import** for an image-only ZIP. No `boot.json` is needed. Images stay in this browser. Export again to move them to another device.

**Ship portraits with a mod**

Use BeautySelectorAddon (BSA) for images distributed with a mod. Place `boot.json` and `img/` at the root of the mod ZIP.

```text
MyMod.mod.zip
├── boot.json
├── framework.js
├── scenes.twee
└── img/ui/nnpc/libraryclerk/
    ├── default.png
    └── happy.png
```

| What you see                         | What to do                                                                                           |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| `MyMod/boot.json`                    | Open `MyMod/` and rezip its contents                                                                 |
| `boot.json` beside `img/`            | Check `nam`, the portrait directory and filenames                                                    |
| Images but no character in the scene | [Register the NPC](named-npc.md) in `framework.js` and use `<<npc "LibraryClerk">>` in `scenes.twee` |

#### Asset declarations

List both images in the top-level `additionBinaryFile` array in `boot.json`. Append the paths if the array already exists.

```json
{
  "additionBinaryFile": [
    "img/ui/nnpc/libraryclerk/default.png",
    "img/ui/nnpc/libraryclerk/happy.png"
  ]
}
```

Add the following framework entry to `addonPlugin`. Use NPC names in `image`.

```json
{
  "modName": "maplebirch",
  "addonName": "maplebirchAddon",
  "modVersion": ">=5.7.0",
  "params": {
    "script": ["framework.js"],
    "npc": {
      "Sidebar": {
        "image": ["LibraryClerk"]
      }
    }
  }
}
```

`tweeFileList` remains a top-level `boot.json` field handled by ModLoader.

The framework lists the filenames in `img/ui/nnpc/` without their extensions. You can select `default` or `happy`. Changing the NPC’s mood does not switch images automatically.

#### In-game settings

1. Load the mod and enter a scene where LibraryClerk is present.
2. Open **Options → Mod Settings → Maplebirch Framework** and enable **Show NPC Portraits**.
3. Uncheck **Use Player Model**. Select `LibraryClerk` and choose `default` or `happy` under **Portrait**.
4. Choose **None** (`none`) to hide this portrait.

> [!IMPORTANT]
> The manual selectors list named NPCs in the scene. Ordinary NPCs fill spare positions automatically. Two guards with the same description can appear together. Temporary slot numbers stay out of settings.

Automatic selection starts with the most recent named NPC. It skips anyone with no usable model or selected image.

**Show a Second NPC** raises the limit to two. Select **Mirror** beside either NPC to flip that portrait horizontally without changing its offsets. The setting stays with the slot when the character changes.

**Portrait Layer** places both NPCs in front of or behind the player. Where the two NPCs overlap, the first NPC appears in front of the second.

#### Image lookup order

Supported extensions are `png`, `jpg`, `jpeg`, `gif` and `webp`.

```text
img/ui/nnpc/libraryclerk/default.png
img/ui/nnpc/libraryclerk/female/pale/default.png
img/ui/nnpc/libraryclerk/male/dark/default.png
```

Pronouns `m` and `f` select `male` and `female`. The character’s `skinShade` selects `dark` for a dark shade and `pale` for other shades.

Lookup tries the matching folder and shade, then a generic image directly under the character folder, then another shade in the same folder. An unknown pronoun uses only the generic image.

A missing match leaves the portrait hidden.

### Layered artist models

**One outfit can show up to nine images at once.** There is one base image in `body` and eight independent slots. Each slot shows zero or one image.

There is no fixed limit on the length of each candidate list. Twenty entries each in `head` and `face` still give you one head and one face at a time.

| Field                   | Input           | Typical content              |
| ----------------------- | --------------- | ---------------------------- |
| `body`                  | One path        | The base figure              |
| `head`                  | Candidate array | Hair or a complete headpiece |
| `face`                  | Candidate array | A face with eyes and a mouth |
| `neck`                  | Candidate array | A scarf or necklace          |
| `upper`, `lower`        | One array each  | Top and bottoms              |
| `legs`, `feet`, `hands` | One array each  | Socks, shoes and gloves      |

> [!TIP]
> Put three hairstyles in `head` and four expressions in `face` for twelve combinations from seven images. Hair and a hat in the same slot compete for that slot. To wear both, draw them together or add a [separate canvas layer](../char/model.md).

#### Layer configuration fields

| Field                        | Value                                                                                                                                                                                                      |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`                       | Required. Use one named NPC’s `nam` per object                                                                                                                                                             |
| `key`                        | Outfit identifier for this character. Defaults to `modName_fileName` without the extension. Multiple objects in one file get a zero-based suffix. A later entry with the same key replaces the earlier one |
| `body`                       | Base image path in the ZIP. Omit to skip a separate base image                                                                                                                                             |
| Eight parts including `head` | Supply each candidate array at the object root. Each part independently selects its first matching image                                                                                                   |
| `img`                        | Required on each candidate. Path relative to the ZIP root                                                                                                                                                  |
| `cond`                       | Omit for an unconditional match. Use a boolean, JS expression string or array of conditions that must all pass                                                                                             |
| `zIndex`                     | Number or `'auto'` (default). Sets stacking order independently of candidate priority                                                                                                                      |

#### Switching face layers

In `boot.json`, put the following inside the framework's `addonPlugin` entry under `params`. This example assumes you have already added `LibraryClerk`.

```json
{
  "npc": {
    "Sidebar": {
      "config": ["data/npc/libraryclerk.yaml"]
    }
  }
}
```

`data/npc/libraryclerk.yaml` can contain one object or an array of configurations. JSON also works.

Paths start at the root of the mod ZIP. Align the transparent layers to the same canvas.

```yaml
name: LibraryClerk
key: library
body: img/npc/libraryclerk/body.png
head:
  # Either condition puts the hat on.
  - img: img/npc/libraryclerk/hat.png
    cond: 'V.myMod?.onDuty === true || V.myMod?.outside === true'
  - img: img/npc/libraryclerk/hair.png
face:
  # Check tears first so the smile cannot take precedence.
  - img: img/npc/libraryclerk/tears.png
    cond: 'C.npc.LibraryClerk.tears > 0'
  - img: img/npc/libraryclerk/smile.png
    cond:
      - "C.npc.LibraryClerk.facevariant === 'sweet'"
      - 'C.npc.LibraryClerk.love >= 30'
  - img: img/npc/libraryclerk/calm.png
```

Enable **Show NPC Portraits**, turn off **Use Player Model**, and pick `library` for the clerk. Test while the clerk is in the scene.

Your mod supplies the `onDuty` and `outside` flags.

```javascript
// After a successful attempt to comfort the clerk, the next draw can test both smile conditions.
C.npc.LibraryClerk.tears = 0;
$.wiki('<<updatesidebarimg>>');

// Check which face actually won.
const art = maplebirch.npc.Clothes.art;
console.log(art.parts); // All eight optional slots
console.log(art.keys('LibraryClerk'));
console.log(art.get('LibraryClerk', 'library')?.parts.face?.img);
```

> [!IMPORTANT]
> The first matching `cond` wins in each slot. Put an unconditional fallback last. If none matches, the slot stays empty. Arrays require every condition to pass. Use `||` within one expression for alternatives. Conditions may run again on redraw, so update story state in the passage.

- Each candidate needs `img`. Use an array even for a single candidate. Only `body` takes a path directly.
- Give each outfit a stable `key`. A later entry with the same NPC and key replaces the earlier one. Without a key the framework combines the mod name and file stem, adding a zero-based index for multiple entries. Reserve `none` for the off option.
- Omit `zIndex` or set it to `auto` to follow the slot and actor order. A number sets an absolute canvas depth. A quoted number has no effect. Depth never adds another image to the same slot.
- Use `cond` to respond to demeanour, blush or tears in artist images. The player model applies the game's separate makeup and tear layers automatically.

### Appearance settings

Pick the character in **Named NPC Settings** (具名NPC设置). Each character keeps separate settings.

| 简中界面    | English UI     | Example value                      |
| ----------- | -------------- | ---------------------------------- |
| 肤色        | Skin Tone      | `skincolour: 40`                   |
| 基础肤色    | Skin Undertone | `skinTone: "r"` warm               |
| 肤色明暗    | Skin Shade     | `skinShade: "medium"`              |
| 脸型        | Face style     | `facestyle: "default"`             |
| 仪态        | Demeanour      | `facevariant: "sweet"`             |
| 瞳色        | Eye Colour     | `eyeColour: "light blue"`          |
| 发色        | Hair Colour    | `hairColour: "copperbrown"`        |
| 面部雀斑    | Face Freckles  | `faceFreckles: true`               |
| 身体雀斑    | Body Freckles  | `bodyFreckles: "upper"` upper body |
| 脸红 / 泪水 | Blush / Tears  | `blush: 2` / `tears: 0`            |

- Pick a face style first, then a supported demeanour. A gold underline marks the active style.
- Eye Colour sits below Demeanour and Hair Colour below Hair Style. **Randomise** picks a colour immediately.
- Pick a makeup swatch or use **Remove** to clear that item. NPCs use none of the player’s supplies.

> [!TIP]
> To add faces and demeanours, [ship `img/face/` with a mod](../char/model.md#face-style-directories) or use **Import** to try a ZIP in your own game.

#### Changing appearance in a passage

| Setting         | Fields                                                                    | Values                                                                                                                                                  |
| --------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Skin            | `skincolour`, `skinTone`, `skinShade`                                     | Original slider 0–100. Undertones are `''`, `r`, `g`, `y`, `b` for neutral, warm, golden, olive and cool. Shades are `light`, `medium`, `dark`, `gyaru` |
| Face            | `facestyle`, `facevariant`                                                | Use `setup.faceStyleOptions` and `setup.faceVariantOptions[facestyle]`. Changing style resets the demeanour                                             |
| Hair and eyes   | `hairColour`, `eyeColour`                                                 | Use keys from `setup.colours.hair_map` and `setup.colours.eyes_map`, such as `copperbrown` and `light blue`. Hair also accepts `mousy` and `chestnut`   |
| Freckles        | `faceFreckles`, `bodyFreckles`                                            | Boolean for the face. Use `none`, `upper` or `full` for the body                                                                                        |
| Makeup          | `lipstick_colour`, `eyeshadow_colour`, `mascara_colour`, `blusher_colour` | Use the game's colour keys for the first three and `rosy pink` for blusher. Clear with an empty string                                                  |
| Blush and tears | `blush`, `tears`                                                          | Independent integer levels 0–5 and 0–4. Zero hides the layer. Set them in the menu or in a passage                                                      |
| Placement       | `ears_position`, `hair_position`                                          | Use `front` or `back` for the ears and side hair                                                                                                        |

```javascript
// Keep Alex's outfit and hairstyle while changing the face and colours.
Object.assign(C.npc.Alex, {
  facestyle: 'default',
  facevariant: 'sweet',
  eyeColour: 'light blue',
  hairColour: 'copperbrown',
  faceFreckles: true,
  bodyFreckles: 'upper',
  lipstick_colour: 'pink',
  blush: 2,
  tears: 0
});
$.wiki('<<updatesidebarimg>>');
```

#### Import and export

A preset bundles player face settings, shared display settings, and named NPC looks. Import first validates that the receiving game has the referenced people and appearance assets.

Use **Export** above **Portrait Layer**. The file records the player's face style and demeanour, shared portrait settings, named NPC appearances and portrait selections.

The ZIP includes `appearance.json`, portrait folders, manually imported static portraits and the imported face images currently in use. **Import** also accepts a standalone JSON file.

> [!NOTE]
> A ZIP without `appearance.json` adds choices without changing anyone’s current selection. See [face images and a player-only example](../char/model.md#face-styles-and-demeanours). Scene NPCs, clothing, story state, the fluid interval and images bundled with mods are excluded. Install the original portrait packs separately.

```javascript
const appearance = maplebirch.npc.Sidebar.appearance;
const text = appearance.export(); // Settings only, useful for a temporary snapshot.
appearance.import(text); // Validates before applying. For a ZIP, use await appearance.load(file).
$.wiki('<<updatesidebarimg>>');
```

### Player model and wardrobe

PC models read current NPC appearance, framework transformations and the sidebar wardrobe. Named NPCs use [wardrobe rules](clothes.md) to select an outfit. Ordinary NPCs can still match assets to their current clothing.

| `Sidebar` field | Loads                             |
| :-------------- | :-------------------------------- |
| `image`         | Static portrait character folders |
| `config`        | Artist image-candidate files      |
| `clothes`       | PC-model wardrobe template files  |

Ordinary NPCs use the appearance of the character in the current slot. You can set individual features.

This example changes the hairstyle in slot 0 and keeps the existing hair and eye colours.

```javascript
const npc = V.NPCList[0];
npc.hair_side_type = 'wolfcut';
npc.hair_sides_length = 700;
$.wiki('<<updatesidebarimg>>');
```

- Missing sides and fringe styles come from the game’s hairstyle lists. Missing hair and eye colours use natural shades. You can still specify a dye colour.
- Redrawing the sidebar or opening the mirror keeps the same appearance. Use [`saveNPC` and `loadNPC`](overview.md#returning-to-a-scene-by-save-key) for a returning character. With the same mods and assets, they keep their appearance even in a different slot.
- The model tries to match the character’s current clothes. See [NPC wardrobe](clothes.md) for uniforms and location rules.

Saving an ordinary NPC records `portraitSeed`, so the same person can reuse the appearance seed in a different scene slot. Do not treat unsaved scene slots as stable identities.

#### Monster forms

With **Use Player Model** enabled, the sidebar and floating pets follow the current scene’s `V.NPCList[slot].type`. Black Wolf has the type `wolf` in animal form.

Wolf ears and a tail appear only in humanoid form. Ordinary wolves follow the same rule.

| Game type                    | Features                             |
| :--------------------------- | :----------------------------------- |
| `wolfboy`, `wolfgirl`        | Wolf ears, tail and cheek fur        |
| `harpy`                      | Great Hawk’s wings and tail feathers |
| `horned man`, `horned woman` | Night Monster’s horns                |
| `catboy`, `catgirl`          | Cat ears and tail                    |
| `foxboy`, `foxgirl`          | Fox ears, tail and cheek fur         |
| `cowgirl`, `bullboy`         | Cow ears, horns and tail             |

Animal forms and types without matching layers, such as `plant`, skip the player model by default. Named NPCs can still use their selected static or layered portrait.

If no artwork is available, the next eligible NPC takes the spot.

Set `model: true` or `model: false` in the [type configuration](overview.md#custom-types) to enable or disable the player model explicitly. For named NPCs, [transformation settings](#npc-transformations) can override individual parts.

#### Hair length

For named NPCs, `hair_sides_length` and `hair_fringe_length` each default to `200`. For ordinary NPCs, missing side lengths use one of the three starting lengths and missing fringes default to `200`.

Both values accept `0` through `1000`.

| Starting length | Render stage |
| :-------------- | :----------- |
| `0`             | `short`      |
| `200`           | `shoulder`   |
| `400`           | `chest`      |
| `600`           | `navel`      |
| `700`           | `thighs`     |
| `900`           | `feet`       |

Hair uses the same stages as the player model. Values from `700` to `899` reach the thighs.

Hair reaches the feet at `900`. Back hair follows the side length.

```javascript
maplebirch.npc.add({
  nam: 'LibraryClerk',
  hair_side_type: 'default',
  hair_fringe_type: 'default',
  hair_sides_length: 700,
  hair_fringe_length: 200
});
```

The example starts the clerk with thigh-length hair and a shoulder-length fringe. To trim only the fringe during a scene, update the current character and refresh the sidebar.

```javascript
C.npc.LibraryClerk.hair_fringe_length = 0;
$.wiki('<<updatesidebarimg>>');
```

#### Fluids and dripping

PC models can display native fluid and drip assets. Data lives under `V.maplebirch.npc.libraryclerk.fluids`, separate from player `V.player.bodyliquid`.

Each part stores `[goo, semen]`, independently limited to `0` through `5`. There is no `nectar` slot.

Call during actual scene resolution:

```javascript
const fluids = maplebirch.npc.fluids;

fluids.add('LibraryClerk', 'mouth', 2, 'semen'); // Add 2 to the existing mouth semen amount.
fluids.set('LibraryClerk', 'face', 1, 'goo'); // Set face goo to 1; retain face semen.
fluids.add('LibraryClerk', 'mouth', -1, 'semen'); // Reduce only mouth semen.

const mouth = fluids.get('LibraryClerk').mouth;
const total = fluids.combined('LibraryClerk', 'mouth');
console.log({
  goo: mouth[0], // First tuple item.
  semen: mouth[1], // Second item; the whole mouth tuple is not a number.
  total // Sum of both; only the rendered amount is limited to 0–5.
});
```

`mouth[0]` is vaginal fluid/slime and `mouth[1]` semen. `combined()` returns the unbounded sum.

Rendering clamps that sum to `0–5` without changing saved amounts. `get()` fills missing data and is not a purely read-only query.

When cleaning up, choose the scope needed:

```javascript
maplebirch.npc.fluids.clear('LibraryClerk', 'face', 'goo'); // Clear face goo; keep semen.
maplebirch.npc.fluids.clear('LibraryClerk', 'face'); // Clear both face liquids; keep other parts.
maplebirch.npc.fluids.clear('LibraryClerk'); // Clear both liquids from every part of this NPC.
```

`set/add` default to `semen`. `clear` without a type clears both; without a part it clears all parts.

Legal parts are `vagina`, `vaginaoutside`, `anus`, `mouth`, `penis`, `chest`, `face`, `hair`, `bottom`, `feet`, `leftarm`, `rightarm`, `neck`, `thigh` and `tummy`.

`penis`, `hair`, `bottom` and `vaginaoutside` store data only, without matching native sidebar fluid layers. Do not use a whole tuple as a number.

The sidebar setting “Fluid reduction interval (min)” uses `$options.maplebirch.npcsidebar.fluid_minutes`. It accepts 1–1440 game minutes and defaults to 60.

Both amounts drop by 1 at each interval on the game clock, down to 0. At 30 minutes, moving from 08:20 to 09:10 crosses 08:30 and 09:00, so each drops by 2.

Native drip animations keep their original speed.

The content mod owns sources and timing. The framework does not infer scene fluid sources, and the two liquids share the same visual assets.

### Preview two portraits

Use a test mod to give Robin and Sydney a school outfit. The example applies everywhere. For a story mod, [limit the outfit by location or schedule](clothes.md).

`framework.js`

```javascript
maplebirch.once(':storyready', () => {
  const { wardrobe } = maplebirch.npc.Clothes;
  wardrobe.set('preview:school', {
    upper: { name: 'school shirt', variable: 'schoolshirt', colour: 'white' },
    lower: { name: 'shorts', variable: 'shorts', colour: 'black' }
  });
  for (const name of ['Robin', 'Sydney']) {
    wardrobe.wear(name, '*', 'preview:school');
  }
});
```

`widgets.twee`

```twee
:: Portrait Pair Preview
<<npc "Robin" 0>>
<<npc "Sydney" -1>>
<<updatesidebarimg>>
<<link [[Return to the bedroom|Bedroom]]>><</link>>
```

Once the mod is loaded, open the console in the bedroom on a test save and enter the preview.

```javascript
SugarCube.Engine.play('Portrait Pair Preview');
```

1. Enable **Show NPC Portraits**, **Use Player Model** and **Show a Second NPC**, then enter `Portrait Pair Preview`. Robin takes slot 0. The `-1` argument puts Sydney in the next free slot.
2. Open **Mod Settings**. Set **First NPC** to Robin and **Second NPC** to Sydney. Picking the same person twice returns the other selector to **Automatic**.
3. Tick **Mirror** for the second portrait only. Robin should still face the same way. In Named NPC Settings, choose different demeanours and check each character’s brows and mouth.

> [!TIP]
> DoLX 0.22.7 reserves `Modded 20` through `Modded 30` for art packs. The official image ZIP has no folders for them. Try `Gentle` and `Modded 1` first, then check the [demeanour image paths](../char/model.md#pairing-a-face-style-with-a-demeanour).

### Display troubleshooting

| Symptom                           | Check in order                                                                               |
| :-------------------------------- | :------------------------------------------------------------------------------------------- |
| No character                      | Registration → native `npc` in this scene → display enabled → correct mode                   |
| No static portrait                | Files in ZIP → matching folder identity → graphic other than `none`                          |
| Layered artwork never changes     | Condition truth, earlier default candidates and array-shaped parts                           |
| Artist layers hidden              | Aligned images and automatic ordering first; numeric layers compare across the entire canvas |
| PC model has no clothes           | Imported template, valid clothing `name/variable`, matching scheduled location and wear rule |
| Correct schedule but no character | Schedules do not generate encounters; provide a presence scene                               |
| Only one NPC shown                | Enable the second model and ensure both NPCs are in the current scene list                   |

### NPC transformations

Use `maplebirch.npc.Transformation` to register named NPC transformations, growth stages, and sidebar parts. State lives in `V.maplebirch.npc[name.toLowerCase()].transformation`, independently of player transformations.

#### Configuration order

1. [Register the NPC](named-npc.md#registering-and-introducing-named-npcs) first, for example `nam: 'LibraryClerk'`.
2. Register transformation definitions in the loading script. These describe thresholds and appearance without adding growth.
3. Call `build()` or `set()` when a transformation action actually completes. Your mod owns growth sources, time progression and story conditions.
4. Select “Use Player Model” in the sidebar and make the NPC present to see native part layers. Static portraits and artist images do not generate new transformation assets automatically.

> [!IMPORTANT]
> NPC `parts` describe a rendering-part map, unlike the PC transformation system's (`maplebirch.char.transformation`) `parts` array. Do not pass PC transformation config directly to this API. Registering definitions also does not grant growth; call `build()` or `set()` in story actions.

```mermaid
flowchart LR
  A["1. Startup: Transformation.add()"] --> B["2. Story action: build() / set()"]
  B --> C["Updates V.maplebirch.npc[name].transformation"]
  C --> D["3. Sidebar render: applyBody() → parts → sidebar()"]
```

#### Registering a transformation

```javascript
maplebirch.npc.Transformation.add('LibraryClerk', 'wolf', {
  levels: [5, 10, 15, 20, 25, 30],
  type: 'wolfgirl',
  parts: {
    wolf_ears: {
      level: 1
    },
    wolf_tail: {
      level: 2
    },
    wolf_cheeks: {
      level: 3,
      style: 'feral'
    },
    wolf_pits: {
      level: 4
    },
    wolf_pubes: {
      level: 4
    }
  },
  sidebar(nnpc) {
    nnpc.wolf_tail_layer = 'back';
  }
});
```

The first argument is the NPC's `nam`; the second is a transformation ID local to that NPC. Different NPCs may each register `wolf` without overwriting one another.

Registration does not give an NPC a transformation.

Registering the same NPC/transformation ID again replaces the definition rather than merging fields. Definitions live in runtime; saves retain growth state.

| Option                           | Description                                                                                       |
| :------------------------------- | :------------------------------------------------------------------------------------------------ |
| `levels`                         | Increasing positive cumulative growth thresholds; defaults to `[5, 10, 15, 20, 25, 30]`           |
| `max`                            | Growth cap, at least the last threshold; defaults to the last threshold                           |
| `type`                           | Gameplay identity returned by `Transformation.type(name)`; leaves the NPC's base `type` unchanged |
| `parts`                          | Vanilla parts enabled at chosen levels, for both primary and secondary NPC models                 |
| `body(bodydata, state, npcName)` | Changes a copy of body data for this render, such as `hairColour` or `eyeColour`                  |
| `sidebar(nnpc, state, npcName)`  | Runs after parts are applied, to adjust position, pose, or style                                  |
| `layers`                         | Registers custom layers on the `main` model through the character layer API                       |

Both callbacks receive read-only `build` and `level` values. The sidebar object is still being assembled: clothing, body filters, and masks are not all available yet.

`bodydata` is a shallow copy, suitable for replacing fields such as hair and eye colour. Nested objects may still be shared.

Copy a nested field before replacing it instead of mutating saved NPC data in place.

Rendering callbacks may repeat. Change only the supplied render copy, without adding growth, spending resources or advancing scenes.

Custom `layers` attach to `main`; the author must bind them to the intended NPC and display conditions. The framework handles primary/secondary characters for native `parts`.

#### Built-in parts

Each `parts` key combines the transformation and part names:

| Transformation | Supported keys                                                                     |
| :------------- | :--------------------------------------------------------------------------------- |
| Angel          | `angel_halo`, `angel_wings`                                                        |
| Fallen angel   | `fallen_halo`, `fallen_wings`                                                      |
| Demon          | `demon_horns`, `demon_wings`, `demon_tail`                                         |
| Wolf           | `wolf_ears`, `wolf_tail`, `wolf_cheeks`, `wolf_pits`, `wolf_pubes`                 |
| Cat            | `cat_ears`, `cat_tail`                                                             |
| Cow            | `cow_horns`, `cow_ears`, `cow_tail`                                                |
| Bird           | `bird_wings`, `bird_tail`, `bird_eyes`, `bird_malar`, `bird_plumage`, `bird_pubes` |
| Fox            | `fox_ears`, `fox_tail`, `fox_cheeks`                                               |

Each part accepts `level` (default `1`), `style` (default `'default'`), and an optional `filter`. Styles correspond to vanilla image filenames; `'hidden'` and `'disabled'` hide the part.

Mods choose the unlock levels.

```javascript
maplebirch.npc.Transformation.add('LibraryClerk', 'cat', {
  parts: {
    cat_ears: {
      level: 1,
      filter: {
        blend: '#665544',
        blendMode: 'hard-light'
      }
    },
    cat_tail: {
      level: 2
    }
  }
});
```

Wolf ears, fox tails and bird wings follow the NPC’s hair colour by default. Cow ears, cow tails, cow horns and demon horns keep their original colours unless you supply a `filter`.

Cow ear tags always keep their original colours. Filters also accept `brightness`, `contrast`, and `desaturate`, and apply only to that NPC's corresponding part.

Existing `sidebar()` assignments such as `nnpc.wolf_ears_type = 'default'` still work. Callbacks can override `parts`; custom assets can still use `layers`.

#### Progress and queries

Run changes only after the character is loaded and the story action completes, rather than as per-render initialization:

```javascript
const transformation = maplebirch.npc.Transformation;
transformation.build('LibraryClerk', 'wolf', 10); // Add growth; negative values reduce it
```

Queries do not add growth. From zero, `10` points reaches level `2` under the default thresholds:

```javascript
maplebirch.npc.Transformation.level('LibraryClerk', 'wolf'); // 2
maplebirch.npc.Transformation.type('LibraryClerk'); // 'wolfgirl'
```

Use `set()` when the story directly grants a level. Call `clear()` separately only when the story removes the transformation:

```javascript
const transformation = maplebirch.npc.Transformation;
transformation.set('LibraryClerk', 'wolf', 3); // Set the level and its growth threshold
```

```javascript
const transformation = maplebirch.npc.Transformation;
transformation.clear('LibraryClerk', 'wolf'); // Only when removal is intended
```

`build()`, `set()`, and `get()` return `{ build, level }`. `get()` initializes missing state.

`level()`, `type()`, and rendering queries do not create save records. `clear(name)` removes all transformations for that NPC.

To report a level gained after an action, copy the previous values before adding growth:

```javascript
const transformation = maplebirch.npc.Transformation;

// Use this instead of the earlier single build() demonstration, once on completion.
const before = { ...transformation.get('LibraryClerk', 'wolf') };
const after = transformation.build('LibraryClerk', 'wolf', 5);

if (after.level > before.level) {
  console.log(
    `LibraryClerk's wolf transformation grew from level ${before.level} to ${after.level}.`
  );
}
```

> [!TIP]
> `get()` returns the saved state object. Spreading `{ ...transformation.get('LibraryClerk', 'wolf') }` preserves the previous numbers for comparison; storing the original object in `before` would mutate it during `build()`. Query again after loading rather than retaining old references.

Use `build()` to add growth and `set()` to select a level. Both maintain growth and level together.

| Operation                | Bounds                                                                                  |
| :----------------------- | :-------------------------------------------------------------------------------------- |
| `build(name, id, delta)` | Finite growth delta, clamped with the level recalculated                                |
| `set(name, id, level)`   | Rounded and clamped from `0` to the highest level, with growth aligned to its threshold |
| `level(name, id)`        | Current level, or `0` without state                                                     |
| `type(name)`             | Highest-priority active transformation identity, or an empty string                     |
| `clear(name, id?)`       | Remove one state, or all this NPC's states without an ID; definitions remain            |

Growth is clamped between zero and `max`; `levels` determines the level. A higher `max` allows growth to accumulate after the highest level.

Explicit queries or changes to unregistered types use the default thresholds but have no rendering effects. Bulk loading leaves unregistered types untouched and repairs missing growth for registered types while preserving existing state objects.

Multiple transformations can render together; identity comes from the highest-level transformation, with growth breaking ties.

[Clothing](clothes.md) · [Main canvas](../char/model.md)

## Configuration and API reference

Use NPC names in `params.npc.Sidebar.image` and ZIP-relative paths in `config` and `clothes`. Static portrait scanning reads ZIP assets directly; add startup scripts to `additionFile` as in [Boot configuration](../core/boot.md).

| Field            | Type                                                      | Required | Default | Notes / Example                                                             |
| ---------------- | --------------------------------------------------------- | -------- | ------- | --------------------------------------------------------------------------- |
| `image`          | `string[]`                                                | No       | `—`     | Scan named portraits under img/ui/nnpc/; not a PNG path list.               |
| `config`         | `string[]`                                                | No       | `—`     | ZIP-relative artist-layer configuration paths.                              |
| `clothes`        | `string[]`                                                | No       | `—`     | ZIP-relative wardrobe paths.                                                |
| `Transformation` | `Record<string, Record<string, NPCTransformationConfig>>` | No       | `—`     | Indexed by NPC ID then transformation ID; use npc.Transformation.add in JS. |

## Troubleshooting

- **Image missing?** Check scene presence, portrait visibility and render mode.
- **Does a static image change with mood?** A filename alone does not trigger a change.
- **Reuse the player transformation config?** No; the parts shape is different.
