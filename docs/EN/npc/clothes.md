# NPC outfits and wardrobe

[Guide index](../README.md) · [中文](../../CN/npc/clothes.md)

Configure interaction outfits and the player-model wardrobe separately from artist layers. See [NPC portraits and appearance](appearance.md) for rendering modes. For shop sets and the off-hand slot, see [Player clothing](../char/clothes.md).

## Quick example

**Passage JavaScript (after entering the game)**

```javascript
console.log(maplebirch.npc.Clothes.wardrobe.worn('Robin'));
```

## Common configurations and scenarios

### Outfit APIs

| Entry point                               | Changes                                                         | Does not automatically provide                                        |
| :---------------------------------------- | :-------------------------------------------------------------- | :-------------------------------------------------------------------- |
| `maplebirch.npc.Clothes.outfitSets.add()` | Native interaction sets: names, lift/pull actions and integrity | PC-model clothing sprites                                             |
| `params.npc.Sidebar.config`               | Artist-model image candidates and conditions                    | Native interaction outfits or clothing data inferred from image names |
| `maplebirch.npc.Clothes.wardrobe`         | Sidebar clothing drawn with PC assets                           | Changes to encounter interaction clothing or scene presence           |

One character can use all three. When story text and appearance must agree, drive both from the same mod state.

Registering one system does not synchronize the others.

### Interaction outfits

Register after native `setup` is available, for example in `tool.onInit()`:

```javascript
maplebirch.tool.onInit(() => {
  maplebirch.npc.Clothes.outfitSets.add({
    name: 'myMod:library',
    type: 'custom',
    gender: 'f',
    upper: {
      name: 'shirt',
      desc: 'shirt',
      word: 'a',
      action: 'lift',
      integrity_max: 100
    },
    lower: {
      name: 'trousers',
      desc: 'trousers',
      word: 'n',
      action: 'pull',
      integrity_max: 100
    },
    desc: 'A shirt and trousers'
  });
});

maplebirch.npc.add({
  nam: 'LibraryClerk',
  gender: 'f',
  adult: 1,
  teen: 0,
  outfits: ['myMod:library']
});
```

`outfits` lists available sets; the framework also adds the gender's default set. Native outfit generation and scene logic still choose what is worn.

Registration does not immediately redress an active encounter.

| Field                      | Meaning and default                                                                      |
| :------------------------- | :--------------------------------------------------------------------------------------- |
| `name`                     | Required unique set ID; duplicates are skipped with a warning                            |
| `type`, `gender`, `outfit` | Native selection data; defaults to `'custom'`, `'n'`, `0`                                |
| `upper`, `lower`           | Required name strings or part objects; names alone do not identify PC clothing resources |
| `upper/lower.name`         | Required interaction name                                                                |
| `desc`                     | Set or part description; defaults from names                                             |
| `word`                     | Native article marker; upper defaults to `'a'`, lower to `'n'`                           |
| `action`                   | Upper defaults to `'lift'`, lower to `'pull'`                                            |
| `integrity_max`            | Maximum integrity, default `100`                                                         |

The framework appends sets to `setup.npcClothesSets`; do not replace that array. `Clothes.outfitSets.add()` accepts several configurations and returns nothing.

On load, the framework removes unavailable outfits from the choices for named NPCs and saved ordinary NPCs. The game picks a replacement only if the current outfit is unavailable.

### Player-model wardrobe

#### Wardrobe templates

`data/npc/wardrobe.yaml`:

```yaml
'myMod:casual':
  upper:
    name: 't-shirt'
    variable: 'tshirt'
    colour: 'blue'
  lower:
    name: 'shorts'
    variable: 'shorts'
    colour: 'black'

'myMod:library':
  upper:
    name: 'school shirt'
    variable: 'schoolshirt'
    colour: 'white'
  lower:
    name: 'shorts'
    variable: 'shorts'
    colour: 'black'
```

These compact entries use native 0.5.14.4 clothes. `name` and `variable` must identify actual PC clothing; guessed names such as `school_shirt` do not suffice.

