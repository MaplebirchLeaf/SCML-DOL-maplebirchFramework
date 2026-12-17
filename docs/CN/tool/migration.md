# 模组存档迁移

[指南目录](../README.md) · [English](../../EN/tool/migration.md)

`maplebirch.tool.migration` 按版本更新模组自己的存档数据。只有主动调用 `run` 才会执行迁移。新增字段可以直接在[存档初始化](../core/events.md#存档与读档)时补齐。

[字段迁移示例](#字段迁移示例) · [版本与执行顺序](#版本与执行顺序) · [迁移工具](#迁移工具) · [填充默认值](#填充默认值)

## 字段迁移示例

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

## 版本与执行顺序

版本使用 `1.0.0` 这样的数字分段字符串。没有 `data.version` 时按 `0.0.0` 处理。

`add(from, to, apply)` 注册同步转换函数。`from` 可以是具体版本或 `'*'`。重复的版本组合和不能向前推进的步骤不会注册。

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

选择时，先找起点等于当前版本的步骤，没有才用 `'*'`；同类候选中，选择不超过目标版本的最高终点。每一步成功后才更新 `data.version`。单次 `run()` 最多执行 100 步。

## 迁移工具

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

移动到相同路径保持原值。不能将父对象移动到自己的子路径。目标属性已存在时，`move()` 会覆盖它。

## 填充默认值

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
