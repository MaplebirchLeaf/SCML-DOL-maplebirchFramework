# 参与秋枫白桦框架开发

改框架时，先想一件事。**把 DoL 换成另一个 SugarCube 故事，这段代码还成立吗？** 监听段落显示、保存模组设置可以复用。查询具名 NPC、注入服装和读取原版天气，需要由游戏接入层提供。

[架构图](#框架如何组装) · [导出与声明](#公开接口放在哪里) · [移植到其他故事](#移植到其他-sugarcube-故事) · [新增模块](#给另一个故事接入笔记模块) · [事件与时机](#选择事件与时机) · [验证与提交](#验证与提交)

> [!TIP]
> 如果你想给 DoL 写模组，从[中文制作指南](docs/CN/README.md)或 [English guide](docs/EN/README.md) 开始。本文讲的是修改框架源码、接入游戏和维护类型包。

## 本地启动

在仓库根目录执行。CI 使用 Bun `1.4.5`，见 [ci.yml](.github/workflows/ci.yml)。

```sh
bun install --frozen-lockfile
bun run verify
bun run build
```

构建产物 `dist/inject_early.js` 由 SugarCube 2 ModLoader 在早期注入。要在游戏里试改动，继续运行 `bun run package:zip` 和 `bun run package:verify`，用本地包替换测试环境中的框架，避免同时加载两个版本。

## 框架如何组装

从 [src/index.ts](src/index.ts) 往下读。入口先通过 [main.ts](src/main.ts) 取得框架实例，再装配可选服务，最后加载游戏模块。图中实线表示装配关系，虚线表示调用通用接口。

```mermaid
flowchart TB
    entry("src/index.ts<br/>选择服务和游戏") --> common
    entry --> optional
    entry --> game

    subgraph common["通用层 · src/main.ts"]
        direction TB
        core("core.ts<br/>创建 maplebirch") --> host("host<br/>SugarCube · ModLoader")
        core --> infra("infra<br/>事件 · 生命周期 · 诊断")
        core --> services("services<br/>模块 · 存储 · 翻译 · 设置")
    end

    subgraph optional["可选服务 · services/"]
        vault("CredentialVault<br/>加载器授权")
        cloud("CloudSave<br/>存档同步")
        repair("Repair<br/>修复助手")
    end

    subgraph game["游戏接入 · modules/DoL"]
        direction TB
        dol("index.ts<br/>声明依赖并挂载") --> modules("业务模块<br/>角色 · NPC · 战斗")
        dol --> integration("Integration.ts<br/>脚本 · 存档 · 资源")
        dol --> compat("compat<br/>DoLX · NewWorld · DoLP")
    end

    optional -.->|services · addonPlugin| common
    game -.->|define · on · trigger| common

    classDef topNode fill:#194b78,stroke:#163b61,color:#fff,font-weight:bold
    classDef part fill:#e4f2ff,stroke:#96bada,color:#104d82
    class entry topNode
    style common fill:#f8fbff,stroke:#b0c1d0,color:#113b58
    style optional fill:#f8fbff,stroke:#b0c1d0,color:#113b58
    style game fill:#f8fbff,stroke:#b0c1d0,color:#113b58
    class core,host,infra,services,vault,cloud,repair,dol,modules,integration,compat part
```

### 从一个改动找到文件

在 [src/modules/](src/modules) 里，先找模块的同名文件，再进同名目录。`ToolCollection.ts` 组装工具，`ToolCollection/Macros.ts` 实现宏工具。只有 DoL 才用得到的扩展放在 `DoL/ToolCollection/`。下表中的 `DoL/` 指 `src/modules/DoL/`。

> [!TIP]
> 要改 `tool.macro.after` 的执行顺序，去通用层的 `ToolCollection/Macros.ts`。要改 `<<lanButton>>` 的点击行为，去 `DoL/ToolCollection/Macros/lanButton.ts`。宏处理函数沿用宏名，类和模块文件使用 `PascalCase`。

| 想做的事                        | 先读这里                                                                                                                            | 重点检查                                         |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| 改变模块加载顺序                | `DoL/index.ts` → [Modules](src/services/Modules.ts)                                                                                 | 声明依赖、检查循环和禁用后的连带影响             |
| 增加原版宏的前后处理            | [宏工具](src/modules/ToolCollection/Macros.ts) → `DoL/ToolCollection/Macros.ts`                                                     | 宏何时定义，回调是否保留原来的上下文和返回值     |
| 调整音轨和播放列表              | [Audio.ts](src/modules/Audio.ts) → [Audio/Track.ts](src/modules/Audio/Track.ts)、[Audio/Playlist.ts](src/modules/Audio/Playlist.ts) | 切换音轨、循环、卸载后是否仍有播放回调           |
| 修改存档迁移工具                | [ToolCollection.ts](src/modules/ToolCollection.ts) → [Migration.ts](src/modules/ToolCollection/Migration.ts)                        | 只处理模组主动传入的数据                         |
| 修改 NPC 的记忆、日程或场景注入 | `DoL/NPC.ts` → `DoL/NPC/Memory.ts`、`DoL/NPC/Schedule.ts`、`DoL/NPC/Roster.ts`                                                      | 新开局、同一事件再次触发、读档后第一次查询       |
| 调整 NPC 侧栏图层               | `DoL/NPC/Sidebar/Layers.ts` → `DoL/NPC/Sidebar/Layers/Face.ts` 等                                                                   | 同时检查当前人物和上一位人物的图层               |
| 给角色加衣物或画布处理          | `DoL/Character.ts` → `DoL/Character/Clothes.ts`                                                                                     | 配置读取、渲染时机和图层排序                     |
| 调整战斗操作或同伴回合          | `DoL/Combat.ts` → `DoL/Combat/Actions.ts`、`DoL/Combat/Companions.ts`                                                               | 操作提示、执行顺序、同伴回合是否只结算一次       |
| 调整修复助手                    | `services/Repair/` 下的 `Repair.ts`、`Agent.ts`、`Recipe.ts`、`State.ts`                                                            | 诊断脱敏、预览与保存的一致性、目标变化时拒绝应用 |
| 修改游戏脚本接入                | `DoL/Integration.ts` → [AddonPlugin](src/services/AddonPlugin.ts)                                                                   | 变量作用域、执行阶段、原版与汉化版的命中次数     |

DoL 当前的模块依赖如下。箭头从依赖项指向使用它的模块。只负责播放音频的代码无需等待 NPC 和战斗初始化。

```mermaid
flowchart LR
    dynamic("dynamic") --> tool("tool")
    tool --> audio("audio")
    tool --> vars("var")
    vars --> char("char")
    char --> npc("npc")
    npc --> combat("combat")
    classDef part fill:#e4f2ff,stroke:#96bada,color:#104d82
    class dynamic,tool,audio,vars,char,npc,combat part
```

> [!NOTE]
> `meta.core` 决定哪些模块受保护。`define` 的第三个参数决定依赖关系。修改其中一个时，检查另一个是否仍符合预期。分支适配按 DoLX、NewWorld、DoLP 的顺序选择首个匹配项。

## 公开接口放在哪里

| 层级       | 职责                                     | 示例                                                              |
| ---------- | ---------------------------------------- | ----------------------------------------------------------------- |
| 实现文件   | 在定义处写清参数、返回值和约束           | `DoL/NPC/Schedule.ts` 定义 `ScheduleConfig`                       |
| 业务模块   | 选出作者可以使用的类和配置               | `DoL/NPC.ts` 汇总日程、记忆和人物资料                             |
| 游戏入口   | 组合业务模块，声明当前游戏提供的能力     | `DoL/index.ts` 公开 `NPCManager` 和 NPC 类型                      |
| 可选服务   | 装配服务，导出实现与类型                 | `services/CloudSave/index.ts` 公开 `CloudSave` 和存档接口         |
| 通用入口   | 公开宿主、基础设施、基础服务和可复用模块 | [main.ts](src/main.ts) 公开 `Emitter`、`Module`、`ToolCollection` |
| 最外层入口 | 选择服务和游戏，保留默认实例             | [index.ts](src/index.ts)                                          |

[数值工具](src/utils/numpy.ts) 和数组、矩阵、分布算法放在 `src/utils/`，由 [core.ts](src/core.ts) 提供 `maplebirch.numpy`。通用入口和 DoL 入口都可以使用。这里不调用 `define`。

例如，给日程添加公开的条件类型，在 `Schedule.ts` 定义后从 `NPC.ts` 导出。DoL 入口已有 `export type * from './NPC'`，作者可以直接从包根导入。只在日程内部使用的辅助类型留在实现文件。

### 全局声明与类型包

- [通用 global.d.ts](src/types/global.d.ts) 集中声明 `maplebirch`、宿主窗口、工具函数、原型和扩展接口。
- 每个可选服务的 `global.d.ts` 补充 `MaplebirchServices`。给加载器提供的接口写入 `MaplebirchAddon`，例如 `loadCrypt`。
- `DoL/global.d.ts` 为 `MaplebirchExtensions` 补充模块，为 `MaplebirchEvents` 补充事件参数，为 `MaplebirchStory` 补充脚本作用域。`V`、`C`、`Time` 和画布声明也在这里。
- [twine-sugarcube.ts](src/types/twine-sugarcube.ts) 描述运行时接口。`DoL/Story.ts` 描述本游戏的故事变量、临时变量和数据记录。

```ts
import type { EventMap } from '@scml-dol-maplebirch/types';

// 参数类型跟随框架的事件签名。改动记忆字段后，这里也会得到新的提示。
type OnMemory = (...args: EventMap[':npcMemory']) => void;
const logMemory: OnMemory = (name, key, entry) => {
  maplebirch.log(`${name} / ${key} / ${entry.count}`, 'DEBUG');
};
maplebirch.on(':npcMemory', logMemory);
```

> [!IMPORTANT]
> 类型包只提供声明。DoL 作者用 `@scml-dol-maplebirch/types`，只需要通用能力的项目用 `@scml-dol-maplebirch/types/core`。后一种项目应使用支持包子路径的模块解析方式，例如 `bundler`，并从 `compilerOptions.types` 移除 DoL 根包。两种入口同时加载时，TypeScript 会合并全局声明。

游戏 ZIP 和 ModPack 只携带运行脚本、加载器配置、说明与许可文件。`bun run types` 仍在 `dist/` 生成声明，模组作者可以直接链接该目录，或安装独立的 `@scml-dol-maplebirch/types`。用 `bun run types:pack` 核对类型包的内容。

## 裁剪可选服务

例如，只在本地玩，又需要调试剧情。删除 `src/services/CloudSave/` 目录和 [src/index.ts](src/index.ts) 里的 `export * from './services/CloudSave';`，就能保留修复助手和授权功能。DoL 的本地存档仍走原版流程。

| 删除目录                        | 同时删除的入口行                              | 裁剪后的变化                                               |
| ------------------------------- | --------------------------------------------- | ---------------------------------------------------------- |
| `src/services/CredentialVault/` | `export * from './services/CredentialVault';` | 加载器不再提供 `loadCrypt`，需要该接口的加密模组无法加载   |
| `src/services/CloudSave/`       | `export * from './services/CloudSave';`       | 存档页移除云存档标签和面板，保留本地槽位                   |
| `src/services/Repair/`          | `export * from './services/Repair';`          | 移除修复助手、预览和修复记录的应用，保留调试日志与诊断复制 |

> [!IMPORTANT]
> 服务入口在游戏之前执行。保持这个顺序，让 DoL 装配时就能找到已选择的服务。最后由入口锁定服务表和加载器对象。裁剪服务不会删除浏览器已存的数据。

> [!TIP]
> 服务的界面、样式、翻译、事件和类型放在同一目录。装配时可以添加设置面板，读取存档时再通过宿主取当前数据。`preInit` 发生在 SugarCube 交付运行时之前，模组可先登记默认值，等 `:variable` 再操作 `dol.variables`。

## 移植到其他 SugarCube 故事

在仓库副本里做两处改动，先得到不含 DoL 的版本。三项可选服务可以独立保留或移除。

1. 删除 `src/modules/DoL/`。这个目录包含原版脚本接入、角色、NPC、战斗、时间与天气、兼容代码、游戏资源和全局声明。
2. 从 [src/index.ts](src/index.ts) 删除 `export * from './modules/DoL';`，保留通用入口和末尾的锁定操作。已有游戏模块时，直接把这一行改成它的入口。

```sh
bun run verify
bun run types
bun run package:zip
bun run package:verify
```

检查 `dist/modules/` 和 ZIP 里的 `boot.json`。通用包没有 `DoL/` 声明、`Simple Frameworks` 别名或 DoL 游戏版本要求。`main.ts` 负责创建框架，具体挂载哪些模块由新入口决定。

> [!IMPORTANT]
> 目标故事需要兼容的 SugarCube 2 ModLoader、ModLoaderGui、ConflictChecker 和 ModSubUiAngularJs。请先加载 ConflictChecker，ModSubUiAngularJs 依赖它。通用依赖写在 [package.json](package.json) 的 `scml` 中。打包时会合并 `src/modules/*/boot.json` 里的 `alias` 和 `dependenceInfo`。只改导出行仍会保留旧目录的声明和打包配置。

> [!TIP]
> 新故事有专属变量时，把变量类型和 `global.d.ts` 放到同一个游戏目录。需要自定义样式时，把 CSS 文本加入 `maplebirch.services.addonPlugin.styles`。需要云存档槽位时，在游戏入口提供数据库与压缩接口。

## 给另一个故事接入笔记模块

在上面的通用版本中，给故事挂载工具和笔记两个模块。打开故事后，笔记模块会记录它是否收到了 `:storyready`。

**第一步，在 `src/modules/Notebook/index.ts` 装配模块。**

```ts
import maplebirch, { ToolCollection } from '../../main';
export type * from './global';

export class Notebook {
  opened = false;

  Init(): void {
    // storyready 可能已经触发过。框架会向晚到的监听者回放一次。
    maplebirch.once(':storyready', () => {
      this.opened = true;
    });
  }
}

maplebirch.meta.core = ['tool', 'notes'];
maplebirch.define('tool', new ToolCollection(maplebirch));
maplebirch.define('notes', new Notebook(), ['tool']);
```

**第二步，在 `src/modules/Notebook/global.d.ts` 声明挂载结果。**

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

**第三步，在副本的 `src/index.ts` 选择这个故事。**

```ts
// 只替换游戏入口，通用入口、已选服务和末尾的锁定操作保持原样。
export * from './modules/Notebook';
```

重新构建后，打开故事，在控制台检查 `Object.keys(maplebirch.dependencyGraph)`。应当只有 `tool` 和 `notes`。故事就绪后，`maplebirch.notes.opened` 应为 `true`。

> [!NOTE]
> 要给 DoL 增删单个模块，请同步调整 `DoL/index.ts` 中的依赖关系和 `CoreModules`。例如 `combat` 依赖 `npc`，直接删除 `NPC.ts` 会让战斗模块失去依赖。学校、社交等专属区域见 `DoL/ToolCollection/Zones.ts`。

## 选择事件与时机

模块按需要实现生命周期方法。空方法可以省略。完整流程见[模块指南](docs/CN/core/modules.md)和[事件指南](docs/CN/core/events.md)。

| 需要做什么                     | 推荐入口    | 注意事项                                                                |
| ------------------------------ | ----------- | ----------------------------------------------------------------------- |
| 准备异步资源、安装早期监听     | `preInit`   | 可以返回 Promise                                                        |
| 模块就绪后建立一次性关联       | `Init`      | 不要在每次段落显示时重复绑定                                            |
| 在读档流程里读取目标存档       | `loadInit`  | [AddonPlugin](src/services/AddonPlugin.ts) 在 `save.use` 中暂时切换变量 |
| 初始化或读档阶段完成后刷新关联 | `postInit`  | 确保重复执行不会重复累计                                                |
| 等 DoL 创建本次开局或读档变量  | `:variable` | `DoL/Variables.ts` 传入来源，读取当前变量对象                           |

**排查某个事件时，先看签名，再查触发点。** [Emitter](src/infra/Emitter.ts) 负责分发，具体业务决定何时通知。

| DoL 事件                       | 触发位置                 | 同步约束       |
| ------------------------------ | ------------------------ | -------------- |
| `:variable`、`:options`        | `DoL/Variables.ts`       | 同步           |
| `:npcInit`、`:npcInject`       | `DoL/NPC/Roster.ts`      | 同步           |
| `:npcMemory`                   | `DoL/NPC/Memory.ts`      | 可返回 Promise |
| `:timeChange`                  | `DoL/Dynamic/Time.ts`    | 可返回 Promise |
| `:modifyWeather`、`:onWeather` | `DoL/Dynamic/Weather.ts` | 前者同步       |

允许异步回调的事件也要看调用点。`void core.trigger(...)` 会继续执行，后续逻辑不能假设异步任务已经完成。

## 验证与提交

优先使用已有[区域](docs/CN/tool/zones.md)、事件和[宏](docs/CN/tool/macros.md)。需要替换源码时，挑最短且唯一的稳定锚点，按实际命中数设置 `expected`，并从游戏入口验证结果。框架面向 DoL 0.5.14.x，模组自己的存档升级可使用 [tool.migration](docs/CN/tool/migration.md)。

类名用 `PascalCase`，方法与成员用 `camelCase`，存档内部字段与 Twee 临时变量沿用 `snake_case`。事件以 `:` 开头，动态任务用 `模组名:动作`，例如 `maplebirch:decayFluids`。把方法放到负责该行为的类，给时机选择、数据归属和回滚条件写注释。

| 改动范围                 | 运行命令                                        | 人工核对                                                                         |
| ------------------------ | ----------------------------------------------- | -------------------------------------------------------------------------------- |
| 日常开发                 | `bun run verify`、`bun run build`               | 通用入口、完整框架、Worker、格式、文档和许可检查通过                             |
| 公开类型、导出或全局声明 | `bun run types:pack`                            | 用两个独立的 TS 项目分别导入根包与 `/core`。检查游戏类型只出现在根包             |
| 宏、示例或作者指南       | `bun run docs:check`                            | 同步更新中英文示例，核对界面文字与实际点击结果                                   |
| 装配、存档或补丁         | `bun run package:zip`、`bun run package:verify` | 冷启动、新开局、读档后的第一次调用。分支改动同时测试对应分支与原版               |
| 修复助手                 | 本地模拟模型响应                                | 检查无效方案、目标已变、保存后重载、验证失败时回滚。不要把密钥或完整存档贴进日志 |

`bun run fix` 会自动修复并格式化整个仓库，运行后请检查差异。需要完整构建和包体验证时可用 `bun run build:all`。

[反馈问题](README.md#反馈与讨论)时，附上游戏、加载器、框架和相关模组版本、加载顺序、复现步骤、预期与实际结果。可以从设置中复制诊断，分享前检查隐私信息。提交 PR 时说明影响的模块、公开接口变化、已验证的游戏分支与仍未覆盖的场景。便于独立验证的改动可以分开提交。