The framework resolves the full definition through native `clothesIndex`, then combines it with current state. Custom clothes also require their owning mod's definitions and sprites.

Use `colour`, not `color`. Copy a complete clothing object when damage, style, colour or other state needs to be retained.

The framework includes the `naked` slot template, so no large naked configuration is needed. Supply other sets yourself and prefix their keys.

#### Importing through boot.json

This is a `maplebirchAddon` entry:

```json
{
  "modName": "maplebirch",
  "addonName": "maplebirchAddon",
  "modVersion": ">=5.7.0",
  "params": {
    "npc": {
      "Sidebar": {
        "clothes": ["data/npc/wardrobe.yaml"]
      }
    }
  }
}
```

A script may instead call `await wardrobe.load('myMod', 'data/npc/wardrobe.yaml')`, using the actual mod name and ZIP-relative path. Loading failures are logged, so check paths and `wardrobe.has(key)`; completion of the Promise does not prove the template exists.

#### Schedules and outfit rules

```javascript
maplebirch.npc.Schedule.set('LibraryClerk', schedule => {
  schedule.at(0, 'home').at(8, 'library').at(18, 'home');
});

maplebirch.once(':storyready', () => {
  const wardrobe = maplebirch.npc.Clothes.wardrobe;
  wardrobe.wear('LibraryClerk', '*', 'myMod:casual');
  wardrobe.wear('LibraryClerk', 'library', 'myMod:library');
});
```

