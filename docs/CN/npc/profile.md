# NPC 资料与登记

[指南目录](../README.md) · [English](../../EN/npc/profile.md)

`maplebirch.npc.profile(target)` 读取人物资料。用 `C.npc[name]` 访问已命名 NPC，用 `V.NPCList[index]` 访问当前场景中的人物。需要再次出场的普通 NPC 可以用原版 `<<saveNPC>>` 保存。

[人物查询](#人物查询) · [普通 NPC 的保存与读取](#普通-npc-的保存与读取) · [种族与默认属性](#种族与默认属性) · [已命名 NPC 的登记与出场](#已命名-npc-的登记与出场) · [人物资料字段](#人物资料字段) · [怀孕与周期](#怀孕与周期) · [原版记忆、牵手与恋爱槽](#原版记忆牵手与恋爱槽) · [翻译数据](#翻译数据) · [初始化与读档](#初始化与读档)

## 人物查询

> [!IMPORTANT]
> 场景槽位会复用。跨段落保存稳定的人物标识，在当前场景重新查询对象。

### 人物资料提示

把鼠标移到带点状下划线的人物称呼上，或用 Tab 键选中称呼，即可查看原版样式的资料提示。移开鼠标或按 Esc 收起。触屏上轻点称呼查看，点空白处收起。

`<<person>>`、`<<persons>>`、`<<combatperson>>`、`<<combatpersons>>`、`<<combatPerson>>` 和 `<<combatPersons>>` 都支持资料提示。已有链接和按钮保留原本的操作。即使后文改了 `$index`，提示仍对应当时的人物。

- 性别依据人物自己的 `pronoun`。只有 `m` 和 `f` 分别显示男性和女性，其他情况隐藏这一行。多人场景中的 `$pronoun` 可能指代整组人。
- 有出生日期时按游戏日期计算周岁。否则显示正数 `age`，再回退到原版 `adult` 或 `teen`。未认识时只显示场景称呼。
- `npc.profile(target)` 每次构造一份展示数据，包含 `name`、`pronoun`、`age`、`type`、`known` 和两个布尔值 `child`、`lover`。空槽返回 `undefined`。人物变化或读档后重新查询。
- 刷新页面时，注册脚本会重新执行。人物属性随存档恢复，资料提示随段落重新创建。切勿将 `Profile` 实例或回调写入 `V`。

> [!NOTE]
> 「子女」表示此人是否为玩家的子女。模组需用 `childId` 关联原版子女记录，且玩家已知其出生和亲子关系。「恋人」要求玩家已知对方身份，且原版 `isLoveInterest` 返回 `true`。尚未确认的关系显示「否」，以免提前透露剧情。

```javascript
const { npc } = maplebirch;

// 默认用 V.index，传入数字可以指定其他槽位。
const current = npc.profile();
const first = npc.profile(0);

// 知道名字时直接读已命名 NPC。要修改进度，请写入对应的存档变量。
const robin = npc.profile('Robin');
const guard = V.per_npc.farm_tower_guard;
if (guard) console.log(npc.profile(guard));
```

## 普通 NPC 的保存与读取

普通 NPC 和已命名 NPC 共用 `NPCBase` 类型。运行时使用以下原版对象。

| 原版对象                        | 用途                                                                                     |
| ------------------------------- | ---------------------------------------------------------------------------------------- |
| `setup.baseNPC`                 | 空槽模板。原版 `<<npcList>>` 创建六个槽位，清场时重新克隆模板。                          |
| `V.NPCList[index]`              | 当前场景人物，槽位从 0 开始。清场后同一位置可能换人。                                    |
| `V.per_npc[key]`                | 可再次出场的普通 NPC。`<<saveNPC 0 "key">>` 保存副本，`<<loadNPC 0 "key">>` 复制回槽位。 |
| `V.storedNPCs[key].npc`         | 原版 `storeNPC()` 保存的专用记录，只复制特定字段。框架会补入该类型声明的扩展属性。       |
| `setup.baseNNPC`、`C.npc[name]` | 已命名 NPC 模板及当前档案。详见[已命名 NPC](#已命名-npc-的登记与出场)。                  |

```javascript
// 每次启动都要设置模板。只放所有新槽位都需要的默认值。
maplebirch.once(':storyinit', () => {
  setup.baseNPC.myMod = { visits: 0 };
});
```

`setup` 不进存档。旧档中已存在的槽位和常驻人物不会因模板变化自动重建。若只有某种人物需要该属性，用下方的 `data`。读档时框架会给该类型的现有记录补缺失值，不覆盖已有进度。

### 按存档键再次出场

以下示例使用场景 0 号槽中已生成的普通 NPC。在初遇结算时设置生日，给这位店员一个固定的存档键。只在第一次执行这段。

```twee
<<set $NPCList[0].birth to new DateTime(2000, 2, 29).timeStamp>>
<<saveNPC 0 "cafe:clerk">>
```

下一场景在空闲槽位用 `<<loadNPC 0 "cafe:clerk">>` 请回店员。原版宏使用存档键，框架查询在键前加 `per:`。场内修改 `V.NPCList[0]`，按原版流程结束场景。对 `模组:人物` 格式的键，框架会保留生日、认名状态和外观。

```javascript
const id = 'per:cafe:clerk';
const person = maplebirch.npc.profile(id);
if (person) console.log(person.age, person.birth, person.birthday);
```

`birth` 在存档中是时间戳，在资料中是日期。`birthday` 表示今天是否过生日。2 月 29 日出生的人在平年按 2 月 28 日计算。原版的年龄分组保持不变。已命名 NPC 也能设置 `birth`。

> [!IMPORTANT]
> 要永久移除这位店员，先结束场景，再用 `<<clearNPC "cafe:clerk">>`。关联的框架记忆和关系也会清除。每次出场都应先用 `maplebirch.npc.get(id)` 确认记录存在。

## 种族与默认属性

人物的种族直接读 `type`。原版在入场和 `storeNPC()` 时复制它。只想给已有类型补数据时，沿用原版键。

```javascript
const { npc } = maplebirch;

// plant 是原版类型。name 用于资料提示，data 只填缺少的字段。
npc.addType('plant', {
  name: '植物人',
  data: { leafColour: 'green' },
  child: { base: 'human' }
});

// 可以给已命名 NPC 覆盖单项默认值。
npc.add({ nam: 'LibraryClerk', type: 'plant', leafColour: 'gold' });
```

### 自定义类型

```javascript
// 只在生成时检查条件。这里举例让指定地点出现树灵。
maplebirch.npc.addType('myMod:dryad', {
  name: '树灵',
  model: true,
  match: person => person.type === 'human' && V.location === 'myModGrove'
});
```

自定义种族的字符串直接保存在 `C.npc[name].type`、`V.per_npc[key].type` 或 `V.NPCList[slot].type`。人形种族可以用 `model: true` 启用玩家模型。立绘不会改写种族。

`generateNPC` 和 `generateBEAST` 采用首条命中的 `match`。要主动更换已有角色的类型，用 `npc.setType(person, 'myMod:dryad')`。新值会影响原版的 `type === 'human'` 等判断。如果仍应走人类剧情，请保留 `human`，把差异写进人物自己的属性。

`npc.types.get(type)` 返回定义。静态配置可以写在 `params.npc.Types`。存读档只补缺失的默认属性，已保存的 0 和空数组都会保留。

### 后代类型

可选的 `child.base` 指定原版成长模型，支持 `human`、`wolf` 和 `hawk`。配对、生成和成长沿用原版，后代记录仍用 `species`。需要自定义字段时写入 `child.data`。此处不会创建独立的已命名 NPC，也不会自动添加新剧情。周期配置见 [NPC 怀孕](#怀孕与周期)。

## 已命名 NPC 的登记与出场

### 人物标识与数据来源

以下示例统一使用 `LibraryClerk` 作为人物的 `nam`。注册、日程、衣柜、转化和怀孕都用这个标识，大小写保持一致。中文姓名“值班员”是显示文本，不用于替换标识。

| 位置                            | 保存或表示什么                                         |
| :------------------------------ | :----------------------------------------------------- |
| `npcData`，即 `add()` 的第一项  | 初始人物资料，如性别、发型、头衔                       |
| `npcConfig`，即第二项           | 框架及社交展示配置，如好感上限、重要人物标记           |
| `translations`，即第三项        | 可选的文本翻译，不是存档状态                           |
| `C.npc.LibraryClerk`            | 当前存档中的人物对象，适合在剧情执行时读取与修改       |
| `$NPCName` / `V.NPCName`        | 原版已命名 NPC 档案数组，由原版和框架维护              |
| `$NPCList` / `V.NPCList`        | 当前遭遇生成的 NPC 槽位，不等同于人物档案数组          |
| `$npc` / `V.npc`                | 当前场景中的已命名 NPC 名单，侧边栏以它选择人物        |
| `V.maplebirch.npc.libraryclerk` | 框架管理的侧边栏、转化、体液等扩展状态，键为小写人物名 |

注册脚本只登记配置。新游戏尚未创建人物档案时，`C.npc.LibraryClerk` 可能不存在。剧情里使用当前对象，不要长期缓存数组索引或读档前的人物引用。模组自己的任务进度放在自己的存档对象中，例如 `V.myMod`。

```mermaid
flowchart LR
  A["1. 脚本注册: maplebirch.npc.add()"] --> B["2. 剧情初遇: &lt;&lt;npc 'LibraryClerk'&gt;&gt; / &lt;&lt;initnpc&gt;&gt;"]
  B --> C["3. 读写档案: C.npc.LibraryClerk &amp; V.myMod"]
  C --> D["4. 结束遭遇: &lt;&lt;endevent&gt;&gt;"]
```

### 脚本登记

将以下代码放到 `boot.json` 的 `params.script` 所加载的脚本中：

```javascript
maplebirch.npc.add(
  {
    nam: 'LibraryClerk',
    gender: 'f',
    pronoun: 'f',
    adult: 1,
    teen: 0,
    age: 26,
    title: '图书管理员',
    description: '一位喜欢整理旧书的图书管理员',
    hairColour: 'black',
    eyeColour: 'purple',
    hair_sides_length: 400,
    hair_fringe_length: 200
  },
  {
    love: {
      maxValue: 100
    },
    important: true
  }
);
```

> [!IMPORTANT]
> `add()` 返回是否接受注册，缺少 `nam` 时返回 `false`。同名注册会合并资料和配置。它**不会**创建相遇地点、不生成剧情链接，也不代表玩家已经认识该人物。

### 首次出场

值班员只出现在学校图书馆。把下面的脚本放进 `framework.js`，通过[页尾区域](../tool/zones.md)提供入口。

```javascript
maplebirch.tool.zone.addTo('Footer', { passage: 'School Library', widget: 'libraryDesk' });
```

把入口和交谈段落放在同一份 Twee 文件里。返回时让原版负责清理场景槽位。

```twee
:: Library Desk Widgets [widget]
<<widget "libraryDesk">>
  <<if !$combat>>
    <<link "询问值班员" "Library Desk">><</link>>
  <</if>>
<</widget>>

:: Library Desk
<<npc "LibraryClerk">>
值班员指了指门口的还书篮。

<<link "返回图书馆" "School Library">>
  <<endevent>>
<</link>>
```

`<<npc "LibraryClerk">>` 使用原版遭遇生成流程，首次调用时会执行 `initnpc`，并把人物加入当前场景名单。单独需要初遇初始化、但不需要占用遭遇槽位时，可使用原版 `<<initnpc "LibraryClerk">>`。这两个宏的名称大小写按示例填写。

> [!WARNING]
> `<<endevent>>` 结束当前遭遇并清理槽位，应放在场景真正结束的出口中。不要在每次绘制页面时把 `init` 设回 `0`，也不要仅为显示立绘随意改写 `$NPCList` 或 `$npc`。

### 读取场景人物

NPC 已载入后可用 `C.npc.LibraryClerk`。带空格的标识使用下标，例如 `C.npc['Black Wolf']`。

```twee
<<if C.npc.LibraryClerk and C.npc.LibraryClerk.init is 1>>
  值班员的头衔是：<<= C.npc.LibraryClerk.title>>。
<</if>>
```

`init === 1` 表示已完成原版初遇初始化。自定义数值的初始值、修改和显示方式见 [NPC 数值](social.md)。原版 `npcincr` 有人物和属性白名单，注册新 NPC 不会自动扩展这些白名单。

## 人物资料字段

除 `nam` 外都可省略。下表列出常用字段；与图片相关的标识须在目标游戏或模组资源中实际存在。

| 字段                                      | 类型与默认值                                  | 含义                                                                         |
| :---------------------------------------- | :-------------------------------------------- | :--------------------------------------------------------------------------- |
| `nam`                                     | `string`，必填                                | 稳定的人物标识                                                               |
| `gender`                                  | `'m' / 'f' / 'h' / 'n'`，随机                 | 原版身体配置，决定生殖器属性                                                 |
| `pronoun`                                 | `'m' / 'f' / 'i' / 'n' / 't'`                 | 外观与称呼，提示框和头像读取此值。未填时 `gender: 'h'` 会随机选择 `m` 或 `f` |
| `title`                                   | `string`，`'none'`                            | 头衔                                                                         |
| `description`                             | `string`，人物标识                            | 简短描述                                                                     |
| `fullDescription`                         | `string`，可选                                | 完整描述                                                                     |
| `type`                                    | `string`，`'human'`                           | 原版种族，不能用它替代 NPC 转化配置                                          |
| `adult`、`teen`                           | `number`，`0 / 1`                             | 年龄组标记，均未指定时随机选择                                               |
| `birth`                                   | `number`                                      | 出生日期的游戏时间戳，优先于固定年龄                                         |
| `age`                                     | `number`，`0`                                 | 固定年龄，0 表示未知                                                         |
| `insecurity`                              | `'weak' / 'looks' / 'ethics' / 'skill'`，随机 | 原版不安全感类型                                                             |
| `hair_side_type`、`hair_fringe_type`      | `string`，`'default'`                         | 主体头发与刘海的原版发型标识                                                 |
| `hair_position`                           | `string`，`'back'`                            | 头发位置                                                                     |
| `hair_sides_length`、`hair_fringe_length` | `number`，各 `200`                            | 两个独立的数值长度，见[侧边栏](sidebar.md#发型长度)                          |
| `eyeColour`、`hairColour`                 | `string`，随机                                | 原版颜色标识，如 `'purple'`、`'black'`                                       |
| `bottomsize`                              | `number`                                      | 臀部大小，默认随机                                                           |
| `skincolour`                              | `number`，0–100                               | 省略时原版根据开局设置生成肤色。显式填写 `0` 表示最浅肤色。                  |
| `penis`、`vagina`                         | `string`                                      | 部位状态，默认按身体性别生成                                                 |
| `penissize`、`breastsize`、`ballssize`    | `number`                                      | 部位尺寸，默认按身体性别生成                                                 |
| `penisdesc`、`breastdesc`                 | `string`                                      | 部位描述；省略时沿用框架生成逻辑                                             |
| `chastity`                                | `{ penis, vagina, anus }`                     | 原版贞操装置标识，默认均为空字符串                                           |
| `virginity`                               | `Record<string, boolean>`                     | 原版各类初次状态；提供时应填写剧情需要的完整项目                             |
| `outfits`                                 | `string[]`                                    | 原版互动服装套装名，会补入该性别的默认套装                                   |
| `pregnancy`                               | `NPCPregnancyState`，`{}`                     | 原版周期与开关状态，不是妊娠记录数组                                         |
| `pregnancyAvoidance`                      | `number`，可选                                | 避孕倾向，建议通过怀孕配置设置                                               |
| `init`、`intro`                           | `number`，各 `0`                              | 原版初始化与介绍状态，一般交给原版剧情维护                                   |

框架省略 `gender` 时，当前权重为男性 47%、女性 47%、双性 5%、中性 1%。`n` 是框架的中性配置。原版 `setup.baseNNPC` 的 `gender` 和 `pronoun` 初始为 `'none'`，表示等待原版初始化。模组创建人物时省略未指定的字段。原版代词 `i`、`n`、`t` 分别对应 it、one、they。

颜色与发型名是原版资源标识，不能写中文译名。两个头发长度缺失、非数字或非有限值时各自恢复为 `200`，有效的 `0` 会保留，修改一项不会改变另一项。

### 社交与恋爱配置

| 字段                   | 含义                                                                           |
| :--------------------- | :----------------------------------------------------------------------------- |
| `love`                 | 原版社交卡片的好感配置，例如 `{ maxValue: 100 }`；不自动限制赋值范围           |
| `important`、`special` | 布尔值或同步判断函数，加入相应社交展示分类                                     |
| `loveInterest`         | 布尔值或函数，声明可进入原版恋爱对象名单；不会自动建立恋爱关系                 |
| `romance`              | 同步判断函数数组，全部为真时 `isPossibleLoveInterest(name)` 返回真             |
| `pregnancy`            | [怀孕配置](#怀孕与周期)，填在第二个参数。第一个参数中的同名字段是存档状态。    |
| `memories`             | 新增人物要与原版共享的标记数组。扩展事件使用 [NPC 记忆](memory.md)             |
| `schedule`             | [日程配置](schedule.md)或构建函数，等同于调用 `npc.Schedule.set(name, config)` |
| `loveAlias`            | `[英文, 中文]` 数组，或返回字符串／该数组的函数                                |

这些标记不生成恋爱剧情。`important`、`special` 的社交卡片配置在绘制时会读取，恋爱名单还会在初始化等阶段收集。持续变化的恋爱资格应写入 `romance`，不要把一次性注册结果当作剧情进度。

```javascript
maplebirch.npc.add(
  {
    nam: 'LibraryClerk'
  },
  {
    loveInterest: true,
    romance: [
      () => C.npc.LibraryClerk?.init === 1,
      () => V.myMod?.libraryclerkRomanceUnlocked === true
    ],
    loveAlias: () => '信任'
  }
);
```

此例为已添加的 LibraryClerk 补充配置。`libraryclerkRomanceUnlocked` 由模组剧情维护。

已有原版人物省略 `romance`、`loveAlias` 时，原版继续判断恋爱资格并提供好感名称。新增人物声明 `loveInterest: true` 且省略 `romance` 时，框架为其加入 `romance` 记忆键。显式提供 `romance` 条件时，以这些条件为准。

## 怀孕与周期

把名单和初始周期写在 `npc.add` 的第二个参数里。第一项的 `pregnancy` 是原版存档状态，配置时请留给游戏初始化。

```javascript
maplebirch.npc.add(
  { nam: 'LibraryClerk' },
  {
    pregnancy: {
      canBePregnant: true,
      canImpregnatePlayer: false,
      cycle: { days: [26, 30], dangerousDay: 14, fertileLeadDays: [4, 6] }
    }
  }
);
```

- 提供 `pregnancy` 时默认加入 `setup.pregnancy.canBePregnant`。显式设为 `false` 只跳过此次添加。另一份名单需要显式启用。
- `days`、`fertileLeadDays` 可写整数或闭区间。其余选项有 `dangerousDay`、`pills`、`analEnabled`、`avoidance`。仅首次生成时应用，读档保留进度和已设为 0 的值。
- 原版负责设置开关、判定、周期推进与存档。0.5.14.1 的已命名 NPC 开关为 `V.settings.nnpcPregnancyEnabled`，普通 NPC 为 `V.settings.npcPregnancyEnabled`。

游戏初始化后直接查原版记录。

```javascript
const cycle = C.npc.LibraryClerk.pregnancy;
const records = getActivePregnancies('LibraryClerk');
const children = records.flatMap(record => getChildrenOf(record.pregnancyId));
```

扩展后代基础数据见 [NPC 类型](#种族与默认属性)。

### 家庭日常

写回家剧情时，先找在家的孩子，再筛出已经出生且玩家认识的孩子。将 `home` 换成剧情实际使用的地点。

```javascript
const atHome = getChildrenAt('home').filter(
  child => childIsBorn(child) && knowsChild(child.childId, 'pc')
);
for (const child of atHome) console.log(child.name, childAgeOf(child));
```

`childAgeOf(child)` 返回实际天数。`getChildDays(child.childId)` 用于原版成长阶段，最多返回 200。按父母查询用 `childrenBetweenParents('pc', 'Robin')`，展示前仍要检查玩家是否知情。用 `getPregnancyOf(child)` 回查所属记录，`getChildrenOf(record.pregnancyId)` 也会返回尚未出生的孩子。

## 原版记忆、牵手与恋爱槽

DoL 0.5.14.1 用 `Memories` 校验原版标记。例如 `Memories.Gwylan.has('loveInterest')` 用来判断恋爱资格。未知键会抛错。模组自己的剧情用 [`npc.memory(name)`](memory.md) 记录，既能查时间和次数，也不会影响原版按记忆数量判断的初遇。

以下是另一套 LibraryClerk 配置，直接用原版记忆判断恋爱资格。可在模组加载时或 `preInit` 中声明。

```javascript
maplebirch.npc.add(
  { nam: 'LibraryClerk', title: 'librarian' },
  {
    // 将 LibraryClerk 列入原版候选名单。解锁仍由剧情决定。
    loveInterest: true,
    // 额外声明剧情键。默认恋爱条件已声明 romance。
    memories: ['visitedLibrary']
  }
);
```

原版在 `variablesStart2` 和 `backComp` 内执行 `initNNPCMemories`。从这两个阶段的 `:variable` 回调或之后的剧情开始读写。原版在 `V.npcMemories['LibraryClerk']` 保存数组。空格只从接口名中去掉，例如 `Memories.BlackWolf` 对应 `V.npcMemories['Black Wolf']`。

```twee
/* 在实际到访时记录。同一个键重复添加只保存一次。 */
<<run Memories.LibraryClerk.add("visitedLibrary")>>

/* 在发生牵手的场景调用。第一次牵手不会自动解锁恋爱。 */
<<holdHands "LibraryClerk" "romantic">>

/* 在玩家确认关系的分支执行一次。原版负责分配空槽并显示管理入口。 */
<<if !Memories.LibraryClerk.has("romance")>>
  <<run Memories.LibraryClerk.add("romance")>>
  <<if !isLoveInterest("LibraryClerk")>><<loveInterestAdd "LibraryClerk">><</if>>
<</if>>
```

- `<<holdHands>>` 按已命名 NPC 首次记录 `[姓名, { timestamp, passage, consensual }]`，保存在 `$player.heldHandsWith`。`romantic` 与 `consensual` 都记录同意，未指定时可省略该字段。
- `isPossibleLoveInterest("LibraryClerk")` 判断资格，`isLoveInterest("LibraryClerk")` 判断是否占槽。原版的 `isPossibleLoveInterestVirginity("Robin and LibraryClerk")` 按各自资格判断，任一人符合即可。
- `<<loveInterestAdd>>` 检查候选名单，按主、次、第三槽尝试填空。后两槽分别要求 `$awarelevel >= 2` 和 `>= 3`，满槽时保留原选择。剧情应先检查解锁条件并避免重复调用。`<<loveInterestRemove "LibraryClerk">>` 移除并前移后续对象。若还要撤销默认资格，同时调用 `Memories.LibraryClerk.delete("romance")`。

`loveAlias` 的数组格式是专门的双语 API，需要时才使用：

```javascript
maplebirch.npc.add(
  {
    nam: 'LibraryClerk'
  },
  {
    loveAlias: ['Trust', '信任']
  }
);
```

## 翻译数据

普通头衔和描述可直接写中文。需要双语名称时，第三项以文本键为外层，每个键的值为 `{ EN, CN }`；也支持同结构的 `Map`：

```javascript
maplebirch.npc.add(
  {
    nam: 'LibraryClerk',
    title: '图书管理员'
  },
  {},
  {
    LibraryClerk: {
      EN: 'Library clerk',
      CN: '图书馆值班员'
    },
    图书管理员: {
      EN: 'Librarian',
      CN: '图书管理员'
    }
  }
);
```

姓名显示时使用 `maplebirch.auto('LibraryClerk')`；注册和查询仍使用 `LibraryClerk`。翻译文件的格式见[翻译服务](../tool/language.md)。

### boot.json 配置

以下是 `addonPlugin` 数组中的一个配置项，与脚本注册同一份人物资料的方式二选一：

```json
{
  "modName": "maplebirch",
  "addonName": "maplebirchAddon",
  "modVersion": ">=5.7.0",
  "params": {
    "npc": {
      "NamedNPC": [
        [
          {
            "nam": "LibraryClerk",
            "gender": "f",
            "adult": 1,
            "teen": 0,
            "title": "图书管理员"
          },
          {
            "love": {
              "maxValue": 100
            },
            "important": true
          },
          {
            "LibraryClerk": {
              "EN": "Library clerk",
              "CN": "值班员"
            }
          }
        ]
      ]
    }
  }
}
```

每个条目依次为 `[npcData, npcConfig, translations]`，后两项可省略。需要跳过第二项而提供第三项时，第二项写 `{}`。JSON 中使用布尔值与普通数据，回调函数放在脚本注册中。完整加载配置见 [boot.json 配置](../core/boot.md)。

## 初始化与读档

- 人物在原版新游戏建表时接入，读档时补齐新登记的 NPC。注册不等于初遇，初遇仍由剧情中的原版宏执行。
- 新增 NPC 在初遇前后都保留存档中的值。读档时只补缺失字段，已有的 0、false 和空数组都会保留。注册代码适合提供初始值，剧情改名、换装或关系变化应修改当前存档对象。
- 原版和新增的已命名 NPC 都能调用 `maplebirch.npc.NamedNPC` 的实例方法。`C.npc[name]` 指向 `V.NPCName` 中的原对象。场景槽位 `V.NPCList` 仍由原版管理。
- 修改原版 NPC 时，只应用明确登记的字段；读档后的新对象会重新应用。构造器的随机默认值不会覆盖未登记的原版字段。
- 同名 `add()` 合并登记数据和配置。反复执行注册不会自动生成一场新相遇；日程等其它子系统各有自己的替换规则。
- 身体数据及套装读取 `C.npc.LibraryClerk` 和 `C.npc.LibraryClerk.outfits`。位置查询 `maplebirch.npc.Schedule.get("LibraryClerk").location`，衣着查询 `maplebirch.npc.Clothes.wardrobe.worn("LibraryClerk")`。

### 常见问题

| 现象                        | 先检查什么                                                   |
| :-------------------------- | :----------------------------------------------------------- |
| `C.npc.LibraryClerk` 不存在 | 注册脚本是否加载，游戏人物建表是否完成，`nam` 是否一致       |
| 社交页没有人物              | 是否已执行初遇，`important` 等配置是否符合预期               |
| 注册了头像但侧栏空白        | 当前场景是否生成该人物，框架侧边栏显示及图像选择是否开启     |
| 自定义数值有数据但没有图标  | 是否提供显示名称、`value`、图标与条件，见[数值页](social.md) |
| 改日程后没有新剧情入口      | 日程提供地点和活动，场景与链接仍由内容模组提供               |
| 读档后进度被重置            | 是否在页面渲染或每次加载时重写初始值，是否重复执行剧情结算   |

[社交数值](social.md) · [NPC 记忆](memory.md)
