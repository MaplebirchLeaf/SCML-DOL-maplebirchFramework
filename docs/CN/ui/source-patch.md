# 源码补丁

[指南目录](../README.md) · [English](../../EN/ui/source-patch.md)

用 `maplebirch.tool.inject` 修改已核实的源码节点。只插入可见 UI 时请用[区域挂载](zones.md)。

## 快速示例

`twee/reward.twee`

```twee
:: MyMod Reward
<<set $myModRewardSettled to true>>
```

将 Twee 文件加入 `tweeFileList`，将脚本加入 `additionFile` 与 `params.script`。

`framework.js`

```javascript
maplebirch.tool.inject({
  locationPassage: {
    'MyMod Reward': [
      {
        src: '<<set $myModRewardClaimed to true>>',
        applyafter: '<<set $myModRewardSettled to true>>',
        // 目标应当唯一。匹配零次或多次时跳过这条规则，避免重复结算。
        expected: 1
      }
    ]
  }
});
```

## 常用配置与场景

> [!NOTE]
> 优先使用现有区域。原版数据表的登记方式见[数据扩展](../data/overview.md)。

需要修改原版内容或内部执行分支时，使用 `maplebirch.tool.inject()`。普通 passage 放在 `locationPassage`，带 widget 标签的 passage 放在 `widgetPassage`。

> [!WARNING]
> 上例中的目标与变量属于示例 Mod；适配原版时必须替换成已经核对的真实结算位置，并确保 `locationPassage`（无 `widget` 标签）与 `widgetPassage`（含 `widget` 标签）分类正确，否则补丁会被跳过并记为 `invalid`。建议为原版补丁始终设置 `expected`。

| 字段                         | 行为                                                |
| ---------------------------- | --------------------------------------------------- |
| `src`                        | 匹配字面文本，替换第一处                            |
| `srcmatch`                   | 按正则替换。带 `g` 时处理全部匹配                   |
| `srcmatchgroup`              | 按正则处理全部匹配，不重复扫描刚插入的内容          |
| `to`                         | 替换文本，支持 JavaScript replace 的捕获组引用      |
| `applybefore` / `applyafter` | 在匹配位置前/后插入字面文本                         |
| `expected`                   | 可选的预期匹配数。不符时跳过该条补丁并记录 mismatch |

```mermaid
flowchart TD
  Start["applySourcePatch(content, patch)"] --> Valid{"恰好 1 个匹配字段且 1 个操作字段?"}
  Valid -- "否" --> Invalid["status: invalid"]
  Valid -- "是" --> Count["统计全文候选匹配数 matches"]
  Count --> Exp{"设置了 expected 且 matches !== expected?"}
  Exp -- "是" --> Mismatch["status: mismatch (跳过修改)"]
  Exp -- "否" --> Zero{"matches === 0?"}
  Zero -- "是" --> Unmatched["status: unmatched (跳过修改)"]
  Zero -- "否" --> Mode{"srcmatchgroup 或带 g 标志?"}
  Mode -- "是" --> All["替换全部匹配 (applied = matches)"]
  Mode -- "否" --> First["仅替换第一处 (applied = 1)"]
  All --> Applied["status: applied"]
  First --> Applied
```

每条使用一个匹配字段和一个替换操作。`matches` 是候选匹配数，`applied` 是实际替换数。

例如 `src` 命中两处但只替换第一处时分别为 2 和 1。目标缺失、未匹配、数量不符等结果见 [补丁报告](../core/resources-and-diagnostics.md#补丁报告)。

## 配置与 API 速查

| 字段                              | 类型   | 必填   | 默认值 | 说明/示例                |
| --------------------------------- | ------ | ------ | ------ | ------------------------ |
| `src`                             | string | 三选一 | —      | 字面文本                 |
| `srcmatch`, `srcmatchgroup`       | RegExp | 三选一 | —      | 正则；group 处理全部匹配 |
| `to`, `applybefore`, `applyafter` | string | 三选一 | —      | 替换或插入               |
| `expected`                        | number | 否     | —      | 匹配数不符则跳过         |

## 常见问题与排错

- 先核对段落是否带 widget 标签。
- 用 `expected` 检测上游源码变化。
- 失败原因看[诊断](../core/resources-and-diagnostics.md)。
