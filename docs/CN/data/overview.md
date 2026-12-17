# 数据扩展

[指南目录](../README.md) · [English](../../EN/data/overview.md)

为现有目录加条目，使用对应目录的接口；向其他模组公开自己的目录，用 `tool.patch.add`。只想加提示文字，请看[小贴士](tips.md)。

## 概览

```mermaid
flowchart LR
  A{"需要哪种扩展？"} --> B["现有目录中的纯数据：boot.json"]
  A --> C["现有目录中的回调：framework.js"]
  A --> D["新目录：tool.patch.add"]
```

## 快速示例

文件：`framework.js`（使用框架 addon 的 `script` 加载）。 自定义目录只能用 JS 注册。

```javascript
const api = { entries: new Map() };
maplebirch.tool.patch.add('myMod:catalog', { api });
maplebirch.tool.patch.require('myMod:catalog').entries.set('example', 'value');
```

## 常用配置与场景

### 自定义数据接口

为扩展分配唯一名称。其他模组通过该名称读取公开接口。

框架按阶段调用扩展声明的初始化函数。

#### 接口声明

```javascript
maplebirch.tool.patch.add(name, definition);
maplebirch.tool.patch.get(name);
```

`name` 是扩展的唯一名称，可以使用 `myMod:catalog` 或 `myMod-catalog`。`definition.api` 声明要加入 `patch` 的成员，其余字段按需提供。

内置扩展直接使用 `patch.traits`、`patch.feats`、`patch.featBoosts`、`patch.location`、`patch.bodywriting`、`patch.fishing`、`patch.foodstuff`、`patch.antiques`、`patch.tips` 和 `patch.pills`。动态名称使用 `get(name)`。

不存在时返回 `undefined`，需要强制取得时使用 `require(name)`。`has(name)` 和 `names()` 可用于查询。

从 5.7.x 起，扩展成员只挂在各自的命名空间下。例如，`patch.traits.add()` 和 `patch.tips.add()` 各自处理自己的数据。

`patch.add()` 专门用来声明扩展，扩展名也不能占用 `get`、`add` 等已有成员名。

> [!IMPORTANT]
> 扩展名称不能为空或重复，否则 `.add()` 会直接抛出错误。请在启动脚本中完成注册，晚注册不会补跑已经结束的生命周期阶段。

#### 自定义数据表示例

```javascript
const api = {
  myCatalog: new Map()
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
const catalog = maplebirch.tool.patch.require('myMod:catalog');
catalog.myCatalog.set('example', 'value');
```

### 执行阶段

| 处理器        | 执行位置                                                                   | 用途                                  |
| ------------- | -------------------------------------------------------------------------- | ------------------------------------- |
| `available()` | 每次执行生命周期处理器前                                                   | 返回 `false` 时跳过当前扩展           |
| `init()`      | StoryInit 中原版静态初始化完成后                                           | 合并 `setup` 目录，不创建存档变量     |
| `state()`     | `Start`、`Start2`、读档和刷新时，在 [`:variable`](../core/lifecycle.md) 前 | 只补齐 `V` 缺失项，保留现有数量和进度 |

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

同阶段处理器按注册顺序同步执行。缺少依赖的原版结构时可返回 `false`，跳过 `init` 或 `state`。

单项异常记录日志后继续。

> [!NOTE]
> `available()` 每次执行阶段都会重新求值，不会缓存。`setup` 只在 `init` 阶段合并静态数据，读档时不会重新初始化。

地点、身体文字、食物、鱼类和小贴士在 `init` 合并静态数据。`state` 补齐食物库存及古董收集状态。

古董文本、捐赠和小贴士列表通过 [宏钩子](../ui/macros.md) 接入。

## 配置与 API 速查

| 字段        | 类型            | 必填 | 默认值 | 说明/示例                          |
| ----------- | --------------- | ---- | ------ | ---------------------------------- |
| `api`       | 对象            | 是   | —      | 供 get / require 返回的接口对象    |
| `available` | `() => boolean` | 否   | —      | 返回 false 时跳过本次阶段          |
| `init`      | `() => void`    | 否   | —      | 初始化静态数据                     |
| `state`     | `() => void`    | 否   | —      | 在不覆盖已有值的前提下补齐存档数据 |

## 常见问题与排错

- 名称冲突？为目录名加上模组前缀。
- 动态查询不存在？`get` 返回 `undefined`，`require` 抛错。
- 晚注册没执行？框架不会重放已完成阶段。
