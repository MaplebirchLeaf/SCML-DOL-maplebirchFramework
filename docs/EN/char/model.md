# Player canvas and appearance assets

[Guide index](../README.md) · [中文](../../CN/char/model.md)

Add layers, faces and palettes to the player’s main canvas. See also [Player clothing and equipment slots](clothes.md) and [NPC portraits and appearance](../npc/appearance.md).

## Quick example

**framework.js (include `img/myMod/glow.png` in the ZIP)**

```javascript
maplebirch.char.use({
  my_mod_glow: {
    srcfn: () => 'img/myMod/glow.png',
    showfn: () => true,
    zfn: () => maplebirch.char.ZIndices.hair
  }
});
```

## Common configurations and scenarios

### Canvas layers

```mermaid
flowchart LR
  A["before handler"] --> B["Vanilla preprocess"]
  B --> C["pre handler"]
  C --> D["Layer render (showfn / srcfn)"]
  D --> E["Vanilla postprocess"]
  E --> F["post handler"]
```

#### Registration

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

#### Adding a layer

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

##### Layer fields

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

### Render hooks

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

#### Masks

`maplebirch.char.mask()` generates a hair-gradient mask (returning a cached PNG data URL) with position and rotation controls:

```javascript
const mask = maplebirch.char.mask(0, 15);
```

Full signature: `maplebirch.char.mask(x = 0, rotation = 0, swap = false, width = 256, height = 256)`. Use it when implementing custom hair, gradients, or mask layers.

#### Layer example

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

#### Layer configuration notes

