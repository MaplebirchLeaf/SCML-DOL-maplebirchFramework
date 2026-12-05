# Clothing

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

Startup scripts can also call `maplebirch.tool.patch.clothes.set(id, config)`. Use the English name from each garment definition. To stock a vanilla garment in the set’s shops, use `{ slot: neck, name: ivory necklace }`. For a new garment, set `shop` in its clothing file. The optional `module` field limits a set to an enabled module.

The vanilla shop checks `requirements` for unlocks. Loading a save fills missing pieces at level 0 and preserves existing levels. With `unlockOnRestore: true`, a missing piece starts at level 3 when the requirements are met. Use `restoreWhen` to restrict when missing pieces are filled. Conditions accept functions in scripts and boolean expressions in configuration files.

## Equipment slots

Supply a YAML or JSON path or an object keyed by slot ID under `slots`. Startup scripts can also call `maplebirch.tool.patch.clothes.slot(id, config)`. The first registration for each ID takes effect.

```yaml
handheld_left:
  module: Equipment
  from: handheld
  omit: [holdPosition]
head:
  layers: { torso: true }
```

The off-hand copies the loaded handheld catalog, preserving indices and layer memberships. `omit` applies only to the copies. In this example the off-hand leaves the arm pose to the main hand. The second entry adds the existing head slot to the `torso` group. Set a group to `false` to remove the slot from it. Unspecified groups keep their membership.

For an independent slot, supply a matching catalog through `files`, such as `clothes/satchel.json`, with a `naked` item at index 0. Register `satchel: {}` under `slots`. A new independent slot joins `clothingLayer.all` by default. The framework fills missing worn, carried, wardrobe, storage and try-on records. The vanilla wardrobe processes the selected item and clears the selection. Scripts can read the active extra slots from `patch.clothes.slots`. The consuming mod provides its wardrobe controls and equipment rules. Use `char` for portrait layers.
