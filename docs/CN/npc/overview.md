# NPC 概览

[指南目录](../README.md) · [English](../../EN/npc/overview.md)

区分场景 NPC、存档 NPC 与具名 NPC；登记新人物见 [具名 NPC](named-npc.md)。

[人物查询](#人物查询) · [普通 NPC 的保存与读取](#普通-npc-的保存与读取) · [种族与默认属性](#种族与默认属性)

## 概览

```mermaid
flowchart LR
  A["场景 NPC"] --> B["普通 NPC (V.NPCList)"]
  B --> C["保存后：per:键"]
  C --> D["再次出场或按 ID 查询"]
  A --> E["具名 NPC (nam)"]
  E --> F["登记 → 首遇 → 场景"]
  F --> D
```

## 快速示例

**场景 JavaScript（进入游戏后）**

```javascript
console.log(maplebirch.npc.profile('Sydney'));
```

## 清单配置

`addonPlugin[].params.npc` 只接收一个对象。下表按读取顺序排列，五个字段均可省略，名称区分大小写。多个人物写在同一个 `NamedNPC` 数组里。

| 字段             | 值                                  | 用法                                                                                                       |
| ---------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `Types`          | 类型 ID → 配置                      | 先[定义种族](#种族与默认属性)，再在人物的 `type` 中引用。`match` 需用 JS                                   |
| `NamedNPC`       | 数组，每项为 `[数据, 配置?, 译文?]` | [数据](named-npc.md)至少填写 `nam`。只填数据和译文时，第二项写 `{}`                                        |
| `Stats`          | 属性名 → 数字或配置                 | 数字为初值，默认不显示。要在社交页显示，见[属性配置](memory-and-social.md)                                 |
| `Transformation` | 人物名 → 转化 ID → 配置             | [登记转化](appearance.md#npc-转化)后还要推进进度，回调写在脚本里                                           |
| `Sidebar`        | 资源对象                            | `image` 是人物名数组，`config` 是[分层立绘](appearance.md)路径数组，`clothes` 是[衣柜](clothes.md)路径数组 |

下面是完整的 `params` 值，使用自定义种族和一个隐藏计数。`Stats` 对所有具名 NPC 生效。只属于树精的数据写进 `Types.dryad.data`。

```json
{
  "npc": {
    "Types": { "dryad": { "name": "Dryad", "data": { "affinity": 0 } } },
    "NamedNPC": [
      [
        { "nam": "LibraryClerk", "gender": "f", "type": "dryad", "adult": 1, "teen": 0 },
        { "important": true },
        { "LibraryClerk": { "EN": "Library clerk", "CN": "图书管理员" } }
      ]
    ],
    "Stats": { "booksLent": 0 },
    "Transformation": {
      "LibraryClerk": { "cat": { "levels": [5, 10], "parts": { "cat_ears": { "level": 1 } } } }
    }
  }
}
```

进入游戏后检查 `C.npc.LibraryClerk.type` 和 `C.npc.LibraryClerk.booksLent`，预期分别为 `"dryad"` 和 `0`。需要日程条件或恋爱判定函数时，改用 `maplebirch.npc.add`。

## 查询、保存与默认属性

### 人物查询

> [!IMPORTANT]
> 场景槽位会复用。跨段落保存稳定的人物标识，在当前场景重新查询对象。

#### 人物资料提示

把鼠标移到带点状下划线的人物称呼上，或用 Tab 键选中称呼，即可查看原版样式的资料提示。移开鼠标或按 Esc 收起。

触屏上轻点称呼查看，点空白处收起。

`<<person>>`、`<<persons>>`、`<<combatperson>>`、`<<combatpersons>>`、`<<combatPerson>>` 和 `<<combatPersons>>` 都支持资料提示。已有链接和按钮保留原本的操作。

即使后文改了 `$index`，提示仍对应当时的人物。

- 性别依据人物自己的 `pronoun`。只有 `m` 和 `f` 分别显示男性和女性，其他情况隐藏这一行。多人场景中的 `$pronoun` 可能指代整组人。
- 有出生日期时按游戏日期计算周岁。否则显示正数 `age`，再回退到原版 `adult` 或 `teen`。未认识时只显示场景称呼。
- `npc.profile(target)` 每次构造一份展示数据，包含 `name`、`pronoun`、`age`、`type`、`birth` 和四个布尔值 `birthday`、`known`、`child`、`lover`。空槽返回 `undefined`。人物变化或读档后重新查询。
- 刷新页面时，注册脚本会重新执行。人物属性随存档恢复，资料提示随段落重新创建。切勿将 `Profile` 实例或回调写入 `V`。

> [!NOTE]
> 「子女」表示此人是否为玩家的子女。模组需用 `childId` 关联原版子女记录，且玩家已知其出生和亲子关系。「恋人」要求玩家已知对方身份，且原版 `isLoveInterest` 返回 `true`。尚未确认的关系显示「否」，以免提前透露剧情。

```javascript
const { npc } = maplebirch;

// 默认用 V.index，传入数字可以指定其他槽位。
const current = npc.profile();
const first = npc.profile(0);

// 知道名字时直接读具名 NPC。要修改进度，请写入对应的存档变量。
const robin = npc.profile('Robin');
const guard = V.per_npc.farm_tower_guard;
if (guard) console.log(npc.profile(guard));
```

普通 NPC 有 `name` 且 `name_known` 为真时，场景提示才会显示姓名。剧情里双方交换姓名后再设置 `V.NPCList[0].name_known = true`，其中 `0` 是该人物所在的槽位。

### 普通 NPC 的保存与读取

普通 NPC 和具名 NPC 共用 `NPCBase` 类型。运行时使用以下原版对象。

| 原版对象                        | 用途                                                                                     |
| ------------------------------- | ---------------------------------------------------------------------------------------- |
| `setup.baseNPC`                 | 空槽模板。原版 `<<npcList>>` 创建六个槽位，清场时重新克隆模板。                          |
| `V.NPCList[index]`              | 当前场景人物，槽位从 0 开始。清场后同一位置可能换人。                                    |
| `V.per_npc[key]`                | 可再次出场的普通 NPC。`<<saveNPC 0 "key">>` 保存副本，`<<loadNPC 0 "key">>` 复制回槽位。 |
| `V.storedNPCs[key].npc`         | 原版 `storeNPC()` 保存的专用记录，只复制特定字段。框架会补入该类型声明的扩展属性。       |
| `setup.baseNNPC`、`C.npc[name]` | 具名 NPC 模板及当前档案。详见[具名 NPC](named-npc.md#具名-npc-的登记与出场)。            |

```javascript
// 每次启动都要设置模板。只放所有新槽位都需要的默认值。
maplebirch.once(':storyinit', () => {
  setup.baseNPC.myMod = { visits: 0 };
});
```

`setup` 不进存档。旧档中已存在的槽位和常驻人物不会因模板变化自动重建。

若只有某种人物需要该属性，用下方的 `data`。读档时框架会给该类型的现有记录补缺失值，不覆盖已有进度。

#### 按存档键再次出场

以下示例使用场景 0 号槽中已生成的普通 NPC。在初遇结算时设置生日，给这位店员一个固定的存档键。

只在第一次执行这段。

```twee
<<set $NPCList[0].birth to new DateTime(2000, 2, 29).timeStamp>>
<<saveNPC 0 "cafe:clerk">>
```

下一场景在空闲槽位用 `<<loadNPC 0 "cafe:clerk">>` 请回店员。原版宏使用存档键，框架查询在键前加 `per:`。

场内修改 `V.NPCList[0]`，按原版流程结束场景。对 `模组:人物` 格式的键，框架会保留生日、认名状态和外观。

```javascript
const id = 'per:cafe:clerk';
const person = maplebirch.npc.profile(id);
if (person) console.log(person.age, person.birth, person.birthday);
```

`birth` 在存档中是时间戳，在资料中是日期。`birthday` 表示今天是否过生日。

2 月 29 日出生的人在平年按 2 月 28 日计算。原版的年龄分组保持不变。

具名 NPC 也能设置 `birth`。

> [!IMPORTANT]
> 要永久移除这位店员，先结束场景，再用 `<<clearNPC "cafe:clerk">>`。关联的框架记忆和关系也会清除。每次出场都应先用 `maplebirch.npc.get(id)` 确认记录存在。

### 种族与默认属性

人物的种族直接读 `type`。原版在入场和 `storeNPC()` 时复制它。

只想给已有类型补数据时，沿用原版键。

```javascript
const { npc } = maplebirch;

// plant 是原版类型。name 用于资料提示，data 只填缺少的字段。
npc.addType('plant', {
  name: '植物人',
  data: { leafColour: 'green' },
  child: { base: 'human' }
});

// 可以给具名 NPC 覆盖单项默认值。
npc.add({ nam: 'LibraryClerk', type: 'plant', leafColour: 'gold' });
```

#### 自定义类型

```javascript
// 只在生成时检查条件。这里举例让指定地点出现树灵。
maplebirch.npc.addType('myMod:dryad', {
  name: '树灵',
  model: true,
  match: person => person.type === 'human' && V.location === 'myModGrove'
});
```

自定义种族的字符串直接保存在 `C.npc[name].type`、`V.per_npc[key].type` 或 `V.NPCList[slot].type`。人形种族可以用 `model: true` 启用玩家模型。

立绘不会改写种族。

`generateNPC` 和 `generateBEAST` 采用首条命中的 `match`。要主动更换已有角色的类型，用 `npc.setType(person, 'myMod:dryad')`。

新值会影响原版的 `type === 'human'` 等判断。如果仍应走人类剧情，请保留 `human`，把差异写进人物自己的属性。

`npc.types.get(type)` 返回定义。静态配置可以写在 `params.npc.Types`。

存读档只补缺失的默认属性，已保存的 0 和空数组都会保留。

#### 后代类型

可选的 `child.base` 指定原版成长模型，支持 `human`、`wolf` 和 `hawk`。配对、生成和成长沿用原版，后代记录仍用 `species`。

需要自定义字段时写入 `child.data`。此处不会创建独立的具名 NPC，也不会自动添加新剧情。

周期配置见 [NPC 怀孕](named-npc.md#怀孕与周期)。

## 配置与 API 速查

`params.npc.Types` 与 `maplebirch.npc.addType` 二选一；普通 NPC 的存储与出场没有对应的静态字段。

| 字段         | 类型                        | 必填         | 默认值    | 说明/示例                                 |
| ------------ | --------------------------- | ------------ | --------- | ----------------------------------------- |
| `target`     | `string / number / NPCBase` | 否           | `V.index` | 已命名 ID、per: 键、场景槽位或 NPC 对象。 |
| `match`      | `(npc, slot) => boolean`    | 否           | `—`       | 按场景人物匹配；回调用 JS 注册。          |
| `child.base` | `human / wolf / hawk`       | 是（见说明） | `—`       | 设置 child 时必填。                       |

## 常见问题与排错

- **跨段落记什么？** 记稳定 ID，不记槽位。
- **查不到时？** 确认人物已登记或已保存。
- **能替换原版后代种族吗？** 不要重映射原版种族。