- Prefix custom layer names with your mod name to avoid collisions with vanilla or other mods.
- Keep face style image paths consistent in casing.
- If you are only adding transformations, see [Transformations](transformation.md#transformation-rules) first.

### Shared palettes

Use `maplebirch.char.colours('hair')` for player and NPC hair options. Pick `eyes` for eye colours or `lipstick`, `eyeshadow`, `mascara` and `blusher` for makeup.

Display each option with `name` and `css` and save its `key`. Pass the current hair or eye value as the second argument to keep a custom colour selectable.

### Face styles and demeanours

The PC and NPCs using the player model share `img/face/`. The style (`facestyle`) supplies the head, mouth and ears.

The demeanour (`facevariant`) supplies eyes, brows and eye makeup. Illustrated portraits use their own [artist slots](../npc/appearance.md#layered-artist-models).

| Goal                                    | File                                                     | Where to load it                                             |
| --------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------ |
| Distribute a mod                        | Include the PNGs in the mod image list under `img/face/` | Enable the mod and select the new style in game              |
| Add your own artwork                    | A ZIP with `img/` at its root                            | Framework settings → Import. Choices persist in this browser |
| Change only the PC’s face and demeanour | JSON containing only `player`                            | Install the images first, then use Import                    |

#### Face style directories

Keep the `img/face/` folder in your mod. For a style called Birch with a default pair of eyes and a Soft demeanour, include these three files at their game paths.

```text
img/face/birch/base-head.png
img/face/birch/default/eyes.png
img/face/birch/soft/eyes.png
```

If the mod already loads images, add the three paths to its list. For BeautySelectorAddon, merge the following fields into `boot.json`, keeping existing files and plugin entries.

```json
{
  "additionBinaryFile": [
    "img/face/birch/base-head.png",
    "img/face/birch/default/eyes.png",
    "img/face/birch/soft/eyes.png"
  ],
  "addonPlugin": [
    {
      "modName": "BeautySelectorAddon",
      "addonName": "BeautySelectorAddon",
      "modVersion": "^2.0.0",
      "params": {
        "type": "MyModFaces",
        "imgFileList": [
          "img/face/birch/base-head.png",
          "img/face/birch/default/eyes.png",
          "img/face/birch/soft/eyes.png"
        ]
      }
    }
  ]
}
```

Enable the image loader, the framework and your mod. Pick Birch → Soft in character creation or **Named NPC Settings**.

Players need no separate ZIP import. Missing artwork such as lashes uses the style’s default images first, then the game’s originals.

> [!TIP]
> If the name appears but the picture is missing, check that the PNGs are in the mod archive and that the image loader lists each path with matching capitalisation.

#### Adding a demeanour

Name your own drawing `eyes.png`. Zip the `img` directory directly so the archive contains this path.

```text
img/face/default/quiet/eyes.png
```

Choose `Quiet` under the traditional face in character creation or at the mirror. You can also select it for one NPC.

This example keeps the original head and uses default images for the other eye layers. An image-only pack leaves current selections intact.

#### Pairing a face style with a demeanour

```text
img/face/willow/base-head.png
img/face/willow/ears.png
img/face/willow/mouth-smile.png
img/face/willow/default/eyes.png
img/face/willow/quiet/eyes.png
img/face/willow/quiet/iris.png
img/face/willow/quiet/brow-top.png
img/face/willow/quiet/makeup/eyeshadow.png
appearance.json
```

Use folder names such as `willow` and `quiet` as the saved values. Pick distinct names to avoid clashes with installed packs.

To select this combination immediately for the PC, add the following `appearance.json` at the root. You can also import the JSON alone once the images are installed.

```json
{
  "player": {
    "facestyle": "willow",
    "facevariant": "quiet"
  }
}
```

> [!IMPORTANT]
> Import reads only the root `appearance.json` and PNGs under `img/face/`. The six built-in demeanours under the `default` face are reserved. Give new ones their own folder. Reuse a custom path to update an imported image. Leave out clothing, scripts and other mods' assets. Each import accepts up to 32 MiB of selected uncompressed files and 16,777,216 pixels per image.

| Location                       | Examples                                                                          | Purpose                            |
| ------------------------------ | --------------------------------------------------------------------------------- | ---------------------------------- |
| Face root                      | `base-head.png`, `ears.png`, `freckles.png`                                       | Head, ears and freckles            |
| Same folder                    | `mouth-smile.png`, `lipstick-smile.png`, `tears-1.png`                            | Mouth, matching lipstick and tears |
| `blush/` and `blush-freckles/` | `blush-2.png`, `freckles-blush-2.png`                                             | Blush with or without freckles     |
| Demeanour folder               | `eyes.png`, `sclera.png`, `iris.png`, `eyelids.png`, `lashes.png`, `brow-top.png` | Eye layers and eyebrows            |
| Demeanour's `makeup/`          | `mascara.png`, `eyeshadow.png`                                                    | Mascara and eyeshadow              |

These are common filenames. Match the dimensions, transparency and animation frames of the game's `img/face/default/` for your version.

The shared `blush` and `blush-freckles` folders and `img/face/masks/` do not create demeanours.

#### Troubleshooting options and images

| Problem                                         | What to try                                                                                                                                                      |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Quiet is missing                                | Select Traditional first, then open the demeanour list. Open the ZIP and check that `img/` is at its root, without an extra enclosing folder.                    |
| A new demeanour for Traditional does not appear | Pick a folder name other than the six built-ins `default`, `catty`, `aloof`, `sweet`, `foxy` and `gloomy`. Try placing the eyes under `img/face/default/quiet/`. |
| Only the eyes changed                           | Demeanours keep the existing head. To change the outline, add `base-head.png` to a new face style.                                                               |
| A saved look is missing in another browser      | Select the look in the original browser and use **Export**. Import the ZIP in the new browser. Reinstall any mods that supply their own images.                  |

Use folder names in JSON. To look them up, list the installed styles and the current style’s demeanours in the console.

```javascript
console.table(setup.faceStyleOptions);
console.table(setup.faceVariantOptions[V.facestyle]);
```

### Clothing and equipment slots

[Add garments, shop sets and equipment slots](clothes.md).

## Configuration and API reference

| Field    | Type                           | Required       | Default | Notes / Example                                                |
| -------- | ------------------------------ | -------------- | ------- | -------------------------------------------------------------- |
| `layers` | `CanvasLayerMap`               | Yes (see note) | `—`     | Required by the layer overload.                                |
| `target` | `string / string[] / function` | No             | `main`  | Restrict changes to selected canvas models.                    |
| `pet`    | `boolean`                      | No             | `—`     | Optional property in the third argument of the layer overload. |

## Troubleshooting

- **Layer missing?** Check the target canvas and asset path.
- **Multiple canvases?** Pass an array or a target predicate.
