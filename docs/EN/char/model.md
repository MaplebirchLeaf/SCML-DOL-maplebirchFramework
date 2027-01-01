# Player canvas and appearance assets

[Guide index](../README.md) · [中文](../../CN/char/model.md)

Add layers, faces and palettes to the player’s main canvas. See also [Player clothing and equipment slots](clothes.md) and [NPC portraits and appearance](../npc/appearance.md).

[Canvas layers](#canvas-layers) · [Render hooks](#render-hooks) · [Shared palettes](#shared-palettes) · [Floating player portrait](#floating-player-portrait) · [Face styles and demeanours](#face-styles-and-demeanours) · [Clothing and equipment slots](#clothing-and-equipment-slots)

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

## Canvas and appearance assets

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
      showfn: () => true,
      zfn: () => maplebirch.char.ZIndices.hair,
      alphafn: () => (V.myMod?.dim ? 0.4 : 1),
      dx: 4,
      dy: -2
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

Supply `show`, `src` and a numeric `z` for a visible layer. Use a field for a fixed value or append `fn` for a computed one. For example, use `alpha: 0.5` or `alphafn: options => options.myMod?.dim ? 0.4 : 1`. The model supplies `options` for this render.

| Field                                        | Default or usage                                                                                                                                                                |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `show` / `src` / `z`                         | Hidden by default. An empty image path also hides the layer. Higher values appear in front. See `maplebirch.char.ZIndices` for existing depths                                  |
| `alpha` / `maskAlpha`                        | Layer and mask opacity. `alpha` defaults to `1`. Use `0.5` for half opacity                                                                                                     |
| `masksrc` / `maskBlendMode`                  | Mask image and blending mode. The default `destination-in` keeps the masked area                                                                                                |
| `dx` / `dy` / `width` / `height`             | Pixel offsets and dimensions. Positive offsets move right and down. Use `dx` and `dy` for fixed shifts. Animation offsets `frameDx` and `frameDy` reset to zero on each compile |
| `brightness` / `contrast` / `desaturate`     | Brightness, contrast and desaturation default to `0`, `1` and `false` respectively                                                                                              |
| `blend` / `blendMode` / `compositeOperation` | Tint, blend mode and canvas compositing operation. The first two default to empty strings                                                                                       |
| `filters`                                    | Array of filter objects or existing keys in `options.filters`                                                                                                                   |
| `animation` / `scale` / `worn`               | Registered animation, scaling and worn item data. Scaling falls back to the model setting. A static overlay can omit all three                                                  |

> [!IMPORTANT]
> Render callbacks such as `showfn` can run repeatedly. Keep them read-only. The game normally skips later evaluations for hidden layers. Avoid changing save data inside `srcfn`.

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
    zfn: () => maplebirch.char.ZIndices.hair + 1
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

After starting a game, inspect natural eye colours, available hair colours and face paths in the console. `naturalColours` takes `hair` or `eyes` and returns keys flagged as natural by the game.

```javascript
const { char } = maplebirch;
console.log(char.naturalColours('eyes'));
console.table(char.colours('hair', C.npc.Robin.hairColour));
console.log(char.canvas.face.parts('default', 'default'));
```

### Floating player portrait

Try this on a passage displaying both story text and the player portrait. `render` accepts an element or CSS selector. This temporary inline preview shares the player’s floating portrait instance and unmounts on navigation.

```javascript
const box = document.createElement('div');
document.getElementById('passage-content').append(box);
const pet = maplebirch.char.pet;
pet.render(box, { floating: false, scale: 0.75, mask: 25, rotation: 0 });
maplebirch.once(':passageinit', () => pet.unmount());
```

| Option                | Initial value    | Purpose                                                                                        |
| --------------------- | ---------------- | ---------------------------------------------------------------------------------------------- |
| `floating` / `locked` | `true` / `false` | Float the portrait and lock dragging respectively. Use `floating: false` for an inline preview |
| `scale`               | `1`              | Scale the 256-pixel canvas from 0.5 to 1                                                       |
| `mask` / `rotation`   | `25` / `0`       | Mask position from −128 to 128 and angle from −90° to 90°                                      |
| `animated`            | `false`          | Enable animation. Normal gameplay follows the sidebar animation setting                        |

Subsequent `render` and `configure` calls change only the supplied options. `render` returns `false` when the container or model is unavailable. `pet.sync()` reapplies the player’s settings and unmounts a disabled portrait.

### Face styles and demeanours

The PC and NPCs using the player model share `img/face/`. The style (`facestyle`) supplies the head and ears.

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
> Import accepts a root `appearance.json`, PNGs under `img/face/` and [static portraits under `img/ui/nnpc/`](../npc/appearance.md#static-portraits). The six built-in demeanours under the `default` face are reserved. Give new ones their own folder. Reuse a custom path to update an imported image. Leave out clothing, scripts and other mods' assets. Each file can be up to 32 MiB and each image up to 16,777,216 pixels. Framework exports can exceed 32 MiB. When packing many images yourself, choose **Store**. Compressed entries must total at most 32 MiB after decompression.

| Location                       | Examples                                                                          | Purpose                            |
| ------------------------------ | --------------------------------------------------------------------------------- | ---------------------------------- |
| Face root                      | `base-head.png`, `ears.png`, `freckles.png`                                       | Head, ears and freckles            |
| Same folder                    | `mouth-smile.png`, `lipstick-smile.png`, `tears-1.png`                            | Mouth, matching lipstick and tears |
| `blush/` and `blush-freckles/` | `blush-2.png`, `freckles-blush-2.png`                                             | Blush with or without freckles     |
| Demeanour folder               | `eyes.png`, `sclera.png`, `iris.png`, `eyelids.png`, `lashes.png`, `brow-top.png` | Eye layers and eyebrows            |
| Demeanour's `makeup/`          | `mascara.png`, `eyeshadow.png`                                                    | Mascara and eyeshadow              |

These are common filenames. Match the dimensions, transparency and animation frames of the game's `img/face/default/` for your version.

> [!NOTE]
> DoLX 0.22.7 reads mouths, lipstick, tears and blush from the demeanour folder. For the `Willow` style with the `Quiet` demeanour, vanilla uses `img/face/willow/mouth-smile.png` and DoLX uses `img/face/willow/quiet/mouth-smile.png`. Include both paths to support both games.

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
