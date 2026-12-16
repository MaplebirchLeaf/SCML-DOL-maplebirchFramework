# Sidebar

[Guide index](../README.md) · [中文](../../CN/npc/sidebar.md)

The NPC appears on Social but the sidebar is empty. Check the current `V.npc` list before looking at sidebar options and asset paths. A matching scheduled location alone cannot put a character in the scene.

> [!TIP]
> Keep the same character and location. Change one setting at a time to isolate asset paths, wardrobe conditions and transformation levels.

[Choose a portrait or model](#choose-a-portrait-or-model) · [Reflect transformation progress](#reflect-transformation-progress)

## Choose a portrait or model

The sidebar selects characters from the current scene's named-NPC list. Registering the character, registering images and making the character present are separate steps; see [NPC Registration](profile.md#create-and-introduce-a-named-npc).

### Choose a Display Method

| Method                   | Resources                                                   | Settings                                                 |
| :----------------------- | :---------------------------------------------------------- | :------------------------------------------------------- |
| Complete static portrait | `img/ui/nnpc/<npc>/` and `Sidebar.image`                    | Uncheck “Use Player Model” and select the NPC's image    |
| Artist layer model       | Image configuration loaded by `Sidebar.config`              | Uncheck “Use Player Model” and select that configuration |
| PC model                 | Native body assets, NPC appearance and the sidebar wardrobe | Select “Use Player Model”                                |

All methods require “Show NPC Portraits”. Selecting “Use Player Model” hides the chosen artist portrait. Second NPC models and NPC pets use the corresponding character's display resources.

The sidebar uses the mirror’s **Face style** and **Demeanour** options. Each selector appears only when there are multiple choices. **Position hair in front of ears** covers the ears. **Tuck hair behind ears** reveals them. The portrait picker lists only NPCs with available portraits.

In PC model mode, each character uses their own `C.npc[name].skincolour` (0–100) within the selected sidebar tone and shade. The two models read their values independently. Adjust each character in the vanilla NPC settings.

```mermaid
flowchart TD
  A["NPC is present in current V.npc"] --> B{"NPC Sidebar Image<br/>Display enabled?"}
  B -- "No" --> X["Hidden"]
  B -- "Yes" --> C{"Use Player Model selected?"}
  C -- "Yes" --> D["Render NPC appearance + transformations + wardrobe"]
  C -- "No" --> E{"Selected graphic?"}
  E -- "Sidebar.config" --> F["Render artist layer config"]
  E -- "Sidebar.image" --> G["Render static portrait"]
  E -- "none" --> X
```

### Minimal Static Portrait Integration

#### 1. Prepare Files

```text
myMod/
  boot.json
  framework.js
  scenes.twee
  img/ui/nnpc/libraryclerk/default.png
  img/ui/nnpc/libraryclerk/happy.png
```

Register `nam: 'LibraryClerk'` in `framework.js` and use `<<npc "LibraryClerk">>` in `scenes.twee`. See [Registration](profile.md#create-and-introduce-a-named-npc) for both complete examples. Include the actual image files in the mod ZIP.

#### 2. Declare Resources

This is a framework entry inside `addonPlugin`:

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

`tweeFileList` remains a top-level `boot.json` field handled by ModLoader. `image` contains character names, not PNG paths. Scanning `img/ui/nnpc/` adds filenames without extensions to the graphic choices. `default.png` and `happy.png` are two choices; their names do not automatically detect mood.

#### 3. Select in Game

1. Load the mod and enter a scene where LibraryClerk is present.
2. Open the framework's NPC sidebar settings and enable image display.
3. Uncheck “Use Player Model” and select LibraryClerk's `default` or `happy` graphic.
4. A disabled image display or a `none` graphic remains hidden despite registered images.

> [!IMPORTANT]
> Character selection is separate from graphic selection. Primary and secondary choices come from current `V.npc` entries also present in the native named-character table; `<<initnpc>>` alone or a scheduled location does **not** add scene presence. Even with registered art, a `none` graphic or disabled image display keeps the sidebar blank.

Automatic selection uses the last character in the current list for the primary model and another recently added character for the secondary. A manually selected character leaving the list falls back to automatic selection. Enable the second model separately.

### Image Paths and Lookup Order

Supported extensions are `png`, `jpg`, `jpeg`, `gif` and `webp`.

```text
img/ui/nnpc/libraryclerk/default.png
img/ui/nnpc/libraryclerk/female/pale/default.png
img/ui/nnpc/libraryclerk/male/dark/default.png
```

The last two paths group images by gender and skin tone. Male characters use `male` and all others use `female`. The sidebar uses `dark` when `skin_type` contains `dark` and `pale` otherwise.

Resolution prefers a matching gender/skin path, then the flat folder, then other available same-name images. Names such as `black_wolf`, `black-wolf` and `black wolf` normalize to the character name. Additional folders can provide fallback images, so avoid accidental duplicate filenames.

### Artist Layer Models

`Sidebar.config` accepts an array of JSON/YAML paths. Each file may contain one configuration object or an array. Here is `data/npc/libraryclerk.yaml`:

```yaml
- name: 'LibraryClerk'
  body: 'img/npc/libraryclerk/body.png'
  head:
    - img: 'img/npc/libraryclerk/hair_rain.png'
      zIndex: auto
      cond: "Weather.precipitation === 'rain'"
    - img: 'img/npc/libraryclerk/hair.png'
      zIndex: auto
  face:
    - img: 'img/npc/libraryclerk/face_happy.png'
      zIndex: auto
      cond: 'V.myMod?.libraryclerkHappy === true'
    - img: 'img/npc/libraryclerk/face_default.png'
      zIndex: auto
  upper:
    - img: 'img/npc/libraryclerk/library_top.png'
      zIndex: auto
      cond: "maplebirch.npc.Schedule.get('LibraryClerk').location === 'library'"
    - img: 'img/npc/libraryclerk/casual_top.png'
      zIndex: auto
```

Supply every image yourself. Your mod owns `libraryclerkHappy`; `library` is a label in this character's schedule. Align images to the same canvas dimensions and coordinates. The framework does not create missing assets.

Add this under the same framework entry's `params`:

```json
{
  "npc": {
    "Sidebar": {
      "config": ["data/npc/libraryclerk.yaml"]
    }
  }
}
```

The outer addon structure is the same as in the static-image example.

| Field                                                             | Meaning                                                                                |
| :---------------------------------------------------------------- | :------------------------------------------------------------------------------------- |
| `name`                                                            | Named NPC identifier, `LibraryClerk` here                                              |
| `body`                                                            | Base image path string, not a candidate array                                          |
| `head`, `face`, `neck`, `upper`, `lower`, `legs`, `feet`, `hands` | Candidate arrays; use an array even for one image                                      |
| Candidate `img`                                                   | Required image path relative to the ZIP root                                           |
| Candidate `cond`                                                  | Defaults to true; boolean, expression string or condition array                        |
| Candidate `zIndex`                                                | Defaults to `'auto'`; a number is an absolute canvas layer, not an NPC-relative offset |

> [!WARNING]
> **Each part chooses only its first matching candidate; it does not stack every entry.** Place conditional candidates before the default. To show hair and ears together, combine them in one image or use a dedicated character-layer extension. Putting both into `head` does not create two simultaneous layers.

#### Show which checks must match

Suppose rain **or** snow should select wet hair, while a happy mood **and** love of at least `30` should select a smile. Replace the earlier `libraryclerk.yaml` with:

```yaml
- name: 'LibraryClerk'
  body: 'img/npc/libraryclerk/body.png'
  head:
    - img: 'img/npc/libraryclerk/hair_rain.png'
      zIndex: auto
      # Put “rain OR snow” in a single expression.
      cond: "Weather.precipitation === 'rain' || Weather.precipitation === 'snow'"
    - img: 'img/npc/libraryclerk/hair.png'
      zIndex: auto # Keep the unconditional fallback last.
  face:
    - img: 'img/npc/libraryclerk/face_happy.png'
      zIndex: auto
      cond:
        # Both array items must pass to select the smile.
        - 'V.myMod?.libraryclerkHappy === true'
        - '(C.npc.LibraryClerk?.love ?? 0) >= 30'
    - img: 'img/npc/libraryclerk/face_default.png'
      zIndex: auto # Used when the previous candidate does not match.
```

The story still sets `libraryclerkHappy`. This configuration only reads it; opening the sidebar does not change mood or love.

Use arrays for “all checks” and `||` within an expression for “either check.” `$or` objects are unsupported. JSON/YAML strings contain expressions directly; put `() => ...` callbacks in script objects instead.

Import creates internal graphic-selection keys. For a single configuration in `myMod`'s `libraryclerk.yaml`, the key is `myMod_libraryclerk`. Query `maplebirch.npc.Clothes.art.keys('LibraryClerk')` for actual keys; there is no need to hard-code saved graphic preferences.

### PC Models and Wardrobe

PC models read current NPC appearance, framework transformations and the sidebar wardrobe, not artist PNG candidates. Static portraits are unnecessary in this mode, but the clothing assets must exist in the game.

| `Sidebar` field | Loads                             |
| :-------------- | :-------------------------------- |
| `image`         | Static portrait character folders |
| `config`        | Artist image-candidate files      |
| `clothes`       | PC-model wardrobe template files  |

Wardrobe files map template keys to clothing-slot objects; they do not use the artist `name/body/head` schema. Integrate templates, schedules and wear rules together; see [NPC Clothes](clothes.md). The framework supplies naked placeholders, so each mod need not redefine them.

#### Hair Lengths

`hair_sides_length` (main hair) and `hair_fringe_length` (fringe) store separate finite numbers, each defaulting to `200`. Use the recommended range `0` through `1000`:

| Starting length | Render stage |
| :-------------- | :----------- |
| `0`             | `short`      |
| `200`           | `shoulder`   |
| `400`           | `chest`      |
| `600`           | `navel`      |
| `800`           | `thighs`     |
| `1000`          | `feet`       |

Rendering selects with `Math.trunc(length / 200)` and falls back to `short` when the result has no table entry. It does not automatically clamp every out-of-range length to the maximum stage. Extra back hair uses only main-hair length.

```javascript
maplebirch.npc.add({
  nam: 'LibraryClerk',
  hair_side_type: 'default',
  hair_fringe_type: 'default',
  hair_sides_length: 800,
  hair_fringe_length: 200
});
```

This adds initial appearance to registration. Change current `C.npc.LibraryClerk` for story-driven haircuts. Hairstyle fields use native resource IDs. Lengths are independent; missing, nonnumeric or nonfinite values reset independently to the default, while `0` is retained. Old fields are not converted.

#### Fluids and Drips

PC models can display native fluid and drip assets. Data lives under `V.maplebirch.npc.libraryclerk.fluids`, separate from player `V.player.bodyliquid`. Each part stores `[goo, semen]`, independently limited to `0` through `5`. There is no `nectar` slot.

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

`mouth[0]` is vaginal fluid/slime and `mouth[1]` semen. `combined()` returns the unbounded sum. Rendering clamps that sum to `0–5` without changing saved amounts. `get()` fills missing data and is not a purely read-only query.

When cleaning up, choose the scope needed:

```javascript
maplebirch.npc.fluids.clear('LibraryClerk', 'face', 'goo'); // Clear face goo; keep semen.
maplebirch.npc.fluids.clear('LibraryClerk', 'face'); // Clear both face liquids; keep other parts.
maplebirch.npc.fluids.clear('LibraryClerk'); // Clear both liquids from every part of this NPC.
```

`set/add` default to `semen`. `clear` without a type clears both; without a part it clears all parts. Legal parts are `vagina`, `vaginaoutside`, `anus`, `mouth`, `penis`, `chest`, `face`, `hair`, `bottom`, `feet`, `leftarm`, `rightarm`, `neck`, `thigh` and `tummy`.

`penis`, `hair`, `bottom` and `vaginaoutside` store data only, without matching native sidebar fluid layers. Do not use a whole tuple as a number.

The sidebar setting “Fluid reduction interval (min)” uses `$options.maplebirch.npcsidebar.fluid_minutes`. It accepts 1–1440 game minutes and defaults to 60. Both amounts drop by 1 at each interval on the game clock, down to 0. At 30 minutes, moving from 08:20 to 09:10 crosses 08:30 and 09:00, so each drops by 2. Native drip animations keep their original speed.

The content mod owns sources and timing. The framework does not infer scene fluid sources, and the two liquids share the same visual assets.

### Troubleshooting Display

| Symptom                           | Check in order                                                                               |
| :-------------------------------- | :------------------------------------------------------------------------------------------- |
| No character                      | Registration → native `npc` in this scene → display enabled → correct mode                   |
| No static portrait                | Files in ZIP → matching folder identity → graphic other than `none`                          |
| Artist expression never changes   | Condition truth, earlier default candidates and array-shaped parts                           |
| Artist layers hidden              | Aligned images and automatic ordering first; numeric layers compare across the entire canvas |
| PC model has no clothes           | Imported template, valid clothing `name/variable`, matching scheduled location and wear rule |
| Correct schedule but no character | Schedules do not generate encounters; provide a presence scene                               |
| Only one NPC shown                | Enable the second model and ensure both NPCs are in the current scene list                   |

## Reflect transformation progress

Use `maplebirch.npc.Transformation` to register named NPC transformations, growth stages, and sidebar parts. State lives in `V.maplebirch.npc[name.toLowerCase()].transformation`, independently of player transformations.

### Integration Order and Responsibilities

1. [Register the NPC](profile.md#create-and-introduce-a-named-npc) first, for example `nam: 'LibraryClerk'`.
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

### Register a Transformation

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

The first argument is the NPC's `nam`; the second is a transformation ID local to that NPC. Different NPCs may each register `wolf` without overwriting one another. Registration does not give an NPC a transformation.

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

`bodydata` is a shallow copy, suitable for replacing fields such as hair and eye colour. Nested objects may still be shared. Copy a nested field before replacing it instead of mutating saved NPC data in place.

Rendering callbacks may repeat. Change only the supplied render copy, without adding growth, spending resources or advancing scenes. Custom `layers` attach to `main`; the author must bind them to the intended NPC and display conditions. The framework handles primary/secondary characters for native `parts`.

### Vanilla Parts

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

Each part accepts `level` (default `1`), `style` (default `'default'`), and an optional `filter`. Styles correspond to vanilla image filenames; `'hidden'` and `'disabled'` hide the part. Mods choose the unlock levels.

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

Parts without a filter use the NPC's hair colour. Fixed-colour assets such as cow ear tags keep their original colours. Filters also accept `brightness`, `contrast`, and `desaturate`, and apply only to that NPC's corresponding part.

Existing `sidebar()` assignments such as `nnpc.wolf_ears_type = 'default'` still work. Callbacks can override `parts`; custom assets can still use `layers`.

### Growth and Queries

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

`build()`, `set()`, and `get()` return `{ build, level }`. `get()` initializes missing state. `level()`, `type()`, and rendering queries do not create save records. `clear(name)` removes all transformations for that NPC.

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

Growth is clamped between zero and `max`; `levels` determines the level. A higher `max` allows growth to accumulate after the highest level. Explicit queries or changes to unregistered types use the default thresholds but have no rendering effects. Bulk loading leaves unregistered types untouched and repairs missing growth for registered types while preserving existing state objects. Multiple transformations can render together; identity comes from the highest-level transformation, with growth breaking ties.

---

[Guide index](../README.md) · [中文](../../CN/npc/sidebar.md) · [Clothing](clothes.md) · [Main canvas](../char/model.md)
