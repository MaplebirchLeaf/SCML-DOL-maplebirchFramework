# 模组加载与 boot.json

[指南目录](../README.md) · [English](../../EN/core/boot.md)

在这里声明 ZIP 清单。第一次制作模组请看[快速入门](../guide/quickstart.md)。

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

## 常用配置与场景

把 `boot.json` 放在 ZIP 根目录。文件路径相对 ZIP 根目录，使用 `/`，并保留档案内的大小写。

由框架读取且未列在标准资源清单内的文件放入 `additionFile`；不要把同一 JS 同时加入 `scriptFileList`。模块、脚本和配置载入顺序见[生命周期](lifecycle.md)。

## 配置与 API 速查

| 字段                                                             | 类型              | 必填 | 默认值 | 说明/示例                                                                                                                                                                                        |
| ---------------------------------------------------------------- | ----------------- | ---- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `name`, `version`                                                | string            | 是   | —      | ModLoader 标识与版本                                                                                                                                                                             |
| `styleFileList`, `scriptFileList`, `tweeFileList`, `imgFileList` | string[]          | 是   | —      | 原生资源列表；无内容时写空数组                                                                                                                                                                   |
| `additionFile`                                                   | string[]          | 否   | —      | 额外文件，由插件按配置读取                                                                                                                                                                       |
| `dependenceInfo`                                                 | object[]          | 否   | —      | 声明框架依赖                                                                                                                                                                                     |
| `addonPlugin`                                                    | object[]          | 否   | —      | 插件描述：`modName`、`addonName`、`modVersion`、`params`                                                                                                                                         |
| `params.module`                                                  | string[]          | 否   | —      | 提前[注册模块](lifecycle.md)                                                                                                                                                                     |
| `params.script`                                                  | string[]          | 否   | —      | 按列表顺序运行普通 JS                                                                                                                                                                            |
| `params.language`                                                | string[] / object | 否   | —      | [翻译导入](../ui/i18n.md)                                                                                                                                                                        |
| `params.audio`                                                   | string[]          | 否   | —      | [音频目录](../gameplay/audio.md)                                                                                                                                                                 |
| `params.framework`                                               | object / object[] | 否   | —      | [界面区域](../ui/zones.md)、[数据](../data/overview.md)、[小贴士](../data/tips.md)、[地点](../data/places.md)、[物品](../data/items.md)、[奖励](../data/rewards.md)、[标记](../data/markings.md) |
| `params.npc`                                                     | object / object[] | 否   | —      | [NPC 资源](../npc/named-npc.md)                                                                                                                                                                  |

## 常见问题与排错

- JS 运行两次：移除 `scriptFileList` 内的重复项。
- 找不到文件：检查大小写、ZIP 根目录和资源清单。
- 需要回调：从 `framework.js` 注册，JSON 中不写函数。
