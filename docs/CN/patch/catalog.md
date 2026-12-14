# 扩展接口

[指南目录](../README.md) · [English](../../EN/patch/catalog.md)

侧栏的 Tip 来自 `setup.tips`。想加一句提示，先试 `maplebirch.tool.patch.tips.add`。后半页说明如何让其他模组也能向你维护的数据表添加条目。

> [!NOTE]
> 静态定义放进 `setup`。会随存档变化的进度放进 `V`。加载第二份存档时，验证两边的记录能独立变化。

[先给提示池加一句话](#先给提示池加一句话) · [发布一套数据接口](#发布一套数据接口)

## 先给提示池加一句话

小贴士注册用于向原版 `setup.tips` 分类中添加新的提示文本，可通过 `maplebirch.tool.patch.tips.add()` 访问。

### 添加小贴士

```javascript
maplebirch.tool.patch.tips.add('general', '第一条模组小贴士。', '第二条模组小贴士。');
```

- 第一个参数是已有或新增的小贴士分类名。
- 后续参数是需要加入该分类的提示文本。

> [!NOTE]
> 框架会忽略空白和重复的提示。原版分类沿用游戏的内容开关。自定义分类始终启用，`generateTipsList` 执行后，框架会将这些提示加入随机池。

框架会在原版 `init_tips` 完成后调用 `apply()`，因此不会覆盖或阻止原版小贴士初始化。通过 `maplebirchAddon` 加载的普通 `script` 可以直接调用 `add()`。

### 在 boot.json 中注册

```json
{
  "framework": {
    "tips": "data/tips.json"
  }
}
```

`tips.json` 可以是字符串数组，所有内容将加入 `general`：

```json
["第一条模组小贴士。", "第二条模组小贴士。"]
```

也可以使用与 `setup.tips` 相同的分类对象：

```json
{
  "general": ["始终可能出现的小贴士。"],
  "weather": ["天气内容启用时出现的小贴士。"],
  "myMod:tips": ["自定义分类会自动加入随机池。"]
}
```

文件路径相对于模组压缩包根目录。完整 addon 结构见 [boot.json 配置](../core/boot.md)。

## 发布一套数据接口

`maplebirch.tool.patch` 是通用补丁注册入口。框架的 DoL 接入负责注册特质、地点等原版数据扩展。每个扩展按名称挂载到 `patch`，并通过 `.add(name, definition)` 注册 API 和生命周期处理器。接入其它游戏时可以只注册该游戏需要的扩展。

### 使用入口

```javascript
maplebirch.tool.patch.add(name, definition);
maplebirch.tool.patch.get(name);
```

**`name`** 是扩展的唯一名称，可以使用 `myMod:catalog` 或 `myMod-catalog`。**`definition.api`** 声明要加入 `patch` 的成员，其余字段按需提供。

内置扩展直接使用 `patch.traits`、`patch.feats`、`patch.featBoosts`、`patch.location`、`patch.bodywriting`、`patch.fishing`、`patch.foodstuff`、`patch.antiques`、`patch.tips` 和 `patch.pills`。动态名称使用 `get(name)`。不存在时返回 `undefined`，需要强制取得时使用 `require(name)`。`has(name)` 和 `names()` 可用于查询。

从 5.7.x 起，扩展成员只挂在各自的命名空间下。例如，`patch.traits.add()` 和 `patch.tips.add()` 各自处理自己的数据。`patch.add()` 专门用来声明扩展，扩展名也不能占用 `get`、`add` 等已有成员名。

> [!IMPORTANT]
> 扩展名称不能为空或重复，否则 `.add()` 会直接抛出错误。请在启动脚本中完成注册，晚注册不会补跑已经结束的生命周期阶段。

### 最小示例

```typescript
const api = {
  myCatalog: new Map<string, string>()
};

maplebirch.tool.patch.add('myMod:catalog', {
  api,
  available() {
    // 每次运行 init 或 state 前都会检查。返回 false 只跳过当前阶段。
    return Boolean(setup.myCatalog);
  },
  init() {
    // 合并 setup 中的静态配置
  },
  state() {
    // 补齐 V 中缺失的存档数据
  }
});

// 用登记时的名称取回这个扩展的 API，拼错名称会抛错。
const catalog = maplebirch.tool.patch.require<typeof api>('myMod:catalog');
catalog.myCatalog.set('example', 'value');
```

### 开局成就加成

开局成就加成见 [成就加成](rewards.md#发放开局奖励)。

### 执行阶段

| 处理器        | 执行位置                                                                           | 用途                                  |
| ------------- | ---------------------------------------------------------------------------------- | ------------------------------------- |
| `available()` | 每次执行生命周期处理器前                                                           | 返回 `false` 时跳过当前扩展           |
| `init()`      | StoryInit 中原版静态初始化完成后                                                   | 合并 `setup` 目录，不创建存档变量     |
| `state()`     | `Start`、`Start2`、读档和刷新时，在 [`:variable`](../core/events.md#存档与读档) 前 | 只补齐 `V` 缺失项，保留现有数量和进度 |

```mermaid
flowchart TD
  Start["patch.apply(phase) ('init' | 'state')"] --> Next["按注册顺序取下一个扩展"]
  Next --> HasCb{"定义了 definition[phase]?"}
  HasCb -- "否" --> Next
  HasCb -- "是" --> CheckAvail{"available() 存在?"}
  CheckAvail -- "否" --> Run["执行 definition[phase]()"]
  CheckAvail -- "是" --> EvalAvail{"available() === true?"}
  EvalAvail -- "否" --> Next
  EvalAvail -- "是" --> Run
  Run -- "正常" --> Next
  Run -- "抛错" --> Log["记录诊断错误并继续下一个扩展"] --> Next
```

同阶段处理器按注册顺序同步执行。缺少依赖的原版结构时可返回 `false`，跳过 `init` 或 `state`。单项异常记录日志后继续。

> [!NOTE]
> `available()` 每次执行阶段都会重新求值，不会缓存。`setup` 只在 `init` 阶段合并静态数据，读档时不会重新初始化。

地点、身体文字、食物、鱼类、小贴士在 init 合并静态数据。对应的原版目录不存在时会静默跳过，不会主动创建原版 `setup` 根项。食物库存及古董收集状态在 state 补齐。古董文本、捐赠和小贴士列表通过 [宏钩子](../tool/macros.md#使用与扩展-sugarcube-宏) 接入。

相关文档：

- [boot.json 配置](../core/boot.md)
- [特质注册](rewards.md#展示特质)
- [成就定义](rewards.md#解锁成就)
- [小贴士注册](#先给提示池加一句话)
- [地点配置](places.md#调整地点图片)
- [身体文字](markings.md)
- [服装](../char/model.md#添加衣物与装备部位)
- [食物注册](items.md#设置食材与菜谱)
- [钓鱼扩展](items.md#加入渔获和鱼饵)
- [古董注册](places.md#跟踪藏品状态)
- [药片](items.md#接入药柜按钮)。

---

[指南目录](../README.md) · [English](../../EN/patch/catalog.md)
