# 侧栏提示

[指南目录](../README.md) · [English](../../EN/data/tips.md)

在「提示一览」（Tip Gallery）里查看当前提示池。侧栏每次只随机抽取一条。

## 快速示例

**`framework.js`**

```javascript
maplebirch.tool.patch.tips.add('general', '出门前看看天气。');
maplebirch.tool.patch.tips.add('fishing', '带上鱼饵再去钓鱼。');
```

## 分类与显示条件

| 分类                  | 何时加入提示池                        |
| --------------------- | ------------------------------------- |
| `general` / `weather` | 始终加入。天气分类在晴天也会出现      |
| `fishing`             | 玩家拥有鱼竿                          |
| `animalTFs`           | 启用动物转化                          |
| `bodywriting`         | `$settings.bodyWritingLevel` 至少为 1 |
| `myMod:tips`          | 自定义分类，始终加入                  |

## 用配置文件添加

把下面的值合并到 `boot.json` 的 `addonPlugin[].params`。与脚本示例任选一种。

```json
{
  "framework": { "tips": "data/tips.json" }
}
```

**`data/tips.json`**

```json
{
  "general": ["出门前看看天气。"],
  "fishing": ["带上鱼饵再去钓鱼。"]
}
```

## 验证提示

打开「提示一览」后，在控制台检查分类与当前提示池。没有鱼竿时，第二个结果为 `false`。

```javascript
const tip = '带上鱼饵再去钓鱼。';
console.log(setup.tips.fishing.includes(tip), setup.tipsList.includes(tip));
```

> [!NOTE]
> 纯字符串数组归入 `general`。空白文本与同一分类中的重复文本会被跳过。多份文件可写 `"tips": ["data/base.yaml", "data/extra.json"]`。
