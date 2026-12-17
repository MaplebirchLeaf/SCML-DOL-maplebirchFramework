# Combat actions and companions

[Guide index](../README.md) · [中文](../../CN/gameplay/combat.md)

`maplebirch.combat.actions` extends combat buttons and lists. `maplebirch.combat.companions` handles companion turns, incoming hits and withdrawal.

Use `boot.json` only to load the script. These events or actions are registered in JS; there is no corresponding static configuration.

## Quick example

**`framework.js`:** Load through [`params.script`](../core/boot.md) and include the file in `additionFile`.

```javascript
maplebirch.combat.actions.reg({
  id: 'myMod:quickStrike',
  actionType: 'leftaction',
  cond: () => V.stamina >= 20,
  display: () => 'Quick strike',
  value: () => 'myModQuickStrike',
  effect: '<<stamina -20>>'
});
```

## Common configurations and scenarios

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

```javascript
maplebirch.combat.actions.reg({
  id: 'myMod:quickStrike',
  actionType: 'leftaction',
  cond: () => V.stamina >= 20,
  display: () => 'Quick strike',
  value: () => 'myModQuickStrike',
  color: 'brat',
  difficulty: () => '<span class="green">(Easy)</span>',
  effect: '<<myModQuickStrikeEffect>>'
});
```

Then define a normal Twine widget for the text and effects:

```twee
:: My Mod Combat Effects [widget]
<<widget "myModQuickStrikeEffect">>
  You strike with your left hand.
  <<stamina -20>>
<</widget>>
```

When the player selects this action, `$leftaction` becomes `myModQuickStrike`. During `effectsman`, the framework generates and runs a block similar to:

```twee
<<if $leftaction is "myModQuickStrike">>
  <<set $leftaction to 0>><<set $leftactiondefault to "myModQuickStrike">>
  <<myModQuickStrikeEffect>>
<</if>>
```

## Configuration and API reference

### Action options

| Field          | Type                     | Required | Default   | Notes / example                                                    |
| -------------- | ------------------------ | -------- | --------- | ------------------------------------------------------------------ |
| `id`           | `string`                 | Yes      | —         | Unique action id; a mod prefix is recommended                      |
| `actionType`   | `ActionType(s)`          | Yes      | —         | Target action list                                                 |
| `cond(ctx)`    | `callback`               | Yes      | —         | Button visibility                                                  |
| `display(ctx)` | `callback`               | Yes      | —         | Text shown on the button/list option                               |
| `value(ctx)`   | `callback`               | Yes      | —         | Value written into `$leftaction`, `$rightaction`, etc.             |
| `effect`       | `string/callback`        | No       | —         | Twine text or function executed in `effectsman`                    |
| `color`        | `string/callback`        | No       | `white`   | Button/list color, default `white`                                 |
| `base`         | `string/number`          | No       | —         | Native action whose hints to reuse for the same part and encounter |
| `difficulty`   | `string/callback`        | No       | —         | Extra text appended after the native hints                         |
| `combatType`   | `CombatType(s)/callback` | No       | `Default` | Combat type or array of types, default `Default`                   |
| `order`        | `number/callback`        | No       | `-4`      | Insertion position in the complete list, default `-4`              |

Most fields except `id` and `actionType` may be functions. Functions receive a `ctx` object.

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
  cond: () => V.stamina >= 10,
  display: () => 'Guard',
  value: () => 'myModGuard',
  effect: '<<myModGuardEffect>>'
});
```

#### Modifying existing buttons

Encounter types expose different lists: struggle has left hand, right hand, feet and mouth; swarm and machine have left hand, right hand and feet; vore has left and right hand; tentacle has left hand, right hand, feet, mouth, penis, vagina, anus and chest. Register only for lists the vanilla encounter generates.

Use `combatType: ['Default', 'Struggle']` when one action belongs in several encounters.

#### Action effects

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

`cond(ctx)` hides the option when it returns `false`. `order` is a zero-based position among the original options, and `ctx.label` is the original label.

To modify an option inside the Ask dropdown, use `actionType: 'ask'` and its `$askAction` value. The original request resolution remains unchanged.

`effect` is the Twine content that runs after the action is selected. The recommended form is a widget call:

```javascript
effect: '<<myModGuardEffect>>';
```

It can also be a function:

```javascript
effect: ctx =>
  ctx.actionType === 'leftaction' ? '<<myModLeftGuardEffect>>' : '<<myModRightGuardEffect>>';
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
> Use `cond` for display checks without changing state; always recheck execution conditions in the `effect` widget (for example, stamina or story flags may have changed before resolution).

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

## Troubleshooting

- No button? Check `actionType`, encounter scope and the predicate.
- Button appears without effect? Match the action value and verify the widget exists.
- Need a companion instead? Use the companion registration and turn settings below.
