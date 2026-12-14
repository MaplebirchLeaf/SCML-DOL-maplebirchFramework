# Main canvas

[Guide index](../README.md) · [中文](../../CN/char/model.md)

Open the wardrobe in the bedroom and change tops. Attach a layer with `maplebirch.char.use` to follow the main canvas. Check both dressing and undressing, especially where hair, collars and coats overlap.

> [!TIP]
> Verify the path with an image that always shows. Connect character conditions after checking position and draw order.

[Draw a new layer](#draw-a-new-layer) · [Add face assets](#add-face-assets) · [Add clothing and equipment slots](#add-clothing-and-equipment-slots)

## Draw a new layer

### Purpose

Character layers extend the player sidebar model. Mods can add new layers, control visibility, provide face style images, or run pre/post render handlers.

Common uses:

- Add custom ears, eyes, tails, or accessory layers.
- Toggle layer visibility based on game variables.
- Add new styles or variants for character face styles.
- Prepare render options before drawing, or apply effects afterwards.

```mermaid
flowchart LR
  A["before handler"] --> B["Vanilla preprocess"]
  B --> C["pre handler"]
  C --> D["Layer render (showfn / srcfn)"]
  D --> E["Vanilla postprocess"]
  E --> F["post handler"]
```

---

### Entry Points

```javascript
maplebirch.char.use(layerMap);
maplebirch.char.use(layerMap, target);
maplebirch.char.use(layerMap, target, { pet: true });
maplebirch.char.use('before', handler);
maplebirch.char.use('pre', handler);
maplebirch.char.use('post', handler);
maplebirch.char.use('pre', handler, target);
maplebirch.char.use('post', handler, target);
```

`use()` supports method chaining:

```javascript
maplebirch.char.use(layers).use('pre', preHandler);
```

By default, `use()` targets the vanilla `main` model only. Pass `target` when a mod needs to patch another canvas model.

`target` accepts three forms:

| Form                                | Purpose          |
| :---------------------------------- | :--------------- |
| `'main'`                            | One model        |
| `['main', 'clothes']`               | Multiple models  |
| `(name, modelOrOptions) => boolean` | Dynamic matching |

Common model names come from vanilla `Renderer.CanvasModels`, such as `main`, `lighting`, and `combatMainPc`.

> [!TIP]
> Omit `target` to patch only `main` and avoid unintended changes to other models. Use an array for a known list of models; use a predicate only for rule-based matching.

---

### Add a Layer

Minimal example:

```javascript
maplebirch.char.use({
  my_mod_glow: {
    srcfn: () => 'img/myMod/glow.png',
    showfn: options => V.myMod?.glow === true,
    zfn: () => maplebirch.char.ZIndices.hair
  }
});
```

Target a specific model:

```javascript
maplebirch.char.use(
  {
    my_mod_overlay: {
      srcfn: () => 'img/myMod/overlay.png',
      showfn: () => true
    }
  },
  'main'
);
```

Target multiple models:

```javascript
maplebirch.char.use(layers, ['main', 'lighting']);
```

Dynamic target:

```javascript
maplebirch.char.use(layers, name => name.startsWith('main'));
```

#### Layer Fields

| Field                | Purpose         |
| :------------------- | :-------------- |
| `srcfn(options)`     | Image path      |
| `masksrcfn(options)` | Mask image path |
| `showfn(options)`    | Visibility      |
| `zfn(options)`       | Z index         |
| `filtersfn(options)` | Filters         |
| `animation`          | Animation key   |

`options` is the render parameter object passed by the vanilla model, containing character state, appearance options, and framework extension fields.

> [!IMPORTANT]
> `showfn` and `srcfn` run on every render; keep them read-only and never mutate `V` variables inside them. When `showfn` returns falsy, the framework automatically short-circuits `srcfn` to `''`.

---

### Pre/Post Handlers

#### before

`before` runs before vanilla `preprocess`, suitable for adjusting base options before vanilla logic runs.

#### pre

`pre` runs after vanilla `preprocess` and before layer rendering, suitable for preparing derived data or adjusting `options`.

```javascript
maplebirch.char.use('pre', options => {
  options.myMod ??= {};
  options.myMod.showAura = V.myMod?.aura === true;
});
```

Target specific models:

```javascript
maplebirch.char.use(
  'pre',
  (options, model) => {
    options.myMod ??= {};
    options.myMod.modelName = model?.name;
  },
  ['main', 'lighting']
);
```

#### post

`post` runs after vanilla `postprocess`, suitable for post-render adjustments.

```javascript
maplebirch.char.use('post', options => {
  if (!options.myMod?.showAura) return;
  // Apply post-render effects here
});
```

The second handler argument is the active `CanvasModel` instance. Ignore it when only the render options are needed.

---

### Face Style Images

The framework scans `img/face/` inside every installed mod zip and adds discovered styles and variants to `setup.faceStyleOptions` / `setup.faceVariantOptions`, used by the vanilla mirror and the NPC sidebar Face Style / Face Demeanour options.

Recommended structure:

```text
img/face/
  cat/
    default/
      eyes.png
      mouth-happy.png
    sweet/
      eyes.png
```

NPC sidebar face layers render via `img/face/<facestyle>/<facevariant>/<layer>.png` (or `img/face/<facestyle>/<layer>.png`).

See [FaceStyle](#add-face-assets) for face image layout and `base-head.png` rules.

---

### Mask Helper

`maplebirch.char.mask()` generates a hair-gradient mask (returning a cached PNG data URL) with position and rotation controls:

```javascript
const mask = maplebirch.char.mask(0, 15);
```

Full signature: `maplebirch.char.mask(x = 0, rotation = 0, swap = false, width = 256, height = 256)`. Use it when implementing custom hair, gradients, or mask layers.

---

### Complete Example

```javascript
maplebirch.char.use('pre', options => {
  options.myMod ??= {};
  options.myMod.hasHalo = V.myMod?.halo === true;
});

maplebirch.char.use({
  my_mod_halo: {
    srcfn: () => 'img/myMod/halo.png',
    showfn: options => options.myMod?.hasHalo,
    zfn: () => maplebirch.char.ZIndices.hair,
    animation: 'idle'
  }
});
```

---

### Notes

- Prefix custom layer names with your mod name to avoid collisions with vanilla or other mods.
- Keep face style image paths consistent in casing.
- If you are only adding transformations, see [Transformations](transformation.md#configure-parts-and-growth) first.

## Add face assets

`faceStyle` extends the face image system. The framework scans `img/face/...` inside every installed mod zip and adds the discovered styles (`facestyle`) and variants (`facevariant`) to `setup.faceStyleOptions` / `setup.faceVariantOptions`, used by the vanilla mirror and the NPC sidebar Face Style / Face Demeanour options.

---

### Layout

Regular face layers should usually be grouped by style and variant:

```text
img/face/
  my-style/
    default/
      eyes.png
      mouth-smile.png
    sweet/
      eyes.png
```

- `<style>`: a style such as `my-style` or `default`
- `<variant>`: a variant / demeanour such as `default` or `sweet`

After mod loading, the framework iterates every installed mod, scanning `img/face/<style>/<variant>/<image>.png` and `img/face/<style>/<image>.png` paths, and builds the style and variant options on `:storyready` and language changes. The scan skips `img/face/masks/` and the `blush/` and `blush-freckles/` overlay folders in each style. Built-in variants of the `default` style (`aloof`, `catty`, `default`, `foxy`, `gloomy`, `sweet`) are not re-added as variant options.

NPC sidebar face layers render via `img/face/<facestyle>/<facevariant>/<image>.png` (or `img/face/<facestyle>/<image>.png`).

> [!NOTE]
> Option labels are resolved via `maplebirch.auto(key)` (`default` maps to `traditional` for styles and `gentle` for variants). If a custom style or variant has no translation entry, the directory name is used as the fallback label.

---

### Base Head

To replace the base head for a face style, provide:

```text
img/face/<facestyle>/base-head.png
```

When the current `facestyle` has `base-head.png`, the framework uses it first. Otherwise it falls back to vanilla:

```text
img/body/base-head.png
```

`options.mannequin` keeps the vanilla path and does not use the faceStyle base head:

```text
img/body/mannequin/base-head.png
```

> [!TIP]
> Before rendering, if the active `facestyle` or `facevariant` is not present in the registered options (for example, after uninstalling a mod), the framework falls back to `'default'`.

---

### Vanilla UI Compatibility

The framework gives `setup.faceStyleOptions` a non-enumerable `length` property. The mirror, cheats, clothing test and initial settings can read the style count while the menu lists only actual styles. Vanilla controls hide the selector when there is only one style or variant.

## Add clothing and equipment slots

Use the fields you need under `params.framework.clothes` in the `maplebirchAddon` entry. ModdedClothesAddon loads garments and edits. The framework registers special sets with the vanilla shop catalog.

```json
{
  "files": "clothes",
  "patch": ["data/shop-changes.json5"],
  "sets": "data/outfits.yaml",
  "slots": "data/slots.yaml"
}
```

- `files` names a directory of JSON or JSON5 arrays, one file per clothing slot, such as `clothes/head.json`. ModdedClothesAddon assigns indices in mod load order.
- `patch` uses ModdedClothesAddon's file format and applies files in the listed order. A patch finds a garment by slot and English name. Supplied fields replace the previous values and `null` deletes a field.
- When using either field, declare ModdedClothesAddon in `dependenceInfo` and include the files in the mod package. Use the usual ImageLoader configuration for artwork.
- `sets` accepts a JSON or YAML path or an inline object keyed by set ID. Use this field alone for sets of existing garments.

```yaml
forest_outfit:
  pieces: [forest tunic, forest skirt]
  text: [forest outfit, 森林套装]
  hint: [become Gwylan's lover, 与格威岚成为恋人]
  icon: clothes/forest-tunic.png
  shop: [forest]
  requirements: "isLoveInterest('Gwylan')"
```

Startup scripts can also call `maplebirch.char.clothes.set(id, config)`. Use the English name from each garment definition. To stock a vanilla garment in the set’s shops, use `{ slot: neck, name: ivory necklace }`. For a new garment, set `shop` in its clothing file. The optional `module` field limits a set to an enabled module.

The vanilla shop checks `requirements` for unlocks. Loading a save fills missing pieces at level 0 and preserves existing levels. With `unlockOnRestore: true`, a missing piece starts at level 3 when the requirements are met. Use `restoreWhen` to restrict when missing pieces are filled. Conditions accept functions in scripts and boolean expressions in configuration files.

### Equipment slots

Supply a YAML or JSON path or an object keyed by slot ID under `slots`. Startup scripts can also call `maplebirch.char.clothes.slot(id, config)`. The first registration for each ID takes effect. Declare slots in a startup script or in `preInit()`. The framework adds them to the vanilla list at the end of `StoryInit`, in time for `clothinginit` on `Start` to create worn items and wardrobe entries.

```yaml
handheld_left:
  module: Equipment
  from: handheld
  omit: [holdPosition]
head:
  layers: { torso: true }
```

The off-hand copies the loaded handheld catalog, preserving indices and layer memberships. `omit` applies only to the copies. In this example the off-hand leaves the arm pose to the main hand. The second entry adds the existing head slot to the `torso` group. Set a group to `false` to remove the slot from it. Unspecified groups keep their membership.

For an independent slot, supply a matching catalog through `files`, such as `clothes/satchel.json`, with a `naked` item at index 0. Register `satchel: {}` under `slots`. A new independent slot joins `clothingLayer.all` by default. The framework fills missing worn, carried, wardrobe, storage and try-on records. Scripts can read the active extra slots from `char.clothes.slots`. Your mod supplies equipment rules such as hand conflicts. Use `char` for portrait layers.

In DoL 0.5.14.1, extra slots appear in the wardrobe tabs and the All list. The framework translates each slot ID and replaces underscores with spaces. Shop and wardrobe filters skip traits missing from `setup.shopDetails` and leave each item's `type` array intact.

The DoL 0.5.14.1 wardrobe takes an item object directly. Framework 5.7.x drops the old `wardrobewear` patch. On click, pass an item from the current wardrobe to `wardrobeWearItem` or a slot name to `wardrobeTakeOff`. Remove any writes to `$wear_<slot>`. This example assumes the off-hand slot is active and the player has opened the wardrobe.

```twine
<<if selectWardrobe().handheld_left.length>>
  <<link "Equip the first off-hand item">>
    <<wardrobeWearItem `selectWardrobe().handheld_left[0]`>>
  <</link>>
<</if>>
<<if $worn.handheld_left.name isnot "naked">>
  <<link "Unequip the off-hand item">>
    <<wardrobeTakeOff "handheld_left">>
  <</link>>
<</if>>
```

---

[Guide index](../README.md) · [中文](../../CN/char/model.md)
