# Player clothing and equipment slots

[Guide index](../README.md) · [中文](../../CN/char/clothes.md) · [Canvas layers](model.md) · [NPC clothing](../npc/clothes.md)

## Choose an entry point

| Task                                   | Configuration                                         |
| -------------------------------------- | ----------------------------------------------------- |
| Add or change garments                 | [Clothing files](#clothing-files) · `files` / `patch` |
| Unlock a set in a shop                 | [Shop sets](#shop-sets) · `sets`                      |
| Add an off-hand or change layer groups | [Equipment slots](#equipment-slots) · `slots`         |
| Dress an NPC in the current scene      | [NPC outfits and wardrobe](../npc/clothes.md)         |

## Clothing files

Use the fields you need under `params.framework.clothes` in the `maplebirchAddon` entry. ModdedClothesAddon loads garments and edits.

The framework registers special sets with the vanilla shop catalog.

```json
{
  "files": "clothes",
  "patch": ["data/shop-changes.json5"],
  "sets": "data/outfits.yaml",
  "slots": "data/slots.yaml"
}
```

`files` scans paths listed in `additionFile`. Use paths relative to the ZIP root and list each file individually.

- `files` names a directory of JSON or JSON5 arrays, one file per clothing slot, such as `clothes/head.json`. ModdedClothesAddon assigns indices in mod load order.
- `patch` uses ModdedClothesAddon's file format and applies files in the listed order. A patch finds a garment by slot and English name. Supplied fields replace the previous values and `null` deletes a field.
- When using either field, declare ModdedClothesAddon in `dependenceInfo` and include the files in the mod package. Use the usual ImageLoader configuration for artwork.

## Shop sets

`sets` accepts a JSON or YAML path or an inline object keyed by set ID. Use this field alone for sets of existing garments.

This example assumes your mod provides the `forest tunic` and `forest skirt` garments and the outfit icon.

**`data/outfits.yaml`**

```yaml
forest_outfit:
  pieces: [forest tunic, forest skirt]
  text: [forest outfit, 森林套装]
  hint: [become Gwylan's lover, 与格威岚成为恋人]
  icon: clothes/forest-tunic.png
  shop: [forest]
  requirements: "isLoveInterest('Gwylan')"
```

Startup scripts can also call `maplebirch.char.clothes.set(id, config)`. Use the English name from each garment definition.

To stock a vanilla garment in the set’s shops, use `{ slot: neck, name: ivory necklace }`. For a new garment, set `shop` in its clothing file.

The optional `module` field limits a set to an enabled module.

The vanilla shop checks `requirements` for unlocks. Loading a save fills missing pieces at level 0 and preserves existing levels.

With `unlockOnRestore: true`, a missing piece starts at level 3 when the requirements are met. Use `restoreWhen` to restrict when missing pieces are filled.

Conditions accept functions in scripts and boolean expressions in configuration files.

## Equipment slots

Supply a YAML or JSON path or an object keyed by slot ID under `slots`. Startup scripts can also call `maplebirch.char.clothes.slot(id, config)`.

The first registration for each ID takes effect. Declare slots in a startup script or in `preInit()`.

The framework reads the catalog on its first `:passagestart` event, after `ModdedClothesAddon` has loaded mod items. Use extra slots once gameplay begins. The `Start` title screen skips this event.

Slot IDs start with a lowercase letter and contain only `a–z` and underscores. All fields are optional.

| Field    | Purpose                                                                                                       |
| -------- | ------------------------------------------------------------------------------------------------------------- |
| `from`   | Copy items and layer memberships from an existing slot. Omit to use the slot’s own catalog                    |
| `omit`   | Array of fields to drop from copies. Requires `from`. Identity fields such as `name` and `index` must be kept |
| `layers` | Use `true` to join or `false` to leave an existing group. Other memberships stay unchanged                    |
| `module` | Apply the entry only when the named module is enabled. Omit to apply unconditionally                          |

**`data/slots.yaml`**

```yaml
handheld_left:
  from: handheld
  omit: [holdPosition]
head:
  layers: { torso: true }
```

The off-hand copies the loaded handheld catalog, preserving indices and layer memberships. `omit` applies only to the copies.

In this example the off-hand leaves the arm pose to the main hand. The second entry adds the existing head slot to the `torso` group.

For an independent slot, supply a matching catalog through `files`, such as `clothes/satchel.json`, with a `naked` item at index 0. Register `satchel: {}` under `slots`.

A new independent slot joins `clothingLayer.all` by default. The framework fills missing worn, carried, wardrobe, storage and try-on records.

Scripts can read the active extra slots from `char.clothes.slots`. Your mod supplies equipment rules such as hand conflicts.

Use `char` for portrait layers.

Each extra slot appears on its own wardrobe tab and under All. The framework translates the slot ID and replaces underscores with spaces.

Creating or overwriting an outfit records the slots in `clothingLayer.all`. If an older outfit has no off-hand entry, equip the off-hand item and overwrite the outfit once.

To show a custom trait in shop and wardrobe filters, give it a `name` in `setup.shopDetails`. Unnamed traits remain in the item's `type` array.

The wardrobe takes an item object directly.

On click, pass an item from the current wardrobe to `wardrobeWearItem` or a slot name to `wardrobeTakeOff`. Remove any writes to `$wear_<slot>`.

This example assumes the off-hand slot is active and the player has opened the wardrobe.

```twee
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

## Add just the off-hand

Use this object as the entire [`params`](../core/boot.md) value. It copies the handheld catalog without requiring any new clothing files. Enter the game and check the wardrobe for the new tab.

```json
{
  "framework": {
    "clothes": {
      "slots": { "handheld_left": { "from": "handheld", "omit": ["holdPosition"] } }
    }
  }
}
```

- **New slot has no catalog?** Supply a slot catalog with a naked item at index 0.