> [!IMPORTANT]
> Waiting for `:storyready` allows the wardrobe file to load first; `wear()` checks template existence immediately and skips missing keys. In addition, wear locations come from **LibraryClerk's framework schedule**, not the player's `V.location`. Select “Show NPC Portraits” and “Use Player Model” in framework settings, and generate LibraryClerk in the actual scene to see the clothes (see [Sidebar](appearance.md#display-modes)).

### Rule selection and current outfit

`wardrobe.wear(npcName, location, choice, options?)`:

- `location` accepts a string, an array of locations or the global fallback `'*'`.
- Current scheduled-location rules take precedence over global rules. Within a group, the last matching registration wins.
- `choice` is a template key or an array of `[template key, weight]` entries.
- `options` accepts a condition or `{ when, wetness }`.

```javascript
const wardrobe = maplebirch.npc.Clothes.wardrobe;
wardrobe.wear('LibraryClerk', 'library', [
  ['myMod:library', 8],
  ['myMod:casual', 2]
]);
```

This weighted rule takes precedence over the earlier rule for the same location. It chooses once when becoming the active rule; repeated `worn()` calls or redraws do not reroll.

It chooses again after deactivation and reactivation. Missing keys and nonfinite or nonpositive weights are ignored with a warning.

```javascript
const outfit = maplebirch.npc.Clothes.wardrobe.worn('LibraryClerk');
console.log(outfit.upper?.name);
```

**Named NPCs** keep the last selected outfit until a new rule matches or a save is loaded. **Ordinary NPCs** share species rules, with weighted choices made separately for each character.

When a condition expires, the character returns to their current scene clothing.

When no outfit is selected, the sidebar fills the upper, lower and footwear slots in this order.

1. Match the current clothes by name. For a dress or another linked outfit, check that both pieces belong together.
2. For missing pieces, look for separates sold at the clothing shop that fit the character’s clothing preferences and outfit category. A school uniform can pick up school shoes. Everyday clothes fill any gaps.
3. Keep valid colours and patterns. Missing colours come from the item’s own choices. The default pattern is the first available option.

For [monster forms](appearance.md#monster-forms), the sidebar keeps the current outfit and leaves empty slots empty. Use `Black Wolf` for Black Wolf’s wardrobe rules and `type:wolfboy` or `type:wolfgirl` for ordinary wolf people.

These choices only affect the portrait. Calling `worn(name)` directly before the first selection returns `naked` placeholders.

Editing the returned copy does not save an outfit. Use saved story variables to control wardrobe rules that must persist.

### Location and outfit conditions

“Where does LibraryClerk's schedule place her?” and “Where is the player?” are separate questions. Wardrobe rules can use either, through different arguments.

| Entry point                      | Reads                                                           |
| :------------------------------- | :-------------------------------------------------------------- |
| Second argument to `wear()`      | This NPC's `Schedule.location`                                  |
| `context.location` in `modify()` | This NPC's scheduled location                                   |
| `context.activity` in `modify()` | Activity from the same schedule entry, or `undefined` if absent |
| `location` in a `when()` group   | Player `V.location`                                             |
| `passage` in a `when()` group    | Current passage title                                           |
| `hours` in a `when()` group      | Current `V.time.hour`; inclusive and may cross midnight         |

Ordinary NPCs share rules by `type:species` and use the current `V.location`. Use the actual slot to check the role.

A content mod can also apply its own uniform template with `wardrobe.put`. This leaves the vanilla interaction outfit unchanged.

```javascript
const { wardrobe } = maplebirch.npc.Clothes;
wardrobe.modify('type:human', (clothes, { slot }) => {
  if (slot != null && V.NPCList[slot].role === 'guard' && clothes.upper)
    clothes.upper.colour = 'blue';
});
```

> [!NOTE]
> `passage: "School Library"` matches the library passage. `location: "school"` matches the school area.

#### Reusable conditions

On a rainy night at school, show damp clothing when the player meets the clerk. This condition checks the player’s location.

```javascript
const wardrobe = maplebirch.npc.Clothes.wardrobe;

const rainyNight = wardrobe.when(
  // Name the check for reuse in other wardrobe rules.
  'myMod:rainyNight',
  {
    // Checks player V.location.
    location: 'school',
    // Hours 21–23 and 0–5, including 05:59.
    hours: [21, 5]
  },
  // Location, hours AND rain must match.
  () => Weather.precipitation === 'rain'
);

// Register the rule now; the framework checks current state when reading clothes.
wardrobe.wet('LibraryClerk', 'damp', rainyNight);
```

Replace `school` with the value your scene writes to `V.location`. Use `passage` instead of `location` to match a passage title.

This rule controls wetness; the story still controls whether LibraryClerk is present.

#### Referencing a condition

`when(name, group, extraCondition)` **registers** a check. Passing only the name **retrieves** it:

```javascript
const sameRainyNight = maplebirch.npc.Clothes.wardrobe.when('myMod:rainyNight');

// Run after the previous example: this is the same function, not a result snapshot.
console.log(sameRainyNight === rainyNight); // true
```

| Call                                                         | Result                                                  |
| :----------------------------------------------------------- | :------------------------------------------------------ |
| `when('myMod:rainyNight')`                                   | Returns the registered predicate                        |
| `when('myMod:missing')`                                      | Throws because the name is unknown                      |
| Calling `when('myMod:rainyNight', { hours: [20, 6] })` again | Throws for a duplicate name; does not replace the check |

Pass the retrieved function to `wet()`, `layer()` or `wear()`; each check reads current state. Register each name once, then pass only its name to retrieve it.

#### Combining conditions

Conditions passed to `wet()`, `layer()` and `wear()` can also be arrays. This is an **alternative** way to express the rainy-night rule; choose one version when registering it:

```javascript
const wardrobe = maplebirch.npc.Clothes.wardrobe;

wardrobe.wet('LibraryClerk', 'damp', [
  // Boolean: true allows this item; false rejects the group.
  true,
  // Expression string: reads current player location.
  "V.location === 'school'",
  // Synchronous function: checks current weather.
  () => Weather.precipitation === 'rain',
  // Keep “evening OR early morning” inside one item.
  () => Time.hour >= 21 || Time.hour <= 5
]);
```

**Every array item must pass.** For “any of these,” use `||` inside one expression or callback. Conditions only inspect state; payments and rewards belong in action resolution.

JSON/YAML supports booleans, expression strings and condition arrays. Put functions in JavaScript scripts; a string containing `() => ...` is not a JSON/YAML callback.

### Merge order and partial changes

```mermaid
flowchart LR
  A["naked placeholders"] --> B["base() / layer()"]
  B --> C["wear() selected outfit"]
  C --> D["modify() final tweaks"]
  D --> E["wet() / wear.wetness"]
```

Order: `naked` → `base`/`layer` → selected outfit → `modify` → wetness.

> [!NOTE]
> A matching slot replaces the **whole clothing item**, rather than deeply merging two items. An outfit may overwrite a slot supplied by `base()`; use `modify()` for final changes. Also note that the clothing colour key is `colour`, not `color`.

```javascript
maplebirch.once(':storyready', () => {
  const wardrobe = maplebirch.npc.Clothes.wardrobe;
  wardrobe.modify('LibraryClerk', clothes => {
    if (V.myMod?.libraryclerkBorrowedShirt) {
      wardrobe.put(clothes, 'myMod:casual', 'upper');
    }
  });
});
```

| Method                                         | Purpose                                                                            |
| :--------------------------------------------- | :--------------------------------------------------------------------------------- |
| `set(key, template)` / `get(key)` / `has(key)` | Register, retrieve a copy or check existence; `set()` replaces an existing key     |
| `base(name, callback)`                         | Modify current clothes before the selected outfit                                  |
| `layer(name, keyOrFunction, condition?)`       | Conditionally merge a base template                                                |
| `modify(name, callback)`                       | Modify after the outfit; receives `(clothes, context)`                             |
| `put(clothes, key, slots?)`                    | Merge a template inside a callback, optionally limited to one slot or a slot array |
| `apply(clothes, slot, item)`                   | Copy one item into a slot                                                          |
| `strip(clothes, slots)`                        | Restore `naked` placeholders without deleting slots                                |

Rendering and condition callbacks may repeat. Change only the supplied clothing copy; payments, consumption and rewards belong in actual action resolution.

#### Wetness

```javascript
maplebirch.once(':storyready', () => {
  const wardrobe = maplebirch.npc.Clothes.wardrobe;
  wardrobe.wear('LibraryClerk', 'lake', 'myMod:casual', {
    when: () => V.myMod?.libraryclerkSwimming === true,
    wetness: 'soaked'
  });
  wardrobe.wet('LibraryClerk', 'soaked', () => V.myMod?.libraryclerkJustFellInWater === true);
});
```

`dry / damp / wet / soaked` correspond to alpha `1 / 0.9 / 0.7 / 0.5`, affecting only `upper`, `lower`, `under_upper` and `under_lower`. Other slots are unchanged.

Wear-rule wetness belongs to that rule. `wet()` overrides the current outfit; the last matching override wins, otherwise the wear-rule setting applies.

Your mod owns `libraryclerkSwimming` and `libraryclerkJustFellInWater`. Clear the latter when recovery actually occurs, allowing wetness to fall back to the wear rule.

Omitting the third `wet()` argument makes the override apply at every location.

### Artist models

`Sidebar.config` loads image composition data, separate from wardrobe templates. Each part chooses the first matching image; put the default last.

See [NPC Sidebar](appearance.md#layered-artist-models) for fields, paths and examples.

## Configuration and API reference

Use a ZIP-relative wardrobe YAML path in static `params.npc.Sidebar.clothes` or in `wardrobe.load(modName, path)` for the same data. List the startup script in `additionFile` separately.

| Field      | Type                                   | Required | Default | Notes / Example                                                        |
| ---------- | -------------------------------------- | -------- | ------- | ---------------------------------------------------------------------- |
| `clothes`  | `string[]`                             | No       | `—`     | Static Sidebar wardrobe paths; JS uses wardrobe.load.                  |
| `npcName`  | `string`                               | Yes      | `—`     | NPC ID for an outfit rule.                                             |
| `location` | `string`                               | Yes      | `—`     | Match the NPC’s scheduled location; * is the wildcard.                 |
| `choice`   | `string / readonly [string, number][]` | Yes      | `—`     | Template key or weighted keys; load templates before using their keys. |

## Troubleshooting

- **Why is the interaction outfit not drawn?** Configure wardrobe or artist imagery separately.
- **Wrong location for an outfit?** Check the NPC’s schedule, not the player location.
- **Missing template?** Check the ZIP path and registration timing.
