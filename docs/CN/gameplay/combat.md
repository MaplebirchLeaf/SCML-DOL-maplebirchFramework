# 战斗动作与同伴

[指南目录](../README.md) · [English](../../EN/gameplay/combat.md)

`maplebirch.combat.actions` 扩展战斗按钮与列表。`maplebirch.combat.companions` 管理同伴的行动、受击和退场。

在 `boot.json` 里只声明脚本加载路径；此处的事件或动作由 JS 注册，没有对应的静态配置。

[动作配置](#动作配置) · [完整动作示例](#完整动作示例) · [同伴行动](#同伴行动) · [同伴脚本接口](#同伴脚本接口)

## 快速示例

**`framework.js`：** 通过 [`params.script`](../core/boot.md) 加载，并将此文件加入 `additionFile`。

```javascript
maplebirch.combat.actions.reg({
  id: 'myMod:steady',
  actionType: 'leftaction',
  cond: () => V.control >= 20 && V.pain >= 2,
  display: () => '稳住呼吸',
  value: () => 'myModSteady',
  effect: '<<if $control gte 20 and $pain gte 2>><<combatcontrol -2>><<pain -2 1>><</if>>'
});
```

> [!NOTE]
> 这个动作在自控力至少为 20、疼痛至少为 2 时显示。战斗中 `<<combatcontrol -2>>` 通常消耗 20 点自控力。`<<pain -2 1>>` 把默认倍率从 4 改为 1，实际减痛仍受体温影响。结算前再检查一次，避免条件改变后扣费。

## 动作与同伴

### 战斗动作

按钮通过原版的 `generateCombatAction` 显示。普通人类遭遇的 `effect` 在 `effectsman` 的对应动作区域执行。

设置 `combatType` 后，挣扎、虫群、吞食、机械和触手遭遇的 `effect` 会在各自的效果 widget 中执行。

`maplebirch.combat.climax` 是只读布尔值，按当前底版的原生阈值判断敌方是否已达到高潮，可用于遭遇收尾。它不会推进或结束战斗。

```mermaid
flowchart LR
    A["generateCombatAction"] --> B["actions.patchOptions（修改或按 order 插入）"]
    B --> C["玩家选择动作（写入 $leftaction 等）"]
    C --> D["effectsman / 对应遭遇效果 widget"]
    D --> E["重置 $action 为 0，更新 $actiondefault，执行 effect"]
```

#### 注册接口

```javascript
maplebirch.combat.actions.reg(config);
```

可以一次注册多个：

```javascript
maplebirch.combat.actions.reg(configA, configB, configC);
```

#### 动作示例

下面把快速示例的效果移到 widget 中。两种写法选一种即可。`reg` 允许同一 ID 登记多条动作。

```javascript
maplebirch.combat.actions.reg({
  id: 'myMod:steady',
  actionType: 'leftaction',
  cond: () => V.control >= 20 && V.pain >= 2,
  display: () => '稳住呼吸',
  value: () => 'myModSteady',
  color: 'green',
  difficulty: () => '<span class="green">（简单）</span>',
  effect: '<<myModSteadyEffect>>'
});
```

再写一个普通 Twine widget 处理实际文本和效果：

```twee
:: My Mod Combat Effects [widget]
<<widget "myModSteadyEffect">>
  <<if $control gte 20 and $pain gte 2>>
    你放慢呼吸，疼痛减轻了一些。
    <<combatcontrol -2>><<pain -2 1>>
  <</if>>
<</widget>>
```

当玩家选中这个按钮后，`$leftaction` 会变成 `myModSteady`。进入 `effectsman` 时，框架会在手部动作区生成并执行类似这样的片段：

```twee
<<if $leftaction is "myModSteady">>
  <<set $leftaction to 0>><<set $leftactiondefault to "myModSteady">>
  <<myModSteadyEffect>>
<</if>>
```

## 配置与 API 速查

### 动作配置

| 字段           | 类型                     | 必填 | 默认值    | 说明/示例                                               |
| -------------- | ------------------------ | ---- | --------- | ------------------------------------------------------- |
| `id`           | `string`                 | 是   | —         | 动作唯一标识，建议带模组名前缀                          |
| `actionType`   | `ActionType(s)`          | 是   | —         | 要添加到哪个动作列表                                    |
| `cond(ctx)`    | `callback`               | 是   | —         | 返回 `true` 时显示按钮                                  |
| `display(ctx)` | `callback`               | 是   | —         | 按钮显示文本                                            |
| `value(ctx)`   | `callback`               | 是   | —         | 选中后写入 `$leftaction` 等动作变量的值                 |
| `effect`       | `string/callback`        | 否   | —         | Twee 文本或返回文本的函数，文本在对应遭遇的效果宏中执行 |
| `color`        | `string/callback`        | 否   | `white`   | 按钮/列表颜色，默认 `white`                             |
| `base`         | `string/number`          | 否   | —         | 自定义动作借用同部位、同遭遇的原版动作提示              |
| `difficulty`   | `string/callback`        | 否   | —         | 追加在原版提示后的文字                                  |
| `combatType`   | `CombatType(s)/callback` | 否   | `Default` | 战斗类型或类型数组，默认 `Default`                      |
| `order`        | `number/callback`        | 否   | `-4`      | 在完整动作列表中的插入位置，默认 `-4`                   |

`reg` 的 `cond`、`display`、`value` 要写成函数。`ctx` 随调用阶段变化。`value` 可能被多次求值，请始终返回稳定的动作值。

| 回调场景        | 可读取的 `ctx` 字段                                                                        |
| --------------- | ------------------------------------------------------------------------------------------ |
| 生成列表        | `actionType`、`combatType`、`originalCount`（修改前的条目数）                              |
| `modify` 命中后 | 额外提供 `id`、`action`（原值）、`label`（当前标签）                                       |
| 颜色与提示      | `action` 和 `combatType`。颜色回调另有 `encounterType`，提示回调可能提供 `actionType`      |
| 拼装 `effect`   | `id`、`actionType`、`combatType`。此时尚未判断玩家是否选中，改变量的操作放在返回的 Twee 里 |

> [!TIP]
> `order` 会把模组动作插入原版动作列表：非负数从列表开头按 `0` 计数，负数从列表末尾反向定位。默认 `-4` 会将动作放在原版倒数四项之前。可通过 `ctx.originalCount` 把动作放到原版动作之后。

#### 原版警告颜色

使用原版动作值时，原版难度宏会照常判断。自定义动作值需要显式声明对应动作，例如口部动作使用 `base: 'kisslips'`。

原版会检查初吻状态和盲目数值开关。不要在 `difficulty` 中再写同一条警告。

`base` 只复用提示，按钮值和结算仍由模组控制。框架无法从按钮标题推断动作效果。

原版对应动作本来没有的提示，也不会自动生成。

#### 动作类型 actionType

| 值             | 说明     |
| :------------- | :------- |
| `leftaction`   | 左手动作 |
| `rightaction`  | 右手动作 |
| `feetaction`   | 脚部动作 |
| `mouthaction`  | 嘴部动作 |
| `penisaction`  | 阴茎动作 |
| `vaginaaction` | 阴道动作 |
| `anusaction`   | 肛门动作 |
| `chestaction`  | 胸部动作 |
| `thighaction`  | 大腿动作 |

同一动作可以注册到多个动作列表：

```javascript
maplebirch.combat.actions.reg({
  id: 'myMod:guard',
  actionType: ['leftaction', 'rightaction'],
  cond: () => V.control >= 10 && V.pain >= 1,
  display: () => '格挡',
  value: () => 'myModGuard',
  effect: '<<if $control gte 10 and $pain gte 1>><<combatcontrol -1>><<pain -1 1>><</if>>'
});
```

#### 遭遇类型 combatType

| 值         | 可用位置                                |
| ---------- | --------------------------------------- |
| `Default`  | 常规战斗，省略时使用                    |
| `Self`     | 自身动作，按原版当前可用的列表显示      |
| `Struggle` | 挣扎，双手、脚和嘴                      |
| `Swarm`    | 群体，双手和脚                          |
| `Vore`     | 吞食，双手                              |
| `Machine`  | 机械，双手和脚                          |
| `Tentacle` | 触手，除 `thighaction` 外的八个动作列表 |

调试时可以传入一张临时选项表，确认动作属于哪个列表。下例结束后会移除测试动作。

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

`actions.remove(id)` 移除该 ID 在所有部位的 `reg` 条目。`modify` 规则单独保存，要临时停用修改可让显示回调返回原始 `ctx.label`。`cond` 返回 `false` 会隐藏整项。

#### 修改原版按钮

用原版动作值定位现有按钮，只调整显示、可见条件或列表位置，点击后仍由原版结算：

```javascript
maplebirch.combat.actions.modify({
  id: 'myMod:askLabel',
  actionType: 'mouthaction',
  value: 'ask',
  display: ctx => `提出请求：${ctx.label}`,
  order: 0
});
```

`cond(ctx)` 返回 `false` 会隐藏该选项。`modify` 的 `order` 是从 `0` 开始的绝对位置，负数按 `0` 处理。

`ctx.label` 是原有显示文本。若要调整 `Ask` 下拉框中的某个请求，使用 `actionType: 'ask'` 和对应的 `$askAction` 值。

这不会改写请求的结算逻辑。

#### 动作效果 effect

在 `actions.reg({ …, effect })` 中传入选中后执行的 Twine 内容。下面两种写法选一种。第一种直接调用 widget。

```javascript
const effect = '<<myModSteadyEffect>>';
```

第二种根据动作栏选择要执行的内容。

```javascript
const effect = ctx => (ctx.actionType === 'leftaction' ? '<<myModSteadyEffect>>' : '');
```

框架会自动为 `effect` 外层包上动作判断，并把对应动作变量设回 `0`，同时更新默认动作：

```twee
<<set $leftaction to 0>>
<<set $leftactiondefault to "动作 value">>
```

如果需要更复杂的默认动作、目标处理、技能消耗或文本分支，请放进你自己的 effect widget 中。

#### 效果执行位置

普通人类遭遇的战斗反应集中写在 `effectsman` 中，但不同部位的动作大致分区。框架会把模组动作注入到对应大区：

- `leftaction` / `rightaction`：手部动作区
- `feetaction`：脚部动作区
- `mouthaction`：嘴部动作区
- `vaginaaction`：阴道动作区
- `anusaction`：肛门动作区
- `thighaction`：大腿动作区
- `penisaction`：阴茎动作区
- `chestaction`：胸部动作区

这样左手动作的反应不会被丢到整段战斗文本末尾。

> [!NOTE]
> 非人类遭遇在对应效果 widget 开始时执行模组动作一次，随后继续原版结算。不会替换原版动作或额外推进回合。触手遭遇使用外层 `effectstentacles`，不会因单回合有多根触手而重复执行。

### 完整动作示例

```javascript
maplebirch.combat.actions.reg({
  id: 'myMod:moonlightHeal',
  actionType: 'chestaction',
  combatType: 'Default',
  cond: () => {
    const hour = Time.hour;
    return V.myMod?.moonBlessing && (hour >= 18 || hour <= 6);
  },
  display: () => '月光治疗',
  value: () => 'myModMoonlightHeal',
  color: 'green',
  difficulty: () => '<span class="green">（安全）</span>',
  effect: '<<myModMoonlightHealEffect>>',
  order: 2
});
```

```twee
:: My Mod Combat Effects [widget]
<<widget "myModMoonlightHealEffect">>
  <<if $myMod?.moonBlessing and (Time.hour gte 18 or Time.hour lte 6)>>
    <span class="green">月光在你的胸前汇聚。</span>
    <<pain -2>>
  <</if>>
<</widget>>
```

#### 具名 NPC 的战斗 widget

原版已有的分支会直接调用对应 widget。缺少角色或事件分支时，框架按 NPC 的注册名查找 widget。

用小写拼写 NPC 名，名称中的空格用 `-` 连接，事件名保留原来的大小写。NPC 须已登记在 `setup.NPCNameList` 中。

| 原版分派宏            | 可定义的 widget（以 Ellis 为例） | 传给 widget 的参数                         |
| --------------------- | -------------------------------- | ------------------------------------------ |
| `namedNpcComments`    | `speech-ellis`                   | 无                                         |
| `namedNpcReaction`    | `reaction-ellis-kissDeep`        | 原版有传入部位等细节时，从 `_args[0]` 读取 |
| `namedNpcEjaculation` | `ejaculation-ellis`              | 调用方传入的模式，从 `_args[0]` 读取       |

在 `[widget]` 段落中直接定义即可。

```twee
<<widget "reaction-ellis-kissDeep">>
  Ellis 顿了一下。
<</widget>>
```

缺少对应 widget 时走原版回退。对白遵守 `_silent`，widget 可以设置 `_noNameComment` 继续走通用对白。

象牙怨灵使用 `speechWraith`，罗宾的原版 `expose` 反应接收战斗槽位。

#### 动作检查

> [!IMPORTANT]
> `cond` 仅用于显示判断，不要在里面修改游戏状态；效果 widget 中须重新核对执行条件（例如自控力和剧情标记在结算前可能已变化）。

- `value` 不要和原版动作或其他模组动作重复，建议带模组名前缀。
- `effect` 中可以写文本，也可以调用宏、修改变量、消耗自控力、改变 NPC 状态。
- 如果动作只适用于特殊战斗，请设置 `combatType`。

### 同伴行动

为原版人类与野兽战斗加入自动掩护和牵制。同伴使用当前 `$NPCName` 或 `$per_npc` 中的人物，不加入敌人表。

框架负责回合结算、生命、眩晕与结束清理；内容模组负责同行条件、援助效果和台词。

场景里的普通 NPC 从 [`V.NPCList`](../npc/overview.md) 查询。场景槽位会复用，同伴队伍只存具名 NPC 或常驻 NPC 的引用。

每轮按当前存档取人，重绘不会多结算一轮。

#### 同伴配置

场景先确认人物已认识、状态合适且确实同行，在原版战斗初始化后调用一次：

```twee
<<companions-add `C.npc.Robin` 'myMod-robin-support'>>
```

把响应 widget 文件加入模组的 `tweeFileList`。下面的示例提供10%增伤和10%疼痛增长减免，并在实际协助时输出台词：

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

自动协助随原版动作结算，内容无需在每次段落运行时重新加入人物或调用内部回合方法。需要主动专属行动时，使用既有的[战斗动作](#战斗动作)接口。

#### 人物与响应

具名 NPC 须已认识 (`init === 1`)。只接收当前容器中的实际人物对象；姓名字符串、复制对象与读档前保留的旧引用均不接受。

`C.npc.Robin` 作为 Twee 宏参数时须用反引号包裹。也可直接使用原版容器：

```twee
<<companions-add $NPCName[setup.NPCNameList.indexOf('Robin')] 'myMod-robin-support'>>
<<companions-add $per_npc.hacker 'myMod-mickey-support'>>
```

原版 `generateMickey` 把米奇存入 `$per_npc.hacker`。两类人物使用相同流程，响应宏名不带 `<< >>`。

widget 通过 `_args[0]` 读取响应：

| 字段                                    | 用途                                     |
| --------------------------------------- | ---------------------------------------- |
| `npc`                                   | 当前原版人物引用，修改其字段会影响该人物 |
| `event`                                 | 本次响应事件                             |
| `health`、`healthmax`、`stun`、`damage` | 只读状态快照，直接修改不会写回同伴记录   |
| `bonus`、`guard`                        | 仅在 `effects` 中返回当前援助效果        |
| `hit`                                   | 仅在 `update` 中提交本次已经确认的受击   |

| 事件      | 时机                             |
| --------- | -------------------------------- |
| `effects` | 查询当前援助效果                 |
| `assist`  | 本次提供协助                     |
| `update`  | 原版敌方动作与状态输出后的更新   |
| `hit`     | 受击后仍有生命                   |
| `stun`    | 因眩晕跳过本次协助               |
| `defeat`  | 生命归零并停止协助               |
| `leave`   | 通过 `companions-leave` 提前离队 |

> [!IMPORTANT]
> `effects` 可能反复查询，只能设置 `bonus` 和 `guard`，不要修改故事进度、消耗资源或输出台词。每次查询默认均为 `0`：`bonus` 是非负有限比例；`guard` 限制在 `0` 至 `1`，无效值按 `0` 处理。台词与实际消耗放在 `assist`，其它响应按场景需要补充。

多位同伴的 `bonus` 相加，原版 `defiance` 伤害乘以 `1 + 总增幅`，继续原版倍率、多人分流与击退流程。减痛逐项乘以 `1 - guard`，只影响战斗中正向的 `pain` 宏调用，不修饰疼痛恢复或直接写入疼痛的脚本。

自定义伤害需由内容在正确结算点接入，保留个体生命与总血池一致。

NPC 属性按原版含义使用：`Robin.dom` 是自信，`Kylar.rage` 是嫉妒。

#### 受击、眩晕与退场

加入宏的第三项可指定生命上限，默认 `100`，须为正有限数值。同伴生命独立于敌方生命与 DoLX 敌方难度倍率。

示例中的 `_myModRobinHit` 是内容自己的临时变量。只有场景确认罗宾实际受击后，才在本次 `stateman` 之前记录：

```twee
<<set _myModRobinHit to [8, 1]>>
```

> [!WARNING]
> `update` 返回的 `hit` 格式为 `[伤害, 眩晕次数]`，眩晕可省略。伤害须为非负有限数值，直接扣除同伴生命，最多扣至零，不使用 `pain` 的 ×4 换算；眩晕须为非负安全整数，保留新旧值中较大者。每次有效协助机会减一并跳过本次协助，从 `1` 降至 `0` 的当次仍不能援助。`hit`／`defeat` 响应中的 `damage` 为实际扣血，其余事件为 `0`。

同次提交有多次命中时，由场景合并伤害、保留最大眩晕后再返回。没有实际命中就不设置 `hit`；框架不为敌人随机挑选同伴目标。

临时结果由原受击分支在读档重放时重建，不另存一套剧情进度。

提前离队可指定一人或多人：

```twee
<<companions-leave `C.npc.Robin` $per_npc.hacker>>
```

无参数或无有效人物时不做任何事。同一人物重复加入不会叠加；退场后重新加入保留本场生命、眩晕、宏名和结算记录，生命归零后本场不能重新加入。

每位人物的 `leave` 响应同次提交只执行一次。生命归零仅停止协助，后续剧情由内容处理。

#### 回合与存档

```mermaid
flowchart TD
    A["companions-add（战斗初始化后调用）"] --> B["effectsman: companions.turn()"]
    B --> C{"stun > 0?"}
    C -- 是 --> D["扣减眩晕 -> event: stun"]
    C -- 否 --> E["event: assist"]
    E --> F["damage() / pain() 查询 event: effects"]
    D --> G["stateman: companions.update()"]
    F --> G
    G --> H{"update 返回了 hit?"}
    H -- 是 --> I["扣除生命与记录眩晕 -> hit 或 defeat"]
    H -- 否 --> J["本回合结束"]
    I --> J
    J --> K["combatinit / endcombat / endevent 自动清理"]
```

- 按 SugarCube 的 `State.turns` 区分动作提交。同名 passage 的下一次 `Engine.play()` 仍是新回合；`Engine.show()` 重绘不会重复协助、消耗资源或扣除眩晕。
- 在 `effectsman` 后协助，在敌方动作结束及 `stateman` 输出状态后更新。仅展示 `stateman` 不触发受击结算。本轮协助后已经确认的命中可收尾一次，不再追加援助。
- 保存人物身份、响应宏、生命、眩晕及结算记录，读档后从当前原版容器重新解析人物。沿用原版入口快照与段落重放，不补算离线期间的回合。

> [!NOTE]
> `combatinit`、`endcombat` 与 `endevent` 自动清理整场同伴，重复清理不会额外执行同伴响应。需保留战后结果时，在原版结束宏之前读取；结束清理不会删除 `$NPCName` 或 `$per_npc` 中的人物。

- 每位同伴行动前复查人物与战斗条件。附身、待转场和眩晕时不新增协助。此入口覆盖普通人类／野兽战斗，复杂混合遭遇仍由内容判断加入条件。

### 同伴脚本接口

位于 `maplebirch.combat.companions`。Twee 接入优先使用前述两个宏。

| 接口                                | 返回与用途                                           |
| ----------------------------------- | ---------------------------------------------------- |
| `add(npc, widget, healthmax = 100)` | 返回是否加入成功                                     |
| `leave(...npcs)`                    | 返回指定人物的离队响应                               |
| `get(npc)`                          | 返回状态快照，可查询已退场者；未加入时为 `undefined` |
| `members`                           | 当前有效且仍在场的同伴快照数组                       |
| `damage(amount)`                    | 返回计入同伴增幅的伤害，不直接扣除敌方生命           |
| `pain(amount, modifier = 4)`        | 返回计入同伴减免的疼痛增量，不直接修改疼痛           |

#### 查询队伍

```javascript
const team = maplebirch.combat.companions;
if (team.started) {
  console.table(
    team.members.map(({ source, key, health, healthmax }) => ({ source, key, health, healthmax }))
  );
}
```

`started` 表示这场战斗已有同伴记录，队伍可能已经无人行动。`members` 只返回仍在场且能找到原始人物的成员。`source` 为 `named` 或 `per`，`key` 分别对应 `C.npc` 或 `V.per_npc` 的键。`get(npc)` 接收原始人物对象。`clear()` 删除整支队伍的战斗记录，单人离场使用 `leave(npc)`。

## 常见问题与排错

- 没看到按钮？核对 `actionType`、战斗范围和判定条件。
- 有按钮没效果？核对动作值和对应 widget 是否存在。
- 想加入同伴？使用下方的同伴配置和回合检查。
