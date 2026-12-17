# 模块与生命周期

[指南目录](../README.md) · [English](../../EN/core/modules.md)

需要声明依赖或分阶段初始化时，用 `maplebirch.define()` 注册模块。普通脚本直接由 [`params.script`](boot.md#script) 加载。

[注册模块](#注册模块) · [模块查询](#模块查询) · [生命周期方法](#生命周期方法) · [依赖规则](#依赖规则) · [加载诊断](#加载诊断) · [清除框架本地数据](#清除框架本地数据)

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

### 访问自定义模块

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

### 选项默认值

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

### 公开模块接口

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

## 模块查询

```javascript
const npcModule = maplebirch.get('npc');
console.log(maplebirch.dependencyGraph.npc);
```

如果 `npcModule` 是 `undefined`，先在模块面板确认 NPC 是否启用。再查 `dependencyGraph.npc`，用 `dependencies` 看它在等谁，用 `dependents` 看停用它会影响哪些模块。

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

### 模块状态

当前状态定义来自 `ModuleState`：

| 状态         | 值  | 说明                           |
| :----------- | :-- | :----------------------------- |
| `REGISTERED` | `0` | 已注册，等待初始化             |
| `MOUNTED`    | `1` | 已完成主初始化                 |
| `ERROR`      | `2` | 初始化失败                     |
| `EXPOSED`    | `3` | 暴露模块，已直接挂载到框架对象 |
| `DISABLED`   | `4` | 被禁用，跳过初始化             |

完成 `preInit()` 后，模块状态仍为 `REGISTERED`。主初始化完成后才会进入 `MOUNTED`。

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

## 依赖规则

> [!IMPORTANT]
> 模块依赖控制框架内部的执行顺序。ModLoader 在执行模组脚本前检查 `dependenceInfo`，请把框架排在依赖它的模组之前。

> [!WARNING]
> 禁用模块会沿依赖链级联禁用所有依赖它的模块，并在保存设置后需要重载游戏才会生效。

只更新指定模块时，使用 `maplebirch.services.gui.setModuleStates({ myModule: false, anotherModule: true })`。单个模块只需传一个键。它保留未指定模块的状态。若依赖关系会导致未指定模块一起改变，调用会报错，须明确把相关模块加入本次选择。状态写入后仍需重载游戏才会影响模块生命周期。

比如你给模组做了衣柜和试衣预览，预览要读取衣柜，衣柜要读取 NPC。声明各自直接用到的模块即可。

```javascript
maplebirch.define('myModWardrobe', wardrobe, ['npc']);
maplebirch.define('myModPreview', preview, ['myModWardrobe']);
```

- 初始化顺序是 `npc` → `myModWardrobe` → `myModPreview`。别让衣柜反过来依赖预览，循环依赖会导致注册失败。
- 预览没有启动时，先检查衣柜和 NPC。任一依赖停用或初始化失败，预览都无法启动。
- 需要同时停用两个自定义模块时，传入 `{ myModWardrobe: false, myModPreview: false }`。受保护的模块不能在面板中停用。

## 加载诊断

在框架设置中选择「复制诊断信息」，可复制游戏版本、语言、模组加载顺序、停用模块和失败补丁，方便反馈问题。

> [!NOTE]
> 「恢复默认设置」只重置当前选项。「载入已存设置」可以恢复此前保存在本机的选项。

开发时可在控制台读取包含详细日志的 `maplebirch.export`。

```javascript
console.log(maplebirch.export);
```

> [!TIP]
> 模块生命周期方法内可直接调用 `this.log(message, level)`，日志会带模块作用域。普通脚本使用 `maplebirch.log(message, level)`。

## 清除框架本地数据

用于在本机移除框架数据，并将当前进度带回原版。

1. 在原版可以存档的段落先保留一份备份。若正在进行模组专属剧情，先回到原版地点。
2. 打开 ModLoader 的框架面板，启用调试模式，选择「清除框架本地数据」并确认。
3. 清除成功后，打开「存档」→「导出/载入」。选择「导出存档」保存文件，或选择「获取存档码」并复制完整内容。导出前不要切换段落、读档或刷新。
4. 在未加载框架的原版游戏中导入这份副本，检查人物、物品和当前位置。

| 范围         | 清理内容                                                                                                       |
| ------------ | -------------------------------------------------------------------------------------------------------------- |
| 当前进度     | 清除 `V.maplebirch`、`V.options.maplebirch` 和段落历史中对应的数据，移除框架附加的人物外观、注册条目和装备部位 |
| IndexedDB    | 删除 `maplebirch` 数据库，包括设置、导入资源、缓存凭证和存放在此数据库中的模组数据                             |
| localStorage | 删除已存设置、框架提示记录、玩家与 NPC 桌宠位置、云存档连接信息及记住的令牌                                    |

> [!IMPORTANT]
> 清理不会代替玩家导出，也不会改写已有存档槽、自动存档或云端存档。重新载入原存档时，其中的框架字段仍在。其他模组单独写入的变量和已发生的剧情变化可能继续保留。
