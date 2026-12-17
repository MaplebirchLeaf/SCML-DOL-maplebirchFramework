# 小贴士

[指南目录](../README.md) · [English](../../EN/data/tips.md)

向游戏随机提示池追加内容；创建自己的数据目录请看[数据扩展](overview.md)。

## 快速示例

文件：`framework.js`（使用框架 addon 的 `script` 加载）。

```javascript
maplebirch.tool.patch.tips.add('general', '出门前看看天气。');
```

## 常用配置与场景

下表的静态键放在 `addonPlugin[].params.framework`。

外部 JSON/YAML 以 ZIP 根目录为基准，由框架直接读取；无需加入 `additionFile`。用 JS 注册时，把脚本放进 `params.script` 与 `additionFile`，不要同时写进 `scriptFileList`。

### 小贴士

小贴士注册用于向原版 `setup.tips` 分类中添加新的提示文本，可通过 `maplebirch.tool.patch.tips.add()` 访问。

#### 脚本登记

```javascript
maplebirch.tool.patch.tips.add('general', '第一条模组小贴士。', '第二条模组小贴士。');
```

- 第一个参数是已有或新增的小贴士分类名。
- 后续参数是需要加入该分类的提示文本。

> [!NOTE]
> 框架会忽略空白和重复的提示。原版分类沿用游戏的内容开关。自定义分类始终启用，`generateTipsList` 执行后，框架会将这些提示加入随机池。

框架在 `init` 补丁阶段调用 `apply()`，追加条目而不替换原版分类。通过 `maplebirchAddon` 加载的普通 `script` 可以直接调用 `add()`。

#### boot.json 配置

下面是 `addonPlugin[].params` 对象，合并到自己的框架 addon。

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

## 配置与 API 速查

| 字段   | 类型                  | 必填 | 默认值           | 说明/示例                      |
| ------ | --------------------- | ---- | ---------------- | ------------------------------ |
| `tips` | 字符串数组 / 分类对象 | 否   | 数组归入 general | `tips.add(category, ...texts)` |
| `tips` | 文件路径 / 路径数组   | 否   | —                | `tips.add(category, ...texts)` |

## 常见问题与排错

- 小贴士重复？空白和重复文本会被忽略。
- 原版分类不出现？检查游戏内容开关。
- 配置文件没找到？检查 ZIP 根目录相对路径。
