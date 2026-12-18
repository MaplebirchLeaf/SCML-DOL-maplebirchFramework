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

The file stem is the slot ID. Start with a lowercase letter and use only lowercase letters and underscores. With `"files": "clothes"`, the loader reads `clothes/head.json` and `clothes/over_upper.json5` in path order. It skips `clothes/Head.json`, `clothes/head2.json` and `clothes/sets/head.json`. At least one file must match. Keep set and slot definitions in a separate folder such as `data/`.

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

| Field             | Required  | Usage                                                                                                                                                                 |
| ----------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pieces`          | Yes       | Non-empty array. A string uses the English garment name and leaves `shop` to its clothing file. The `{ slot, name }` form also stocks that garment in the set’s shops |
| `text` / `hint`   | Name only | Set name and optional unlock hint. Use a string or `[English, Chinese]`. Omit `hint` for no hint                                                                      |
| `icon`            | Yes       | Icon path relative to `img/misc/icon/`                                                                                                                                |
| `shop`            | Yes       | Non-empty list of shop IDs                                                                                                                                            |
| `requirements`    | Yes       | Vanilla shop unlock condition. For unconditional access use `"true"` with the quotes                                                                                  |
| `restoreWhen`     | No        | Gate for filling missing records. Omit it to always check. A false result skips the set                                                                               |
| `unlockOnRestore` | No        | Defaults to `false` and fills missing records at level 0. Use `true` to start them at level 3 when `requirements` passes                                              |
| `module`          | No        | If supplied, apply the set only when this framework module is enabled                                                                                                 |

Call `maplebirch.char.clothes.set(id, config)` in a startup script. Both conditions accept no-argument functions in JavaScript. Use **JS expression strings** in configuration files. Registration returns `false` for duplicate IDs, invalid entries or calls after clothing initialisation.

> [!NOTE]
> Vanilla uses the set’s `shop` list for Gwylan’s love calculation and outfit conversations. Adding `forest` changes the total set count used for the love percentage. For a single garment that only needs to be stocked, edit the garment’s own `shop` list.

### Stock a vanilla garment

This entry uses the vanilla necklace and icon. Set `V.myMod.relicShop` in your story. When true, the forest shop can unlock the necklace and loading a save will fill a missing record.

```yaml
my_mod_ivory:
  pieces:
    - { slot: neck, name: ivory necklace }
  text: [ivory necklace, 象牙项链]
  icon: clothes/ivory-necklace.png
  shop: [forest]
  requirements: 'V.myMod?.relicShop === true'
  restoreWhen: 'V.myMod?.relicShop === true'
  unlockOnRestore: true
```

Restoration fills gaps in `V.specialClothes` and preserves existing unlock levels. If several sets restore the same missing garment, the highest eligible level wins. Restoration does not give the player a copy of the garment.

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
