# Player transformations

[Guide index](../README.md) · [中文](../../CN/char/transformation.md)

Configure player transformation progression, parts, and previews. Named NPC transformations use a separate API; see [NPC transformations](../npc/appearance.md#npc-transformations).

[Transformation rules](#transformation-rules) · [Custom transformations](#custom-transformations) · [Configuration fields](#configuration-fields) · [Examples](#examples) · [Choice previews](#choice-previews)

## Quick example

**framework.js**

```javascript
maplebirch.tool.onInit(() => {
  maplebirch.char.transformation.add('myMod:fairy', 'physical', {
    parts: [{ name: 'wings', tfRequired: 1 }],
    build: 100,
    level: 1,
    update: [100],
    decay: false
  });
});
```

**Gain points in a passage**

Place this in a story passage. Each click adds 25 points. Returning to the passage makes the choice available again.

```twee
<<linkreplace "Touch the pollen">>
  <<transform "myMod:fairy" 25>>
  The pollen glints on your fingertips.
<</linkreplace>>
```

After `Start2` or loading a save, click the story link once. Check the points and level in the console. The first click should give `build: 25`.

```javascript
console.table(V.maplebirch.transformation['myMod:fairy']);
```

> [!NOTE]
> `build: 100` caps points and `level: 1` caps the level. Level 1 requires at least `update[0]` points at the game’s next check. To draw unlocked wings, [supply a layer](#fairy-transformation).

## Transformation setup

### Transformation rules

```mermaid
flowchart TD
    A["Call transform in a passage"] --> B["hooks.change adjusts points"]
    B --> C["Update build"]
    C --> D["Game runs its periodic check"]
    D --> E["Apply decay and compare thresholds"]
    E --> F["Update level and available parts"]
```

Use `layers` for the player portrait and `combat.layers` for combat. Let the game run `<<transformationStateUpdate>>` on its normal schedule.

#### Coexisting animal transformations

Mods can register runtime conditions that let native and framework-registered `physical` transformations grow together:

```javascript
maplebirch.char.transformation.coexistConditions.push(() => V.myMod?.hasCoexistTrait === true);
```

`coexist` is true when any condition returns `true`. Each update checks every animal form against its own growth thresholds, while skipping mutual suppression and natural decay.

Explicit point losses and transformation removal still apply. Divine transformations are unaffected.

With no active condition, the default rules apply. The familiar collar retains its existing behaviour.

#### Compatibility hooks

Register branch adapters through `tool.onInit()` before save restoration, using `maplebirch.char.transformation.hooks`. Registration configures rules; read game variables when the callbacks execute.

These use the existing `Hooks` API: `add(name, callback, order)` and `remove(name)`. Callbacks must be synchronous.

| Hook     | Arguments and timing                                                                                        |
| :------- | :---------------------------------------------------------------------------------------------------------- |
| `change` | Before changing points, read `context.name` and adjust `context.change`                                     |
| `update` | `(stage, transformation)`: `before` decay, `alter` between decay and growth, `after` growth                 |
| `divine` | Adjust the native selection in `context.widget`, a `[macro, level]` tuple, or set it to `undefined` to skip |
| `setup`  | Merge or replace `context.transformations` on each initialization                                           |
| `clear`  | Add names to `valid.names` before stored state is cleaned up                                                |

```javascript
maplebirch.tool.onInit(() => {
  maplebirch.char.transformation.hooks.change.add('my-mod', context => {
    if (context.name === 'cat' && context.change > 0 && V.myMod?.growthBoost) context.change *= 2;
  });
});
```

Adapters can extend `animalTransforms`, `animalMacros`, `historyTransforms`, and the existing build, decay, and suppression tables. Any true condition in `protectConditions` prevents passive decay and mutual suppression.

Explicit point loss still applies. Register adapters once and keep `setup` callbacks from adding duplicate entries.

#### Shared rendering and blending

`layers` and `combat.layers` accept a layer map or a function returning one. Layer maps register immediately.

Functions run during the game's `StoryInit` phase, when native `Renderer.CanvasModels` are available. Transformations and chimera conditions can therefore register in `onInit` before image resources are ready.

```javascript
// Supply both images in the ZIP/imgFileList; adjust zfn for the artwork layering.
function dragonLayers() {
  return {
    myMod_dragon_tail: {
      srcfn: () => 'img/transformations/dragon/tail.png',
      showfn: () => isPartEnabled(V.transformationParts?.dragon?.tail ?? 'disabled'),
      zfn: () => 0
    }
  };
}

function dragonCombatPre(options) {
  options.myModDragonTail = isPartEnabled(V.transformationParts?.dragon?.tail ?? 'disabled');
}

const dragonCombatLayers = {
  myMod_dragon_combat_tail: {
    srcfn: () => 'img/transformations/dragon/combat-tail.png',
    showfn: options => options.myModDragonTail,
    zfn: () => 0
  }
};

maplebirch.tool.onInit(() => {
  maplebirch.char.transformation.add('dragon', 'physical', {
    build: 100,
    level: 6,
    update: [20, 40, 60, 80, 95, 100],
    parts: [
      {
        name: 'eyes',
        tfRequired: 2,
        label: 'Eyes'
      },
      {
        name: 'tail',
        tfRequired: 4,
        label: 'Scaled tail'
      }
    ],
    layers: () => dragonLayers(),
    combat: {
      pre: dragonCombatPre,
      layers: dragonCombatLayers
    },
    chimeras: [
      {
        name: 'demondragon',
        part: 'tail',
        sources: ['dragon', 'demon'],
        label: 'Demon dragon tail:'
      }
    ]
  });
});
```

- A part's optional `label` accepts a string or function and applies only to that transformation's mirror control.
- Each chimera specifies its `name`, `part`, contributing transformations in `sources`, and display `label`. The mirror shows its control when every source has that part visible.
- Each Chimera option appears under the transformation that registered it. In this example, Demon dragon tail appears below the dragon's parts. The toggle lives at `$chimera[name][part]`, defaults to `true`, and preserves a saved `false`. One chimera name can have several distinct parts.
- Select fusion images in the transformation's own `pre` and `layers`. Read the toggle with the native `isChimeraEnabled(name, part)`.

### Custom transformations

#### Configuration structure

```javascript
// Register the transformation during mod initialization
maplebirch.tool.onInit(() => {
  maplebirch.char.transformation.add('dragon', 'physical', {
    // Required: transformation parts
    parts: [
      { name: 'horns', tfRequired: 1, default: 'default' },
      { name: 'tail', tfRequired: 2, default: 'default' },
      { name: 'wings', tfRequired: 3, default: 'default' },
      { name: 'scales', tfRequired: 4, default: 'default' },
      { name: 'claws', tfRequired: 5, default: 'default' },
      { name: 'fangs', tfRequired: 6, default: 'default' }
    ],

    // Optional: transformation traits
    traits: [
      { name: 'fire_breath', tfRequired: 4, default: 'default' },
      { name: 'dragon_sight', tfRequired: 3, default: 'default' }
    ],

    // Progression config
    build: 100, // Maximum build value
    level: 6, // Maximum level
    update: [20, 40, 60, 80, 95, 100], // Build thresholds for each level

    // Optional: icon
    icon: 'dragon-icon.png',

    // Optional: level-up and level-down messages
    message: {
      EN: {
        up: [
          'Your back begins to itch...',
          'Scales start to form...',
          'Dragon wings burst forth...',
          'Your claws grow sharp...',
          'You feel draconic power...',
          'You have fully transformed into a dragon!'
        ],
        down: [
          'Your scales begin to shed...',
          'Your dragon wings wither...',
          'Your claws grow dull...',
          'Your draconic traits fade...',
          'You are almost human again...',
          'You have returned to human form.'
        ]
      }
    },

    // Optional: natural decay
    decay: true,

    // Optional: decay conditions
    decayConditions: [
      () => V.maplebirch.transformation.dragon.build >= 1,
      () => V.worn.neck.name !== 'dragon_amulet',
      () => playerNormalPregnancyType() !== 'dragon'
    ],

    // Optional: suppress other transformations
    suppress: true,

    // Optional: suppression conditions
    suppressConditions: [
      sourceName => sourceName !== 'dragon',
      () => V.worn.neck.name !== 'dragon_amulet'
    ],

    layers: {
      dragon_horns: {
        srcfn: () => {
          const level = V.maplebirch?.transformation?.dragon?.level || 0;
          if (level < 1) return undefined;
          return `img/transformations/dragon/horns_${level}.png`;
        },
        showfn: () => isPartEnabled(V.transformationParts?.dragon?.horns ?? 'disabled'),
        zfn: () => maplebirch.char.ZIndices.horns
      },
      dragon_wings: {
        srcfn: () => {
          const level = V.maplebirch?.transformation?.dragon?.level || 0;
          if (level < 3) return undefined;
          return `img/transformations/dragon/wings_${level}.png`;
        },
        showfn: () => isPartEnabled(V.transformationParts?.dragon?.wings ?? 'disabled'),
        zfn: () => maplebirch.char.ZIndices.backhair
      }
    },

    // Optional: translations
    translations: {
      dragon: { EN: 'Dragon', CN: '龙' },
      fire_breath: { EN: 'Fire Breath', CN: '火焰吐息' },
      dragon_sight: { EN: 'Dragon Sight', CN: '龙之视觉' }
    }
  });
});
```

### Configuration fields

#### Required parameters

| Field   | Type   | Description                                        |
| :------ | :----- | :------------------------------------------------- |
| `name`  | string | Unique transformation identifier                   |
| `type`  | string | Transformation type: `'physical'` or a custom type |
| `parts` | Array  | Array of transformation part definitions           |

#### Parts and traits

Each part or trait object contains:

- `name`: Unique identifier
- `tfRequired`: Minimum transformation level required to enable it
- `default`: Default value (optional, defaults to `'default'`)
- `label`: Mirror display label, string or function (optional)

```javascript
const parts = [
  { name: 'tail', tfRequired: 2, default: 'default' },
  { name: 'horns', tfRequired: 1, default: 'curved' },
  { name: 'wings', tfRequired: 3, default: 'leathery' }
];
const traits = [
  { name: 'night_vision', tfRequired: 2, default: 'default' },
  { name: 'enhanced_senses', tfRequired: 4, default: 'default' }
];
```

#### Levels

| Field    | Type     | Description                                                                                                      |
| :------- | :------- | :--------------------------------------------------------------------------------------------------------------- |
| `build`  | number   | Maximum build value (defaults to `100`)                                                                          |
| `level`  | number   | Maximum level, default `6`                                                                                       |
| `update` | number[] | One increasing threshold per level. Match the array length to `level` and keep the last threshold within `build` |

```javascript
const growth = {
  build: 100,
  level: 3,
  update: [30, 60, 100]
};
```

Spread `...growth` into the third argument to `add`. Each check moves at most one level. The table uses points after decay.

| Current level | Points | Next level |
| ------------- | ------ | ---------- |
| 0             | 29     | 0          |
| 0             | 100    | 1          |
| 1             | 60     | 2          |
| 2             | 59     | 1          |
| 2             | 100    | 3          |

#### Decay and suppression

| Field                | Type       | Description                                                                                     |
| :------------------- | :--------- | :---------------------------------------------------------------------------------------------- |
| `decay`              | boolean    | Whether natural decay is allowed (`true` for `'physical'`)                                      |
| `decayConditions`    | Function[] | Lose one point on the daily check if all conditions pass. Defaults to having at least one point |
| `suppress`           | boolean    | Physical forms participate in mutual suppression by default. Use `false` to opt out             |
| `suppressConditions` | Function[] | This form loses points when every condition passes. Each callback receives the source ID        |

```javascript
decay: true,
decayConditions: [
  () => V.maplebirch.transformation.dragon.build >= 1,
  () => V.worn.neck.name !== 'dragon_amulet',
  () => !Weather.bloodMoon
],
suppress: true,
suppressConditions: [
  sourceName => sourceName !== 'dragon', // Do not suppress self
  () => V.worn.neck.name !== 'dragon_amulet'
]
```

#### Messages

```javascript
message: {
  EN: {
    up: ['Level 1 message', 'Level 2 message', 'Level 3 message'],
    down: ['Level 1 to 0', 'Level 2 to 1', 'Level 3 to 2']
  },
  CN: {
    up: ['等级1消息', '等级2消息', '等级3消息'],
    down: ['等级1->0消息', '等级2->1消息', '等级3->2消息']
  }
}
```

Message keys are language codes. No message is output when the current language has no entry.

`translations` provides bilingual display names for parts and traits; see [Translator](../ui/i18n.md).

#### Preprocessing and postprocessing

Top-level `pre` and `post` apply to `main`. Use them to adjust regular PC render options or add post-render effects.

`combat.pre` and `combat.post` apply to the native combat PC model, `combatMainPc`.

Place these fields in the third argument of `add`. The preprocessor supplies the custom layer’s visibility. Use the postprocessor to check which model ran while debugging.

```javascript
pre: options => {
  options.myModHorns = isPartEnabled(V.transformationParts?.dragon?.horns ?? 'disabled');
},
layers: {
  myModHorns: {
    src: 'img/transformations/dragon/horns.png',
    showfn: options => options.myModHorns,
    zfn: () => maplebirch.char.ZIndices.horns
  }
},
post: (options, model) => {
  if (V.debug) console.log(model?.name, options.myModHorns);
}
```

#### Transformation layers

Top-level `layers` register to `main`; `combat.layers` register to `combatMainPc` without a second manual registration. Use `maplebirch.char.use(layers, target)` for other models, with the actual name from `Renderer.CanvasModels`.

### Transformation data

After registering the [quick example](#quick-example) and starting a game, inspect your form in the console. `V.transformationParts.traits` holds shared traits. Replacing the entire table would overwrite entries belonging to the game and other mods.

```javascript
const tf = maplebirch.char.transformation;
const id = 'myMod:fairy';
const state = V.maplebirch.transformation[id];
const wings = V.transformationParts[id].wings;
console.log(state.build, state.level, wings, isPartEnabled(wings));
console.log(tf.part('wings'));
```

`part('wings')` checks whether any form has unlocked wings, skipping the traits table. A part hidden in the mirror still counts as unlocked. Use `isPartEnabled(wings)` for visibility on this specific form.

#### Set a level

Use a fresh test save. Set level 1, read the matching point threshold, then reset this form to zero.

```javascript
const forms = maplebirch.char.transformation;
forms.setTransform('myMod:fairy', 1);
console.log(V.maplebirch.transformation['myMod:fairy'].build); // 100
forms.setTransform('myMod:fairy', 0);
```

| Method                      | Effect on progress                                                                                                                                                                                                                          |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `setTransform(name, level)` | Pass an integer. Omitting the level or exceeding the cap sets the maximum. Zero or less resets the form. Parts and traits update with the level. Points follow its threshold, or a rounded proportion of the cap when thresholds are absent |
| `updateTransform(name)`     | Check the current points once, moving at most one level. Skipped without an `update` array. For normal story progression, use `<<transform>>` to add points and let the game run its periodic checks                                        |

### Examples

#### Fairy transformation

```javascript
maplebirch.char.transformation.add('fairy', 'physical', {
  parts: [
    { name: 'wings', tfRequired: 1, default: 'delicate' },
    { name: 'glow', tfRequired: 2, default: 'default' },
    { name: 'pointed_ears', tfRequired: 3, default: 'default' }
  ],
  build: 100,
  level: 3,
  update: [33, 66, 100],
  decay: true,
  decayConditions: [
    () => V.maplebirch.transformation.fairy.build >= 1,
    () => !V.worn.earrings?.name?.includes('fairy')
  ],
  layers: {
    fairy_wings: {
      srcfn: () => 'img/transformations/fairy/wings.png',
      showfn: () => isPartEnabled(V.transformationParts?.fairy?.wings ?? 'disabled'),
      zfn: () => maplebirch.char.ZIndices.backhair
    }
  }
});
```

#### Elemental transformation

Include `img/transformations/fire_elemental/crown.png`. The crown appears on the main canvas at level 6 when the part is enabled in the mirror.

```javascript
maplebirch.char.transformation.add('fire_elemental', 'elemental', {
  parts: [
    { name: 'aura', tfRequired: 1, default: 'flickering' },
    { name: 'embers', tfRequired: 2, default: 'default' },
    { name: 'flame_body', tfRequired: 4, default: 'default' },
    { name: 'fire_crown', tfRequired: 6, default: 'default' }
  ],
  traits: [
    { name: 'heat_aura', tfRequired: 3, default: 'default' },
    { name: 'fire_immunity', tfRequired: 5, default: 'default' }
  ],
  build: 100,
  level: 6,
  update: [20, 40, 60, 80, 95, 100],
  layers: {
    fire_crown: {
      srcfn: () => 'img/transformations/fire_elemental/crown.png',
      showfn: () => isPartEnabled(V.transformationParts.fire_elemental.fire_crown),
      zfn: () => maplebirch.char.ZIndices.horns
    }
  }
});
```

#### Trait ownership and message indices

> [!NOTE]
> `up[n - 1]` describes entering level n, and `down[n - 1]` describes leaving level n. Both arrays are ordered from the lowest level upward.

Traits with the same name, such as vanilla `sharpEyes`, remain enabled while any owning transformation meets its requirement. They disable only when all owners lose eligibility, without stacking vanilla bonuses.

Registering a trait switch does not implement its skill or damage effect; the effect still needs vanilla or mod settlement logic.

> [!WARNING]
> Part visibility and trait switches are stored separately in `V.transformationParts`. Rendering should check `isPartEnabled()`, rather than the level alone, so parts hidden in the mirror stay hidden.

### Choice previews

Use `<<transform-hint "horse" "softbrown">>` outside a choice link to display a transformation label.

```twee
<<link "Continue" "Next Passage">>
  <<transform "horse" 5>>
<</link>>
<<transform-hint "horse" "softbrown">>
```

The first argument is a framework translation key. The second is a CSS colour class supplied by your mod, such as `blue`, `orange`, `gold`, or `softbrown`; the framework does not impose a colour.

> [!NOTE]
> This macro only renders a `| <label>` hint, matching vanilla animal-transformation hints. It does **not** change transformation progress (call `<<transform>>` in your link or action), and it outputs nothing when numerical hints are hidden by `blindStatsEnabled`.

## Configuration and API reference

There is no static equivalent of `char.transformation.add` for player transformations. Do not place player config under the NPC-only `params.npc.Transformation`.

| Field          | Type               | Required | Default         | Notes / Example                                                                                                                                     |
| -------------- | ------------------ | -------- | --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`         | `string`           | Yes      | `—`             | Transformation ID; e.g. myMod:fairy.                                                                                                                |
| `type`         | `string`           | Yes      | `—`             | physical or a custom group.                                                                                                                         |
| `parts`        | `array`            | Yes      | `—`             | Player part entries, not the NPC parts map.                                                                                                         |
| `tfRequired`   | `number`           | Yes      | `—`             | Minimum level to enable this part.                                                                                                                  |
| `default`      | `string`           | No       | `default`       | Default part style.                                                                                                                                 |
| `label`        | string or function | No       | —               | Part name in the mirror                                                                                                                             |
| `traits`       | array              | No       | Empty           | Shared trait switches, with the same entry format as `parts`                                                                                        |
| `icon`         | string             | No       | Native `tficon` | A filename goes to `iconUi`. For example, `dragon-icon.png` resolves to `img/ui/dragon-icon.png`. A leading `<` supplies a macro or markup directly |
| `message`      | object             | No       | Empty           | One pair of `up` and `down` message arrays per language                                                                                             |
| `translations` | object or Map      | No       | Empty           | Translation keys for forms, parts and traits                                                                                                        |
| `pre` / `post` | function           | No       | —               | Receive the render options and model                                                                                                                |
| `layers`       | map or function    | No       | —               | Layers shared with the floating portrait. Supply their images                                                                                       |
| `combat`       | object             | No       | —               | Separate `pre`, `post` and `layers` for the combat model                                                                                            |
| `chimeras`     | array              | No       | Empty           | Supply `name`, `part`, `sources` and `label` for each entry                                                                                         |

## Troubleshooting

- **Registered but no growth?** Apply changes when the condition or story action occurs.
- **Using NPC config?** Keep the two APIs and schemas separate.
- **Does preview write to the save?** Apply effects only in the confirmed branch.
