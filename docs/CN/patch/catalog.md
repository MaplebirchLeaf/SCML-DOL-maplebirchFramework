# 数据扩展与小贴士

[指南目录](../README.md) · [English](../../EN/patch/catalog.md)

`maplebirch.tool.patch` 按数据类型提供扩展接口。向已有数据表添加条目时使用对应的 `add` 方法。需要向其他模组开放新数据表时，用 `patch.add` 定义接口。

[小贴士](#小贴士) · [自定义数据接口](#自定义数据接口) · [执行阶段](#执行阶段)

## 小贴士

小贴士注册用于向原版 `setup.tips` 分类中添加新的提示文本，可通过 `maplebirch.tool.patch.tips.add()` 访问。

### 脚本登记

```javascript
maplebirch.tool.patch.tips.add('general', '第一条模组小贴士。', '第二条模组小贴士。');
```

- 第一个参数是已有或新增的小贴士分类名。
- 后续参数是需要加入该分类的提示文本。

> [!NOTE]
> 框架会忽略空白和重复的提示。原版分类沿用游戏的内容开关。自定义分类始终启用，`generateTipsList` 执行后，框架会将这些提示加入随机池。

框架会在原版 `init_tips` 完成后调用 `apply()`，因此不会覆盖或阻止原版小贴士初始化。通过 `maplebirchAddon` 加载的普通 `script` 可以直接调用 `add()`。

### boot.json 配置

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

## 自定义数据接口

为扩展分配唯一名称。其他模组通过该名称读取公开接口。框架按阶段调用扩展声明的初始化函数。

### 接口声明

```javascript
maplebirch.tool.patch.add(name, definition);
maplebirch.tool.patch.get(name);
```

`name` 是扩展的唯一名称，可以使用 `myMod:catalog` 或 `myMod-catalog`。`definition.api` 声明要加入 `patch` 的成员，其余字段按需提供。

内置扩展直接使用 `patch.traits`、`patch.feats`、`patch.featBoosts`、`patch.location`、`patch.bodywriting`、`patch.fishing`、`patch.foodstuff`、`patch.antiques`、`patch.tips` 和 `patch.pills`。动态名称使用 `get(name)`。不存在时返回 `undefined`，需要强制取得时使用 `require(name)`。`has(name)` 和 `names()` 可用于查询。

从 5.7.x 起，扩展成员只挂在各自的命名空间下。例如，`patch.traits.add()` 和 `patch.tips.add()` 各自处理自己的数据。`patch.add()` 专门用来声明扩展，扩展名也不能占用 `get`、`add` 等已有成员名。

> [!IMPORTANT]
> 扩展名称不能为空或重复，否则 `.add()` 会直接抛出错误。请在启动脚本中完成注册，晚注册不会补跑已经结束的生命周期阶段。

### 自定义数据表示例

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

## 执行阶段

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

地点、身体文字、食物、鱼类和小贴士在 `init` 合并静态数据。`state` 补齐食物库存及古董收集状态。古董文本、捐赠和小贴士列表通过 [宏钩子](../tool/macros.md#内置宏) 接入。

相关文档：

- [boot.json 配置](../core/boot.md)
- [特质注册](rewards.md#特质)
- [成就](rewards.md#成就)与[成就加成](rewards.md#成就加成)
- [小贴士注册](#小贴士)
- [地点与住房](places.md#地点与住房)
- [地点配置](places.md#地点图片)
- [身体文字](markings.md)
- [服装](../char/model.md#衣物与装备部位)
- [物品与消费](items.md)
- [钓鱼扩展](items.md#渔获与鱼饵)
- [古董](places.md#古董)
- [药片](items.md#药柜)。
