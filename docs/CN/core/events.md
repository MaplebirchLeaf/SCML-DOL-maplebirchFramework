# 事件与存档

[指南目录](../README.md) · [English](../../EN/core/events.md)

新游戏进入 `Start2` 时需要创建开关，读档时要保留玩家已经选过的值。让 `:variable` 负责初始化。要查看本次实际显示的段落，再监听 `:passageend`。

> [!NOTE]
> `:variable` 在新游戏和读档时都会触发。用 `??=` 补默认值，可以保留玩家保存的 `0`、`false` 和空字符串。字段改名或类型变化可查[模组存档迁移](../tool/migration.md)。

[事件列表](#常用框架事件) · [存档与读档](#存档与读档) · [扩展玩家变量](#扩展-vplayer)

## 监听游戏事件

| 想做的事                             | 怎么写                                    |
| ------------------------------------ | ----------------------------------------- |
| 每次读档或开局时补全数据             | `maplebirch.on(':variable', initData)`    |
| 故事准备好后只运行一次               | `maplebirch.once(':storyready', prepare)` |
| 等这次语言切换处理完，再刷新一处文字 | `maplebirch.after(':language', refresh)`  |
| 取消上面的初始化监听                 | `maplebirch.off(':variable', initData)`   |

> [!TIP]
> `initData`、`prepare`、`refresh` 是你写的函数。传入函数名，别加 `()`。取消监听时传回原来的函数。

### 使用入口

```javascript
maplebirch.on(eventName, callback, description);
maplebirch.once(eventName, callback, description);
maplebirch.off(eventName, identifier);
await maplebirch.trigger(eventName, ...args);
maplebirch.after(eventName, callback);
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

---

### 监听事件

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

`description` 可用于之后移除监听。同一个函数引用重复注册会返回 `false`。上述监听在每次 passage 开始时输出一次“段落开始”。注销后不再输出。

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

---

### 单次监听

`once()` 只执行一次，可以用原函数引用提前取消。同一事件的 `on()` 和 `once()` 共用去重规则。

```javascript
maplebirch.once(':storyready', () => {
  setup.myModReady = true;
});
```

---

### 触发自定义事件

```javascript
maplebirch.on('myMod:refresh', data => {
  console.log(data);
});

await maplebirch.trigger('myMod:refresh', {
  source: 'options'
});
```

`trigger()` 按注册顺序执行并等待异步回调。自定义事件建议使用 `myMod:eventName` 这样的模组名前缀，避免和其它模组冲突。

---

### after

想等这一轮监听都完成后再处理一次，用 `after()`。下面沿用已导入的 `myMod:title` 翻译键，刷新页面上的自有标题：

```javascript
maplebirch.after(':language', () => {
  // 页面上已有 .my-mod-title 时，更新其文字。
  const title = document.querySelector('.my-mod-title');
  if (title) title.textContent = maplebirch.t('myMod:title');
});
```

`after()` 只处理一次。需要每次切换语言都刷新时，用文末的 `on(':language', ...)` 示例。

有些启动事件还会保留最近一次参数：`:indexedDB`、`:idbReady`、`:sugarcube`、`:storyinit`、`:storyready`、`:modLoaderEnd`、`:language`。它们完成后才登记监听也能立即收到这次结果：

```javascript
// 即使故事已经准备好才加载这段脚本，也会执行一次。
maplebirch.once(':storyready', () => {
  console.log('故事已准备好，可以接入页面功能了。');
});
```

### 常用框架事件

```mermaid
flowchart LR
  I[":passageinit"] --> S[":passagestart"]
  S --> R[":passagerender"]
  R --> D[":passagedisplay"]
  D --> E[":passageend"]
```

| 事件              | 回调参数           | 时机                                                                                    |
| ----------------- | ------------------ | --------------------------------------------------------------------------------------- |
| `:indexedDB`      | —                  | 声明对象存储，数据库即将打开                                                            |
| `:idbReady`       | —                  | 数据库已可读写                                                                          |
| `:import`         | —                  | 配置处理完毕，仍可在区域合并前提交修改                                                  |
| `:modLoaderEnd`   | —                  | 加载器结束，框架控制面板已初始化                                                        |
| `:sugarcube`      | —                  | 脚本运行完毕，已能访问 SugarCube                                                        |
| `:storyinit`      | —                  | StoryInit 末尾，原版 widget 和静态目录已就绪                                            |
| `:storyready`     | —                  | 首屏已显示                                                                              |
| `:passageinit`    | `passage`          | 框架记录当前段落                                                                        |
| `:passagestart`   | `passage, content` | 渲染前初始化模块，跳过 Start 和降级等待页                                               |
| `:passagerender`  | `passage, content` | 内容已渲染，可修改节点                                                                  |
| `:passagedisplay` | `passage, content` | 内容已显示                                                                              |
| `:passageend`     | `passage, content` | 段落结束                                                                                |
| `:onSave`         | `save`             | 写出存档前                                                                              |
| `:onLoad`         | `save`             | 读取存档前                                                                              |
| `:variable`       | `source`           | 原版初始化或检查存档后补齐变量                                                          |
| `:options`        | `action`           | 成功重置或恢复设置后收到 `reset` 或 `restore`                                           |
| `:language`       | `language`         | 切换后的语言代码，重复选择当前语言不会通知                                              |
| `:npcInit`        | `name`             | 完成该角色的首次初始化                                                                  |
| `:npcInject`      | `name, index`      | 角色进入当前场景，索引从 0 开始                                                         |
| `:npcMemory`      | `name, key, entry` | 新写入一条 [NPC 扩展记忆](../npc/memory.md)，收到记录副本                               |
| `:timeChange`     | `data`             | 时间推进或跳转成功后，读取 `diffSeconds` 等字段                                         |
| `:modifyWeather`  | —                  | 首个天气图层加入前                                                                      |
| `:onWeather`      | `change?`          | 天气切换时提供 `previousWeatherIndex` 和 `incomingWeatherIndex`，时间跳转后复查时无参数 |
| `:audio`          | `event`            | 音频通知，读取 `type` 和 `data`                                                         |

插件加载阶段见 [ModLoader 接入](../tool/zones.md#检查源码图片和补丁报告)。类型包导出的 `EventMap` 收录内置事件的参数。自定义事件可直接使用模组自己的名称。

`:sugarcube`、`:storyinit`、`:onSave`、`:onLoad`、`:variable`、`:npcInit`、`:npcInject`、`:modifyWeather` 和 `:options` 在原版调用栈内同步执行。返回 Promise 会记录错误，框架会继续执行后续回调。

---

### 存档与读档

> [!IMPORTANT]
> `:onSave`、`:onLoad` 和 `:variable` 都必须同步执行。SugarCube 不会等待 Promise。

在 `:onLoad` 中，全局 `V` 仍指向读档前的游戏。要提前迁移存档数据，请修改 `save.V`。保存和读档回调收到的 `save` 提供 `saveObj`、`details`、`V` 和 `use()`。

`:variable` 直接操作当前的 `V`。原版每次执行下列宏后，框架依次运行 Patch 扩展的 `state()`、同步事件 `:variable` 和 `State` 区域的 widget。

| 时机                 | 原版宏                           | 此时可做什么                                                                      |
| -------------------- | -------------------------------- | --------------------------------------------------------------------------------- |
| 开局页 `Start`       | `gameStartOnly`                  | 原版刚建好 `$options`，框架已补齐 `$options.maplebirch`，可以准备设置界面的默认值 |
| 确认开局 `Start2`    | `variablesStart2`                | 沿用刚才的选项，补齐依赖玩家选择或游戏时间的字段                                  |
| 读档、刷新或版本更新 | `doVersionCheck` 中的 `backComp` | 原版已迁移存档，框架已补齐设置，此时尚未设置 `_saveLoaded` 或调用 `Time.set()`    |

新档会先后触发两次。首屏需要的监听器应在启动脚本或模块的 `preInit()` 中登记，等到 `Init()` 会错过 `Start`。这里适合补默认值，发放物品或推进任务应放在玩家操作中。普通换页不会触发初始化。

```javascript
// Start 就要用到的字段放在这里。Start2 和读档会再次进入同一个回调。
maplebirch.on(':variable', () => {
  V.myMod ??= {};
  V.myMod.flags ??= {};
  // 问过书后会存成 true，用 ??= 保留已完成的进度。
  V.myMod.flags.askedForBook ??= false;
});
```

#### 扩展 V.player

原版在 `gameStartOnly` 创建玩家对象。需要给玩家补默认字段时，直接在 `:variable` 中处理。

```javascript
maplebirch.on(':variable', () => {
  // 同一段初始化也会在读档时执行，保留已经保存的访问次数。
  V.player.myMod ??= {};
  V.player.myMod.visits ??= 0;
});
```

只在角色创建完成或读档后读取 NPC 记忆时，用回调参数跳过首屏。DoL 0.5.14.1 的 `initNNPCMemories` 在 `variablesStart2` 和 `backComp` 内执行。

```javascript
maplebirch.on(':variable', source => {
  // Start 的设置页还没建好 NPC 记忆。此处只处理游戏中的数据。
  if (source === 'gameStartOnly') return;
  // 读档时原版已迁移记忆，只读取它，避免清空已记录的进度。
  console.log(V.npcMemories.Robin.length);
});
```

如果需要在载入前修改数据，例如迁移一个旧字段，使用 `:onLoad` 访问待载入的存档。

```javascript
maplebirch.on(':onLoad', save => {
  // 全局 V 仍然属于读档前的游戏。只修改传入的 save.V。
  const mod = save.V.myMod;
  if (mod?.askedForBook == null) return;

  // 新旧字段同时存在时优先保留新值，迁移完成再删掉旧字段。
  mod.flags ??= {};
  mod.flags.askedForBook ??= mod.askedForBook;
  delete mod.askedForBook;
});
```

已有函数只能读取全局 `V`，且需要在载入前执行时，可以用 `save.use()` 临时切换变量。

```javascript
function initMyModWithGlobalV() {
  V.myMod ??= {};
  V.myMod.flags ??= {};
  V.myMod.flags.askedForBook ??= false;
}

maplebirch.on(':variable', initMyModWithGlobalV);
maplebirch.on(':onLoad', save => {
  // 在这个同步函数执行期间，让 V 临时指向待载入的数据副本。
  save.use(save.V, initMyModWithGlobalV);
});
```

`use()` 成功后把修改写回存档，抛错时丢弃这次副本的修改；退出时恢复当前游戏变量。回调必须同步，不能在里面等待请求。`setup` 的静态注册仍放在启动阶段。

### 示例：语言切换后刷新页面文本

```javascript
maplebirch.on(':language', () => {
  $('.my-mod-title').text(maplebirch.t('myMod:title'));
});
```

---

[指南目录](../README.md) · [English](../../EN/core/events.md) · [模块](modules.md) · [时间与天气](../dynamic/time.md)
