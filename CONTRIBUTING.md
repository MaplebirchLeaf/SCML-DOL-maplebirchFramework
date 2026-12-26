# 参与秋枫白桦框架开发

[English](CONTRIBUTING.EN.md) · [模组制作指南](docs/CN/README.md) · [反馈问题](https://github.com/MaplebirchLeaf/SCML-DOL-maplebirchFramework/issues)

| 想做什么                | 从这里开始                                    | 怎么知道做对了                             |
| ----------------------- | --------------------------------------------- | ------------------------------------------ |
| 报告游戏问题            | [复现与反馈](#复现与反馈)                     | 能指出最早出错的操作和报错                 |
| 改文案、示例或指南      | [文档与翻译](#文档与翻译)                     | 两种语言指向相同功能，示例能得到写明的结果 |
| 修改框架源码            | [本地运行](#本地运行) → [源码地图](#源码地图) | 游戏加载了本地包，修复前后的行为可以对照   |
| 给自己的 DoL 模组加功能 | [做一个卧室提醒](docs/CN/guide/quickstart.md) | 直接使用已发布的框架即可                   |

[移植到其他故事](#移植到其他故事)和[发布](#维护者发布)各有独立步骤。

## 复现与反馈

先保留第一条报错。若日志里有多个模组名，一并保留报错行里的**处理器、模组名和目标段落**。例如 `[TweeReplacer] … [MyMod] … in:[Flats]` 指向 `MyMod` 在 `Flats` 中的匹配规则。[查看加载诊断](docs/CN/core/resources-and-diagnostics.md#加载诊断)

在独立测试环境中保留框架、复现所需的模组和它们的依赖。重载后重试。只有完整组合出错时，分批恢复其他模组并记录加载顺序。

```text
环境    DoL 版本与分支、ModLoader、框架版本、浏览器或 WebView
组合    必需模组、版本和加载顺序
起点    新开局或读档、所在段落、相关选项
操作    从起点到出错的最短步骤
结果    预期行为、实际行为、第一条报错
```

> [!WARNING]
> 分享日志前删去令牌、存档码和个人信息。复现读档问题请使用测试档副本。清除框架本地数据会改动当前游戏变量并清空本地资源，详见[清理范围](docs/CN/core/resources-and-diagnostics.md#清除框架本地数据)。

## 本地运行

在仓库根目录使用 [Bun 1.4.5](package.json)，与 [CI](.github/workflows/ci.yml) 一致。首次运行先安装依赖。

```sh
bun install --frozen-lockfile
```

改完源码，在仓库根目录生成可安装的模组。

```sh
bun run verify
bun run build
bun run package:zip
bun run package:verify
```

在 ModLoader 中用 `package/` 下本次生成的 `.mod.zip` 替换测试环境中的框架。只启用一份，重载后在游戏控制台检查版本与模块。

```javascript
console.log(maplebirch.meta.version);
console.table(maplebirch.dependencyGraph);
```

> [!TIP]
> 同版本的两个 ZIP 会显示相同版本号。请再检查这次改动能直接观察到的结果。[打包脚本](scripts/zip.ts)读取已有的 `dist/inject_early.js`。跳过 `build`，旧脚本也可能通过 `package:verify`。

## 源码地图

[src/index.ts](src/index.ts) 负责装配。第一行按加载顺序排列，第二行的箭头从依赖指向使用它的模块。例如 `audio` 和 `var` 都依赖 `tool`，改动 `audio` 时可以单独验证音频。

```mermaid
flowchart TD
    subgraph entry["src/index.ts · 加载顺序"]
        direction LR
        main["main.ts / core.ts"] --> services["CredentialVault + CloudSave"]
        services --> game["DoL/index.ts"] --> lock["锁定服务表"]
    end
    subgraph modules["src/modules/DoL/index.ts · 模块依赖"]
        direction LR
        dynamic --> tool
        tool --> audio
        tool --> vars["var"] --> char --> npc --> combat
    end
    entry -.-> modules
```

| 改动                   | 先看                                                                                           | 再看                                                                                                                            |
| ---------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| 脚本没执行、模块被禁用 | [清单与时序](src/services/AddonPlugin.ts)                                                      | [执行脚本](src/services/AddonPlugin/Files.ts) · [模块依赖](src/services/Modules.ts)                                             |
| 宏、区域和原版段落     | [通用宏](src/modules/ToolCollection/Macros.ts) · [区域](src/modules/ToolCollection/Zones.ts)   | [DoL 区域](src/modules/DoL/ToolCollection/Zones.ts) · [原版接入](src/modules/DoL/Integration.ts)                                |
| 开局选项或读档         | [变量初始化](src/modules/DoL/Variables.ts)                                                     | [存档上下文](src/host/SugarCube.ts) · [事件](src/infra/Emitter.ts)                                                              |
| NPC 数据、日程、记忆   | [NPC.ts](src/modules/DoL/NPC.ts)                                                               | [Roster](src/modules/DoL/NPC/Roster.ts) · [Schedule](src/modules/DoL/NPC/Schedule.ts) · [Memory](src/modules/DoL/NPC/Memory.ts) |
| 立绘、服装和外观导入   | [角色画布](src/modules/DoL/Character/Canvas.ts) · [服装](src/modules/DoL/Character/Clothes.ts) | [外观文件](src/modules/DoL/NPC/Sidebar/Appearance.ts) · [NPC 图层](src/modules/DoL/NPC/Sidebar/Layers.ts)                       |
| 时间、天气、战斗、音频 | [DoL 模块依赖](src/modules/DoL/index.ts)                                                       | [动态事件](src/modules/DoL/Dynamic/) · [战斗](src/modules/DoL/Combat/) · [音频](src/modules/Audio.ts)                           |

通用能力从 [main.ts](src/main.ts) 导出。用到 DoL 段落名、原版数据或脚本的代码放在 [DoL 目录](src/modules/DoL/)。例如，改 `macro.after` 的回调顺序看通用宏，改 `<<lanButton>>` 看 [DoL 按钮](src/modules/DoL/ToolCollection/Macros/lanButton.ts)。

### 公开接口放在哪里

以 `ScheduleConfig` 为例，沿着 [Schedule.ts](src/modules/DoL/NPC/Schedule.ts) → [NPC.ts](src/modules/DoL/NPC.ts) → [DoL/index.ts](src/modules/DoL/index.ts) → [src/index.ts](src/index.ts) 检查导出。类型和实现放在一起，由所属模块决定公开哪些名字。

| 变更                         | 修改位置                                                                                                                                             |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| 通用宿主或全局类型           | [types/global.d.ts](src/types/global.d.ts)。检查 `/core` 入口能否单独使用                                                                            |
| DoL 事件参数、模块或游戏变量 | [DoL/global.d.ts](src/modules/DoL/global.d.ts) 和 [Story.ts](src/modules/DoL/Story.ts)。事件还要核对实际触发处                                       |
| 可选服务                     | 在[服务自己的声明](src/services/CredentialVault/global.d.ts)中扩展 `MaplebirchServices`。提供 `loadCrypt` 这类加载器方法时，再扩展 `MaplebirchAddon` |

类名用 `PascalCase`，方法和成员用 `camelCase`。框架事件以 `:` 开头，如 `:variable`。模组的动态任务 ID 带命名空间，如 `myMod:newDay`。改内部名称时保留存档键和 Twee 里的公开名称。

> [!NOTE]
> 判断时机要看调用处。`void core.trigger(...)` 不会等待异步回调。读档时，[AddonPlugin](src/services/AddonPlugin.ts) 先触发 `:onLoad`，再在 `save.use(save.V, …)` 中运行模块的 `loadInit()`。需要修改即将载入的数据时，按[存档指南](docs/CN/core/storage.md)使用 `save.V`。

### 跟踪一个选项

以「水平翻转」为例。从界面看到的文字查到存档字段，再查谁读取它。

```sh
git grep -n -F 'npc.flip' -- src/modules/DoL
git grep -n -E 'primary_flip|secondary_flip' -- src/modules/DoL
```

1. [选项控件](src/modules/DoL/twee/Options.twee)绑定两个位置。[Variables](src/modules/DoL/Variables.ts) 提供默认值。
2. [Appearance](src/modules/DoL/NPC/Sidebar/Appearance.ts) 决定导入和导出哪些字段。[Layers](src/modules/DoL/NPC/Sidebar/Layers.ts) 决定各位置如何绘制。
3. 让两名 NPC 同时出场，分别勾选、取消。检查另一位 NPC 和玩家的朝向，再存档读回。最后用外观 ZIP 单独验证导入与导出。

新增入口时先找[区域](docs/CN/ui/zones.md)或[已有宏](docs/CN/ui/macros.md)。确需[源码补丁](docs/CN/ui/source-patch.md)时，选稳定的短匹配串，核对 `expected` 与实际命中数。

## 文档与翻译

[中文指南](docs/CN/README.md)与[英文指南](docs/EN/README.md)使用相同的相对路径。新增页面时，在两份目录中加入链接，并让两页互相链接。游戏文案使用同一个翻译键，控件名应与游戏中一致。

```sh
bun run docs:check
bunx oxfmt --check
```

[文档检查器](scripts/check-docs.ts)检查本地链接、标题锚点、表格、双语入口、部分源码字段和 JS、TS、JSON、YAML 示例语法。检查通过后，仍要实际运行示例。写清文件名、前置条件、触发操作和可观察的结果。Twee 需在游戏中渲染，Mermaid 需查看渲染结果。

## 提交前检查

| 如果改了           | 还要检查                                                                                               |
| ------------------ | ------------------------------------------------------------------------------------------------------ |
| 初始化、事件或存档 | 新开局、从标题页读档、游戏中换档。测试一次性逻辑是否重复执行。[生命周期](docs/CN/core/lifecycle.md)    |
| 原版接入或分支适配 | 分别在原版与目标分支复现，记录补丁命中数和游戏中的变化                                                 |
| 公开类型           | 运行 `bun run types:pack`，需要 npm。分别用根包与 `/core` 检查两个独立项目，避免全局类型相互补全       |
| 第三方依赖         | 核对[项目许可](README.md#许可)和来源。依赖清单变化时运行 `bun run notices`，审阅 `THIRD_PARTY_NOTICES` |

运行 `git diff --check` 并审阅差异。将独立改动分开提交，避免混入无关格式修改。提交 PR 时可用下面的格式，界面改动可附同一场景的前后截图。

```text
改动    哪个操作的结果变了，涉及哪些模块或公开接口
验证    游戏分支、测试起点、复现步骤、修改前后结果
范围    尚未验证的场景或设备
```

> [!CAUTION]
> `bun run prep` 会改写日期并删除整个 `dist/` 和 `package/`。`bun run fix` 会对全仓执行自动修复。日常验证用上面的只读检查和构建命令。

## 移植到其他故事

在独立副本中操作。保留通用入口和末尾的锁定操作。移除 [DoL 目录](src/modules/DoL/) 及 [src/index.ts](src/index.ts) 中对应的导出行。只改导出行时，打包器仍会读取原目录下的 `boot.json`。

| 可选服务                                         | 如需移除，同时删除目录和入口行                | 影响                                |
| ------------------------------------------------ | --------------------------------------------- | ----------------------------------- |
| [CloudSave](src/services/CloudSave/)             | `export * from './services/CloudSave';`       | 移除云存档面板。本地存档由游戏处理  |
| [CredentialVault](src/services/CredentialVault/) | `export * from './services/CredentialVault';` | 依赖 `loadCrypt` 的加密模组无法加载 |

<details>
<summary>示例 · 为另一个 SugarCube 故事挂载工具和笔记模块</summary>

在 `src/modules/Notebook/index.ts` 定义两个模块。`define` 的第三个参数给出依赖，`meta.core` 列出要保护和挂载的内置模块。

```ts
import maplebirch, { ToolCollection } from '../../main';
export type * from './global';

export class Notebook {
  opened = false;

  Init(): void {
    maplebirch.once(':storyready', () => {
      this.opened = true;
    });
  }
}

maplebirch.meta.core = ['tool', 'notes'];
maplebirch.define('tool', new ToolCollection(maplebirch));
maplebirch.define('notes', new Notebook(), ['tool']);
```

在 `src/modules/Notebook/global.d.ts` 声明挂载结果。

```ts
import type { ToolCollection } from '../../main';
import type { Notebook } from './index';

declare global {
  interface MaplebirchExtensions {
    readonly tool: ToolCollection;
    readonly notes: Notebook;
  }
}
```

在 `src/index.ts` 原来导出 DoL 的位置加入这一行。

```ts
export * from './modules/Notebook';
```

启动目标故事后，在控制台检查 `Object.keys(maplebirch.dependencyGraph)` 和 `maplebirch.notes.opened`。应看到 `tool`、`notes` 和 `true`。

</details>

目标故事需要 [package.json](package.json) 的 `scml.dependenceInfo` 所列依赖。检查 ZIP 内的 `boot.json` 和 `dist/modules/`，确认没有 DoL 的版本要求、别名或类型。通用项目使用 `@scml-dol-maplebirch/types/core` 和支持子路径的模块解析方式，例如 `bundler`。

仓库的 `docs:check` 直接读取 DoL 源码。移除该目录后，在副本中用以下命令验证程序和安装包。维护新故事的文档时，再配置对应的字段检查。

```sh
bun run typecheck
bun run types
bun run package:zip
bun run package:verify
```

## 维护者发布

推送 `maplebirch-release-vMAJOR.MINOR.PATCH` 标签会触发两个独立工作流。版本号应与标签所指提交的 `package.json` 一致。

- [GitHub Release](.github/workflows/release.yml) 生成游戏包。核对发布说明、下载附件和游戏版本。
- [npm 类型包](.github/workflows/publish-types.yml) 通过 Trusted Publishing 发布 `dist/`。核对精确版本。重试时可手动指定原 `release_tag`。

`bun run types:pack` 只预演打包。`bun run release` 会推送，`bun run types:publish` 会尝试发布。验证贡献时无需运行这两条命令。
