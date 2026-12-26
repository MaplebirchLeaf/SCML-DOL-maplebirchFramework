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

| 文件                  | 写入字段                                                            | 用途                                          |
| --------------------- | ------------------------------------------------------------------- | --------------------------------------------- |
| `widgets.twee`        | `tweeFileList`                                                      | 定义 widget                                   |
| `framework.js`        | `additionFile` 和 `params.script`                                   | 打包并运行一次                                |
| `data/tips.yaml`      | `params.framework.tips`                                             | 框架按路径读取提示                            |
| `img/face/…/*.png`    | `additionBinaryFile` 和 BeautySelectorAddon 的 `params.imgFileList` | [脸型与仪态](../char/model.md#脸型与仪态资源) |
| `img/ui/nnpc/…/*.png` | `additionBinaryFile` 和框架的 `params.npc.Sidebar.image`            | [静态立绘](../npc/appearance.md#静态立绘)     |

`additionBinaryFile` 列出要打包的图片路径。脸型由 BeautySelectorAddon（BSA）按路径加载。静态立绘在 `image` 中填人物名，框架按目录查图并交给 BSA。仅供自己使用的图片可直接从游戏内[导入 ZIP](../npc/appearance.md#导入与导出)。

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

## 异步脚本

`params.module` 和 `params.script` 按普通函数体执行。含有 `await` 的示例可在浏览器控制台或 `async` 回调中试用。要在启动文件中等待异步操作，返回 Promise。下面读取的是已经缓存的播放列表。本次清单里的音频导入要等到 `:import`。

```javascript function-body
return (async () => {
  const list = await maplebirch.audio.getPlaylist('myMod');
  console.log(list.length);
})();
```

需要同时使用多个文件里的逻辑时，先打包成普通 JS，或用 `maplebirch.define` 暴露模块。文件之间不共享局部变量。

## 按配置字段查指南

下面的路径从 `addonPlugin[].params` 开始。`framework` 可以写单个对象，也可以写成数组，每个对象可组合使用下列字段。

| 要配置的内容             | 字段路径                                    | 示例                                                                                     |
| ------------------------ | ------------------------------------------- | ---------------------------------------------------------------------------------------- |
| 侧栏、菜单、正文和链接   | `framework.addto` + `framework.widget`      | [查区域 ID](../ui/zones.md) · [配置 MenuBig 和 MenuSmall](../ui/zone-config.md#侧栏按钮) |
| 玩家衣物、套装和部位     | `framework.clothes`                         | [files、patch、sets、slots](../char/clothes.md)                                          |
| 地点、古董、物品、奖励等 | `framework.places`、`framework.antiques` 等 | [全部数据字段](../data/overview.md#按游戏内容查字段)                                     |
| NPC 资源                 | `npc`                                       | [五个 NPC 字段](../npc/overview.md#清单配置) · [NPC 衣柜](../npc/clothes.md)             |
| 翻译和音频               | `language`、`audio`                         | [译文](../ui/i18n.md) · [音频目录](../gameplay/audio.md)                                 |

## 配置与 API 速查

| 字段                                                             | 类型              | 必填 | 默认值 | 说明/示例                                                   |
| ---------------------------------------------------------------- | ----------------- | ---- | ------ | ----------------------------------------------------------- |
| `name`, `version`                                                | string            | 是   | —      | ModLoader 标识与版本                                        |
| `styleFileList`, `scriptFileList`, `tweeFileList`, `imgFileList` | string[]          | 是   | —      | 原生资源列表；无内容时写空数组                              |
| `additionFile`                                                   | string[]          | 否   | —      | 额外文件，由插件按配置读取                                  |
| `additionBinaryFile`                                             | string[]          | 否   | —      | 按路径打包图片等二进制文件，示例见[按文件配置](#按文件配置) |
| `dependenceInfo`                                                 | object[]          | 否   | —      | 声明框架依赖                                                |
| `addonPlugin`                                                    | object[]          | 否   | —      | 插件描述：`modName`、`addonName`、`modVersion`、`params`    |
| `params.module`                                                  | string[]          | 否   | —      | 提前[注册模块](lifecycle.md)                                |
| `params.script`                                                  | string[]          | 否   | —      | 按列表顺序运行普通 JS                                       |
| `params.language`                                                | string[] / object | 否   | —      | [翻译导入](../ui/i18n.md)                                   |
| `params.audio`                                                   | string[]          | 否   | —      | [音频目录](../gameplay/audio.md)                            |
| `params.framework`                                               | object / object[] | 否   | —      | [区域、服装和游戏数据](#按配置字段查指南)                   |
| `params.npc`                                                     | object            | 否   | —      | [NPC 配置字段](../npc/overview.md#清单配置)                 |

### 同时加载脚本和数据

以下对象替换 `addonPlugin[]` 中框架条目的整个 `params`。同一模组只保留一个 `maplebirchAddon` 条目，框架读取第一个匹配项。

```json
{
  "script": ["framework.js"],
  "framework": [
    { "tips": { "general": ["图书馆的借书记录可以在日志里查看。"] } },
    { "addto": "Journal", "widget": "LibraryLog" }
  ],
  "npc": { "Stats": { "booksLent": 0 } }
}
```

`framework.js` 放入 `additionFile`。将定义 `LibraryLog` 的 Twee 文件放入 `tweeFileList`。普通脚本先运行，`framework` 和 `npc` 随后处理。要查询配置登记结果，请在 `:import` 回调中读取。

## 常见问题与排错

- JS 运行两次：移除 `scriptFileList` 内的重复项。
- 找不到文件：检查大小写、ZIP 根目录和资源清单。
- 需要回调：从 `framework.js` 注册，JSON 中不写函数。
