# 模块

[指南目录](../README.md) · [English](../../EN/core/modules.md)

在控制台试试 `maplebirch.get('npc') === maplebirch.npc`。这里的 `npc` 是框架模块名。加载器看到的模组名是 `maplebirch`。想声明模块依赖时，先分清这两个名字。

> [!IMPORTANT]
> 模块依赖控制框架内部的执行顺序。ModLoader 在执行模组脚本前就会检查 `dependenceInfo`，请把框架放在依赖它的模组之前。

[注册模块](#注册模块) · [访问自定义模块](#访问自定义模块) · [选项默认值](#选项默认值) · [暴露模块](#暴露模块) · [查询模块](#查询模块) · [模块状态](#模块状态) · [生命周期方法](#生命周期方法) · [依赖规则](#依赖规则) · [补充说明](#补充说明) · [查看诊断](#查看诊断)

> [!NOTE]
> 只有需要扩展框架模块或排查加载问题时才需要本页。普通内容模组用 `boot.json` 的 `script` 加载代码即可。

`Modules` 是框架的模块注册、依赖排序与生命周期调度服务。一般内容模组通常不需要直接注册框架模块。只有在你明确要扩展框架内部能力时，才建议使用这一套接口。

顶层 `maplebirch.define()` 注册框架模块。IndexedDB 存储定义使用 `maplebirch.idb()`，事务仍使用 `maplebirch.with()`，两者不要混淆。

---

## 注册模块

```javascript
maplebirch.define(name, module, dependencies);
```

| 参数           | 说明                           |
| :------------- | :----------------------------- |
| `name`         | 模块名称                       |
| `module`       | 模块对象，可以定义生命周期方法 |
| `dependencies` | 依赖模块名称数组，可选         |

示例：

```javascript
maplebirch.define('myModule', {
  Init() {
    this.log('模块已初始化', 'INFO');
  }
});
```

带依赖：

```javascript
maplebirch.define(
  'myModule',
  {
    Init() {
      this.log('在 tool 和 npc 初始化后执行', 'INFO');
    }
  },
  ['tool', 'npc']
);
```

模块对象也可以声明 `dependencies`，会和注册时传入的依赖合并：

```javascript
maplebirch.define(
  'myModule',
  {
    dependencies: ['tool'],
    Init() {}
  },
  ['npc']
);
```

---

## 访问自定义模块

自定义功能模块推荐用完整名称注册，通过 `maplebirch.get(name)` 取得，不需要 `exposed`。禁用或不存在时返回 `undefined`，使用可选链或先判断：

```javascript
maplebirch.define(
  'MyModFeature',
  {
    enabled: true,
    Init() {
      this.log('功能已初始化');
    }
  },
  ['tool']
);

const feature = maplebirch.get('MyModFeature');
if (feature) console.log(feature.enabled);
```

TypeScript 模组应扩展类型包的 `Extensions`，让 `get()` 返回自己的模块类型：

```typescript
import type { MaplebirchCore } from '@scml-dol-maplebirch/types';

class MyModFeature {
  constructor(readonly core: MaplebirchCore) {}
  enabled = true;
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly MyModFeature: MyModFeature;
  }
}
```

`tool`、`npc`、`char` 等框架核心模块由框架统一挂载，可以继续使用它们的短入口。

## 选项默认值

在模块的 `preInit()` 中登记默认选项：

```javascript
maplebirch.var.options.define('MyModFeature', {
  enabled: true,
  volume: 0.5,
  display: {
    hints: true
  }
});
```

在 `preInit()` 登记默认值时，无需提前创建 `$options`。原版开局或读档检查完成后，框架将缺少的键补到 `V.options.maplebirch.MyModFeature`。如果设置已经就绪，`define` 会立即补齐。

> [!TIP]
> 扩展已有分组时，只写你要加的字段。例如 `maplebirch.var.options.define('npcsidebar', { showMood: true })` 会保留框架内置的 `pet` 和 `fluid_minutes`。恢复默认设置后，这些字段也会保留。

嵌套对象也只补缺失或值为 `undefined` 的键。玩家选过的 `false`、`0`、`null`、自定义数组和未登记的键都会保留。默认对象和玩家设置各自独立。

## 暴露模块

`exposed` 是可选的直接挂载方式，新功能模块通常不需要。`exposed: true` 将模块挂到 `maplebirch[name]`，只有不含生命周期方法的纯 API 模块才进入 `EXPOSED` 状态。

```javascript
maplebirch.define('myApi', {
  exposed: true,
  hello() {
    return '你好';
  }
});

maplebirch.myApi.hello();
```

没有生命周期方法的纯暴露模块会作为 API 模块直接挂载，不会出现在禁用界面中。若暴露模块同时定义了 `Init` 等生命周期方法，它仍会挂载到 `maplebirch[name]`，并按普通初始化流程执行。只要不是受保护模块，也可以在禁用界面中关闭。若名称已被占用，注册会失败。

纯暴露模块仍受依赖禁用规则约束：前置模块被禁用时，它也会被禁用，并移除 `maplebirch[name]` 上的暴露属性。

`exposed: 'window'` 可将模块挂到 `window[name]`。名称冲突时注册失败。注册服务会自动为可扩展的模块对象附加 `this.log(message, level?, ...objects)`，诊断集中记录在 `maplebirch.infra.diagnostics`，无需在模块内另建日志器。框架从 `meta.core` 读取核心模块名单。核心模块按依赖提前挂载，不能禁用。依赖图用 `protected` 标识不可禁用的模块，初始化进度看 `state`。

如果模组需要一个始终启用的入口，可在注册时声明 `protected: true`。例如 `maplebirch.define('MyGuide', { protected: true, Init() {} }, ['tool'])`。模块控制面板不提供它的禁用开关，`setModuleStates` 会拒绝修改它的状态，之前保存的禁用记录也不会生效。该声明保留普通模块的初始化顺序和访问方式。请让必需入口只依赖同样受保护的模块，避免依赖关闭后无法初始化。玩家仍能在加载器中停用整个模组。

---

## 查询模块

```javascript
const npcModule = maplebirch.get('npc');
const graph = maplebirch.dependencyGraph;
```

禁用模块的 `get()` 返回 `undefined`。内部注册信息仍保留，供依赖图与设置界面使用。

`dependencyGraph` 会返回每个模块的依赖、被依赖关系、状态、来源和是否为核心挂载模块等信息：

```javascript
console.log(maplebirch.dependencyGraph.npc);
```

常见字段：

| 字段              | 说明                               |
| :---------------- | :--------------------------------- |
| `protected`       | 是否为受保护模块                   |
| `exposed`         | 是否暴露到框架对象或 `window`      |
| `lifecycle`       | 是否实现生命周期方法               |
| `dependencies`    | 直接依赖                           |
| `dependents`      | 依赖该模块的模块                   |
| `allDependencies` | 传递依赖                           |
| `state`           | 当前模块状态                       |
| `source`          | 来源模组名，通常由框架加载流程记录 |

---

## 模块状态

当前状态定义来自 `ModuleState`：

| 状态         | 值  | 说明                           |
| :----------- | :-- | :----------------------------- |
| `REGISTERED` | `0` | 已注册，等待初始化             |
| `MOUNTED`    | `1` | 已完成主初始化                 |
| `ERROR`      | `2` | 初始化失败                     |
| `EXPOSED`    | `3` | 暴露模块，已直接挂载到框架对象 |
| `DISABLED`   | `4` | 被禁用，跳过初始化             |

完成 `preInit()` 后，模块状态仍为 `REGISTERED`。主初始化完成后才会进入 `MOUNTED`。

---

## 生命周期方法

```mermaid
flowchart LR
  R["REGISTERED (0)"] --> P["preInit() (可异步)"]
  P --> I["Init() (首次 :passagestart, 同步)"]
  I --> M["MOUNTED (1)"]
  I -. "出错" .-> E["ERROR (2)"]
  M --> L["loadInit() (读档时, 同步)"]
  M --> O["postInit() (每次段落开始, 同步)"]
  L --> O
```

模块对象可以定义以下方法，全部可选：

| 方法         | 调用时机                                              | 用途                                |
| :----------- | :---------------------------------------------------- | :---------------------------------- |
| `preInit()`  | `afterInjectEarlyLoad` 后，IndexedDB 与日志准备完成后 | 提前准备资源、配置、缓存（可异步）  |
| `Init()`     | 首次进入正常游戏段落的 `:passagestart` 阶段           | 主初始化，此时可使用 `setup` 和 `V` |
| `loadInit()` | 主初始化完成后的读档回调中，临时切换到待载入变量后    | 恢复和存档相关的状态                |
| `postInit()` | 每次段落开始，主初始化或读档初始化后                  | 刷新段落级逻辑                      |

> [!IMPORTANT]
> 仅 `preInit()` 支持返回 `Promise`（异步执行）。`Init()`、`loadInit()` 和 `postInit()` 必须同步执行，返回 `Promise` 会直接抛出错误。

首次从标题页载入存档时，会在载入段落执行 `Init()` 和 `postInit()`。首次载入也需要恢复的状态，应在 `Init()` 中一并处理。

示例：

```javascript
class MyModule {
  // 框架会先初始化 tool。末尾 define 传入的 npc 也会加入依赖。
  dependencies = ['tool'];

  preInit() {
    // 这里只登记回调。等原版准备好当前存档后，再读取 V。
    maplebirch.on(':variable', () => {
      V.myMod ??= {};
      V.myMod.visited ??= [];
    });
  }

  Init() {
    // 第一次进入游戏段落时创建运行期缓存，包括从标题页直接读档的情况。
    this.cache = new Map();
  }

  loadInit() {
    // 切换存档时清空上一次游戏的缓存。此处的 V 指向待载入的数据副本。
    this.cache.clear();
  }

  postInit() {
    // 每个段落开始和读档后都可能执行，只读取进度，避免重复写入。
    this.visitedCount = V.myMod?.visited?.length ?? 0;
  }
}

maplebirch.define('myModule', new MyModule(), ['npc']);
```

---

## 依赖规则

> [!WARNING]
> 禁用模块会沿依赖链级联禁用所有依赖它的模块，并在保存设置后需要重载游戏才会生效。

只更新指定模块时，使用 `maplebirch.services.gui.setModuleStates({ myModule: false, anotherModule: true })`。单个模块只需传一个键。它保留未指定模块的状态。若依赖关系会导致未指定模块一起改变，调用会报错，须明确把相关模块加入本次选择。状态写入后仍需重载游戏才会影响模块生命周期。

- 模块会在所有依赖满足后再初始化。
- 依赖会做传递收集，例如 A 依赖 B，B 依赖 C，则 A 会等待 C。
- 纯 `EXPOSED` 模块会被视为已满足依赖。带生命周期方法的暴露模块按普通依赖流程处理。
- 禁用一个模块会沿依赖链禁用后续依赖模块。例如 B 依赖 A、C 依赖 B，禁用 A 后，B 和 C 都进入 `DISABLED`，不执行生命周期，查询返回 `undefined`，暴露属性也会被移除。
- 禁用设置在重载时应用，独立于初始化排序。即使模块缺失依赖，也会正确标记禁用。后来注册的依赖模块同样遵守这些设置。
- 依赖进入 `ERROR` 时，依赖它的模块不会继续初始化。
- 循环依赖会在注册时被检测并阻止。

---

## 补充说明

- 内容型模组多数情况下应优先使用 `script` 加载普通脚本，而不是注册框架模块。
- 模块名称建议带模组前缀，避免和框架内置模块或其它模组冲突。
- 受保护模块不会被禁用界面关闭。
- 晚注册模块会补做 `preInit()`。在 `preInit()` 内通过 `modules.with()` 注册子模块时，子模块的预初始化由外层调度继续完成，避免等待尚未返回的父模块。

## 查看诊断

在框架设置中选择「复制诊断信息」，可复制游戏版本、语言、模组加载顺序、停用模块和失败补丁，方便反馈问题。

> [!NOTE]
> 游戏内的「恢复默认设置」只重置当前选项。用过「保存当前设置」后，仍可点「载入已存设置」找回配置。ModLoader 调试模式下的「清除框架本地数据」会在确认后删除本机的框架数据库，包括模块设置、修复记录、接口密钥和缓存的模组凭证。游戏存档会保留。

开发时可在控制台读取包含详细日志的 `maplebirch.export`。

```javascript
console.log(maplebirch.export);
```

> [!TIP]
> 模块生命周期方法内可直接调用 `this.log(message, level)`，日志会带模块作用域。普通脚本使用 `maplebirch.log(message, level)`。

---

[指南目录](../README.md) · [English](../../EN/core/modules.md)
