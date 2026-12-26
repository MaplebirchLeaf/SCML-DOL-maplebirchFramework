# Combat actions and companions

[Guide index](../README.md) · [中文](../../CN/gameplay/combat.md)

`maplebirch.combat.actions` extends combat buttons and lists. `maplebirch.combat.companions` handles companion turns, incoming hits and withdrawal.

Use `boot.json` only to load the script. These events or actions are registered in JS; there is no corresponding static configuration.

[Action options](#action-options) · [Complete action example](#complete-action-example) · [Companion turns](#companion-turns) · [Companion API](#companion-api)

## Quick example

**`framework.js`:** Load through [`params.script`](../core/boot.md) and include the file in `additionFile`.

```javascript
maplebirch.combat.actions.reg({
  id: 'myMod:steady',
  actionType: 'leftaction',
  cond: () => V.control >= 20 && V.pain >= 2,
  display: () => 'Steady breathing',
  value: () => 'myModSteady',
  effect: '<<if $control gte 20 and $pain gte 2>><<combatcontrol -2>><<pain -2 1>><</if>>'
});
```

> [!NOTE]
> The action appears with at least 20 control and 2 pain. In combat, `<<combatcontrol -2>>` normally costs 20 control. In `<<pain -2 1>>` the second argument replaces the default multiplier of 4 with 1. Body temperature still affects relief. Check again at resolution to avoid charging the player if conditions change.

## Actions and companions

### Combat actions

Buttons use the vanilla `generateCombatAction` flow. In a human encounter, `effect` runs in the matching section of `effectsman`.

With `combatType` set, effects for struggle, swarm, vore, machine and tentacle encounters run in their respective effect widgets.

`maplebirch.combat.climax` is a read-only boolean that checks whether the enemy has reached the current game's native climax threshold. It can be used when resolving an encounter and does not advance or end combat.

```mermaid
flowchart LR
    A["generateCombatAction"] --> B["actions.patchOptions (modify / insert by order)"]
    B --> C["Player picks action ($leftaction etc.)"]
    C --> D["effectsman / encounter effect widget"]
    D --> E["Reset $action to 0, update $actiondefault, run effect"]
```

#### Registration

```javascript
maplebirch.combat.actions.reg(config);
```

You can register multiple actions at once:

```javascript
maplebirch.combat.actions.reg(configA, configB, configC);
```

#### Action example

This version moves the quick example’s effect into a widget. Use one version. Each call to `reg` adds entries, even for the same ID.

```javascript
maplebirch.combat.actions.reg({
  id: 'myMod:steady',
  actionType: 'leftaction',
  cond: () => V.control >= 20 && V.pain >= 2,
  display: () => 'Steady breathing',
  value: () => 'myModSteady',
  color: 'green',
  difficulty: () => '<span class="green">(Easy)</span>',
  effect: '<<myModSteadyEffect>>'
});
```

Then define a normal Twine widget for the text and effects:

```twee
:: My Mod Combat Effects [widget]
<<widget "myModSteadyEffect">>
  <<if $control gte 20 and $pain gte 2>>
    You slow your breathing. The pain eases a little.
    <<combatcontrol -2>><<pain -2 1>>
  <</if>>
<</widget>>
```

When the player selects this action, `$leftaction` becomes `myModSteady`. During `effectsman`, the framework generates and runs a block similar to:

```twee
<<if $leftaction is "myModSteady">>
  <<set $leftaction to 0>><<set $leftactiondefault to "myModSteady">>
  <<myModSteadyEffect>>
<</if>>
```

## Configuration and API reference

### Action options

| Field          | Type                     | Required | Default   | Notes / example                                                     |
| -------------- | ------------------------ | -------- | --------- | ------------------------------------------------------------------- |
| `id`           | `string`                 | Yes      | —         | Unique action id; a mod prefix is recommended                       |
| `actionType`   | `ActionType(s)`          | Yes      | —         | Target action list                                                  |
| `cond(ctx)`    | `callback`               | Yes      | —         | Button visibility                                                   |
| `display(ctx)` | `callback`               | Yes      | —         | Text shown on the button/list option                                |
| `value(ctx)`   | `callback`               | Yes      | —         | Value written into `$leftaction`, `$rightaction`, etc.              |
| `effect`       | `string/callback`        | No       | —         | Twee or a function returning Twee for the encounter’s effect widget |
| `color`        | `string/callback`        | No       | `white`   | Button/list color, default `white`                                  |
| `base`         | `string/number`          | No       | —         | Native action whose hints to reuse for the same part and encounter  |
| `difficulty`   | `string/callback`        | No       | —         | Extra text appended after the native hints                          |
| `combatType`   | `CombatType(s)/callback` | No       | `Default` | Combat type or array of types, default `Default`                    |
| `order`        | `number/callback`        | No       | `-4`      | Insertion position in the complete list, default `-4`               |

Pass functions for `cond`, `display` and `value` in `reg`. The available `ctx` fields depend on the call. Keep `value` stable across repeated evaluations.

| Callback stage         | Available `ctx` fields                                                                                       |
| ---------------------- | ------------------------------------------------------------------------------------------------------------ |
| Building the list      | `actionType`, `combatType` and `originalCount` (size before modifications)                                   |
| After a `modify` match | Also `id`, `action` (original value) and `label` (current label)                                             |
| Colours and hints      | `action` and `combatType`. Colours also get `encounterType`. Hints may get `actionType`                      |
| Building `effect`      | `id`, `actionType` and `combatType`. The selection check comes later. Put state changes in the returned Twee |

> [!TIP]
> `order` inserts the mod action into the vanilla action list. Non-negative values are zero-based positions from the start, while negative values count back from the end. The default `-4` places the action before the last four vanilla entries. Use `ctx.originalCount` to place an action after the vanilla entries.

#### Game warning colours

The native difficulty widget still runs for a vanilla action value. For a custom value, set `base` to the corresponding native action.

For example, a mouth action with `base: 'kisslips'` uses vanilla checks for first kiss and blind stats. Avoid repeating that warning in `difficulty`.

`base` only affects hints. Your mod controls the value and effect.

The framework cannot infer effects from the label or supply a warning the native action lacks.

#### Action type

| Value          | Meaning    |
| :------------- | :--------- |
| `leftaction`   | Left hand  |
| `rightaction`  | Right hand |
| `feetaction`   | Feet       |
| `mouthaction`  | Mouth      |
| `penisaction`  | Penis      |
| `vaginaaction` | Vagina     |
| `anusaction`   | Anus       |
| `chestaction`  | Chest      |
| `thighaction`  | Thighs     |

The same action can be registered to multiple lists:

```javascript
maplebirch.combat.actions.reg({
  id: 'myMod:guard',
  actionType: ['leftaction', 'rightaction'],
  cond: () => V.control >= 10 && V.pain >= 1,
  display: () => 'Guard',
  value: () => 'myModGuard',
  effect: '<<if $control gte 10 and $pain gte 1>><<combatcontrol -1>><<pain -1 1>><</if>>'
});
```

#### Encounter types

| `combatType` | Available lists                                   |
| ------------ | ------------------------------------------------- |
| `Default`    | Regular combat, used when omitted                 |
| `Self`       | Self actions, subject to the game’s current lists |
| `Struggle`   | Both hands, feet and mouth                        |
| `Swarm`      | Both hands and feet                               |
| `Vore`       | Both hands                                        |
| `Machine`    | Both hands and feet                               |
| `Tentacle`   | All eight lists other than `thighaction`          |

Pass a temporary options table to check the destination list. This example removes the test entry at the end.

```javascript
const actions = maplebirch.combat.actions;
actions.reg({
  id: 'myMod:wait',
  actionType: 'leftaction',
  combatType: ['Default', 'Struggle'],
  cond: () => true,
  display: () => maplebirch.tool.label('Wait', '等待'),
  value: () => 'myModWait',
  order: ctx => ctx.originalCount
});
console.log(actions.patchOptions({}, 'leftaction', 'Struggle'));
actions.remove('myMod:wait');
```

`actions.remove(id)` removes all `reg` entries with this ID across body parts. The framework keeps `modify` rules separately. To suspend a label override, return the original `ctx.label`. A `cond` result of `false` hides the entire option.

#### Modifying existing buttons

Target an existing action by its original value. This changes its label, visibility or list position without replacing vanilla resolution:

```javascript
maplebirch.combat.actions.modify({
  id: 'myMod:askLabel',
  actionType: 'mouthaction',
  value: 'ask',
  display: ctx => `Request: ${ctx.label}`,
  order: 0
});
```

`cond(ctx)` hides the option when it returns `false`. In `modify`, `order` is an absolute zero-based position. Negative values move the entry to the start. Read the original label from `ctx.label`.

To modify an option inside the Ask dropdown, use `actionType: 'ask'` and its `$askAction` value. The original request resolution remains unchanged.

#### Action effects

Pass the Twine content to run on selection as `effect` in `actions.reg({ …, effect })`. Choose one of these two forms. The first calls a widget directly.

```javascript
const effect = '<<myModSteadyEffect>>';
```

The second selects the content by action slot.

```javascript
const effect = ctx => (ctx.actionType === 'leftaction' ? '<<myModSteadyEffect>>' : '');
```

The framework wraps the `effect` in an action check, resets the corresponding action variable to `0`, and updates the default action:

```twee
<<set $leftaction to 0>>
<<set $leftactiondefault to "action value">>
```

Put more complex default-action handling, targeting, skill cost, or branching text inside your own effect widget.

#### Effect placement

Vanilla combat reaction text is hardcoded in `effectsman`, but actions are roughly grouped by body/action section. The framework injects mod effects into the matching section:

- `leftaction` / `rightaction`: hand action section
- `feetaction`: feet action section
- `mouthaction`: mouth action section
- `vaginaaction`: vagina action section
- `anusaction`: anus action section
- `thighaction`: thigh action section
- `penisaction`: penis action section
- `chestaction`: chest action section

This keeps a left-hand action reaction near the hand-action text instead of appending it to the end of the whole combat output.

> [!NOTE]
> Other encounters run the mod action once at the start of their effect widget, then continue vanilla resolution. Tentacle effects run in the outer `effectstentacles` widget, not once per tentacle.

### Complete action example

```javascript
maplebirch.combat.actions.reg({
  id: 'myMod:moonlightHeal',
  actionType: 'chestaction',
  combatType: 'Default',
  cond: () => {
    const hour = Time.hour;
    return V.myMod?.moonBlessing && (hour >= 18 || hour <= 6);
  },
  display: () => 'Moonlight heal',
  value: () => 'myModMoonlightHeal',
  color: 'green',
  difficulty: () => '<span class="green">(Safe)</span>',
  effect: '<<myModMoonlightHealEffect>>',
  order: 2
});
```

```twee
:: My Mod Combat Effects [widget]
<<widget "myModMoonlightHealEffect">>
  <<if $myMod?.moonBlessing and (Time.hour gte 18 or Time.hour lte 6)>>
    <span class="green">Moonlight gathers across your chest.</span>
    <<pain -2>>
  <</if>>
<</widget>>
```

#### Combat widgets for named NPCs

Existing game branches call their widgets directly. When there is no matching NPC or event branch, the framework looks up a widget by the NPC's registered name.

Lowercase the NPC name, join words with `-`, and keep the event's original case. The NPC must be listed in `setup.NPCNameList`.

| Game dispatcher       | Widget name for Ellis     | Widget argument                                         |
| --------------------- | ------------------------- | ------------------------------------------------------- |
| `namedNpcComments`    | `speech-ellis`            | None                                                    |
| `namedNpcReaction`    | `reaction-ellis-kissDeep` | The optional detail, such as a body part, in `_args[0]` |
| `namedNpcEjaculation` | `ejaculation-ellis`       | The caller's mode in `_args[0]`                         |

Define the widget in a `[widget]` passage.

```twee
<<widget "reaction-ellis-kissDeep">>
  Ellis pauses for a moment.
<</widget>>
```

The game's fallback runs when the matching widget is missing. Speech respects `_silent`, and a widget can set `_noNameComment` to allow generic dialogue.

The Ivory Wraith uses `speechWraith`. Robin's built-in `expose` reaction takes the combat slot.

#### Action checks

> [!IMPORTANT]
> Use `cond` for display checks without changing state; always recheck execution conditions in the `effect` widget (for example, control or story flags may have changed before resolution).

- `value` should not collide with vanilla actions or other mods. A mod prefix is recommended.
- `effect` may output text, call macros, update variables, spend stamina, or change NPC state.
- Set `combatType` if the action is only valid in a specific combat type.

### Companion turns

Adds automatic cover and distraction to vanilla human and beast encounters. Companions use current characters from `$NPCName` or `$per_npc` and stay outside the enemy list.

The framework handles turns, health, stun and end cleanup; content owns presence, support conditions and dialogue.

Look up scene NPCs through [`V.NPCList`](../npc/overview.md). Scene slots are reused.

The team stores references to named or persistent NPCs, resolves them from the active save each turn and skips duplicate settlement on redraw.

#### Companion setup

The scene first establishes that the character is known, available and accompanying the player. Call once after vanilla combat initialization:

```twee
<<companions-add `C.npc.Robin` 'myMod-robin-support'>>
```

Add the response widget file to the mod's `tweeFileList`. This example grants 10% more damage and 10% less pain gain, with dialogue when support actually runs:

```twee
:: My Mod Combat Support [widget]
<<widget 'myMod-robin-support'>>
  <<switch _args[0].event>>
    <<case 'effects'>>
      <<set _args[0].bonus to 0.1>>
      <<set _args[0].guard to 0.1>>
    <<case 'assist'>>
      <<lanSwitch 'Your companion watches your flank.' '同伴留意着你的侧后方。'>>
    <<case 'update'>>
      <<if _myModRobinHit>>
        <<set _args[0].hit to _myModRobinHit>>
        <<unset _myModRobinHit>>
      <</if>>
  <</switch>>
<</widget>>
```

Automatic support follows vanilla action resolution. Content need not add characters again on every passage render or call internal turn methods.

For a dedicated active action, use the existing [combat action](#combat-actions) interface.

#### Characters and responses

Named NPCs must be known (`init === 1`). Only actual objects in the current containers are accepted; name strings, copies and references retained from before loading are rejected.

Enclose `C.npc.Robin` in backticks when passing it as a Twee macro argument. The vanilla containers can also be used directly:

```twee
<<companions-add $NPCName[setup.NPCNameList.indexOf('Robin')] 'myMod-robin-support'>>
<<companions-add $per_npc.hacker 'myMod-mickey-support'>>
```

Vanilla `generateMickey` stores Mickey in `$per_npc.hacker`. Both character sources follow the same flow.

Supply the response macro name without `<< >>`.

The widget reads the response from `_args[0]`:

| Field                                   | Purpose                                                                        |
| --------------------------------------- | ------------------------------------------------------------------------------ |
| `npc`                                   | Current native character reference; changing its fields changes that character |
| `event`                                 | Current response event                                                         |
| `health`, `healthmax`, `stun`, `damage` | Read-only state snapshot; changing these does not update the companion record  |
| `bonus`, `guard`                        | Return current support effects in `effects` only                               |
| `hit`                                   | Submit this action's confirmed hit in `update` only                            |

| Event     | Timing                                              |
| --------- | --------------------------------------------------- |
| `effects` | Query current support effects                       |
| `assist`  | Provide support for this submission                 |
| `update`  | Update after native enemy actions and status output |
| `hit`     | Hit while retaining health                          |
| `stun`    | Skip this support opportunity due to stun           |
| `defeat`  | Health reached zero and support ended               |
| `leave`   | Leave early through `companions-leave`              |

> [!IMPORTANT]
> `effects` may be queried repeatedly. Set only `bonus` and `guard`; do not change story progress, spend resources or output dialogue. Both default to `0` on every query: `bonus` is a nonnegative finite ratio; `guard` is limited to `0` through `1`, with invalid values treated as `0`. Put dialogue and actual costs in `assist`, adding other responses when the scene needs them.

Companions' `bonus` values add together. Vanilla `defiance` damage is multiplied by `1 + total bonus`, then follows the remaining vanilla multipliers, multi-enemy distribution and defeat flow.

Pain reduction multiplies by `1 - guard` for each companion. It only affects positive combat `pain` macro calls, not pain recovery or scripts that write pain directly.

Content must integrate custom damage at its proper resolution point, keeping individual and shared enemy health consistent.

Use NPC attributes according to their vanilla meanings: `Robin.dom` is confidence and `Kylar.rage` is jealousy.

#### Hits, stuns and withdrawal

The add macro's third argument sets maximum health. It defaults to `100` and must be a positive finite number.

Companion health is independent of enemy health and DoLX enemy difficulty multipliers.

`_myModRobinHit` in the example is a temporary variable owned by the content. Only after the scene confirms that Robin was actually hit, record the result before this submission's `stateman`:

```twee
<<set _myModRobinHit to [8, 1]>>
```

> [!WARNING]
> The returned `hit` in `update` is `[damage, stun]`, with stun optional. Damage must be nonnegative and finite; it directly reduces companion health, capped at the remaining health, without `pain`'s ×4 conversion. Stun must be a nonnegative safe integer; the higher of the existing and new values is retained. Each valid support opportunity reduces it by one and skips that opportunity, including the decrease from `1` to `0`. `damage` in `hit`/`defeat` responses is actual health lost; it is `0` for other events.

For several hits in one submission, the scene combines damage and retains the highest stun before returning the result. Leave `hit` unset without a confirmed hit; the framework does not randomly select companions as enemy targets.

The original hit branch rebuilds temporary results when loading replays the passage, without a separate persistent story record.

Specify one or several characters for early departure:

```twee
<<companions-leave `C.npc.Robin` $per_npc.hacker>>
```

No arguments or no valid characters means no action. Adding a character twice does not stack support.

Rejoining preserves the encounter's health, stun, widget and settlement records; health reaching zero prevents rejoining this encounter. Each character's `leave` response runs once per submission.

Zero health only stops support; content owns the aftermath.

#### Turns and saves

```mermaid
flowchart TD
    A["companions-add (after combat init)"] --> B["effectsman: companions.turn()"]
    B --> C{"stun > 0?"}
    C -- Yes --> D["Decrement stun -> event: stun"]
    C -- No --> E["event: assist"]
    E --> F["damage() / pain() query event: effects"]
    D --> G["stateman: companions.update()"]
    F --> G
    G --> H{"hit returned in update?"}
    H -- Yes --> I["Reduce health / apply stun -> hit or defeat"]
    H -- No --> J["End of turn"]
    I --> J
    J --> K["combatinit / endcombat / endevent: clear group"]
```

- Submissions use SugarCube’s `State.turns` counter. Another `Engine.play()` is a new turn even with the same passage name; `Engine.show()` redraws without repeating support, costs or stun consumption.
- Support runs after `effectsman`; updates run after enemy actions and `stateman` status output. Displaying `stateman` alone does not settle hits. Confirmed hits following this turn's support may settle once during the ending, without adding another support action.
- Character identities, response widgets, health, stun and settlement records are saved. Characters are resolved from the current native containers after loading. Native entry snapshots and passage replay are retained, without catch-up turns for time spent away from the game.

> [!NOTE]
> `combatinit`, `endcombat` and `endevent` automatically clear the group. Repeated cleanup invokes no additional companion responses. Read any needed aftermath result before native end macros; cleanup does not delete characters from `$NPCName` or `$per_npc`.

- Character and combat conditions are rechecked before each companion acts. Possessed, pending-transition and stunned states provide no new support. This entry point covers ordinary human/beast encounters; content still decides eligibility in complex mixed encounters.

### Companion API

Located at `maplebirch.combat.companions`. Prefer the two macros above for Twee integration.

| API                                 | Return Value and Purpose                                             |
| ----------------------------------- | -------------------------------------------------------------------- |
| `add(npc, widget, healthmax = 100)` | Whether adding succeeded                                             |
| `leave(...npcs)`                    | Responses for specified departures                                   |
| `get(npc)`                          | State snapshot, including departed members; otherwise `undefined`    |
| `members`                           | Snapshots of valid companions still active in the encounter          |
| `damage(amount)`                    | Returns damage with companion bonuses; does not deduct enemy health  |
| `pain(amount, modifier = 4)`        | Returns pain with companion reduction; does not change pain directly |

#### Inspecting the team

```javascript
const team = maplebirch.combat.companions;
if (team.started) {
  console.table(
    team.members.map(({ source, key, health, healthmax }) => ({ source, key, health, healthmax }))
  );
}
```

`started` indicates that companion state exists for this fight. The team may already be empty. `members` returns active members with a resolvable NPC. `source` is `named` or `per`, with `key` pointing into `C.npc` or `V.per_npc` respectively. Pass the original NPC object to `get(npc)`. `clear()` deletes the whole team’s combat record. Use `leave(npc)` for one departure.

## Troubleshooting

- No button? Check `actionType`, encounter scope and the predicate.
- Button appears without effect? Match the action value and verify the widget exists.
- Need a companion instead? Use the companion registration and turn settings below.
