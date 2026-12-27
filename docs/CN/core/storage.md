# 存档数据与迁移

[指南目录](../README.md) · [English](../../EN/core/storage.md)

玩家进度放在 `V`，不要放进 `setup`。钩子顺序见[生命周期](lifecycle.md)。

[存档与读档](#存档与读档) · [字段迁移示例](#字段迁移示例) · [迁移工具](#迁移工具) · [填充默认值](#填充默认值)

## 给存档字段设置默认值

`framework.js`

```javascript
maplebirch.on(':variable', () => {
  V.myMod ??= {};
  V.myMod.visitCount ??= 0;
});
```

## 存档钩子与字段变更

### 存档与读档

> [!NOTE]
> `:variable` 在新游戏和读档时都会触发。用 `??=` 补默认值可保留已有的 `0`、`false` 和空字符串。字段改名或类型变化见[存档迁移](#字段迁移示例)。

> [!IMPORTANT]
> `:onSave`、`:onLoad` 和 `:variable` 都必须同步执行。SugarCube 不会等待 Promise。

在 `:onLoad` 中，全局 `V` 仍指向读档前的游戏。要提前迁移存档数据，请修改 `save.V`。

保存和读档回调收到的 `save` 提供 `saveObj`、`details`、`V` 和 `use()`。

`:variable` 直接操作当前的 `V`。原版每次执行下列宏后，框架依次运行 Patch 扩展的 `state()`、同步事件 `:variable` 和 `State` 区域的 widget。

| 时机                 | 原版宏                           | 此时可做什么                                                                      |
| -------------------- | -------------------------------- | --------------------------------------------------------------------------------- |
| 开局页 `Start`       | `gameStartOnly`                  | 原版刚建好 `$options`，框架已补齐 `$options.maplebirch`，可以准备设置界面的默认值 |
| 确认开局 `Start2`    | `variablesStart2`                | 沿用刚才的选项，补齐依赖玩家选择或游戏时间的字段                                  |
| 读档、刷新或版本更新 | `doVersionCheck` 中的 `backComp` | 原版已迁移存档，框架已补齐设置，此时尚未设置 `_saveLoaded` 或调用 `Time.set()`    |

> [!NOTE]
> DoLX 0.22.7 同版本读档时会跳过 `backComp`。框架在 `xchange-loadinit` 执行后触发一次 `:variable`，此时 `Time.set()` 已执行。模组仍用 `source === 'backComp'` 判断读档。

新档会先后触发两次。首屏需要的监听器应在启动脚本或模块的 `preInit()` 中登记，等到 `Init()` 会错过 `Start`。

这里适合补默认值，发放物品或推进任务应放在玩家操作中。普通换页不会触发初始化。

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

只在角色创建完成或读档后读取 NPC 记忆时，用回调参数跳过首屏。DoL 0.5.14.x 的 `initNNPCMemories` 在 `variablesStart2` 和 `backComp` 内执行。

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

`use()` 成功后把修改写回存档，抛错时丢弃这次副本的修改；退出时恢复当前游戏变量。回调必须同步，不能在里面等待请求。

`setup` 的静态注册仍放在启动阶段。

[模块](lifecycle.md) · [时间与天气](../gameplay/events-time.md)

### 字段迁移示例

将 `show` 移到 `settings.show`，保留原来的布尔值。

```javascript
const migrator = maplebirch.tool.migration.create();
migrator.add('1.0.0', '1.1.0', (data, utils) => {
  utils.move(data, 'show', 'settings.show');
});

// 先在控制台用这份数据检查，再接入自己的读档流程。
const note = { version: '1.0.0', show: false };
migrator.run(note, '1.1.0');
console.log(note); // { version: '1.1.0', settings: { show: false } }
```

### 版本与执行顺序

版本使用 `1.0.0` 这样的数字分段字符串。没有 `data.version` 时按 `0.0.0` 处理。

`add(from, to, apply)` 注册同步转换函数。`from` 可以是具体版本或 `'*'`。

重复的版本组合和不能向前推进的步骤不会注册。

```mermaid
flowchart TD
  Start["run(data, targetVersion)"] --> Init["current = data.version || '0.0.0'"]
  Init --> Check{"current < targetVersion 且步数 < 100?"}
  Check -- "否" --> Done["结束迁移"]
  Check -- "是" --> Exact["查找精确匹配 from === current 且 to <= targetVersion"]
  Exact --> FoundExact{"找到?"}
  FoundExact -- "是" --> Pick["选择终点 to 最高的步骤"]
  FoundExact -- "否" --> Wild["查找通配 from === '*' 且 to <= targetVersion"]
  Wild --> FoundWild{"找到?"}
  FoundWild -- "否" --> Done
  FoundWild -- "是" --> Pick
  Pick --> Apply["执行 apply(data, utils)"]
  Apply -- "成功" --> Update["data.version = next.to"] --> Check
  Apply -- "抛错" --> Fail["包装 fromVersion / toVersion / cause 并抛出"]
```

假设存档是 `1.0.0`，目标是 `1.2.0`，框架会根据已登记的步骤选择路线：

| 已登记的步骤                     | 执行顺序                           |
| :------------------------------- | :--------------------------------- |
| `1.0.0 → 1.1.0`、`1.1.0 → 1.2.0` | 先升级到 `1.1.0`，再到 `1.2.0`     |
| 上面两步，再加 `1.0.0 → 1.2.0`   | 直接执行 `1.0.0 → 1.2.0`           |
| 只有 `1.0.0 → 1.1.0`             | 停在 `1.1.0`，不会自行写成 `1.2.0` |

> [!WARNING]
> **直接跨版本的步骤必须包含中间需要的转换。** 步骤抛出异常时停止并向调用者抛出带有 `fromVersion`、`toVersion`、`cause` 的错误，已经发生的数据修改不会自动回滚。

选择时，先找起点等于当前版本的步骤，没有才用 `'*'`；同类候选中，选择不超过目标版本的最高终点。每一步成功后才更新 `data.version`。

单次 `run()` 最多执行 100 步。

### 迁移工具

回调的第二个参数与 `migrator.utils` 提供相同工具。

| 方法                            | 说明                                                                    |
| :------------------------------ | :---------------------------------------------------------------------- |
| `path(obj, route, create?)`     | 解析点分路径，返回 `{ parent, key }` 或 `null`。`create` 默认为 `false` |
| `move(data, from, to)`          | 移动或重命名属性，成功返回 `true`                                       |
| `remove(data, route)`           | 删除已有属性，成功返回 `true`                                           |
| `transform(data, route, fn)`    | 转换已有值，成功返回 `true`                                             |
| `fill(target, defaults, mode?)` | 递归填充缺失的默认值。`mode` 为 `'merge'` 或 `'cover'`，默认 `'merge'`  |
| `log(message, level, ...data)`  | 输出迁移日志                                                            |

> [!NOTE]
> 路径只遍历对象自身的属性，不允许 `__proto__`、`prototype`、`constructor`。`transform()` 的输入是 `unknown`，转换前应检查类型；若转换函数抛错，会保留旧值、记录日志并返回 `false`。

移动到相同路径保持原值。不能将父对象移动到自己的子路径。

目标属性已存在时，`move()` 会覆盖它。

### 填充默认值

```javascript
const migrator = maplebirch.tool.migration.create();

migrator.add('*', '1.2.0', (data, utils) => {
  // 填缺失字段，保留玩家已选择的 false。
  utils.fill(data, {
    settings: {
      enabled: true,
      volume: 0.8
    },
    flags: {}
  });
});

const data = {
  version: '1.1.0',
  settings: { enabled: false } // 这个值已经保存，不能用默认 true 覆盖。
};
migrator.run(data, '1.2.0');

console.log(data.settings); // { enabled: false, volume: 0.8 }
console.log(data.version); // '1.2.0'
```

`fill()` 保留已有标量和数组，递归补齐已有普通对象中的缺失字段，并跳过根对象的 `version`。例如 `{ settings: { enabled: false } }` 会保留 `false` 并补入 `volume`。

> [!TIP]
> 默认值填充适合结构增补。字段重命名或类型变化应注册具体版本步骤，也可以在回调中检查数据类型后直接修改 `data`。

## 本地数据库

剧情进度放入 `V`。跨存档共用的本机资料可以写入框架 IndexedDB。清除框架本地数据会一并删除这些资料。

将 `library-db.js` 列入 `additionFile`，在 `params` 中用 `module` 尽早订阅。把订阅放在文件顶层。等到 `preInit` 或普通的 `script` 再订阅会错过首次打开。

```json
{ "module": ["library-db.js"] }
```

**`library-db.js`**

```javascript
const store = 'myMod:library';
maplebirch.once(':indexedDB', () => {
  maplebirch.idb(store, { keyPath: 'id' }, [
    { name: 'byShelf', keyPath: 'shelf', options: { unique: false } }
  ]);
});

maplebirch.once(':idbReady', async () => {
  await maplebirch.with(store, 'readwrite', tx =>
    tx.objectStore(store).put({ id: 'guide', shelf: 'reference', title: 'Local guide' })
  );
  const books = await maplebirch.with(store, 'readonly', tx =>
    tx.objectStore(store).index('byShelf').getAll('reference')
  );
  console.log(books.map(book => book.title));
});
```

上例每次启动会更新同一条示范记录，控制台输出 `["Local guide"]`。

| 参数                            | 填写方式                                                                                                  |
| ------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `idb(name, options?, indexes?)` | 库内的表名要唯一，建议加模组前缀。重复声明返回 `false`。省略后两项时使用 `{ keyPath: 'id' }` 和空索引数组 |
| `indexes[]`                     | 每项填索引 `name`、字段 `keyPath`（字符串或联合键数组）和可选 `options`。已有同名索引不会被重建           |
| `with(stores, mode, callback)`  | 表名或表名数组，`readonly` 读取，`readwrite` 修改。事务成功后返回回调结果，回调抛错时尝试中止事务         |

先在事务外准备网络或文件数据，再进入写事务。

## 配置与 API 速查

| 字段        | 类型             | 必填 | 默认值 | 说明/示例                           |
| ----------- | ---------------- | ---- | ------ | ----------------------------------- |
| `:onLoad`   | (save) => void   | 否   | —      | 改待载入的 `save.V`，不要改全局 `V` |
| `:onSave`   | (save) => void   | 否   | —      | 写入前                              |
| `:variable` | (source) => void | 否   | —      | 给当前 `V` 补默认值                 |
| `save.use`  | function         | 否   | —      | 临时使用传入变量                    |

## 常见问题与排错

- 保留 false/0：用 `??=`，不要用 `||=`。
- 不要在每次读档都会运行的钩子里发奖励。
- 授权或云同步见[服务](../utils/services.md)。
