# 模组加载与 boot.json

[指南目录](../README.md) · [English](../../EN/core/boot.md)

在这里声明 ZIP 清单。第一次制作模组请看[快速开始](../guide/quickstart.md)。

## 快速示例

`boot.json`

```json
{
  "name": "MyMod",
  "version": "0.1.0",
  "styleFileList": [],
  "scriptFileList": [],
  "tweeFileList": [],
  "imgFileList": [],
  "additionFile": ["framework.js"],
  "dependenceInfo": [{ "modName": "maplebirch", "version": ">=5.7.0" }],
  "addonPlugin": [
    {
      "modName": "maplebirch",
      "addonName": "maplebirchAddon",
      "modVersion": ">=5.7.0",
      "params": { "script": ["framework.js"] }
    }
  ]
}
```

`framework.js`

```javascript
maplebirch.on(':storyinit', () => console.log('MyMod ready'));
```

## 按文件配置

路径从 ZIP 根目录开始，使用 `/`，大小写要与文件名一致。

| 文件               | 写入字段                          | 用途                           |
| ------------------ | --------------------------------- | ------------------------------ |
| `widgets.twee`     | `tweeFileList`                    | 定义 widget                    |
| `framework.js`     | `additionFile` 和 `params.script` | 打包并运行一次                 |
| `data/tips.yaml`   | `params.framework.tips`           | 框架按路径读取提示             |
| `img/face/…/*.png` | `imgFileList`                     | [脸型与仪态](../char/model.md) |

### 在快速开始的基础上加一组提示

保留 [SchoolNote](../guide/quickstart.md) 的三个文件。把 `data/tips.yaml` 放入 ZIP，替换原来 `addonPlugin[0]` 里的整个 `params` 值。

```json
{
  "script": ["framework.js"],
  "framework": { "tips": "data/tips.yaml" }
}
```

**`data/tips.yaml`**

```yaml
general:
  - 可以在选项里关闭卧室的上课提醒。
```

> [!TIP]
> `tips.yaml` 直接从 `general` 开始。只有 `boot.json` 写 `framework` 和 `tips`。同一个 `framework.js` 再放进 `scriptFileList` 会重复运行。

## 配置与 API 速查

| 字段                                                             | 类型              | 必填 | 默认值 | 说明/示例                                                                                                                                                                                              |
| ---------------------------------------------------------------- | ----------------- | ---- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `name`, `version`                                                | string            | 是   | —      | ModLoader 标识与版本                                                                                                                                                                                   |
| `styleFileList`, `scriptFileList`, `tweeFileList`, `imgFileList` | string[]          | 是   | —      | 原生资源列表；无内容时写空数组                                                                                                                                                                         |
| `additionFile`                                                   | string[]          | 否   | —      | 额外文件，由插件按配置读取                                                                                                                                                                             |
| `dependenceInfo`                                                 | object[]          | 否   | —      | 声明框架依赖                                                                                                                                                                                           |
| `addonPlugin`                                                    | object[]          | 否   | —      | 插件描述：`modName`、`addonName`、`modVersion`、`params`                                                                                                                                               |
| `params.module`                                                  | string[]          | 否   | —      | 提前[注册模块](lifecycle.md)                                                                                                                                                                           |
| `params.script`                                                  | string[]          | 否   | —      | 按列表顺序运行普通 JS                                                                                                                                                                                  |
| `params.language`                                                | string[] / object | 否   | —      | [翻译导入](../ui/i18n.md)                                                                                                                                                                              |
| `params.audio`                                                   | string[]          | 否   | —      | [音频目录](../gameplay/audio.md)                                                                                                                                                                       |
| `params.framework`                                               | object / object[] | 否   | —      | [界面区域](../ui/zones.md)、[数据](../data/overview.md)、[侧栏提示](../data/tips.md)、[地点](../data/places.md)、[物品](../data/items.md)、[奖励](../data/rewards.md)、[身体涂鸦](../data/markings.md) |
| `params.npc`                                                     | object / object[] | 否   | —      | [NPC 资源](../npc/named-npc.md)                                                                                                                                                                        |

## 常见问题与排错

- JS 运行两次：移除 `scriptFileList` 内的重复项。
- 找不到文件：检查大小写、ZIP 根目录和资源清单。
- 需要回调：从 `framework.js` 注册，JSON 中不写函数。
