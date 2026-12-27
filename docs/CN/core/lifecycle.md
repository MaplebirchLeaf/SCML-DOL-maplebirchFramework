# 模块、事件与生命周期

[指南目录](../README.md) · [English](../../EN/core/lifecycle.md)

在这里查初始化顺序与事件监听。存档字段及迁移见[存档与迁移](storage.md)。

[注册模块](#注册模块) · [模块查询](#模块查询) · [生命周期方法](#生命周期方法) · [事件监听](#事件监听) · [自定义事件](#自定义事件) · [框架事件表](#框架事件表)

## 启动与存读档时序

```mermaid
flowchart TD
    A["boot.json (读取清单)"] --> B["模块脚本 → IndexedDB → preInit()"]
    B --> C[":addon:early → registerMod (配置入队)"]
    C --> D["普通脚本 → :addon:prepare → 处理配置"]
    D --> E[":import → :addon:zones → :addon:patch → :addon:patched → :addon:preload"]
    E --> F[":modLoaderEnd → :sugarcube (接入历史记录与存读档)"]
    F --> G[":storyinit (StoryInit 完成)"]
    G --> H{"开局、读档还是普通页面？"}
    H --> N["Start / Start2: 原版初始化"]
    H --> L[":onLoad (待载入的 save.V) → 已挂载模块 loadInit() → :historyupdate → 游戏读档初始化"]
    H --> P[":passageinit → :historyupdate → :passagestart"]
    N --> V["Patch state() → :variable → State 区域控件（丢弃输出）"]
    L --> V
    V -. "在原版初始化或迁移中执行" .-> Q["页面渲染与显示"]
    P --> Q
    Q --> R[":passagerender → :passagedisplay → :passageend"]
    R --> S[":storyready (仅首次显示)"]
    R -. "保存时" .-> T[":onSave (写入前)"]
```

ModLoader 先读清单再执行两批脚本；boot **配置处理**在普通脚本之后清空队列。`:variable` 由原版路径触发，在页面切换中没有固定位置，也不会在每次渲染时执行。

## 注册第一个模块

从[快速开始](../guide/quickstart.md)的 ZIP 出发。新增 `modules/register.js`，在 `boot.json` 中修改以下两处，保留已有的 `framework.js`。

| 位置                    | 新值                                                                |
| ----------------------- | ------------------------------------------------------------------- |
| `additionFile`          | `["modules/register.js", "framework.js"]`                           |
| `addonPlugin[0].params` | `{ "module": ["modules/register.js"], "script": ["framework.js"] }` |

**`modules/register.js`**

```javascript
class MyModFeature {
  preInit() {
    maplebirch.once(':storyinit', () => {
      setup.myMod ??= {};
      setup.myMod.ready = true;
    });
  }
}

maplebirch.define('MyModFeature', new MyModFeature(), ['tool']);
```

重载后，在开局页的控制台检查 `setup.myMod.ready`，应为 `true`。`maplebirch.dependencyGraph.MyModFeature.lifecycle` 也应为 `true`。

> [!IMPORTANT]
> `define` 接收对象。使用类时传入 `new MyModFeature()`。直接传类名也可能登记成功，但框架找不到实例上的 `preInit()`。下文的登记示例各自独立，同名模块只登记一次。

## 模块与监听器

### 注册模块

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

#### 访问自定义模块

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

#### 选项默认值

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

在 `preInit()` 登记默认值时，无需提前创建 `$options`。原版开局或读档检查完成后，框架将缺少的键补到 `V.options.maplebirch.MyModFeature`。

如果设置已经就绪，`define` 会立即补齐。

> [!TIP]
> 扩展已有分组时，只写你要加的字段。例如 `maplebirch.var.options.define('npcsidebar', { showMood: true })` 会保留框架内置的 `pet` 和 `fluid_minutes`。恢复默认设置后，这些字段也会保留。

嵌套对象也只补缺失或值为 `undefined` 的键。玩家选过的 `false`、`0`、`null`、自定义数组和未登记的键都会保留。

默认对象和玩家设置各自独立。

#### 公开模块接口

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

没有生命周期方法的纯暴露模块会作为 API 模块直接挂载，不会出现在禁用界面中。若暴露模块同时定义了 `Init` 等生命周期方法，它仍会挂载到 `maplebirch[name]`，并按普通初始化流程执行。

只要不是受保护模块，也可以在禁用界面中关闭。若名称已被占用，注册会失败。

纯暴露模块仍受依赖禁用规则约束：前置模块被禁用时，它也会被禁用，并移除 `maplebirch[name]` 上的暴露属性。

`exposed: 'window'` 可将模块挂到 `window[name]`。名称冲突时注册失败。

注册服务会自动为可扩展的模块对象附加 `this.log(message, level?, ...objects)`，诊断集中记录在 `maplebirch.infra.diagnostics`，无需在模块内另建日志器。框架从 `meta.core` 读取核心模块名单。

核心模块按依赖提前挂载，不能禁用。依赖图用 `protected` 标识不可禁用的模块，初始化进度看 `state`。

如果模组需要一个始终启用的入口，可在注册时声明 `protected: true`。例如 `maplebirch.define('MyGuide', { protected: true, Init() {} }, ['tool'])`。

模块控制面板不提供它的禁用开关，`setModuleStates` 会拒绝修改它的状态，之前保存的禁用记录也不会生效。该声明保留普通模块的初始化顺序和访问方式。

请让必需入口只依赖同样受保护的模块，避免依赖关闭后无法初始化。玩家仍能在加载器中停用整个模组。

### 模块查询

```javascript
const feature = maplebirch.get('MyModFeature');
console.log(feature, maplebirch.dependencyGraph.MyModFeature);
```

`get` 返回 `undefined` 时，先在依赖图里找同名记录。没有记录时核对脚本路径和加载顺序。有记录时查看 `state` 和 `dependencies`，确认模块及其依赖是否启用。`npc` 等内置模块受保护，面板中没有停用开关。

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

#### 模块状态

当前状态定义来自 `ModuleState`：

| 状态         | 值  | 说明                           |
| :----------- | :-- | :----------------------------- |
| `REGISTERED` | `0` | 已注册，等待初始化             |
| `MOUNTED`    | `1` | 已完成主初始化                 |
| `ERROR`      | `2` | 初始化失败                     |
| `EXPOSED`    | `3` | 暴露模块，已直接挂载到框架对象 |
| `DISABLED`   | `4` | 被禁用，跳过初始化             |

完成 `preInit()` 后，模块状态仍为 `REGISTERED`。主初始化完成后才会进入 `MOUNTED`。

### 生命周期方法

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

### 依赖规则

> [!IMPORTANT]
> 模块依赖控制框架内部的执行顺序。ModLoader 在执行模组脚本前检查 `dependenceInfo`，请把框架排在依赖它的模组之前。

> [!WARNING]
> 禁用模块会沿依赖链级联禁用所有依赖它的模块，并在保存设置后需要重载游戏才会生效。

只更新指定模块时，使用 `maplebirch.services.gui.setModuleStates({ myModule: false, anotherModule: true })`。单个模块只需传一个键。

它保留未指定模块的状态。若依赖关系会导致未指定模块一起改变，调用会报错，须明确把相关模块加入本次选择。

状态写入后仍需重载游戏才会影响模块生命周期。

比如你给模组做了衣柜和试衣预览，预览要读取衣柜，衣柜要读取 NPC。声明各自直接用到的模块即可。

```javascript
maplebirch.define('myModWardrobe', wardrobe, ['npc']);
maplebirch.define('myModPreview', preview, ['myModWardrobe']);
```

- 初始化顺序是 `npc` → `myModWardrobe` → `myModPreview`。别让衣柜反过来依赖预览，循环依赖会导致注册失败。
- 预览没有启动时，先检查衣柜和 NPC。任一依赖停用或初始化失败，预览都无法启动。
- 需要同时停用两个自定义模块时，传入 `{ myModWardrobe: false, myModPreview: false }`。受保护的模块不能在面板中停用。

### 事件监听

| 用途                                 | 调用方式                                  |
| ------------------------------------ | ----------------------------------------- |
| 每次读档或开局时补全数据             | `maplebirch.on(':variable', initData)`    |
| 故事准备好后只运行一次               | `maplebirch.once(':storyready', prepare)` |
| 等这次语言切换处理完，再刷新一处文字 | `maplebirch.after(':language', refresh)`  |
| 取消上面的初始化监听                 | `maplebirch.off(':variable', initData)`   |

> [!TIP]
> `initData`、`prepare`、`refresh` 是你写的函数。注册和移除监听时传入同一个函数引用。

#### 监听方法

```javascript
maplebirch.on(eventName, callback, description);
maplebirch.once(eventName, callback, description);
maplebirch.off(eventName, identifier);
await maplebirch.trigger(eventName, ...args);
maplebirch.after(eventName, callback);
```

#### 历史记录

框架从 5.7.6 开始转发 `:historyupdate`。仅用 `Engine.show()` 重绘当前段落不会触发它。

切换到已有快照时，`:historyupdate` 先于 `:passageinit`。新建记录时顺序相反。读取段落名和位置用 SugarCube 的 `State`，访问新段落的页面元素请等 `:passagedisplay`。

```javascript
maplebirch.on(':historyupdate', () => {
  const { State } = maplebirch.SugarCube;
  // 回退时当前位置变小，记录总数不变。
  console.log(State.passage, State.length, State.size);
});
```

#### 注册与移除监听

```javascript
maplebirch.on(
  ':passagestart',
  () => {
    console.log('段落开始');
  },
  // 保留这个唯一标识，后面可以用 off 单独移除本模组的回调。
  'myMod:passage-start'
);
```

`description` 可用于之后移除监听。同一个函数引用重复注册会返回 `false`。

上述监听在每次 passage 开始时输出一次“段落开始”。注销后不再输出。

```javascript
maplebirch.off(':passagestart', 'myMod:passage-start');
```

也可以用函数引用移除：

```javascript
function handler() {
  console.log('段落开始');
}

maplebirch.on(':passagestart', handler);
maplebirch.off(':passagestart', handler);
```

#### 单次监听

`once()` 只执行一次，可以用原函数引用提前取消。同一事件的 `on()` 和 `once()` 共用去重规则。

```javascript
maplebirch.once(':storyready', () => {
  setup.myModReady = true;
});
```

#### 事件完成回调

`after()` 在本轮监听结束后执行一次。示例使用已导入的 `myMod:title` 翻译键刷新标题。

```javascript
maplebirch.after(':language', () => {
  // 页面上已有 .my-mod-title 时，更新其文字。
  const title = document.querySelector('.my-mod-title');
  if (title) title.textContent = maplebirch.t('myMod:title');
});
```

`after()` 只处理一次。需要每次切换语言都刷新时，用下方的 `on(':language', ...)` 示例。

有些启动事件还会保留最近一次参数：`:indexedDB`、`:idbReady`、`:sugarcube`、`:storyinit`、`:storyready`、`:modLoaderEnd`、`:language`。它们完成后才登记监听也能立即收到这次结果：

```javascript
// 即使故事已经准备好才加载这段脚本，也会执行一次。
maplebirch.once(':storyready', () => {
  console.log('故事已准备好，可以接入页面功能了。');
});
```

#### 语言切换示例

```javascript
maplebirch.on(':language', () => {
  $('.my-mod-title').text(maplebirch.t('myMod:title'));
});
```

#### DOM 控件

`on()` 接收框架已转发的生命周期事件和 `trigger()` 发出的自定义事件。输入框的 `change`、链接的 `click` 等 DOM 事件仍由控件处理。

自有 Twee 界面的刷新可以放在容器的 `onchange` 中。需要在原版链接执行前读取状态时，可通过 passage 生命周期给当前内容绑定捕获监听，避免长期监听整个 `document`：

```javascript
function capture(event) {
  // 只观察带目标 passage 的链接，其它点击直接忽略。
  if (!(event.target instanceof Element)) return;
  const link = event.target.closest('a[data-passage]');
  if (!link) return;

  // 捕获阶段先于链接的普通点击处理，便于核对行动前的钱。
  console.log({
    destination: link.getAttribute('data-passage'),
    moneyBefore: V.money
  });
}

maplebirch.on(':passagerender', (_passage, content) => {
  content.addEventListener('click', capture, true);
});
```

旧内容移除后，其 DOM 监听可随节点回收。同一函数在同一节点上重复绑定不会增加监听次数。

### 自定义事件

```javascript
maplebirch.on('myMod:refresh', data => {
  console.log(data);
});

void maplebirch.trigger('myMod:refresh', {
  source: 'options'
});
```

自定义事件按登记顺序执行回调。示例用 `void` 发出事件后继续运行。如果后续代码依赖回调结果，在 `async` 函数中使用 `await maplebirch.trigger(...)`。自定义事件建议使用 `myMod:eventName` 这样的模组名前缀，避免和其它模组冲突。

### 初始化

如果需要在 StoryInit 相关时机执行初始化函数：

```javascript
maplebirch.tool.onInit(() => {
  // setup 每次启动都会重建，适合放静态配置。玩家进度放在 V 里。
  setup.myMod ??= {};
  setup.myMod.name = 'myMod';
});
```

也可以传入多个函数：

```javascript
maplebirch.tool.onInit(initData, initOptions, initWidgets);
```

传入字符串时，会作为 `Init` 区域 widget 调用：

```javascript
maplebirch.tool.onInit('MyModInitWidget');
```

需要在原版建好变量后运行的 widget 放到 `State` 区域。它在 [`:variable`](../core/storage.md) 之后执行，输出不会显示在页面上。

开局时 `Start` 和 `Start2` 各运行一次，读档时也会运行，所以只补缺失的数据。

## 配置与 API 速查

### 框架事件表

| 事件              | 回调参数           | 时机                                                                                    |
| ----------------- | ------------------ | --------------------------------------------------------------------------------------- |
| `:indexedDB`      | —                  | 声明对象存储，数据库即将打开                                                            |
| `:idbReady`       | —                  | 数据库已可读写                                                                          |
| `:addon:early`    | `addon`            | 早期加载结束。要监听此事件，在 `params.module` 的 `preInit` 中订阅                      |
| `:addon:prepare`  | `addon`            | 普通脚本已运行，开始处理各模组排队的配置                                                |
| `:import`         | —                  | 配置处理完毕，仍可在区域合并前提交修改                                                  |
| `:addon:zones`    | `addon`            | 生成区域和段落补丁，新增规则应在之前的 `:import` 提交                                   |
| `:addon:patch`    | `addon`            | 开始合并游戏脚本和样式                                                                  |
| `:addon:patched`  | `addon`            | 加载器已完成本轮合并                                                                    |
| `:addon:preload`  | `addon`            | 加载器预载结束                                                                          |
| `:modLoaderEnd`   | —                  | 加载器结束，框架控制面板已初始化                                                        |
| `:sugarcube`      | —                  | 脚本运行完毕，已能访问 SugarCube                                                        |
| `:storyinit`      | —                  | StoryInit 末尾，原版 widget 和静态目录已就绪                                            |
| `:storyready`     | —                  | 首屏已显示                                                                              |
| `:historyupdate`  | —                  | SugarCube 激活历史快照时触发，包括新建段落记录、回退、前进和读档                        |
| `:passageinit`    | `passage`          | 框架记录当前段落                                                                        |
| `:passagestart`   | `passage, content` | 渲染前初始化模块，跳过 Start 和降级等待页                                               |
| `:passagerender`  | `passage, content` | 内容已渲染，可修改节点                                                                  |
| `:passagedisplay` | `passage, content` | 内容已显示                                                                              |
| `:passageend`     | `passage, content` | 段落结束                                                                                |
| `:onSave`         | `save`             | 写出存档前                                                                              |
| `:onLoad`         | `save`             | 读取存档前                                                                              |
| `:variable`       | `source`           | [初始化](storage.md)阶段为 `gameStartOnly`、`variablesStart2` 或 `backComp`             |
| `:options`        | `action`           | 成功重置或恢复设置后收到 `reset` 或 `restore`                                           |
| `:language`       | `language`         | 切换后的语言代码，重复选择当前语言不会通知                                              |
| `:npcInit`        | `name`             | 完成该角色的首次初始化                                                                  |
| `:npcInject`      | `name, index`      | 角色进入当前场景，索引从 0 开始                                                         |
| `:npcMemory`      | `name, key, entry` | 新写入一条 [NPC 扩展记忆](../npc/memory-and-social.md)，收到记录副本                    |
| `:timeChange`     | `data`             | 时间推进或跳转成功后，读取 `diffSeconds` 等字段                                         |
| `:modifyWeather`  | —                  | 首个天气图层加入前                                                                      |
| `:onWeather`      | `change?`          | 天气切换时提供 `previousWeatherIndex` 和 `incomingWeatherIndex`，时间跳转后复查时无参数 |
| `:audio`          | `event`            | 音频通知，读取 `type` 和 `data`                                                         |

插件加载阶段见 [启动与存读档时序](#启动与存读档时序)。类型包导出的 `EventMap` 收录内置事件的参数。

自定义事件可直接使用模组自己的名称。

`:sugarcube`、`:storyinit`、`:historyupdate`、`:onSave`、`:onLoad`、`:variable`、`:npcInit`、`:npcInject`、`:modifyWeather` 和 `:options` 在原版调用栈内同步执行。返回 Promise 会记录错误，框架会继续执行后续回调。

### 检查加载结果

在 `framework.js` 中检查[清单示例](boot.md#同时加载脚本和数据)的挂载结果。这时还没创建游戏变量，只检查登记信息。

```javascript
maplebirch.once(':import', () => {
  console.log(maplebirch.tool.zone.play('Journal', 'Bedroom'));
});
```

## 常见问题与排错

- Start 没有执行 `Init()`？在 `preInit()` 或普通启动脚本监听 `:variable`。
- 从标题第一次读档？缓存初始化也要放进 `Init()`。
- 需要异步？用 `preInit()`；同步事件不会等待 Promise。
