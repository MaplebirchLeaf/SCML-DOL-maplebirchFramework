# 玩家转化

[指南目录](../README.md) · [English](../../EN/char/transformation.md)

配置玩家转化的增长、部位与预览。具名 NPC 转化走独立接口，见 [NPC 转化](../npc/appearance.md#npc-转化)。

[转化规则](#转化规则) · [自定义转化](#自定义转化) · [配置字段](#配置字段) · [配置示例](#配置示例) · [选项提示](#选项提示)

## 快速示例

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

**在剧情中增加点数**

把这段放在触发转化的剧情里。点击一次增加 25 点，重新进入段落后可以再次点击。

```twee
<<linkreplace "触碰花粉">>
  <<transform "myMod:fairy" 25>>
  花粉在指尖闪了一下。
<</linkreplace>>
```

完成开局（`Start2`）或读档后，点击一次剧情选项，再在控制台检查点数与等级。首次点击后应看到 `build: 25`。

```javascript
console.table(V.maplebirch.transformation['myMod:fairy']);
```

> [!NOTE]
> `build: 100` 是点数上限，`level: 1` 是等级上限。游戏结算时，点数达到 `update[0]` 才能升到 1 级。`parts` 只解锁部位，显示翅膀还要[提供图层](#精灵转化)。

## 转化配置

### 转化规则

```mermaid
flowchart TD
    A["剧情调用 transform"] --> B["hooks.change 调整点数"]
    B --> C["更新 build"]
    C --> D["原版周期结算"]
    D --> E["衰退后对照 update"]
    E --> F["更新等级和可用部位"]
```

玩家立绘用 `layers`，战斗画布用 `combat.layers`。让原版执行周期结算，避免重复调用 `<<transformationStateUpdate>>`。

#### 动物转化共存

模组可添加运行时条件，允许原版与框架注册的 `physical` 转化共同成长：

```javascript
maplebirch.char.transformation.coexistConditions.push(() => V.myMod?.hasCoexistTrait === true);
```

任一条件返回 `true` 时，`coexist` 为真。每次成长结算会逐项检查动物转化，保留各自的门槛和成长来源，同时跳过相互抑制与自然衰退。

明确扣除点数或清除转化的行为仍然有效，神性转化不受此开关影响。未注册条件或所有条件为假时，保留默认规则。

眷属项圈自身的效果不变。

#### 兼容钩子

在 `tool.onInit()` 中登记 `maplebirch.char.transformation.hooks`，让分支规则在恢复存档前就绪。回调执行时再读取游戏变量。

钩子使用框架已有的 `Hooks`，支持 `add(name, callback, order)` 与 `remove(name)`，回调必须同步执行。

| 钩子     | 参数与时机                                                                             |
| :------- | :------------------------------------------------------------------------------------- |
| `change` | 修改点数前，读取 `context.name`，调整 `context.change`                                 |
| `update` | `(stage, transformation)`，依次为衰退前 `before`、衰退后成长前 `alter`、成长后 `after` |
| `divine` | 调整原版选择结果 `context.widget`，值为 `[宏名, 等级]`，设为 `undefined` 则跳过        |
| `setup`  | 合并或替换 `context.transformations`，每次初始化都会执行                               |
| `clear`  | 清理状态前，将需要保留的名称加入 `valid.names`                                         |

```javascript
maplebirch.tool.onInit(() => {
  maplebirch.char.transformation.hooks.change.add('my-mod', context => {
    if (context.name === 'cat' && context.change > 0 && V.myMod?.growthBoost) context.change *= 2;
  });
});
```

兼容层可直接补充 `animalTransforms`、`animalMacros`、`historyTransforms` 及现有的点数、衰退和抑制配置。`protectConditions` 中任一条件为真时，跳过被动衰退和相互抑制，明确扣除点数仍然有效。

注册应执行一次，`setup` 回调应避免重复添加条目。

#### 共用绘制与奇美拉配置

`layers` 和 `combat.layers` 可以是图层表，也可以是返回图层表的函数。图层表直接登记，函数延后到游戏的 `StoryInit` 阶段执行，此时可读取已加载的原版 `Renderer.CanvasModels`。

因此可在 `onInit` 登记转化和融合条件，不必等图像资源就绪。

```javascript
// 两套图片都需放进 ZIP 并列入 imgFileList；zfn 按自己的素材层级调整。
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
        label: '眼睛'
      },
      {
        name: 'tail',
        tfRequired: 4,
        label: '鳞尾'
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
        label: '恶魔龙尾：'
      }
    ]
  });
});
```

- 部件的 `label` 可使用文本或函数，仅用于该转化的镜子选项。转化专属名称不会覆盖其他转化的通用名称。
- `chimeras` 中的 `name` 是奇美拉标识，`part` 是部件名，`sources` 列出参与融合的转化。每个来源的同名部件均可见时，镜子中才显示选项。
- 「奇美拉」选项显示在注册它的转化下。上例中的「恶魔龙尾」在龙的部件下方。开关存入 `$chimera[name][part]`，默认开启，保留玩家选择的关闭状态。相同标识可注册多个不同部件。
- 奇美拉贴图由转化自身的 `pre` 与 `layers` 选择，可沿用原版 `isChimeraEnabled(name, part)` 读取开关。

### 自定义转化

#### 基本结构

```javascript
// 在模组初始化时添加转化
maplebirch.tool.onInit(() => {
  maplebirch.char.transformation.add('dragon', 'physical', {
    // 必填：转化部件列表
    parts: [
      { name: 'horns', tfRequired: 1, default: 'default' },
      { name: 'tail', tfRequired: 2, default: 'default' },
      { name: 'wings', tfRequired: 3, default: 'default' },
      { name: 'scales', tfRequired: 4, default: 'default' },
      { name: 'claws', tfRequired: 5, default: 'default' },
      { name: 'fangs', tfRequired: 6, default: 'default' }
    ],

    // 可选：转化特质列表
    traits: [
      { name: 'fire_breath', tfRequired: 4, default: 'default' },
      { name: 'dragon_sight', tfRequired: 3, default: 'default' }
    ],

    // 转化配置
    build: 100, // 最大 build 值
    level: 6, // 最大等级
    update: [20, 40, 60, 80, 95, 100], // 等级升级阈值

    // 可选：图标
    icon: 'dragon-icon.png',

    // 可选：转化消息
    message: {
      CN: {
        up: [
          '你感到背部发痒...',
          '鳞片开始生长...',
          '龙翼破体而出...',
          '龙爪变得锋利...',
          '你感到龙的力量...',
          '完全转化为龙！'
        ],
        down: [
          '鳞片开始脱落...',
          '龙翼萎缩...',
          '龙爪变钝...',
          '龙的特征减弱...',
          '几乎恢复人形...',
          '完全恢复人形'
        ]
      }
    },

    // 可选：是否允许自然衰退
    decay: true,

    // 可选：衰退条件
    decayConditions: [
      () => V.maplebirch.transformation.dragon.build >= 1,
      () => V.worn.neck.name !== 'dragon_amulet',
      () => playerNormalPregnancyType() !== 'dragon'
    ],

    // 可选：是否压制其他转化
    suppress: true,

    // 可选：压制条件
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

    // 可选：翻译
    translations: {
      dragon: { EN: 'Dragon', CN: '龙' },
      fire_breath: { EN: 'Fire Breath', CN: '火焰吐息' },
      dragon_sight: { EN: 'Dragon Sight', CN: '龙之视觉' }
    }
  });
});
```

### 配置字段

#### 必需参数

| 参数    | 类型   | 说明                                           |
| :------ | :----- | :--------------------------------------------- |
| `name`  | string | 转化的唯一标识符                               |
| `type`  | string | 转化类型：`'physical'`（身体转化）或自定义类型 |
| `parts` | Array  | 转化部件定义数组                               |

#### 部位与特质

每个部件或特质对象包含：

- `name`: 名称（必须唯一）
- `tfRequired`: 触发该部件/特质所需的最小等级
- `default`: 默认值（可选，默认为 `'default'`）
- `label`: 该部件的镜子名称，可使用文本或函数（可选）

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

#### 转化等级

| 参数     | 类型     | 说明                                                                      |
| :------- | :------- | :------------------------------------------------------------------------ |
| `build`  | number   | 最大 build 值（默认 100）                                                 |
| `level`  | number   | 最大等级，默认 `6`                                                        |
| `update` | number[] | 每级一个点数门槛，按升序排列。长度与 `level` 一致，最后一项不超过 `build` |

```javascript
const growth = {
  build: 100,
  level: 3,
  update: [30, 60, 100]
};
```

把 `...growth` 放进 `add` 的第三个参数。一次等级检查最多升降一级，下表的点数按当次衰退后计算。

| 当前等级 | 点数 | 结算后等级 |
| -------- | ---- | ---------- |
| 0        | 29   | 0          |
| 0        | 100  | 1          |
| 1        | 60   | 2          |
| 2        | 59   | 1          |
| 2        | 100  | 3          |

#### 衰退与压制

| 参数                 | 类型       | 说明                                                    |
| :------------------- | :--------- | :------------------------------------------------------ |
| `decay`              | boolean    | 是否允许自然衰退（`physical` 默认真）                   |
| `decayConditions`    | Function[] | 每日检查时全部成立才扣 1 点。默认检查本转化至少有 1 点  |
| `suppress`           | boolean    | `physical` 默认参与相互压制，设为 `false` 退出          |
| `suppressConditions` | Function[] | 全部成立时，本转化会被来源转化压制。每个函数接收来源 ID |

```javascript
decay: true,
decayConditions: [
  () => V.maplebirch.transformation.dragon.build >= 1,
  () => V.worn.neck.name !== 'dragon_amulet',
  () => !Weather.bloodMoon
],
suppress: true,
suppressConditions: [
  sourceName => sourceName !== 'dragon', // 不压制自身
  () => V.worn.neck.name !== 'dragon_amulet'
]
```

#### 转化消息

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

`message` 按语言代码保存消息。当前语言没有对应消息时不会输出。

`translations` 则是部件、特质等名称的双语数据，详见[翻译服务](../ui/i18n.md)。

#### 预处理与后处理

顶层 `pre` 和 `post` 作用于 `main` 模型，用于修改 PC 常规人模渲染参数或在渲染后补充效果。`combat.pre`、`combat.post` 则作用于原版战斗 PC 模型 `combatMainPc`。

以下片段写在 `add` 的第三个参数中。预处理把显示条件传给自定义图层。调试时可在后处理检查实际命中的模型。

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

#### 转化图层

顶层 `layers` 登记到 `main`，`combat.layers` 登记到 `combatMainPc`，不需要再手动重复注册。需要给其它模型增加独立图层时，再使用 `maplebirch.char.use(layers, target)`，`target` 使用原版 `Renderer.CanvasModels` 中的实际模型名。

### 转化数据存储

完成[快速示例](#快速示例)的登记并进入游戏后，在控制台查看自己的转化。`V.transformationParts.traits` 保存所有转化共用的特质。直接给整个转化表赋值会覆盖原版和其他模组的记录。

```javascript
const tf = maplebirch.char.transformation;
const id = 'myMod:fairy';
const state = V.maplebirch.transformation[id];
const wings = V.transformationParts[id].wings;
console.log(state.build, state.level, wings, isPartEnabled(wings));
console.log(tf.part('wings'));
```

`part('wings')` 检查任一转化有没有解锁翅膀，跳过特质表。镜子里隐藏的部件仍算已解锁。绘制时用 `isPartEnabled(wings)` 检查指定转化的部件是否可见。

#### 指定等级

在新测试档中执行。第一步设为 1 级，读出对应门槛。最后一步清零该转化。

```javascript
const forms = maplebirch.char.transformation;
forms.setTransform('myMod:fairy', 1);
console.log(V.maplebirch.transformation['myMod:fairy'].build); // 100
forms.setTransform('myMod:fairy', 0);
```

| 方法                        | 对进度的影响                                                                                                                       |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `setTransform(name, level)` | 传入整数等级，超出上限按最高级处理，省略等级也设为最高级。非正值清零。同步部位和特质，点数对齐等级门槛，未配置门槛时按等级比例取整 |
| `updateTransform(name)`     | 对当前点数做一次升降级检查，最多变化一级。没有 `update` 数组时跳过。常规剧情用 `<<transform>>` 添加点数，交给游戏定期检查          |

### 配置示例

#### 精灵转化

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

#### 元素转化

准备 `img/transformations/fire_elemental/crown.png`。转化达到 6 级且部位在镜子中开启时，主画布才会显示火冠。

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

#### 特质归属与消息索引

> [!NOTE]
> `up[n - 1]` 对应进入第 n 阶段，`down[n - 1]` 对应从第 n 阶段退出。因此衰退数组也按阶段从低到高排列，不按实际衰退顺序倒排。

同名特质（例如原版 `sharpEyes`）由多个转化共用时，只要任一归属转化达到要求，特质就保持启用。所有归属都失去资格后才关闭，不重复叠加原版加成。

注册特质开关不会自动实现技能或伤害效果，具体结算仍需由原版或模组提供。

> [!WARNING]
> 外观部件开关与特质开关分别存储在 `V.transformationParts` 中，渲染图层时应判断 `isPartEnabled()`，不要只判断转化等级，否则玩家在镜子中隐藏部件后仍会被强行绘制。

### 选项提示

在选择链接外使用 `<<transform-hint "horse" "softbrown">>` 显示转化名称。

```twee
<<link "继续前进" "Next Passage">>
  <<transform "horse" 5>>
<</link>>
<<transform-hint "horse" "softbrown">>
```

第一个参数是框架翻译键，第二个参数是作者指定的 CSS 颜色类，例如 `blue`、`orange`、`gold` 或 `softbrown`。框架不指定统一颜色。

> [!NOTE]
> 提示只渲染 `| <名称>` 格式的转化名称标签，与原版动物转化提示一致。此宏**不会**增加转化进度（仍需在链接或动作中调用 `<<transform>>`），且在玩家开启隐藏数值提示（`blindStatsEnabled`）时不显示任何内容。

## 配置与 API 速查

玩家转化没有与 `char.transformation.add` 对应的静态字段。不要将玩家配置放入供 NPC 使用的 `params.npc.Transformation`。

| 字段           | 类型         | 必填 | 默认值        | 说明/示例                                                                                                  |
| -------------- | ------------ | ---- | ------------- | ---------------------------------------------------------------------------------------------------------- |
| `name`         | `string`     | 是   | `—`           | 转化 ID，例 myMod:fairy。                                                                                  |
| `type`         | `string`     | 是   | `—`           | physical 或自定义分组。                                                                                    |
| `parts`        | `array`      | 是   | `—`           | 定义玩家部位，勿传 NPC 的 parts 对象。                                                                     |
| `tfRequired`   | `number`     | 是   | `—`           | 启用当前部位的最低等级。                                                                                   |
| `default`      | `string`     | 否   | `default`     | 部位的默认样式。                                                                                           |
| `label`        | 字符串或函数 | 否   | —             | 部位在镜子中的名称                                                                                         |
| `traits`       | 数组         | 否   | 空            | 共用特质开关，格式同 `parts`                                                                               |
| `icon`         | 字符串       | 否   | 原版 `tficon` | 普通文件名交给 `iconUi`，如 `dragon-icon.png` 对应 `img/ui/dragon-icon.png`。以 `<` 开头时直接使用宏或标记 |
| `message`      | 对象         | 否   | 空            | 每种语言各有 `up`、`down` 消息数组                                                                         |
| `translations` | 对象或 Map   | 否   | 空            | 名称翻译，键对应转化、部件或特质                                                                           |
| `pre` / `post` | 函数         | 否   | —             | 接收本次渲染选项和模型                                                                                     |
| `layers`       | 图层表或函数 | 否   | —             | 主立绘与桌宠共用，需提供对应图片                                                                           |
| `combat`       | 对象         | 否   | —             | 战斗模型单独使用的 `pre`、`post` 和 `layers`                                                               |
| `chimeras`     | 数组         | 否   | 空            | 每条配置填写 `name`、`part`、`sources` 和 `label`                                                          |

## 常见问题与排错

- **只登记没增长？** 在触发条件或剧情行为发生时应用变化。
- **使用 NPC 配置？** 不要混用；各自使用对应接口。
- **提示改变存档吗？** 只在确认分支应用效果。
