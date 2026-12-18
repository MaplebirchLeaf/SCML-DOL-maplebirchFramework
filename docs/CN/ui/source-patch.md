# 源码补丁

[指南目录](../README.md) · [English](../../EN/ui/source-patch.md)

用 `maplebirch.tool.inject` 修改已核实的源码节点。只插入可见 UI 时请用[区域挂载](zones.md)。

## 快速示例

给原版侧栏的按钮容器加一个 `data-school-menu` 属性，方便样式表选中这组按钮。将以下代码放在 [`framework.js`](../core/boot.md) 中。

```javascript
maplebirch.tool.inject({
  locationPassage: {
    StoryCaption: [
      {
        src: 'id="overlayButtons"',
        applyafter: ' data-school-menu="true"',
        expected: 1
      }
    ]
  }
});
```

进入卧室后，在控制台运行 `document.querySelector('#overlayButtons')?.dataset.schoolMenu`，应得到字符串 `"true"`。`applyafter` 开头的空格用于分隔两个 HTML 属性。

> [!IMPORTANT]
> 框架执行补丁时，模组通过 `tweeFileList` 新增的段落可能还没合入游戏。这时目标会记为 `missing`。自有段落直接修改对应的 Twee 文件。

## 注入配置

在启动脚本中调用 `maplebirch.tool.inject(...)`。下列字段均可选，框架在 `:addon:zones` 生成区域控件并应用补丁。

| 字段              | 传入内容                   | 效果                                                               |
| ----------------- | -------------------------- | ------------------------------------------------------------------ |
| `locationPassage` | 段落名 → 规则数组          | 修改没有 `widget` 标签的段落                                       |
| `widgetPassage`   | 段落名 → 规则数组          | 修改带 `widget` 标签的段落                                         |
| `specialWidget`   | 字符串或无参函数组成的数组 | 追加完整的 `<<widget>>…<</widget>>` 定义                           |
| `defaultData`     | 区域 ID → 字符串或无参函数 | 覆盖该区域的默认内容，在已挂载的控件之前输出。三个链接区域单独处理 |

> [!WARNING]
> `specialWidget` 和 `defaultData` 中的函数在生成时执行一次，返回 Twee 源码。覆盖 `Init` 会丢失框架的 `:storyinit` 触发逻辑。只想追加内容时，用 [`tool.addTo`](zone-config.md)。

## 段落匹配规则

按目标段落的 `widget` 标签选择配置字段。选错时框架会跳过规则并记录 `invalid`。修改原版段落前，先核对实际源码和匹配次数，再填写 `expected`。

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
